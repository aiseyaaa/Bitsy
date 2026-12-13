<?php
require __DIR__ . '/includes/bootstrap.php';
require_learner();
$me = current_user();
$p = progress_summary($me['id']);
$myBadges = user_badges($me['id']);
$sus = q_row('SELECT sus_score FROM sus_responses WHERE user_id = ? ORDER BY id DESC LIMIT 1', [$me['id']]);
$levelNames = level_names();

// Which games are open (1 -> 2 -> 3). A game opens when the one before it is finished.
$bestAll = [];
foreach ([1, 2, 3] as $g) {
    $bestAll[$g] = $p['games'][$g]['best'];
}
$gateOpen = games_open_state((bool) $p['pre'], $bestAll);

// Suggest what to do next.
$next = null;
if (!$p['pre']) {
    $tip = t('First, take the quick knowledge check so I know where you should start.');
} else {
    foreach (games() as $g => $info) {
        if (empty($gateOpen[$g])) {
            continue;
        }
        foreach ([1, 2, 3] as $lv) {
            $played = isset($p['games'][$g]['best'][$lv]);
            if (in_array($lv, $p['games'][$g]['unlocked'], true) && !$played) {
                $next = [$g, $lv];
                break 2;
            }
        }
    }
    if ($next) {
        $tip = t('Up next: :game, :level. You can do it!', ['game' => games()[$next[0]]['name'], 'level' => $levelNames[$next[1]]]);
    } elseif ($p['all_played']) {
        $tip = t('You played every level! Take the final check to see how much you learned.');
    } else {
        $tip = t('Pass every level (:mark% or more) to finish a game and open the next one.', ['mark' => PASS_MARK]);
    }
}

$pageTitle = 'My games';
$activeNav = 'dashboard';
$bodyClass = 'arcade';
$gameLoader = game_loader_html();   // hidden until a level is clicked (assets/js/loader.js)

// ---- Player stats (all derived from the existing progress data) ----
$gameIcons = [1 => 'eye', 2 => 'grid', 3 => 'wrench'];
$xp = 0;
$levelsPlayed = 0;
$levelsCleared = 0;
foreach (games() as $g => $info) {
    foreach ($p['games'][$g]['best'] as $score) {
        $levelsPlayed++;
        $xp += (int) $score;
        if ((int) $score >= PASS_MARK) {
            $levelsCleared++;
        }
    }
}
$levelsTotal = count(games()) * 3;
$xpMax = $levelsTotal * 100;
$ranks = [0 => t('Rookie'), 150 => t('Tinkerer'), 350 => t('Technician'), 600 => t('Engineer'), 800 => t('Hardware Hero')];
$rankNo = 1;
$rankName = 'Rookie';
$nextAt = null;
$nextName = null;
$i = 0;
foreach ($ranks as $need => $name) {
    $i++;
    if ($xp >= $need) {
        $rankNo = $i;
        $rankName = $name;
        $floor = $need;
    } elseif ($nextAt === null) {
        $nextAt = $need;
        $nextName = $name;
    }
}
$rankPct = $nextAt === null ? 100 : (int) round(($xp - $floor) / ($nextAt - $floor) * 100);

// Main call-to-action: the next mission.
if (!$p['pre']) {
    $cta = ['href' => 'knowledge-check.php', 'title' => t('Knowledge check'), 'sub' => t('12 questions · about 5 min'), 'icon' => 'clipboard'];
} elseif ($next) {
    $cta = ['href' => 'play.php?game=' . $next[0] . '&level=' . $next[1], 'title' => games()[$next[0]]['name'], 'sub' => $levelNames[$next[1]] . ' · ' . games()[$next[0]]['levels'][$next[1]], 'icon' => $gameIcons[$next[0]]];
} elseif ($p['all_played'] && !$p['post']) {
    $cta = ['href' => 'knowledge-check.php?kind=post', 'title' => t('Final check'), 'sub' => t('See how much you learned'), 'icon' => 'clipboard'];
} else {
    $cta = null;
}

