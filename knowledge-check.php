<?php
/*
 * Knowledge check. kind=pre is the starting check (sets the starting level and
 * the baseline for each game). kind=post is the same questions at the end.
 *
 * A question's picture of a device, part or cable is shown as its 3D model
 * (assets/js/items3d.js, the same models as the games), which the learner can
 * drag to turn. Its name is never given to screen readers, so it does not give
 * the answer away. Without WebGL the flat picture stays.
 */
require __DIR__ . '/includes/bootstrap.php';
require_learner();
$me = current_user();

$kind = ($_GET['kind'] ?? $_POST['kind'] ?? 'pre') === 'post' ? 'post' : 'pre';
$pre = knowledge_check($me['id'], 'pre');

if ($kind === 'pre' && $pre && $_SERVER['REQUEST_METHOD'] !== 'POST' && !isset($_GET['done'])) {
    flash(t('You already took the starting knowledge check.'), 'info');
    redirect('dashboard.php');
}
if ($kind === 'post' && !$pre) {
    redirect('knowledge-check.php');
}

$questions = q_all('SELECT * FROM kc_questions ORDER BY game, sort_order, id');
$games = games();
$result = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    if ($kind === 'pre' && $pre) {
        redirect('dashboard.php');
    }
    $right = [1 => 0, 2 => 0, 3 => 0];
    $count = [1 => 0, 2 => 0, 3 => 0];
    foreach ($questions as $qn) {
        $g = (int) $qn['game'];
        $count[$g]++;
        $ans = $_POST['q' . $qn['id']] ?? '';
        if ($ans === $qn['answer']) {
            $right[$g]++;
        }
    }
    $pct = [];
    foreach ([1, 2, 3] as $g) {
        $pct[$g] = $count[$g] ? (int) round($right[$g] / $count[$g] * 100) : 0;
    }
    $totalQ = array_sum($count);
    $total = $totalQ ? (int) round(array_sum($right) / $totalQ * 100) : 0;
    q('INSERT INTO knowledge_checks (user_id, kind, g1_score, g2_score, g3_score, total_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$me['id'], $kind, $pct[1], $pct[2], $pct[3], $total, now()]);
    redirect('knowledge-check.php?kind=' . $kind . '&done=1');
}

if (isset($_GET['done'])) {
    $result = knowledge_check($me['id'], $kind);
    if (!$result) {
        redirect('dashboard.php');
    }
}

// Three.js for the 3D pictures: the copy in assets/vendor/, or the CDN
$threeUrl = three_url();

$pageTitle = $kind === 'pre' ? 'Knowledge check' : 'Final check (post-test)';
$bodyClass = 'page-kc';
require __DIR__ . '/includes/header.php';
?>

<?php if ($result): ?>
  <section class="card kc-result">
    <div class="kc-result-head">
      <?= mascot_svg(88, 'wow') ?>
      <div>
        <h1><?= $kind === 'pre' ? h(t('Thanks! Your starting levels are ready.')) : h(t('Final check done!')) ?></h1>
        <p class="lead"><?= h(t('You got :n% overall.', ['n' => (int) $result['total_score']])) ?>
          <?= $kind === 'pre' ? h(t('This is your baseline. Bitsy compares your game scores with it to show how much you improve.')) : h(t('Here is how it compares with your first check.')) ?></p>
      </div>
    </div>
    <div class="kc-levels">
      <?php foreach ($games as $g => $info):
          $score = (int) $result['g' . $g . '_score'];
          $start = start_level_from_score($score);
      ?>
        <div class="kc-level" style="--game: <?= h($info['color']) ?>">
          <div class="kc-level-name"><?= $g ?>. <?= h($info['name']) ?></div>
          <?php if ($kind === 'pre'): ?>
            <div><?= h(t('Start at')) ?> <b><?= h(level_names()[$start]) ?></b><?= $start > 1 ? ' ' . h(t('(easier levels stay open too)')) : '' ?></div>
          <?php else:
              $preScore = (int) $pre['g' . $g . '_score'];
              $gain = normalized_gain($score, $preScore);
          ?>
            <div class="kc-level-score"><?= $preScore ?>% → <?= $score ?>%</div>
            <div><?= h(t('Improvement:')) ?> <b><?= h(gain_text($gain, $preScore)) ?></b></div>
          <?php endif; ?>
        </div>
      <?php endforeach; ?>
    </div>
    <?php if ($kind === 'post'):
        $g = normalized_gain((int) $result['total_score'], (int) $pre['total_score']); ?>
      <p class="kc-total"><?= h(t('Overall: :pre% → :post%, an improvement of :gain.', ['pre' => (int) $pre['total_score'], 'post' => (int) $result['total_score'], 'gain' => gain_text($g, (int) $pre['total_score'])])) ?></p>
      <div class="row-actions">
        <a class="btn btn-lg" href="survey.php"><?= h(t('Rate Bitsy (2 minutes)')) ?></a>
        <a class="btn btn-lg btn-ghost" href="report.php"><?= h(t('See my full report')) ?></a>
      </div>
    <?php else: ?>
      <div class="row-actions"><a class="btn btn-lg" href="dashboard.php"><?= h(t('Go to my games')) ?></a></div>
    <?php endif; ?>
  </section>

