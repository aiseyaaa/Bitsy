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

$pageTitle = 'People';
$activeNav = 'people';
$bodyClass = 'page-admin';
require __DIR__ . '/../includes/header.php';
?>
<section class="admin-head">
  <div>
    <p class="eyebrow">Content manager</p>
    <h1>People</h1>
    <p class="muted">Content managers can run the app; learners play the games. Names are shown here for account management only.</p>
  </div>
</section>

<div class="admin-grid">
  <section class="card">
    <h2>Content managers</h2>
    <p class="muted small">People who can sign in to this admin panel.</p>
    <table class="table">
      <thead><tr><th>Name</th><th>Username</th><th>Added</th><th></th></tr></thead>
      <tbody>
      <?php foreach ($admins as $a): ?>
        <tr>
          <td><b><?= h($a['full_name']) ?></b><?= (int) $a['id'] === (int) $me['id'] ? ' <span class="tag">you</span>' : '' ?></td>
          <td><?= h($a['username']) ?></td>
          <td class="muted small"><?= h(substr($a['created_at'], 0, 10)) ?></td>
          <td class="actions">
            <?php if (password_verify('admin123', $a['password_hash'])): ?><span class="tag tag-archived">default password</span><?php endif; ?>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>

    <h3>Add a content manager</h3>
    <form method="post" class="form-narrow">
      <?= csrf_field() ?>
      <input type="hidden" name="action" value="add_admin">
      <label class="field"><span>Name</span><input name="full_name" maxlength="100" required></label>
      <label class="field"><span>Username</span><input name="username" maxlength="30" autocapitalize="none" required></label>
      <label class="field"><span>Password</span><input type="password" name="password" minlength="8" autocomplete="new-password" required></label>
      <button class="btn" type="submit">Add content manager</button>
    </form>
  </section>

  <section class="card table-wrap">
    <h2>Learners</h2>
    <p class="muted small">Reset a password when a learner forgets theirs, or delete an account (and all its answers) if a participant withdraws.</p>
    <?php if (!$learners): ?>
      <p class="muted">No learners have signed up yet.</p>
    <?php else: ?>
      <table class="table">
        <thead><tr><th>Name</th><th>Username</th><th>Joined</th><th class="num">Plays</th><th>Reset password</th><th></th></tr></thead>
        <tbody>
        <?php foreach ($learners as $l): ?>
          <tr>
            <td><b><?= h($l['full_name']) ?></b></td>
            <td><?= h($l['username']) ?></td>
            <td class="muted small"><?= h(substr($l['created_at'], 0, 10)) ?></td>
            <td class="num"><?= (int) $l['plays'] ?></td>
            <td>
              <form method="post" class="inline">
                <?= csrf_field() ?>
                <input type="hidden" name="action" value="reset_password">
                <input type="hidden" name="uid" value="<?= (int) $l['id'] ?>">
                <input type="password" name="new_password" minlength="8" placeholder="New password" required style="width:11rem">
                <button class="btn btn-sm btn-ghost">Set</button>
              </form>
            </td>
            <td class="actions">
              <form method="post" class="inline" onsubmit="return confirm('Delete this learner and all of their answers? This cannot be undone.');">
                <?= csrf_field() ?>
                <input type="hidden" name="action" value="delete_learner">
                <input type="hidden" name="uid" value="<?= (int) $l['id'] ?>">
                <button class="btn btn-sm btn-ghost">Delete</button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    <?php endif; ?>
  </section>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
