<?php
/*
 * The content manager's side panel and account pop-ups. Included by
 * includes/header.php for admins ($me and $activeNav are set there).
 *
 * The panel is a popover: the menu button in the top bar opens it, and the X, Esc
 * or a click outside closes it, without a script. The profile at the bottom opens
 * the account options (the gear); each option opens a pop-up window
 * (assets/js/admin-menu.js) that sends its form to admin/account.php and closes
 * by itself when it is done. Without JavaScript the options are links to that page.
 */
require_once __DIR__ . '/account-forms.php';

$side = function ($key, $href, $label, $icon) use ($activeNav) {
    $cls = $key === $activeNav ? ' class="is-active" aria-current="page"' : '';
    return '<a href="' . h(url($href)) . '"' . $cls . '><span class="sidenav-ico">' . ui_icon($icon, 20) . '</span>' . h(t($label)) . '</a>';
};
$acctUrl = url('admin/account.php');
$here = (string) ($_SERVER['REQUEST_URI'] ?? '');
$fail = t('Something went wrong. Refresh the page and try again.');
?>
<nav class="sidenav" id="sidenav" popover aria-label="<?= h(t('Main')) ?>">
  <div class="sidenav-head">
    <a class="brand" href="<?= h(url('admin/index.php')) ?>">
      <img class="brand-logo" src="<?= h(asset_v('assets/img/bitsy-icon-192.png')) ?>" width="40" height="40" alt=""><span>Bitsy</span>
      <span class="brand-role"><?= h(t('Admin')) ?></span>
    </a>
    <button class="sidenav-x" type="button" popovertarget="sidenav" popovertargetaction="hide" aria-label="<?= h(t('Close menu')) ?>" title="<?= h(t('Close menu')) ?>"><?= ui_icon('close', 22) ?></button>
  </div>
  <div class="sidenav-body">
    <p class="sidenav-label"><?= h(t('Content')) ?></p>
    <?= $side('admin', 'admin/index.php', 'Statistics', 'chart') ?>
    <?= $side('items', 'admin/items.php', 'Parts & devices', 'cpu') ?>
    <?= $side('scenarios', 'admin/scenarios.php', 'Scenarios', 'wrench') ?>
    <p class="sidenav-label"><?= h(t('Learners and data')) ?></p>
    <?= $side('data', 'admin/export.php', 'Data', 'clipboard') ?>
    <?= $side('people', 'admin/people.php', 'People', 'user') ?>
    <p class="sidenav-label"><?= h(t('System')) ?></p>
    <?= $side('database', 'admin/migrate.php', 'Database', 'dash') ?>
    <?= $side('audit', 'admin/audit.php', 'Audit log', 'eye') ?>
  </div>
  <div class="sidenav-foot">
    <details class="acct"<?= $activeNav === 'account' ? ' open' : '' ?>>
      <summary class="sidenav-me" title="<?= h(t('Account settings')) ?>">
        <?= avatar_html($me['full_name'], $me['username'], 'avatar sidenav-avatar') ?>
        <span class="sidenav-me-txt"><b data-my-name><?= h($me['full_name']) ?></b><small>@<?= h($me['username']) ?> · <?= h(t('Content manager')) ?></small></span>
        <span class="sidenav-gear" aria-hidden="true"><?= ui_icon('gear', 20) ?></span>
        <span class="sr-only"><?= h(t('Account settings')) ?></span>
      </summary>
      <div class="acct-menu">
        <a href="<?= h($acctUrl) ?>#password" data-dialog="acct-pw-dlg"><span class="sidenav-ico"><?= ui_icon('key', 20) ?></span><?= h(t('Change password')) ?></a>
        <a href="<?= h($acctUrl) ?>#name" data-dialog="acct-name-dlg"><span class="sidenav-ico"><?= ui_icon('user', 20) ?></span><?= h(t('Edit your name')) ?></a>
      </div>
    </details>
    <a class="nav-out" href="<?= h(url('logout.php')) ?>" data-confirm="<?= h(t('Log out? You can log back in anytime.')) ?>"><span class="sidenav-ico"><?= ui_icon('logout', 20) ?></span><?= h(t('Log out')) ?></a>
  </div>
</nav>

<dialog class="acct-dlg" id="acct-pw-dlg" aria-labelledby="acct-pw-dlg-title">
  <form method="post" action="<?= h($acctUrl) ?>" data-account-form data-fail="<?= h($fail) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="password">
    <input type="hidden" name="next" value="<?= h($here) ?>">
    <div class="acct-dlg-head">
      <span class="h-ico"><?= ui_icon('key', 20) ?></span>
      <div>
        <h2 id="acct-pw-dlg-title"><?= h(t('Change password')) ?></h2>
        <p class="muted small"><?= h(t('You stay logged in after you change it.')) ?></p>
      </div>
      <button class="acct-x" type="button" data-close aria-label="<?= h(t('Close')) ?>" title="<?= h(t('Close')) ?>"><?= ui_icon('close', 20) ?></button>
    </div>
    <?= account_password_fields('dlg-pw') ?>
    <p class="err acct-fail" data-err="form" role="alert" hidden></p>
    <div class="acct-actions">
      <button class="btn" type="submit"><?= h(t('Change password')) ?></button>
      <button class="btn btn-ghost" type="button" data-close><?= h(t('Cancel')) ?></button>
    </div>
  </form>
</dialog>

<dialog class="acct-dlg" id="acct-name-dlg" aria-labelledby="acct-name-dlg-title">
  <form method="post" action="<?= h($acctUrl) ?>" data-account-form data-fail="<?= h($fail) ?>">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="name">
    <input type="hidden" name="next" value="<?= h($here) ?>">
    <div class="acct-dlg-head">
      <span class="h-ico"><?= ui_icon('user', 20) ?></span>
      <div>
        <h2 id="acct-name-dlg-title"><?= h(t('Edit your name')) ?></h2>
        <p class="muted small"><?= h(t('It shows in the side panel and on the People page.')) ?></p>
      </div>
      <button class="acct-x" type="button" data-close aria-label="<?= h(t('Close')) ?>" title="<?= h(t('Close')) ?>"><?= ui_icon('close', 20) ?></button>
    </div>
    <?= account_name_field('dlg', $me['full_name']) ?>
    <p class="err acct-fail" data-err="form" role="alert" hidden></p>
    <div class="acct-actions">
      <button class="btn" type="submit"><?= h(t('Save name')) ?></button>
      <button class="btn btn-ghost" type="button" data-close><?= h(t('Cancel')) ?></button>
    </div>
  </form>
</dialog>
<script src="<?= h(asset_v('assets/js/admin-menu.js')) ?>" defer></script>
