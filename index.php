<?php
require __DIR__ . '/includes/bootstrap.php';

if ($u = current_user()) {
    redirect($u['role'] === 'admin' ? 'admin/index.php' : 'dashboard.php');
}

$pageTitle = 'Learn computer hardware by playing';
$bodyClass = 'page-home';
require __DIR__ . '/includes/header.php';
?>
<section class="hero">
  <div class="hero-in">
    <div class="hero-text">
      <p class="eyebrow"><?= h(t('Free · Plays in your browser')) ?></p>
      <h1><?= h(t('Learn the parts of a computer by')) ?> <span class="hl"><?= h(t('playing')) ?></span>.</h1>
      <p class="lead"><?= h(t('Name the parts, sort the devices, then build and fix a 3D computer without any risk of breaking a real one.')) ?></p>
      <div class="hero-cta">
        <a class="btn btn-lg" href="register.php"><?= h(t('Start learning')) ?></a>
        <a class="btn btn-lg btn-ondark" href="login.php"><?= h(t('I have an account')) ?></a>
      </div>
      <ul class="hero-facts" aria-label="<?= h(t('At a glance')) ?>">
        <li><b><?= count(games()) ?></b><span><?= h(t('games')) ?></span></li>
        <li><b><?= count(games()) * 3 ?></b><span><?= h(t('levels')) ?></span></li>
        <li><b><?= count(badges()) ?></b><span><?= h(t('badges to earn')) ?></span></li>
      </ul>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="orb"></div>
      <?= mascot_svg(240) ?>
      <?php /* peripheral devices floating round the robot */ ?>
      <?php foreach ([['monitor', 'Monitor'], ['headphones', 'Headphones'], ['keyboard', 'Keyboard'], ['mouse', 'Mouse']] as $i => [$icon, $name]): ?>
        <span class="chip dev-chip chip-<?= $i + 1 ?>"><span class="dev-tile"><?= device_icon_svg($icon, 52) ?></span><b><?= h(t($name)) ?></b></span>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<div class="inner">
  <section class="sec" aria-label="<?= h(t('The games')) ?>">
    <h2 class="sec-title"><?= h(t('Three games. One skill ladder.')) ?></h2>
    <p class="sec-sub"><?= h(t('Each game has Easy, Medium and Hard levels. Pass a level to open the next.')) ?></p>
    <div class="steps-row">
      <?php foreach (games() as $g => $info): ?>
        <article class="step-card" style="--game: <?= h($info['color']) ?>">
          <div class="step-num"><?= $g ?></div>
          <h2><?= h($info['name']) ?></h2>
          <p class="step-tag"><?= h($info['tagline']) ?></p>
          <p><?= h($info['desc']) ?></p>
        </article>
      <?php endforeach; ?>
    </div>
  </section>

  <section class="sec" aria-label="<?= h(t('How it works')) ?>">
    <h2 class="sec-title"><?= h(t('How it works')) ?></h2>
    <p class="sec-sub"><?= h(t('Four quick steps, and you see your progress after every level.')) ?></p>
    <ol class="flow">
      <li><b><?= h(t('Sign up')) ?></b><span><?= h(t('Just a name, username and password.')) ?></span></li>
      <li><b><?= h(t('Quick check')) ?></b><span><?= h(t('12 questions find the right level to start.')) ?></span></li>
      <li><b><?= h(t('Play')) ?></b><span><?= h(t('Clear Easy, Medium and Hard levels.')) ?></span></li>
      <li><b><?= h(t('Level up')) ?></b><span><?= h(t('Earn badges and watch your score grow.')) ?></span></li>
    </ol>
  </section>

  <section class="cta-band">
    <div>
      <h2><?= h(t('Ready to open up a computer?')) ?></h2>
      <p><?= h(t('It takes less than a minute to start.')) ?></p>
    </div>
    <a class="btn btn-lg" href="register.php"><?= h(t('Create free account')) ?></a>
  </section>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
