<?php
/*
 * Page header. Set $pageTitle (and optionally $bodyClass, $activeNav) before including.
 */
$pageTitle = $pageTitle ?? APP_NAME;
$bodyClass = $bodyClass ?? '';
$activeNav = $activeNav ?? '';
$me = current_user();
$nav = function ($key, $href, $label) use ($activeNav) {
    $cls = $key === $activeNav ? ' class="is-active" aria-current="page"' : '';
    return '<a href="' . h(url($href)) . '"' . $cls . '>' . h($label) . '</a>';
};
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h($pageTitle) ?> · <?= h(APP_NAME) ?></title>
<link rel="icon" href="<?= h(url('assets/img/favicon.svg')) ?>" type="image/svg+xml">
<link rel="stylesheet" href="<?= h(url('assets/css/style.css')) ?>">
</head>
<body class="<?= h($bodyClass) ?>">
<a class="skip" href="#main">Skip to content</a>
<header class="topbar">
  <div class="topbar-in">
    <a class="brand" href="<?= h(url($me ? ($me['role'] === 'admin' ? 'admin/index.php' : 'dashboard.php') : 'index.php')) ?>">
      <?= mascot_svg(38) ?><span>Bitsy</span>
    </a>
    <nav class="mainnav" aria-label="Main">
      <?php if (!$me): ?>
        <?= $nav('login', 'login.php', 'Log in') ?>
        <a class="btn btn-sm" href="<?= h(url('register.php')) ?>">Sign up free</a>
      <?php elseif ($me['role'] === 'admin'): ?>
        <?= $nav('admin', 'admin/index.php', 'Statistics') ?>
        <?= $nav('items', 'admin/items.php', 'Parts & devices') ?>
        <?= $nav('scenarios', 'admin/scenarios.php', 'Scenarios') ?>
        <?= $nav('account', 'admin/account.php', 'Account') ?>
        <a href="<?= h(url('logout.php')) ?>">Log out</a>
      <?php else: ?>
        <?= $nav('dashboard', 'dashboard.php', 'My games') ?>
        <?= $nav('report', 'report.php', 'My progress') ?>
        <a href="<?= h(url('logout.php')) ?>">Log out</a>
      <?php endif; ?>
    </nav>
  </div>
</header>
<main id="main" class="wrap">
<?php foreach (flash() as $f): ?>
  <div class="flash flash-<?= h($f['type']) ?>" role="status"><?= h($f['msg']) ?></div>
<?php endforeach; ?>
