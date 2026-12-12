<?php
/*
 * Study corner: a calm reference of every part, device and cable, so learners
 * can review the material before (or after) playing the games.
 */
require __DIR__ . '/includes/bootstrap.php';
require_learner();
$me = current_user();

$items = q_all("SELECT * FROM items WHERE status = 'active' ORDER BY ident_level, name");
$groups = [
    'peripheral' => ['Peripherals and common devices', 'Devices you plug in or use at the desk.'],
    'system_unit' => ['Parts inside the system unit', 'The components that make the computer work.'],
    'cable' => ['Cables and the ports they use', 'What each cable looks like and where it plugs in.'],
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

$pageTitle = 'Study corner';
$activeNav = 'study';
$bodyClass = 'page-study';
require __DIR__ . '/includes/header.php';
?>
<section class="admin-head">
  <div>
    <h1><?= h(t('Study corner')) ?></h1>
    <p class="lead"><?= h(t('Look things up here any time. Read a little before you play, or check an answer again after a level.')) ?></p>
  </div>
  <a class="btn" href="dashboard.php"><?= h(t('Back to my games')) ?></a>
</section>

<section class="card">
  <h2><?= h(t('Input, Output or Storage?')) ?></h2>
  <p class="muted"><?= h(t('Game 2 asks you to sort devices. Use these three rules.')) ?></p>
  <div class="rules">
    <div><b><?= h(t('Input')) ?></b><p class="muted"><?= h(t('Sends information INTO the computer. Example: keyboard, mouse, microphone.')) ?></p></div>
    <div><b><?= h(t('Output')) ?></b><p class="muted"><?= h(t('Shows or plays information FROM the computer. Example: monitor, speakers, printer.')) ?></p></div>
    <div><b><?= h(t('Storage')) ?></b><p class="muted"><?= h(t('Keeps files saved, even when the power is off. Example: SSD, hard disk, flash drive.')) ?></p></div>
  </div>
</section>

<?php foreach ($groups as $key => $heading): ?>
  <?php if (!$byCat[$key]) continue; ?>
  <h2><?= h(t($heading[0])) ?></h2>
  <p class="muted"><?= h(t($heading[1])) ?></p>
  <div class="study-grid">
    <?php foreach ($byCat[$key] as $it): ?>
      <article class="card gloss">
        <div class="learn">
          <div class="learn-pic"><?= study_pic($it) ?></div>
          <div>
            <b><?= h(tr_field($it, 'name')) ?></b>
            <p class="muted"><?= h(tr_field($it, 'description')) ?></p>
            <div class="gloss-tags">
              <?php if ($it['device_class'] !== 'none'): ?>
                <span class="tag"><?= h(class_names()[$it['device_class']]) ?></span>
              <?php endif; ?>
              <?php if ($it['port_name']): ?>
                <span class="tag"><?= h(t('Plugs into:')) ?> <?= h(tr_field($it, 'port_name')) ?></span>
              <?php endif; ?>
            </div>
          </div>
        </div>
      </article>
    <?php endforeach; ?>
  </div>
<?php endforeach; ?>

<script src="assets/js/icons.js"></script>
<script nonce="<?= csp_nonce() ?>">document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = BitsyIcons.svg(el.dataset.icon); });</script>
<?php require __DIR__ . '/includes/footer.php'; ?>
