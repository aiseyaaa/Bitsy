<?php
/*
 * Admin: the content manager's own account - change the password or the name.
 *
 * Normally these are pop-up windows that open from the gear on the profile in the
 * side panel (includes/admin-menu.php, assets/js/admin-menu.js). They send their
 * form here and get a short JSON answer back, then close by themselves.
 * This page is what an admin sees while the default password is still set
 * (require_admin() sends them here), and when JavaScript is off.
 */
define('ROOT', '../');
require __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/account-forms.php';
require_admin();
$me = current_user();
$errors = [];
$form = '';
$wantsJson = stripos((string) ($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false;

// Where a plain (no pop-up) form goes back to: a local admin page only, never this one.
$safeNext = function ($next) {
    $next = (string) $next;
    return $next !== '' && $next[0] === '/' && !in_array(substr($next, 1, 1), ['/', '\\'], true)
        && strpbrk($next, "\r\n") === false && strpos($next, '/admin/') !== false
        && strpos($next, 'account.php') === false ? $next : '';
};

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $form = ($_POST['action'] ?? '') === 'name' ? 'name' : 'password';
    $done = '';
    $name = '';
    if ($form === 'name') {
        $name = trim((string) ($_POST['full_name'] ?? ''));
        if ($name === '' || mb_strlen($name) > 100) {
            $errors['full_name'] = 'Please type a name (up to 100 letters).';
        } else {
            q('UPDATE users SET full_name = ? WHERE id = ?', [$name, $me['id']]);
            audit_log('admin.name_change', 'Changed own name');
            $done = 'Your name was changed.';
        }
    } else {
        $cur = (string) ($_POST['current'] ?? '');
        $new = (string) ($_POST['new'] ?? '');
        $new2 = (string) ($_POST['new2'] ?? '');
        $hash = q_val('SELECT password_hash FROM users WHERE id = ?', [$me['id']]);
        if (!password_verify($cur, (string) $hash)) $errors['current'] = 'That is not your current password.';
        $passProblem = password_problem($new, $me['username'], $me['full_name']);
        if ($passProblem !== null) $errors['new'] = $passProblem;
        elseif ($new !== $new2) $errors['new2'] = 'The two new passwords are not the same.';
        if (!$errors) {
            q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $me['id']]);
            session_regenerate_id(true);
            audit_log('admin.password_change', 'Changed own password');
            $done = 'Password changed.';
        }
    }

    // a pop-up window: answer with JSON, it shows the errors or closes itself
    if ($wantsJson) {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        if ($errors) {
            echo json_encode(['ok' => false, 'errors' => array_map('t', $errors)], JSON_UNESCAPED_UNICODE);
        } else {
            $out = ['ok' => true, 'message' => t($done)];
            if ($form === 'name') {
                $out['name'] = $name;
                $out['initials'] = name_initials($name, $me['username']);
            }
            echo json_encode($out, JSON_UNESCAPED_UNICODE);
        }
        exit;
    }
    // the plain form: back to the page it was sent from (only ever a local path)
    if (!$errors) {
        flash($done);
        $next = $safeNext($_POST['next'] ?? '');
        if ($next !== '') {
            header('Location: ' . $next);
            exit;
        }
        redirect('admin/index.php');
    }
}

$me = current_user();
$usingDefault = using_default_admin_password();
// require_admin() sent a note with the redirect; the box below says the same, so show it once
if ($usingDefault && !empty($_SESSION['flash'])) {
    $_SESSION['flash'] = array_values(array_filter($_SESSION['flash'], function ($f) {
        return ($f['msg'] ?? '') !== 'For security, please change the default password before continuing.';
    }));
}
// the page this admin came from (the forms go back there once they are done)
$back = $safeNext($_POST['next'] ?? '');
if ($back === '' && !empty($_SERVER['HTTP_REFERER'])) {
    $ref = parse_url((string) $_SERVER['HTTP_REFERER']);
    $host = parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (is_array($ref) && isset($ref['path']) && ($ref['host'] ?? '') === $host) {
        $back = $safeNext($ref['path'] . (isset($ref['query']) ? '?' . $ref['query'] : ''));
    }
}
$self = url('admin/account.php');
$pageTitle = 'Account';
$activeNav = 'account';
$bodyClass = 'page-admin page-account';
require __DIR__ . '/../includes/header.php';
?>
<section class="admin-head">
  <div>
    <p class="eyebrow">Content manager</p>
    <h1>Your account</h1>
    <p class="muted">Change your password or the name shown in the side panel. You can also do this from the gear on your profile at the bottom of the side panel.</p>
  </div>
</section>
<?php if ($usingDefault): ?>
  <div class="flash flash-info" data-default-warning>You are still using the default password. Please change it before you continue.</div>
<?php endif; ?>
<div class="acct-grid">
  <form method="post" class="card acct-card" id="password" action="<?= h($self) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="password">
    <input type="hidden" name="next" value="<?= h($back) ?>">
    <div class="acct-dlg-head">
      <span class="h-ico"><?= ui_icon('key', 20) ?></span>
      <div><h2><?= h(t('Change password')) ?></h2><p class="muted small"><?= h(t('You stay logged in after you change it.')) ?></p></div>
    </div>
    <?= account_password_fields('pg-pw', $form === 'password' ? $errors : []) ?>
    <button class="btn" type="submit"><?= h(t('Change password')) ?></button>
  </form>
  <form method="post" class="card acct-card" id="name" action="<?= h($self) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="name">
    <input type="hidden" name="next" value="<?= h($back) ?>">
    <div class="acct-dlg-head">
      <span class="h-ico"><?= ui_icon('user', 20) ?></span>
      <div><h2><?= h(t('Edit your name')) ?></h2><p class="muted small"><?= h(t('It shows in the side panel and on the People page.')) ?></p></div>
    </div>
    <div class="acct-me">
      <?= avatar_html($me['full_name'], $me['username']) ?>
      <span><b><?= h($me['full_name']) ?></b><small>@<?= h($me['username']) ?> · <?= h(t('Content manager')) ?></small></span>
    </div>
    <?= account_name_field('pg', $form === 'name' ? (string) ($_POST['full_name'] ?? '') : $me['full_name'], $form === 'name' ? $errors : []) ?>
    <button class="btn" type="submit"><?= h(t('Save name')) ?></button>
  </form>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
