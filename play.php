<?php
/*
 * Game page. play.php?game=1..3&level=1..3
 * Loads the content for the level from the database and starts the game script.
 */
require __DIR__ . '/includes/bootstrap.php';
require_learner();
$me = current_user();

$game = (int) ($_GET['game'] ?? 0);
$level = (int) ($_GET['level'] ?? 0);
$games = games();
if (!isset($games[$game]) || $level < 1 || $level > 3) {
    redirect('dashboard.php');
}
if (!knowledge_check($me['id'], 'pre')) {
    flash(t('Take the quick knowledge check first. It sets your starting level.'), 'info');
    redirect('knowledge-check.php');
}
$gamesOpen = games_open($me['id']);
if (empty($gamesOpen[$game])) {
    $blocker = game_blocker($game, best_scores($me['id']));
    flash(t('Finish :game first. Pass all three of its levels to unlock :name.', ['game' => $games[$blocker ?? 1]['name'], 'name' => $games[$game]['name']]), 'info');
    redirect('dashboard.php');
}
if (!in_array($level, unlocked_levels($me['id'], $game), true)) {
    flash(t('That level is still locked. Score :mark% on the level before it to open it.', ['mark' => PASS_MARK]), 'info');
    redirect('dashboard.php');
}

$info = $games[$game];
$cfg = [
    'game' => $game,
    'level' => $level,
    'levelName' => level_names()[$level],
    'levelTopic' => $info['levels'][$level],
    'gameName' => $info['name'],
    'csrf' => csrf_token(),
    'submitUrl' => url('api/submit.php'),
    'dashboardUrl' => url('dashboard.php'),
    'reportUrl' => url('report.php'),
    'playUrl' => url('play.php'),
    'passMark' => PASS_MARK,
    'mascotUrl' => asset_v('assets/img/bitsy-robot.png'),   // Bitsy hops beside "Level complete!"
    'i18n' => js_i18n(),
];

if ($game === 1) {
    $pool = q_all("SELECT * FROM items WHERE status = 'active' AND ident_level = ? ORDER BY id", [$level]);
    $all = q_all("SELECT * FROM items WHERE status = 'active' AND ident_level > 0 ORDER BY id");
    $cfg['items'] = array_map('item_for_game', $pool);
    $cfg['allItems'] = array_map('item_for_game', $all);
} elseif ($game === 2) {
    $pool = q_all("SELECT * FROM items WHERE status = 'active' AND class_level = ? AND device_class <> 'none' ORDER BY id", [$level]);
    $cfg['items'] = array_map('item_for_game', $pool);
} else {
    $rows = q_all("SELECT * FROM scenarios WHERE status = 'active' AND level = ?", [$level]);
    shuffle($rows);
    $rows = array_slice($rows, 0, 2);
    foreach ($rows as &$r) {
        $r['id'] = (int) $r['id'];
        // Show the scenario text in the learner's language (falls back to English).
        $r['title'] = tr_field($r, 'title');
        $r['symptom'] = tr_field($r, 'symptom');
        $r['hint'] = tr_field($r, 'hint');
        $r['explanation'] = tr_field($r, 'explanation');
    }
    unset($r);
    $cfg['scenarios'] = $rows;
    // Remember which problems this level gave, so api/submit.php can expect
    // a result for each one instead of trusting the browser's list. The last
    // few sets are kept, so a level open in two tabs still scores correctly.
    $_SESSION['g3_offers'][$level] = g3_remember_offer(
        $_SESSION['g3_offers'][$level] ?? [],
        array_column($rows, 'fault_component', 'id')
    );
    $parts = [];
    foreach (q_all('SELECT * FROM items') as $r) {
        $parts[$r['slug']] = item_for_game($r);
    }
    $cfg['parts'] = $parts;
    $cfg['components'] = g3_components();
}
// Three.js: the copy in assets/vendor/, or the CDN. Game 3 is built with it, and
// Games 1 and 2 use it for the parts' turnable 3D models (assets/js/items3d.js).
$threeUrl = three_url();

$pageTitle = $info['name'] . ' · ' . level_names()[$level];
$bodyClass = 'page-play game-' . $game;
$gameLoader = game_loader_html($game, $level);   // shown from the first moment, until the level is ready
require __DIR__ . '/includes/header.php';
?>
<div class="play-head" style="--game: <?= h($info['color']) ?>">
  <a class="back" href="dashboard.php"><?= h(t('← My games')) ?></a>
  <div>
    <p class="eyebrow"><?= h(t('Game :n', ['n' => $game])) ?> · <?= h(level_names()[$level]) ?></p>
    <h1><?= h($info['name']) ?>: <?= h($info['levels'][$level]) ?></h1>
  </div>
</div>

