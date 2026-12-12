<?php
/*
 * POST api/submit.php  (JSON body)
 * Saves the result of one level, logs anonymous right/wrong attempts,
 * gives badges, and returns the progress report for that level.
 *
 * Games 1 and 2:  { game, level, answers: [ ... ] }
 *   Game 1 answer: { item_id, choice, first_try? }  (choice = the option id the learner picked)
 *   Game 2 answer: { item_id, bin, first_try? }     (bin = input | output | storage)
 * The server works out every answer's correctness itself from the stored
 * content, so a client can never send a ready-made "correct" flag.
 * Game 3:         { game, level, build_mistakes, build_placements: { slotId: slug },
 *                   scenarios: [ {id, wrong} ] }
 * The server checks each 3D part against its own slot rules, so the browser
 * cannot send a ready-made "this part is correct" flag. A part counts as
 * correctly installed only if all of its ends are in slots that accept it.
 */
define('ROOT', '../');
require __DIR__ . '/../includes/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => t('Use POST.')], 405);
}
$me = current_user();
if (!$me || $me['role'] !== 'learner') {
    json_out(['error' => t('Please log in as a learner.')], 401);
}
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) {
    json_out(['error' => t('Bad request.')], 400);
}
$token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($in['csrf'] ?? '');
if (!is_string($token) || !hash_equals(csrf_token(), $token)) {
    json_out(['error' => t('Your session expired. Refresh the page.')], 400);
}

$game = (int) ($in['game'] ?? 0);
$level = (int) ($in['level'] ?? 0);
if ($game < 1 || $game > 3 || $level < 1 || $level > 3) {
    json_out(['error' => t('Unknown game or level.')], 400);
}
if (!in_array($level, unlocked_levels($me['id'], $game), true)) {
    json_out(['error' => t('This level is locked.')], 403);
}
if (empty(games_open($me['id'])[$game])) {
    json_out(['error' => t('Finish the earlier game first.')], 403);
}

$attempts = [];   // [ref_type, ref_id, is_correct]
$ctx = [];

if ($game === 1 || $game === 2) {
    // The browser only reports which option the learner chose for each item.
    // The server decides whether that was right, using the stored content.
    $answers = $in['answers'] ?? [];
    if (!is_array($answers) || count($answers) === 0 || count($answers) > 40) {
        json_out(['error' => t('No answers were sent.')], 400);
    }

    if ($game === 1) {
        // Only items that belong to this level are valid questions.
        $pool = array_flip(array_map('intval', array_column(
            q_all("SELECT id FROM items WHERE status = 'active' AND ident_level = ?", [$level]), 'id')));
        // Any real item may be offered as a choice.
        $known = array_flip(array_map('intval', array_column(q_all('SELECT id FROM items'), 'id')));
    } else {
        // For classification the correct bin is the item's own device type.
        $pool = [];
        foreach (q_all("SELECT id, device_class FROM items WHERE status = 'active' AND class_level = ? AND device_class <> 'none'", [$level]) as $r) {
            $pool[(int) $r['id']] = $r['device_class'];
        }
    }

    $correct = 0;
    $total = 0;
    foreach ($answers as $a) {
        $id = (int) ($a['item_id'] ?? 0);
        if (!isset($pool[$id])) {
            continue;                       // not part of this level
        }
        if ($game === 1) {
            $choice = (int) ($a['choice'] ?? 0);
            if (!isset($known[$choice])) {
                continue;                   // the chosen option is not a real item
            }
            $ok = ($choice === $id);
        } else {
            $bin = (string) ($a['bin'] ?? '');
            if (!isset(class_names()[$bin]) || $bin === 'none') {
                continue;                   // not Input / Output / Storage
            }
            $ok = ($pool[$id] === $bin);
        }
        // "First try" can only ever cost points, never add them.
        if ($ok && array_key_exists('first_try', $a) && $a['first_try'] === false) {
            $ok = false;
        }
        $total++;
        if ($ok) {
            $correct++;
        }
        $attempts[] = ['item', $id, $ok ? 1 : 0];
    }
    if ($total === 0) {
        json_out(['error' => t('No valid answers were sent.')], 400);
    }
    $score = (int) round($correct / $total * 100);
    $mistakes = $total - $correct;
} else {
    // Game 3: build phase is worth 50 points, troubleshooting 50 points.
    // The browser reports where each part ended up; the server decides whether
    // that build is correct, using the slot rules in g3_slots().
    $buildPlacements = is_array($in['build_placements'] ?? null) ? $in['build_placements'] : [];
    $scen = is_array($in['scenarios'] ?? null) ? $in['scenarios'] : [];

    $slugToId = [];
    foreach (q_all('SELECT id, slug FROM items') as $r) {
        $slugToId[$r['slug']] = (int) $r['id'];
    }
    $build = g3_check_build($level, $buildPlacements);
    $correct = $build['correct'];
    $total = $build['total'];
    foreach ($build['parts'] as $part) {
        if (isset($slugToId[$part['slug']])) {
            $attempts[] = ['item', $slugToId[$part['slug']], $part['ok'] ? 1 : 0];
        }
    }

    // Build mistakes: the browser counts the Power On tests that found a
    // problem, which the server cannot see. Still, the server floor is the
    // number of parts that are wrong in the final build, so a build that is
    // not actually complete can never be reported as mistake-free.
    $bm = max(0, min(50, (int) ($in['build_mistakes'] ?? 0)));
    $bm = max($bm, $total - $correct);

    $validScen = array_map('intval', array_column(q_all('SELECT id FROM scenarios WHERE level = ?', [$level]), 'id'));
    $scenResults = [];
    foreach (array_slice($scen, 0, 5) as $s) {
        $id = (int) ($s['id'] ?? 0);
        if (in_array($id, $validScen, true) && !isset($scenResults[$id])) {
            $scenResults[$id] = max(0, min(9, (int) ($s['wrong'] ?? 0)));
        }
    }
    // The game shows at most two active scenarios per level (see play.php). If
    // the client reports fewer than that, the missing ones count as failed, so
    // a crafted request cannot shrink its own workload to raise the score.
    $shown = min(2, (int) q_val("SELECT COUNT(*) FROM scenarios WHERE status = 'active' AND level = ?", [$level]));
    $reported = count($scenResults);
    $n = max($shown, $reported);
    $factor = function ($wrong) {
        return [1, 0.6, 0.3][$wrong] ?? 0.1;
    };
    if ($n === 0) {
        $score = max(0, 100 - 20 * $bm);
    } else {
        $points = max(0, 50 - 10 * $bm);
        foreach ($scenResults as $id => $wrong) {
            $points += (50 / $n) * $factor($wrong);
            $total++;
            if ($wrong === 0) {
                $correct++;
            }
            $attempts[] = ['scenario', $id, $wrong === 0 ? 1 : 0];
        }
        // Scenarios the learner never reported are scored as failed.
        for ($i = $reported; $i < $n; $i++) {
            $points += (50 / $n) * 0.1;
            $total++;
        }
        $score = (int) round($points);
    }
    $mistakes = $bm + array_sum($scenResults) + ($n - $reported);
    $ctx['fixer'] = $n > 0 && $reported >= $n && max($scenResults) === 0;
}

