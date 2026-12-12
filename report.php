<?php
require __DIR__ . '/includes/bootstrap.php';
require_learner();
$me = current_user();
$p = progress_summary($me['id']);
$myBadges = user_badges($me['id']);
$levelNames = level_names();
$history = q_all('SELECT game, level, score, created_at FROM scores WHERE user_id = ? ORDER BY id DESC LIMIT 15', [$me['id']]);
$sus = q_row('SELECT sus_score FROM sus_responses WHERE user_id = ? ORDER BY id DESC LIMIT 1', [$me['id']]);

$pageTitle = $p['all_played'] ? 'Final report' : 'My progress';
$activeNav = 'report';
$bodyClass = 'arcade arc-page page-report';   // the dashboard look (assets/css/arcade.css); printing stays plain
require __DIR__ . '/includes/header.php';
?>
<?= arcade_bg() ?>
<section class="report-head rise" style="--i:0">
  <div>
    <p class="eyebrow"><?= h($p['all_played'] ? t('Final report · all games played') : t('Progress report so far')) ?></p>
    <h1><?= h($me['full_name']) ?></h1>
    <p class="muted"><?= h(t('Printed')) ?> <?= h(date('F j, Y')) ?> · <?= (int) $p['levels_played'] ?> <?= h(t('of 9 levels played')) ?> · <?= (int) $p['levels_passed'] ?> <?= h(t('passed')) ?></p>
  </div>
  <button class="btn btn-ghost no-print" type="button" data-print><?= h(t('Print or save as PDF')) ?></button>
</section>

<?php if (!$p['pre']): ?>
  <div class="card"><p><?= t('Take the :link first, then play a level to see your progress here.', ['link' => '<a href="knowledge-check.php">' . h(t('knowledge check')) . '</a>']) ?></p></div>
<?php else: ?>

<section class="card overall rise" style="--i:1">
  <div class="overall-big">
    <span class="overall-label"><?= h(t('Overall improvement')) ?></span>
    <span class="overall-num"><?= h(gain_text($p['overall_gain'], $p['overall_baseline'])) ?></span>
  </div>
  <p class="formula"><?= h(t('Improvement = (current score − starting score) ÷ (100 − starting score). It shows how much of the room to grow you have covered.')) ?> <?= $p['overall_baseline'] !== null ? h(t('Starting score :start%, current score :current%.', ['start' => $p['overall_baseline'], 'current' => $p['overall_current']])) : '' ?></p>
</section>

<section class="report-games rise" style="--i:2">
  <?php foreach (games() as $g => $info): $gp = $p['games'][$g]; ?>
    <article class="card report-game" style="--game: <?= h($info['color']) ?>">
      <h2><?= $g ?>. <?= h($info['name']) ?></h2>
      <div class="bars" role="img" aria-label="<?= h(t('Starting score :start percent, current score :current percent', ['start' => (int) $gp['baseline'], 'current' => $gp['current'] === null ? t('Not played') : $gp['current']])) ?>">
        <div class="bar-row"><span><?= h(t('Start')) ?></span><div class="bar"><i style="width: <?= (int) $gp['baseline'] ?>%" class="bar-base"></i></div><b><?= (int) $gp['baseline'] ?>%</b></div>
        <div class="bar-row"><span><?= h(t('Now')) ?></span><div class="bar"><i style="width: <?= (float) ($gp['current'] ?? 0) ?>%" class="bar-now"></i></div><b><?= $gp['current'] === null ? '–' : h($gp['current']) . '%' ?></b></div>
      </div>
      <p class="gain-line"><?= h(t('Improvement:')) ?> <b><?= h(gain_text($gp['gain'], $gp['baseline'])) ?></b></p>
      <table class="mini">
        <thead><tr><th><?= h(t('Level')) ?></th><th><?= h(t('Best score')) ?></th></tr></thead>
        <tbody>
          <?php foreach ([1, 2, 3] as $lv): $b = $gp['best'][$lv] ?? null; ?>
            <tr>
              <td><?= h($levelNames[$lv]) ?> <span class="muted">· <?= h($info['levels'][$lv]) ?></span></td>
              <td><?= $b === null ? '<span class="muted">' . h(t('Not played')) . '</span>' : stars_html($b) . ' ' . $b . '%' ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </article>
  <?php endforeach; ?>