require __DIR__ . '/includes/header.php';
?>

<div class="arena">

<aside class="me-panel rise" style="--i:0" aria-label="Player">
  <div class="avatar" style="--p: <?= (int) $rankPct ?>%">
    <div class="avatar-in"><?= mascot_svg(78) ?></div>
    <span class="lv-chip">LV <?= (int) $rankNo ?></span>
  </div>
  <p class="hud-rank"><?= ui_icon('bolt', 15) ?> <?= h($rankName) ?></p>
  <h1><?= h(first_name($me['full_name'])) ?></h1>
  <div class="xp" title="<?= (int) $xp ?> of <?= (int) $xpMax ?> XP">
    <div class="xp-bar"><i style="--p: <?= (int) $rankPct ?>%"></i></div>
    <p class="xp-meta"><span class="xp-val"><b data-count="<?= (int) $xp ?>"><?= (int) $xp ?></b> XP</span>
      <span class="xp-next"><?= $nextAt === null ? h(t('Top rank reached!')) : h(t(':n XP to :name', ['n' => (int) ($nextAt - $xp), 'name' => $nextName])) ?></span></p>
  </div>
</aside>

<section class="deck rise" style="--i: 2" aria-label="<?= h(t('Games')) ?>">
  <div class="deck-head">
    <h2><?= h(t('Your games')) ?></h2>
    <p><?= h(t('Finish a game (pass all 3 levels with :mark% or more) to unlock the next card.', ['mark' => PASS_MARK])) ?></p>
  </div>
  <?php
  $lastGame = count(games());
  $activeGame = null;
  foreach (games() as $g => $info) {
      if (!empty($gateOpen[$g]) && !game_finished($bestAll[$g])) {
          $activeGame = $g;
          break;
      }
  }
  if ($activeGame === null) {
      $activeGame = !empty($gateOpen[1]) ? $lastGame : 1;
  }
  ?>
  <div class="deck-stage" data-active="<?= (int) $activeGame ?>">
  <?php foreach (games() as $g => $info):
      $gp = $p['games'][$g];
      $isOpen = !empty($gateOpen[$g]);
      $finished = $isOpen && game_finished($bestAll[$g]);
      $passed = 0;
      foreach ([1, 2, 3] as $lv) {
          if (isset($gp['best'][$lv]) && (int) $gp['best'][$lv] >= PASS_MARK) {
              $passed++;
          }
      }
      $fill = min($passed, 2) / 2;
      // The deck loops: with 3 cards there is always one card on each side of the front card.
      $dist = ($g - $activeGame + $lastGame) % $lastGame;
      $off = $dist === 0 ? 0 : ($dist * 2 > $lastGame ? $dist - $lastGame : $dist);
      $pos = $off === 0 ? 'front' : ($off < 0 ? 'left' : 'right');

      // What to tell the learner if this game is still locked.
      $lockAttrs = '';
      if (!$isOpen) {
          if (!$p['pre']) {
              $gTitle = t('Take the knowledge check first');
              $gText = t('It sets your starting level. After that, play :game to start your journey.', ['game' => $info['name']]);
              $gLabel = t('Take the check');
              $gHref = 'knowledge-check.php';
          } else {
              $bl = game_blocker($g, $bestAll) ?? 1;
              $blName = games()[$bl]['name'];
              $blPassed = 0;
              foreach ([1, 2, 3] as $lv) {
                  if (isset($bestAll[$bl][$lv]) && (int) $bestAll[$bl][$lv] >= PASS_MARK) {
                      $blPassed++;
                  }
              }
              $gTitle = t('Finish :game first', ['game' => $blName]);
              $gText = t('Pass all 3 levels of :game with :mark% or more to unlock :name. You have cleared :done of 3 so far.', ['game' => $blName, 'mark' => PASS_MARK, 'name' => $info['name'], 'done' => $blPassed]);
              $gLabel = t('Go to :game', ['game' => $blName]);
              $gHref = 'play.php?game=' . $bl . '&level=' . game_entry_level($bestAll[$bl], $p['games'][$bl]['unlocked']);
          }
          $lockAttrs = ' data-gate-title="' . h($gTitle) . '" data-gate-text="' . h($gText) . '" data-gate-label="' . h($gLabel) . '" data-gate-href="' . h($gHref) . '"';
      }
      ?>
    <article class="gcard<?= $isOpen ? '' : ' is-locked' ?><?= $finished ? ' is-finished' : '' ?>" id="game-<?= $g ?>" data-game="<?= $g ?>" data-pos="<?= $pos ?>"
             style="--game: <?= h($info['color']) ?>; --o: <?= $off ?>; --ao: <?= abs($off) ?>; --z: <?= 10 - abs($off) ?>"<?= $lockAttrs ?>>
      <div class="gc-frame"><div class="gc-face">
        <span class="idx idx-l"><b><?= $g ?></b></span>
        <span class="idx idx-r"><?= $finished ? ui_icon('check', 20) : (!$isOpen ? ui_icon('lock', 18) : ui_icon($gameIcons[$g], 20)) ?></span>
        <?php if ($finished): ?><span class="ribbon"><?= h(t('Finished')) ?></span><?php endif; ?>

        <div class="gc-content"<?= $pos === 'front' ? '' : ' inert' ?>>
          <span class="gc-medal"><?= ui_icon($gameIcons[$g], 34) ?></span>
          <p class="w-kicker"><?= h(t('Game :n', ['n' => $g])) ?></p>
          <h2><?= h($info['name']) ?></h2>
          <p class="gc-tag"><?= h($info['tagline']) ?></p>
          <p class="gc-desc"><?= h($info['desc']) ?></p>
          <div class="trail" style="--f: <?= $fill ?>">
            <?php foreach ([1, 2, 3] as $lv):
                $levelOpen = $isOpen && in_array($lv, $gp['unlocked'], true);
                $best = $gp['best'][$lv] ?? null;
                $isNext = $next && $next[0] === $g && $next[1] === $lv;
                if (!$levelOpen) {
                    $state = 'is-locked';
                    $icon = 'lock';
                } elseif ($best === null) {
                    $state = 'is-new' . ($isNext ? ' is-next' : '');
                    $icon = 'play';
                } elseif ((int) $best >= PASS_MARK) {
                    $state = 'is-done';
                    $icon = 'check';
                } else {
                    $state = 'is-retry';
                    $icon = 'replay';
                }
                $tag = $levelOpen ? 'a' : 'div';
                $attr = $levelOpen ? ' href="play.php?game=' . $g . '&amp;level=' . $lv . '"' : ''; ?>
              <<?= $tag ?> class="node <?= $state ?>"<?= $attr ?>>
                <span class="orb"><?= ui_icon($icon, 24) ?></span>
                <b class="n-name"><?= h($levelNames[$lv]) ?></b>
                <span class="n-stars"><?= $best !== null ? stars_html($best) : '' ?></span>
                <span class="n-topic"><?= h($info['levels'][$lv]) ?></span>
              </<?= $tag ?>>
            <?php endforeach; ?>
          </div>
          <div class="gc-foot">
            <span class="w-foot-note"><?= h(t(':n of 3 levels cleared', ['n' => $passed])) ?></span>
            <?php if ($gp['current'] !== null): ?>
              <span class="pill"><?= ui_icon('bolt', 14) ?> <?= h(gain_text($gp['gain'], $gp['baseline'])) ?></span>
            <?php endif; ?>
          </div>
          <?php if ($g < $lastGame):
              $nx = $g + 1;
              $nxName = games()[$nx]['name'];
              if (!empty($gateOpen[$nx])): ?>
            <button type="button" class="gate-btn is-open" data-go="<?= $nx ?>">
              <span class="gate-ico"><?= ui_icon('play', 18) ?></span>
              <span><small><?= h(t('Unlocked')) ?></small><b><?= h(t('Next game: :name', ['name' => $nxName])) ?></b></span>
              <?= ui_icon('back', 20, 'flip') ?>
            </button>
          <?php else: ?>
            <button type="button" class="gate-btn is-locked" data-go="<?= $nx ?>">
              <span class="gate-ico"><?= ui_icon('lock', 18) ?></span>
              <span><small><?= h(t('Locked')) ?></small><b><?= h(t('Next game: :name', ['name' => $nxName])) ?></b></span>
            </button>
          <?php endif; endif; ?>
        </div>

        <div class="gc-peek" aria-hidden="true">
          <span class="pk-ico"><?= ui_icon($gameIcons[$g], 22) ?></span>
          <span class="pk-name"><?= h($info['name']) ?></span>
          <span class="pk-state"><?= $finished ? ui_icon('check', 20) : (!$isOpen ? ui_icon('lock', 18) : ui_icon('play', 16)) ?></span>
        </div>
      </div></div>
    </article>
  <?php endforeach; ?>
  </div>

  <nav class="deck-nav" aria-label="<?= h(t('Choose a game')) ?>">
    <button type="button" class="dn-arrow" data-dir="-1" aria-label="<?= h(t('Previous game')) ?>"><?= ui_icon('back', 22) ?></button>
    <div class="dn-dots">
      <?php foreach (games() as $g => $info): ?>
        <button type="button" class="dn-dot<?= $g === $activeGame ? ' is-active' : '' ?><?= empty($gateOpen[$g]) ? ' is-locked' : '' ?>" data-go="<?= $g ?>" style="--game: <?= h($info['color']) ?>">
          <?= empty($gateOpen[$g]) ? ui_icon('lock', 14) : (game_finished($bestAll[$g]) ? ui_icon('check', 14) : '<b>' . $g . '</b>') ?>
          <span><?= h($info['name']) ?></span>
        </button>
      <?php endforeach; ?>
    </div>
    <button type="button" class="dn-arrow" data-dir="1" aria-label="<?= h(t('Next game')) ?>"><?= ui_icon('back', 22, 'flip') ?></button>
  </nav>