<?php else: ?>
  <section class="kc-intro">
    <h1><?= $kind === 'pre' ? h(t('Quick knowledge check')) : h(t('Final check')) ?></h1>
    <p class="lead"><?= $kind === 'pre'
        ? h(t(':n questions, about 5 minutes. It is fine to guess. Your answers set where you start in each game.', ['n' => count($questions)]))
        : h(t('The same :n questions as your first check. Let\'s see how much you learned!', ['n' => count($questions)])) ?></p>
  </section>

  <form method="post" class="kc-form" id="kc-form" data-item3d-root>
    <?= csrf_field() ?>
    <input type="hidden" name="kind" value="<?= h($kind) ?>">
    <?php
    $n = 0;
    $current = 0;
    foreach ($questions as $qn):
        $g = (int) $qn['game'];
        if ($g !== $current):
            if ($current) echo '</fieldset>';
            $current = $g; ?>
      <fieldset class="kc-part" style="--game: <?= h($games[$g]['color']) ?>">
        <legend><?= h(t('Part :n: :name', ['n' => $g, 'name' => $games[$g]['name']])) ?></legend>
    <?php endif; $n++; ?>
      <div class="kc-q card">
        <div class="kc-q-head">
          <span class="kc-num"><?= $n ?></span>
          <p class="kc-prompt"><?= h(tr_field($qn, 'prompt')) ?></p>
        </div>
        <?php if ($qn['icon']): ?><div class="kc-icon" data-icon="<?= h($qn['icon']) ?>" data-item3d="" data-item3d-icon="<?= h($qn['icon']) ?>" data-3d-mode="live"></div><?php endif; ?>
        <div class="kc-choices">
          <?php foreach (['a', 'b', 'c', 'd'] as $letter):
              $cIcon = $qn['choice_' . $letter . '_icon'] ?? ''; ?>
            <label class="choice<?= $cIcon ? ' has-pic' : '' ?>">
              <input type="radio" name="q<?= (int) $qn['id'] ?>" value="<?= $letter ?>" required>
              <span>
                <?php if ($cIcon): ?><span class="choice-pic" data-icon="<?= h($cIcon) ?>" data-item3d="" data-item3d-icon="<?= h($cIcon) ?>" data-3d-mode="turn"></span><?php endif; ?>
                <span class="choice-txt"><?= h(tr_field($qn, 'choice_' . $letter)) ?></span>
              </span>
            </label>
          <?php endforeach; ?>
        </div>
      </div>
    <?php endforeach; if ($current) echo '</fieldset>'; ?>
    <div class="kc-submit">
      <p id="kc-count" class="muted" aria-live="polite"></p>
      <button class="btn btn-lg" type="submit"><?= h(t('Finish and see my levels')) ?></button>
    </div>
  </form>
  <script nonce="<?= csp_nonce() ?>">window.BITSY = { i18n: <?= js_json(js_i18n()) ?> };</script>
  <script src="<?= h(asset_v('assets/js/icons.js')) ?>"></script>
  <script src="<?= h(asset_v('assets/js/common.js')) ?>"></script>
  <script nonce="<?= csp_nonce() ?>">
    // the flat picture (it stays when there is no 3D model or no WebGL)
    document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = '<span class="ico">' + BitsyIcons.svg(el.dataset.icon) + '</span>'; });
    (function () {
      function T(s, v) {
        var d = (window.BITSY && window.BITSY.i18n) || {};
        var out = d[s] || s;
        if (v) { Object.keys(v).forEach(function (k) { out = out.split(':' + k).join(v[k]); }); }
        return out;
      }
      var form = document.getElementById('kc-form');
      var total = form.querySelectorAll('.kc-q').length;
      var out = document.getElementById('kc-count');
      function update() {
        var done = new Set(Array.from(form.querySelectorAll('input[type=radio]:checked')).map(function (i) { return i.name; })).size;
        out.textContent = T(':done of :total answered', { done: done, total: total });
      }
      form.addEventListener('change', update);
      update();
    })();
  </script>
  <?php /* Turns the pictures into 3D models to turn. If it cannot load, the flat pictures stay. */ ?>
  <script type="importmap" nonce="<?= csp_nonce() ?>"><?= js_json(['imports' => ['three' => import_map_url($threeUrl)] + g3_module_map()]) ?></script>
  <script type="module" src="<?= h(asset_v('assets/js/items3d.js')) ?>"></script>
<?php endif; ?>
<?php require __DIR__ . '/includes/footer.php'; ?>
