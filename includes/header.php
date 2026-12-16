<?php
/*
 * Page header. Set $pageTitle (and optionally $bodyClass, $activeNav) before including.
 */
$pageTitle = $pageTitle ?? APP_NAME;
$bodyClass = $bodyClass ?? '';
// Every admin page has the learner side's dark "arcade" look (assets/css/arcade.css).
if (preg_match('/\bpage-admin\b/', $bodyClass) && !preg_match('/\barcade\b/', $bodyClass)) {
    $bodyClass .= ' arcade arc-page';
}
// Pages with that look get its background: glowing colours, part doodles and a grid floor.
$arcadeBg = (bool) preg_match('/\barcade\b/', $bodyClass);
$activeNav = $activeNav ?? '';
$me = current_user();
$nav = function ($key, $href, $label, $icon = '') use ($activeNav) {
    $label = t($label);
    $cls = $key === $activeNav ? ' class="is-active" aria-current="page"' : '';
    return '<a href="' . h(url($href)) . '"' . $cls . ' title="' . h($label) . '">'
        . ($icon !== '' ? ui_icon($icon, 20) : '') . '<span class="nl">' . h($label) . '</span></a>';
};
// The content manager's menu is a side panel on the left, opened with the menu button (three lines):
// includes/admin-menu.php, with the account pop-ups.
$sideMenu = $me && $me['role'] === 'admin';
?><!doctype html>
<html lang="<?= h(current_lang()) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h(t($pageTitle)) ?> · <?= h(APP_NAME) ?></title>
<link rel="icon" href="<?= h(asset_v('assets/img/favicon-32.png')) ?>" sizes="32x32" type="image/png">
<link rel="icon" href="<?= h(asset_v('assets/img/bitsy-icon-192.png')) ?>" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="<?= h(asset_v('assets/img/apple-touch-icon.png')) ?>">
<link rel="stylesheet" href="<?= h(asset_v('assets/css/style.css')) ?>">
<link rel="stylesheet" href="<?= h(asset_v('assets/css/arcade.css')) ?>">
<script src="<?= h(asset_v('assets/js/arcade.js')) ?>" defer></script>
</head>
<body class="<?= h($bodyClass) ?>">
<a class="skip" href="#main"><?= h(t('Skip to content')) ?></a>
<?php /* a game level's loading screen (game_loader_html()), when the page sets one: outside <main> so it covers the whole page */ ?>
<?= $gameLoader ?? '' ?>
<header class="topbar">
  <div class="topbar-in">
    <?php if ($sideMenu): ?>
      <button class="menu-btn" type="button" popovertarget="sidenav" aria-controls="sidenav" aria-label="<?= h(t('Menu')) ?>" title="<?= h(t('Menu')) ?>"><?= ui_icon('menu', 24) ?></button>
    <?php endif; ?>
    <a class="brand" href="<?= h(url($me ? ($me['role'] === 'admin' ? 'admin/index.php' : 'dashboard.php') : 'index.php')) ?>">
      <img class="brand-logo" src="<?= h(asset_v('assets/img/bitsy-icon-192.png')) ?>" width="40" height="40" alt=""><span>Bitsy</span>
      <?php if ($me && $me['role'] === 'admin'): ?><span class="brand-role"><?= h(t('Admin')) ?></span><?php endif; ?>
    </a>
    <nav class="mainnav" aria-label="<?= h(t('Main')) ?>">
      <?php if (!$me): ?>
        <?= $nav('login', 'login.php', 'Log in', 'login') ?>
        <a class="btn btn-sm" href="<?= h(url('register.php')) ?>"><?= h(t('Sign up free')) ?></a>
      <?php elseif ($sideMenu): ?>
        <?php /* the menu is in the side panel below */ ?>
      <?php else: ?>
        <?= $nav('dashboard', 'dashboard.php', 'My games', 'gamepad') ?>
        <?= $nav('study', 'study.php', 'Study', 'clipboard') ?>
        <?= $nav('report', 'report.php', 'My progress', 'chart') ?>
        <?= $nav('survey', 'survey.php', 'Rate Bitsy', 'check') ?>
        <a class="nav-out" href="<?= h(url('logout.php')) ?>" data-confirm="<?= h(t('Log out? You can log back in anytime.')) ?>" title="<?= h(t('Log out')) ?>"><?= ui_icon('logout', 20) ?><span class="nl"><?= h(t('Log out')) ?></span></a>
      <?php endif; ?>
      <form class="lang-switch" method="post" action="<?= h(url('language.php')) ?>">
        <?= csrf_field() ?>
        <input type="hidden" name="next" value="<?= h($_SERVER['REQUEST_URI'] ?? '') ?>">
        <select name="lang" data-autosubmit aria-label="<?= h(t('Language')) ?>">
          <?php foreach (supported_langs() as $code => $name): ?>
            <option value="<?= h($code) ?>"<?= current_lang() === $code ? ' selected' : '' ?>><?= h($name) ?></option>
          <?php endforeach; ?>
        </select>
        <noscript><button class="btn btn-sm" type="submit"><?= h(t('Language')) ?></button></noscript>
      </form>
    </nav>
  </div>
</header>
<?php if ($sideMenu) { require __DIR__ . '/admin-menu.php'; } ?>
<main id="main" class="wrap">
<?= $arcadeBg ? arcade_bg() : '' ?>
<?php foreach (flash() as $f): ?>
  <div class="flash flash-<?= h($f['type']) ?>" role="status"><?= h(t($f['msg'])) ?></div>
<?php endforeach; ?>