</section>


<aside class="quest-panel rise" style="--i:1" aria-label="Next mission">
  <?php if ($cta): ?>
    <a class="mission" href="<?= h($cta['href']) ?>">
      <span class="mission-ico"><?= ui_icon($cta['icon'], 26) ?></span>
      <span class="mission-txt"><small><?= h(t('Next mission')) ?></small><b><?= h($cta['title']) ?></b><em><?= h($cta['sub']) ?></em></span>
      <span class="mission-go"><?= ui_icon('play', 20) ?><span><?= h(t('Play')) ?></span></span>
    </a>
  <?php else: ?>
    <div class="mission is-done"><span class="mission-ico"><?= ui_icon('trophy', 26) ?></span>
      <span class="mission-txt"><small><?= h(t('All missions')) ?></small><b><?= h(t('Complete!')) ?></b><em><?= h(t('Replay any level to beat your score.')) ?></em></span></div>
  <?php endif; ?>
  <ul class="hud-stats">
    <li><?= ui_icon('check', 22) ?><b><span data-count="<?= (int) $levelsCleared ?>"><?= (int) $levelsCleared ?></span>/<?= (int) $levelsTotal ?></b><small><?= h(t('levels cleared')) ?></small></li>
    <li><?= ui_icon('trophy', 22) ?><b><span data-count="<?= count($myBadges) ?>"><?= count($myBadges) ?></span>/<?= count(badges()) ?></b><small><?= h(t('badges')) ?></small></li>
  </ul>
  <p class="coach"><?= mascot_svg(30) ?><span><?= h($tip) ?></span></p>
