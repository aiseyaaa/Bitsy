<?php
/*
 * Study corner: a calm reference of every part, device and cable, so learners
 * can review the material before (or after) playing the games.
 *
 * Every part is shown as a 3D model that turns when the mouse is over its card
 * (assets/js/items3d.js, the same models as Games 1 and 2). Clicking a card opens
 * the part in the middle of the screen (assets/js/study.js), where it can be
 * turned, zoomed and spun, then closed again. Without WebGL the flat pictures stay
 * and the viewer shows the big picture with the same notes.
 */
require __DIR__ . '/includes/bootstrap.php';
require_learner();
$me = current_user();

$items = q_all("SELECT * FROM items WHERE status = 'active' ORDER BY ident_level, name");
$groups = [
    'peripheral' => ['Peripherals and common devices', 'Devices you plug in or use at the desk.', 'gamepad'],
    'system_unit' => ['Parts inside the system unit', 'The components that make the computer work.', 'cpu'],
    'cable' => ['Cables and the ports they use', 'What each cable looks like and where it plugs in.', 'chip'],
];
$byCat = ['peripheral' => [], 'system_unit' => [], 'cable' => []];
foreach ($items as $it) {
    if (isset($byCat[$it['category']])) {
        $byCat[$it['category']][] = $it;
    }
}

/** Small picture for an item: the uploaded image, or a built-in drawing. */
function study_pic(array $it)
{
    if ($it['image_path']) {
        return '<img class="ico" src="' . h(url($it['image_path'])) . '" alt="">';
    }
    return '<span class="ico" data-icon="' . h($it['icon'] ?: 'chip') . '"></span>';
}

// What the viewer shows for each part, in the order of the cards (for Previous / Next).
$viewerItems = [];
foreach ($groups as $key => $g) {
    foreach ($byCat[$key] as $it) {
        $viewerItems[] = [
            'slug' => $it['slug'],
            'icon' => $it['icon'] ?: 'chip',
            'img' => $it['image_path'] ? url($it['image_path']) : '',
            'name' => tr_field($it, 'name'),
            'desc' => tr_field($it, 'description'),
            'group' => t($g[0]),
            'cls' => $it['device_class'] !== 'none' ? class_names()[$it['device_class']] : '',
            'clsKey' => $it['device_class'],
            'port' => $it['port_name'] ? tr_field($it, 'port_name') : '',
        ];
    }
}
$localThree = __DIR__ . '/assets/vendor/three.module.min.js';
$threeUrl = is_file($localThree) ? url('assets/vendor/three.module.min.js') : THREE_CDN;

$pageTitle = 'Study corner';
$activeNav = 'study';
$bodyClass = 'arcade arc-page page-study';
require __DIR__ . '/includes/header.php';
?>
<?= arcade_bg() ?>

<div data-item3d-root>
<section class="arc-head rise" style="--i:0">
  <div>
    <p class="arc-eyebrow"><?= ui_icon('cube', 16) ?> <?= h(t(':n parts in 3D', ['n' => count($viewerItems)])) ?></p>
    <h1><?= h(t('Study corner')) ?></h1>
    <p class="lead"><?= h(t('Look things up here any time. Read a little before you play, or check an answer again after a level.')) ?></p>
    <p class="arc-tip"><?= h(t('Click any part to see it up close in 3D. Turn it, zoom in and look at every side.')) ?></p>
  </div>
  <a class="btn" href="dashboard.php"><?= h(t('Back to my games')) ?></a>
</section>

<section class="card rules-card rise" style="--i:1">
  <h2><?= h(t('Input, Output or Storage?')) ?></h2>
  <p class="muted"><?= h(t('Game 2 asks you to sort devices. Use these three rules.')) ?></p>
  <div class="rules">
    <div class="rule rule-in"><b><?= h(t('Input')) ?></b><p class="muted"><?= h(t('Sends information INTO the computer. Example: keyboard, mouse, microphone.')) ?></p></div>
    <div class="rule rule-out"><b><?= h(t('Output')) ?></b><p class="muted"><?= h(t('Shows or plays information FROM the computer. Example: monitor, speakers, printer.')) ?></p></div>
    <div class="rule rule-store"><b><?= h(t('Storage')) ?></b><p class="muted"><?= h(t('Keeps files saved, even when the power is off. Example: SSD, hard disk, flash drive.')) ?></p></div>
  </div>
</section>