<?php if ($game === 3): ?>
  <div id="game" class="g3" style="--game: <?= h($info['color']) ?>">
    <div class="g3-main">
      <div class="g3-stage" id="g3-stage">
        <div class="g3-loading" id="g3-loading"><?= mascot_svg(72) ?><p><?= h(t('Getting the 3D computer ready…')) ?></p></div>
        <div class="g3-views" id="g3-views" role="toolbar" aria-label="<?= h(t('Camera views')) ?>"></div>
        <div class="g3-tooltip" id="g3-tooltip" hidden></div>
        <div class="g3-help"><?= h(t('Drag to look around · Scroll to zoom · Click to choose')) ?></div>
      </div>
      <section class="g3-dock" id="g3-dock" aria-label="<?= h(t('Drag and drop parts')) ?>"></section>
    </div>
    <aside class="g3-side"><div class="g3-panel" id="g3-panel" aria-live="polite"></div></aside>
  </div>
  <div id="g3-fallback" class="card fallback" hidden>
    <h2><?= h(t('The 3D game cannot start on this device')) ?></h2>
    <p id="g3-fallback-msg"><?= h(t('This browser or computer cannot show 3D graphics (WebGL).')) ?></p>
    <p><?= h(t('You can still play Game 1 and Game 2, which use simple drag-and-drop.')) ?></p>
    <a class="btn" href="dashboard.php"><?= h(t('Back to my games')) ?></a>
  </div>
  <script nonce="<?= csp_nonce() ?>">window.BITSY = <?= js_json($cfg) ?>;</script>
  <script src="<?= h(asset_v('assets/js/loader.js')) ?>"></script>
  <script src="<?= h(asset_v('assets/js/icons.js')) ?>"></script>
  <script src="<?= h(asset_v('assets/js/common.js')) ?>"></script>
  <script nonce="<?= csp_nonce() ?>">
    (function () {
      var c = document.createElement('canvas');
      var ok = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      if (!ok) {
        document.getElementById('game').hidden = true;
        document.getElementById('g3-fallback').hidden = false;
        window.BITSY.noWebGL = true;
        if (window.BitsyLoader) window.BitsyLoader.done();   // show the message instead of the loading screen
      }
      // Remember why a 3D script failed (a missing file, or an old copy from the browser cache), to show it below.
      var why = '';
      window.addEventListener('error', function (e) {
        if (window.__bitsy3dStarted || why) return;
        var t = e.target;
        if (t && t.tagName === 'SCRIPT' && t.src) why = t.src.split('?')[0];
        else if (e.message) why = e.message + (e.filename ? ' (' + e.filename.split('?')[0].split('/').slice(-2).join('/') + ')' : '');
      }, true);
      setTimeout(function () {
        if (!window.BITSY.noWebGL && !window.__bitsy3dStarted) {
          document.getElementById('game').hidden = true;
          document.getElementById('g3-fallback').hidden = false;
          if (window.BitsyLoader) window.BitsyLoader.done();
          document.getElementById('g3-fallback-msg').textContent =
            <?= js_json(t('The 3D library (Three.js) did not load. Check the internet connection, or copy three.module.min.js into assets/vendor/ (see README).')) ?> +
            (why ? ' ' + <?= js_json(t('Details: :why', ['why' => '%WHY%'])) ?>.replace('%WHY%', why) : '');
        }
      }, 12000);
    })();
  </script>
  <script type="importmap" nonce="<?= csp_nonce() ?>"><?= js_json(['imports' => ['three' => import_map_url($threeUrl), 'gltf-loader' => import_map_url(url('assets/vendor/GLTFLoader.js'))] + g3_module_map()]) ?></script>
  <script type="module" src="<?= h(asset_v('assets/js/game-build3d.js')) ?>"></script>
<?php else: ?>
  <div id="game" class="g<?= $game ?>" style="--game: <?= h($info['color']) ?>"></div>
  <script nonce="<?= csp_nonce() ?>">window.BITSY = <?= js_json($cfg) ?>;</script>
  <script src="<?= h(asset_v('assets/js/loader.js')) ?>"></script>
  <script src="<?= h(asset_v('assets/js/icons.js')) ?>"></script>
  <script src="<?= h(asset_v('assets/js/common.js')) ?>"></script>
  <script src="<?= h(asset_v('assets/js/' . ($game === 1 ? 'game-identification.js' : 'game-classification.js'))) ?>"></script>
  <?php /* Turns the parts' pictures into 3D models the learner can turn. If it cannot load, the pictures stay. */ ?>
  <script type="importmap" nonce="<?= csp_nonce() ?>"><?= js_json(['imports' => ['three' => import_map_url($threeUrl)] + g3_module_map()]) ?></script>
  <script type="module" src="<?= h(asset_v('assets/js/items3d.js')) ?>"></script>
<?php endif; ?>
<?php require __DIR__ . '/includes/footer.php'; ?>