$score = max(0, min(100, $score));
$prevUnlocked = unlocked_levels($me['id'], $game);

$pdo = db();
$pdo->beginTransaction();
try {
    q('INSERT INTO scores (user_id, game, level, score, correct, total, mistakes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$me['id'], $game, $level, $score, $correct, $total, $mistakes, now()]);
    foreach ($attempts as $a) {
        q('INSERT INTO attempts (ref_type, ref_id, game, level, is_correct, created_at) VALUES (?, ?, ?, ?, ?, ?)',
            [$a[0], $a[1], $game, $level, $a[2], now()]);
    }
    $newBadges = award_badges($me['id'], $ctx);
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    json_out(['error' => t('Could not save your score. Please try again.')], 500);
}

// Progress report for this level (calculated by the server from stored scores).
$best = best_scores($me['id']);
$base = baseline($me['id'], $game);
$current = game_current($best, $game);
$gain = normalized_gain($current, $base);
$nowUnlocked = unlocked_levels($me['id'], $game, $best);
$nextLevel = $level < 3 ? $level + 1 : null;
$p = progress_summary($me['id']);

$badgeOut = [];
foreach ($newBadges as $k) {
    $b = badges()[$k];
    $badgeOut[] = ['key' => $k, 'name' => $b['name'], 'desc' => $b['desc'], 'svg' => badge_svg($k, 72)];
}

json_out([
    'ok' => true,
    'score' => $score,
    'correct' => $correct,
    'total' => $total,
    'mistakes' => $mistakes,
    'passed' => $score >= PASS_MARK,
    'passMark' => PASS_MARK,
    'best' => $best[$game][$level] ?? $score,
    'baseline' => $base,
    'current' => $current,
    'gain' => $gain,
    'gainText' => gain_text($gain, $base),
    'nextLevel' => $nextLevel,
    'nextUnlocked' => $nextLevel !== null && in_array($nextLevel, $nowUnlocked, true),
    'justUnlocked' => $nextLevel !== null && in_array($nextLevel, $nowUnlocked, true) && !in_array($nextLevel, $prevUnlocked, true),
    'newBadges' => $badgeOut,
    'allPlayed' => $p['all_played'],
    'everyGameStarted' => $p['every_game_started'],
]);
