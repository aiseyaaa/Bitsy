<?php
/*
 * Admin: manage people - content managers (admins) and learner accounts.
 *
 * A teacher can add another content manager, reset a learner's forgotten
 * password and delete a learner (for example when a participant withdraws).
 * Only content managers can open this page.
 */
define('ROOT', '../');
require __DIR__ . '/../includes/bootstrap.php';
require_admin();

$me = current_user();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'add_admin') {
        $full = trim($_POST['full_name'] ?? '');
        $username = strtolower(trim($_POST['username'] ?? ''));
        $pass = (string) ($_POST['password'] ?? '');
        if ($full === '' || mb_strlen($full) > 100) {
            flash('Please type a name (up to 100 letters).', 'error');
        } elseif (!preg_match('/^[a-z0-9_.]{3,30}$/', $username)) {
            flash('The username needs 3 to 30 letters, numbers, dots or underscores.', 'error');
        } elseif (q_val('SELECT id FROM users WHERE username = ?', [$username])) {
            flash('That username is already taken.', 'error');
        } elseif (($passProblem = password_problem($pass, $username, $full)) !== null) {
            flash($passProblem, 'error');
        } else {
            q('INSERT INTO users (full_name, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
                [$full, $username, password_hash($pass, PASSWORD_DEFAULT), 'admin', now()]);
            audit_log('admin.add', 'Added content manager "' . $username . '"');
            flash('Content manager "' . $username . '" was added.');
        }
    } elseif ($action === 'reset_password') {
        $uid = (int) ($_POST['uid'] ?? 0);
        $pass = (string) ($_POST['new_password'] ?? '');
        $target = q_row('SELECT id, role FROM users WHERE id = ?', [$uid]);
        if (!$target) {
            flash('That account no longer exists.', 'error');
        } elseif (($passProblem = password_problem($pass)) !== null) {
            flash($passProblem, 'error');
        } else {
            q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $uid]);
            audit_log('user.password_reset', 'Reset the password of user #' . $uid);
            flash('Password updated.');
        }
    } elseif ($action === 'delete_learner') {
        $uid = (int) ($_POST['uid'] ?? 0);
        $target = q_row('SELECT id, role FROM users WHERE id = ?', [$uid]);
        if (!$target || $target['role'] !== 'learner') {
            flash('Only learner accounts can be deleted here.', 'error');
        } else {
            q('DELETE FROM users WHERE id = ?', [$uid]);
            audit_log('user.delete', 'Deleted learner #' . $uid);
            flash('The learner and all their answers were deleted.');
        }
    }
    redirect('admin/people.php');
}