</aside>

</div><!-- /.arena -->

<dialog class="gate-dialog" id="gate-dialog" aria-labelledby="gate-title">
  <div class="gd-card">
    <span class="gd-ico"><?= ui_icon('lock', 30) ?></span>
    <h2 id="gate-title"><?= h(t('Finish the earlier game first')) ?></h2>
    <p id="gate-text"></p>
    <div class="gd-actions">
      <a class="btn" id="gate-go" href="dashboard.php"><?= ui_icon('play', 18) ?> <span><?= h(t('Continue')) ?></span></a>
      <button type="button" class="btn btn-ghost-dark" id="gate-close"><?= h(t('Not now')) ?></button>
    </div>
  </div>
</dialog>

<section class="shelf rise" style="--i: 5">
  <div class="shelf-head">
    <h2><?= ui_icon('trophy', 22) ?> <?= h(t('Achievements')) ?></h2>
    <span class="shelf-count"><?= count($myBadges) ?> / <?= count(badges()) ?></span>
  </div>
  <ul class="trophies">
    <?php foreach (badges() as $key => $b): $earned = isset($myBadges[$key]); ?>
      <li class="trophy<?= $earned ? ' is-earned' : ' is-locked' ?>" title="<?= h($b['desc']) ?>">
        <span class="t-badge"><?= badge_svg($key, 64, $earned) ?><?= $earned ? '<i class="shine"></i>' : '<span class="t-lock">' . ui_icon('lock', 16) . '</span>' ?></span>
        <b><?= h($b['name']) ?></b>
        <small><?= h($b['desc']) ?></small>
      </li>
    <?php endforeach; ?>
  </ul>