<?php $n = 0; foreach ($groups as $key => $heading): ?>
  <?php if (!$byCat[$key]) continue; ?>
  <section class="study-sec">
    <div class="study-sec-head">
      <span class="study-sec-ico"><?= ui_icon($heading[2], 22) ?></span>
      <div>
        <h2><?= h(t($heading[0])) ?></h2>
        <p class="muted"><?= h(t($heading[1])) ?></p>
      </div>
    </div>
    <div class="study-grid">
      <?php foreach ($byCat[$key] as $it): ?>
        <article class="card study-card" data-item3d-card data-index="<?= $n ?>">
          <div class="study-pic">
            <div class="learn-pic"<?php if (!$it['image_path']): ?> data-item3d="<?= h($it['slug']) ?>" data-item3d-icon="<?= h($it['icon'] ?: 'chip') ?>" data-3d-mode="card"<?php endif; ?>><?= study_pic($it) ?></div>
            <span class="study-3d" aria-hidden="true"><?= ui_icon('cube', 14) ?> <?= h(t('View in 3D')) ?></span>
          </div>
          <div class="study-txt">
            <h3><button type="button" class="study-open" aria-haspopup="dialog"><?= h(tr_field($it, 'name')) ?></button></h3>
            <p class="muted"><?= h(tr_field($it, 'description')) ?></p>
            <div class="gloss-tags">
              <?php if ($it['device_class'] !== 'none'): ?>
                <span class="tag tag-<?= h($it['device_class']) ?>"><?= h(class_names()[$it['device_class']]) ?></span>
              <?php endif; ?>
              <?php if ($it['port_name']): ?>
                <span class="tag"><?= h(t('Plugs into:')) ?> <?= h(tr_field($it, 'port_name')) ?></span>
              <?php endif; ?>
            </div>
          </div>
        </article>
      <?php $n++; endforeach; ?>
    </div>
  </section>
<?php endforeach; ?>

<?php /* The viewer: one part in the middle of the screen, to turn, zoom and spin. Filled in by assets/js/study.js. */ ?>
<dialog class="viewer" id="viewer" aria-labelledby="viewer-name">
  <div class="viewer-in">
    <button type="button" class="viewer-x" data-close aria-label="<?= h(t('Close')) ?>"><?= ui_icon('close', 22) ?></button>
    <div class="viewer-stage">
      <div class="viewer-host" id="viewer-host"></div>
      <div class="viewer-tools" role="toolbar" aria-label="<?= h(t('3D view controls')) ?>">
        <button type="button" data-zoom="0.8" aria-label="<?= h(t('Zoom in')) ?>" title="<?= h(t('Zoom in')) ?>"><?= ui_icon('zoom-in', 20) ?></button>
        <button type="button" data-zoom="1.25" aria-label="<?= h(t('Zoom out')) ?>" title="<?= h(t('Zoom out')) ?>"><?= ui_icon('zoom-out', 20) ?></button>
        <button type="button" data-spin aria-pressed="false" title="<?= h(t('Spin')) ?>"><?= ui_icon('spin', 20) ?><span><?= h(t('Spin')) ?></span></button>
        <button type="button" data-reset title="<?= h(t('Reset view')) ?>"><?= ui_icon('reset', 20) ?><span><?= h(t('Reset view')) ?></span></button>
      </div>
    </div>
    <div class="viewer-info">
      <p class="viewer-group" id="viewer-group"></p>
      <h2 id="viewer-name"></h2>
      <p class="viewer-desc" id="viewer-desc"></p>
      <div class="gloss-tags" id="viewer-tags"></div>
      <ul class="viewer-help">
        <li><b><?= h(t('Drag')) ?></b> <?= h(t('to turn it')) ?></li>
        <li><b><?= h(t('Scroll or pinch')) ?></b> <?= h(t('to zoom')) ?></li>
        <li><b><?= h(t('Double-click')) ?></b> <?= h(t('to start again')) ?></li>
      </ul>
      <div class="viewer-nav">
        <button type="button" class="btn btn-ghost-dark" data-step="-1"><?= ui_icon('prev', 18) ?> <?= h(t('Previous')) ?></button>
        <span class="viewer-pos" id="viewer-pos"></span>
        <button type="button" class="btn btn-ghost-dark" data-step="1"><?= h(t('Next')) ?> <?= ui_icon('next', 18) ?></button>
      </div>
      <button type="button" class="btn viewer-done" data-close><?= h(t('Close')) ?></button>
    </div>
  </div>
</dialog>
</div>

<script nonce="<?= csp_nonce() ?>">window.BITSY = <?= js_json(['i18n' => js_i18n(), 'study' => $viewerItems, 'plugsInto' => t('Plugs into:'), 'posText' => t(':n of :total')]) ?>;</script>
<script src="<?= h(asset_v('assets/js/icons.js')) ?>"></script>
<script src="<?= h(asset_v('assets/js/common.js')) ?>"></script>
<script src="<?= h(asset_v('assets/js/study.js')) ?>"></script>
<?php /* Turns the pictures into 3D models. If it cannot load, the flat pictures stay. */ ?>
<script type="importmap" nonce="<?= csp_nonce() ?>"><?= js_json(['imports' => ['three' => import_map_url($threeUrl)] + g3_module_map()]) ?></script>
<script type="module" src="<?= h(asset_v('assets/js/items3d.js')) ?>"></script>
<?php require __DIR__ . '/includes/footer.php'; ?>