$admins = q_all("SELECT id, full_name, username, password_hash, created_at FROM users WHERE role = 'admin' ORDER BY id");
$learners = q_all(
    "SELECT u.id, u.full_name, u.username, u.created_at,
            (SELECT COUNT(*) FROM scores s WHERE s.user_id = u.id) AS plays,
            (SELECT COUNT(*) FROM knowledge_checks k WHERE k.user_id = u.id) AS checks
     FROM users u WHERE u.role = 'learner' ORDER BY u.full_name, u.username");

// a round picture with the person's initials, in a colour of their own
$avatar = function ($name, $username) {
    $words = preg_split('/\s+/u', trim((string) $name), -1, PREG_SPLIT_NO_EMPTY) ?: [(string) $username];
    $ini = mb_substr($words[0], 0, 1) . (count($words) > 1 ? mb_substr($words[count($words) - 1], 0, 1) : '');
    return '<span class="avatar" style="--h: ' . (crc32((string) $username) % 360) . '" aria-hidden="true">' . h(mb_strtoupper($ini)) . '</span>';
};
$day = function ($dt) {
    $t = strtotime((string) $dt);
    return '<time datetime="' . h(substr((string) $dt, 0, 10)) . '">' . h($t ? date('M j, Y', $t) : substr((string) $dt, 0, 10)) . '</time>';
};
$nLearners = count($learners);
$nAdmins = count($admins);

$pageTitle = 'People';
$activeNav = 'people';
$bodyClass = 'page-admin page-people';
require __DIR__ . '/../includes/header.php';
?>
<section class="admin-head">
  <div>
    <p class="eyebrow">Content manager</p>
    <h1>People</h1>
    <p class="muted">Content managers can run the app; learners play the games. Names are shown here for account management only.</p>
  </div>
  <div class="people-stats">
    <div class="pstat pstat-learners"><span class="pstat-ico"><?= ui_icon('user', 20) ?></span><span><b><?= $nLearners ?></b><?= $nLearners === 1 ? 'learner' : 'learners' ?></span></div>
    <div class="pstat pstat-admins"><span class="pstat-ico"><?= ui_icon('shield', 20) ?></span><span><b><?= $nAdmins ?></b><?= $nAdmins === 1 ? 'content manager' : 'content managers' ?></span></div>
  </div>
</section>

<div class="people-grid">
  <section class="card people-card">
    <div class="people-card-head">
      <div>
        <h2>Learners</h2>
        <p class="muted small">Reset a password when a learner forgets theirs, or delete an account (and all its answers) if a participant withdraws.</p>
      </div>
      <?php if ($learners): ?>
        <label class="people-search"><?= ui_icon('search', 18) ?><input type="search" id="learner-find" placeholder="Find a learner" aria-label="Find a learner by name or username" autocomplete="off"></label>
      <?php endif; ?>
    </div>
    <?php if (!$learners): ?>
      <div class="people-empty"><span class="pstat-ico"><?= ui_icon('user', 24) ?></span><p>No learners have signed up yet.</p></div>
    <?php else: ?>
      <ul class="people-list" id="learner-list">
        <?php foreach ($learners as $l): $pop = 'pw-' . (int) $l['id']; $plays = (int) $l['plays']; ?>
          <li class="person" data-find="<?= h(mb_strtolower($l['full_name'] . ' ' . $l['username'])) ?>">
            <?= $avatar($l['full_name'], $l['username']) ?>
            <div class="person-main">
              <span class="person-top"><b><?= h($l['full_name']) ?></b><span class="pill" title="Levels played"><?= ui_icon('gamepad', 15) ?><b><?= $plays ?></b> <?= $plays === 1 ? 'play' : 'plays' ?></span></span>
              <span class="person-sub">
                <span>@<?= h($l['username']) ?></span>
                <span>Joined <?= $day($l['created_at']) ?></span>
              </span>
            </div>
            <div class="person-actions">
              <button class="btn btn-sm btn-ghost" type="button" popovertarget="<?= $pop ?>"><?= ui_icon('key', 16) ?>Reset password</button>
              <form method="post" class="inline" data-confirm="Delete <?= h($l['full_name']) ?> and all of their answers? This cannot be undone.">
                <?= csrf_field() ?>
                <input type="hidden" name="action" value="delete_learner">
                <input type="hidden" name="uid" value="<?= (int) $l['id'] ?>">
                <button class="btn btn-sm btn-danger" type="submit" title="Delete this learner"><?= ui_icon('trash', 16) ?>Delete</button>
              </form>
            </div>
            <div class="pw-pop" id="<?= $pop ?>" popover>
              <form method="post">
                <?= csrf_field() ?>
                <input type="hidden" name="action" value="reset_password">
                <input type="hidden" name="uid" value="<?= (int) $l['id'] ?>">
                <h3><span class="h-ico"><?= ui_icon('key', 18) ?></span>Reset password</h3>
                <p class="muted small">For <b><?= h($l['full_name']) ?></b> (@<?= h($l['username']) ?>). Give them the new password after you set it.</p>
                <label class="field"><span>New password</span><input type="password" name="new_password" minlength="8" autocomplete="new-password" required></label>
                <p class="muted small pw-rule">At least 8 characters, with a letter and a number.</p>
                <div class="pw-pop-actions">
                  <button class="btn" type="submit">Set password</button>
                  <button class="btn btn-ghost" type="button" popovertarget="<?= $pop ?>" popovertargetaction="hide">Cancel</button>
                </div>
              </form>
            </div>
          </li>
        <?php endforeach; ?>
      </ul>
      <p class="people-none muted" id="learner-none" hidden>No learner matches “<span></span>”.</p>
    <?php endif; ?>
  </section>

  <div class="people-side">
    <section class="card people-card">
      <h2>Content managers</h2>
      <p class="muted small">People who can sign in to this admin panel.</p>
      <ul class="people-list people-list-sm">
        <?php foreach ($admins as $a): ?>
          <li class="person">
            <?= $avatar($a['full_name'], $a['username']) ?>
            <div class="person-main">
              <span class="person-top"><b><?= h($a['full_name']) ?></b><?= (int) $a['id'] === (int) $me['id'] ? '<span class="tag tag-you">you</span>' : '' ?></span>
              <span class="person-sub">
                <span>@<?= h($a['username']) ?></span>
                <span>Added <?= $day($a['created_at']) ?></span>
                <?php if (password_verify('admin123', $a['password_hash'])): ?><span class="tag tag-warn">default password</span><?php endif; ?>
              </span>
            </div>
          </li>
        <?php endforeach; ?>
      </ul>
    </section>

    <section class="card people-card">
      <h2 class="h-with-ico"><span class="h-ico"><?= ui_icon('user-plus', 20) ?></span>Add a content manager</h2>
      <form method="post" class="people-add">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="add_admin">
        <label class="field"><span>Name</span><input name="full_name" maxlength="100" required placeholder="e.g. Maria Santos"></label>
        <label class="field"><span>Username</span><input name="username" maxlength="30" autocapitalize="none" required placeholder="e.g. msantos"></label>
        <label class="field"><span>Password</span><input type="password" name="password" minlength="8" autocomplete="new-password" required></label>
        <p class="muted small pw-rule">At least 8 characters, with a letter and a number.</p>
        <button class="btn" type="submit"><?= ui_icon('user-plus', 18) ?>Add content manager</button>
      </form>
    </section>
  </div>
</div>
<script nonce="<?= csp_nonce() ?>">
  (function () {
    // find a learner: hide the rows whose name and username do not match
    var find = document.getElementById('learner-find'), list = document.getElementById('learner-list'), none = document.getElementById('learner-none');
    if (find && list && none) {
      find.addEventListener('input', function () {
        var q = find.value.trim().toLowerCase(), shown = 0;
        list.querySelectorAll('.person').forEach(function (li) {
          var ok = !q || li.getAttribute('data-find').indexOf(q) !== -1;
          li.hidden = !ok;
          if (ok) shown++;
        });
        none.hidden = shown > 0;
        none.querySelector('span').textContent = find.value.trim();
      });
    }
    // the password box gets the focus when its window opens, and is emptied when it closes
    document.querySelectorAll('.pw-pop').forEach(function (p) {
      p.addEventListener('toggle', function (e) {
        var input = p.querySelector('input[type=password]');
        if (e.newState === 'open') input.focus(); else input.value = '';
      });
    });
  })();
</script>
<?php require __DIR__ . '/../includes/footer.php'; ?>
