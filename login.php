<?php
require __DIR__ . '/includes/bootstrap.php';

if ($u = current_user()) {
    redirect($u['role'] === 'admin' ? 'admin/index.php' : 'dashboard.php');
}

$error = '';
$username = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $username = strtolower(trim($_POST['username'] ?? ''));
    $pass = (string) ($_POST['password'] ?? '');
    $wait = login_lock_seconds($username);
    if ($wait > 0) {
        $error = t('Too many failed attempts. Please try again in :min minute(s).', ['min' => (int) ceil($wait / 60)]);
    } else {
        $user = q_row('SELECT * FROM users WHERE username = ?', [$username]);
        if ($user && password_verify($pass, $user['password_hash'])) {
            login_clear_failures($username);
            login_user($user);
            if ($user['role'] === 'admin') {
                redirect('admin/index.php');
            }
            redirect(knowledge_check($user['id'], 'pre') ? 'dashboard.php' : 'knowledge-check.php');
        }
        login_record_failure($username);
        $error = t('Wrong username or password. Please try again.');
    }
}

$pageTitle = 'Log in';
$bodyClass = 'page-auth';
require __DIR__ . '/includes/header.php';
?>
<div class="auth-card card">
  <div class="auth-head"><?= mascot_svg(64) ?><h1><?= h(t('Welcome back')) ?></h1></div>
  <?php if ($error): ?><div class="flash flash-error" role="alert"><?= h($error) ?></div><?php endif; ?>
  <form method="post">
    <?= csrf_field() ?>
    <label class="field">
      <span><?= h(t('Username')) ?></span>
      <input name="username" value="<?= h($username) ?>" autocomplete="username" autocapitalize="none" required autofocus>
    </label>
    <label class="field">
      <span><?= h(t('Password')) ?></span>
      <input type="password" name="password" autocomplete="current-password" required>
    </label>
    <button class="btn btn-lg btn-block" type="submit"><?= h(t('Log in')) ?></button>
  </form>
  <p class="auth-alt"><?= h(t('New to Bitsy?')) ?> <a href="register.php"><?= h(t('Make a free account')) ?></a></p>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