</section>

<section class="card">
  <h2><?= h(t('Knowledge check: before and after')) ?></h2>
  <?php if ($p['post']): $kg = normalized_gain((int) $p['post']['total_score'], (int) $p['pre']['total_score']); ?>
    <table class="table">
      <thead><tr><th></th><?php foreach (games() as $info): ?><th><?= h($info['name']) ?></th><?php endforeach; ?><th><?= h(t('Total')) ?></th></tr></thead>
      <tbody>
        <tr><th><?= h(t('First check (pre-test)')) ?></th><?php foreach ([1, 2, 3] as $g): ?><td><?= (int) $p['pre']['g' . $g . '_score'] ?>%</td><?php endforeach; ?><td><?= (int) $p['pre']['total_score'] ?>%</td></tr>
        <tr><th><?= h(t('Final check (post-test)')) ?></th><?php foreach ([1, 2, 3] as $g): ?><td><?= (int) $p['post']['g' . $g . '_score'] ?>%</td><?php endforeach; ?><td><?= (int) $p['post']['total_score'] ?>%</td></tr>
        <tr><th><?= h(t('Improvement')) ?></th><?php foreach ([1, 2, 3] as $g): ?><td><?= h(gain_text(normalized_gain((int) $p['post']['g' . $g . '_score'], (int) $p['pre']['g' . $g . '_score']), (int) $p['pre']['g' . $g . '_score'])) ?></td><?php endforeach; ?><td><b><?= h(gain_text($kg, (int) $p['pre']['total_score'])) ?></b></td></tr>
      </tbody>
    </table>
  <?php else: ?>
    <p><?= h(t('First check: :n%.', ['n' => (int) $p['pre']['total_score']])) ?>
      <?= $p['every_game_started'] ? '<a href="knowledge-check.php?kind=post">' . h(t('Take the final check')) . '</a> ' . h(t('to compare.')) : h(t('Play at least one level of every game, then take the final check to compare.')) ?></p>
  <?php endif; ?>
  <?php if ($sus): ?><p class="muted"><?= h(t('Your usability rating (SUS): :n out of 100.', ['n' => fmt_num($sus['sus_score'])])) ?></p><?php endif; ?>
</section>

<section class="card">
  <h2><?= h(t('Badges')) ?></h2>
  <ul class="badge-grid">
    <?php foreach (badges() as $key => $b): $earned = isset($myBadges[$key]); ?>
      <li class="badge<?= $earned ? '' : ' is-locked' ?>">
        <?= badge_svg($key, 56, $earned) ?>
        <b><?= h($b['name']) ?></b>
        <span><?= $earned ? h(t('Earned')) . ' ' . h(date('M j', strtotime($myBadges[$key]))) : h($b['desc']) ?></span>
      </li>
    <?php endforeach; ?>
  </ul>
</section>

<?php if ($history): ?>
<section class="card">
  <h2><?= h(t('Recent plays')) ?></h2>
  <table class="table">
    <thead><tr><th><?= h(t('When')) ?></th><th><?= h(t('Game')) ?></th><th><?= h(t('Level')) ?></th><th><?= h(t('Score')) ?></th></tr></thead>
    <tbody>
      <?php foreach ($history as $hrow): ?>
        <tr>
          <td><?= h(date('M j, g:i A', strtotime($hrow['created_at']))) ?></td>
          <td><?= h(games()[(int) $hrow['game']]['name']) ?></td>
          <td><?= h($levelNames[(int) $hrow['level']]) ?></td>
          <td><?= (int) $hrow['score'] ?>%</td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</section>
<?php endif; ?>
<?php endif; ?>
<?php require __DIR__ . '/includes/footer.php'; ?>