</section>

<?php if ($p['every_game_started']): ?>
  <section class="finale rise" style="--i: 6">
    <h2><?= ui_icon('trophy', 22) ?> <?= h(t('Finish line')) ?></h2>
    <div class="finale-grid">
      <div class="f-card">
        <span class="f-ico"><?= ui_icon('clipboard', 26) ?></span>
        <h3><?= h(t('Final check')) ?></h3>
        <?php if ($p['post']): ?>
          <p><?= h(t(':pre% at the start, :post% now.', ['pre' => (int) $p['pre']['total_score'], 'post' => (int) $p['post']['total_score']])) ?></p>
          <a class="btn btn-ghost-dark" href="knowledge-check.php?kind=post"><?= ui_icon('replay', 18) ?> <?= h(t('Take it again')) ?></a>
        <?php else: ?>
          <p><?= h(t('Answer the same 12 questions to see how much you learned.')) ?></p>
          <a class="btn" href="knowledge-check.php?kind=post"><?= ui_icon('play', 18) ?> <?= h(t('Start final check')) ?></a>
        <?php endif; ?>
      </div>
      <div class="f-card">
        <span class="f-ico"><?= ui_icon('bolt', 26) ?></span>
        <h3><?= h(t('Rate Bitsy')) ?></h3>
        <?php if ($sus): ?>
          <p><?= h(t('Thank you for your feedback!')) ?></p>
        <?php else: ?>
          <p><?= h(t('Ten quick statements about how easy Bitsy is to use.')) ?></p>
          <a class="btn btn-ghost-dark" href="survey.php"><?= ui_icon('check', 18) ?> <?= h(t('Answer the survey')) ?></a>
        <?php endif; ?>
      </div>
      <div class="f-card">
        <span class="f-ico"><?= ui_icon('chart', 26) ?></span>
        <h3><?= h(t('My report')) ?></h3>
        <p><?= h(t('Scores, improvement and badges on one printable page.')) ?></p>
        <a class="btn btn-ghost-dark" href="report.php"><?= ui_icon('chart', 18) ?> <?= h(t('Open my report')) ?></a>
      </div>
    </div>
  </section>
<?php endif; ?>
<script nonce="<?= csp_nonce() ?>">window.BITSY = { i18n: <?= js_json(js_i18n()) ?> };</script>
<script src="<?= h(asset_v('assets/js/loader.js')) ?>" defer></script>
<script src="<?= h(asset_v('assets/js/dashboard.js')) ?>" defer></script>
<?php require __DIR__ . '/includes/footer.php'; ?>
