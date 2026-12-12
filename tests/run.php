<?php
/*
 * Bitsy test runner — no external libraries needed.
 *
 *   php tests/run.php
 *
 * It checks the pure helper functions the games and progress pages rely on:
 * level unlocking, normalized gain, SUS scoring, consent rules, the session
 * idle timeout, the password policy, schema migrations and the Game 3 build
 * check. It then runs DB-backed progress, badge and login-throttle checks on a
 * throwaway SQLite database (via BITSY_DSN), so no MySQL server is needed.
 * Exits 0 when every check passes, 1 otherwise (used by CI).
 */

define('ROOT', '');
require __DIR__ . '/../includes/config.php';      // PASS_MARK and friends
require __DIR__ . '/../includes/functions.php';
require __DIR__ . '/../includes/game_data.php';
require __DIR__ . '/../includes/migrate.php';      // file discovery + SQL splitting only
// Loaded up front, before any output, so auth.php can start its session cleanly.
// Neither file connects until its first query, so loading them stays free here.
require __DIR__ . '/../includes/db.php';
require __DIR__ . '/../includes/auth.php';

$GLOBALS['checks'] = 0;
$GLOBALS['fails'] = 0;

function group($name)
{
    echo "\n" . $name . "\n";
}

function ok($name, $cond)
{
    $GLOBALS['checks']++;
    if ($cond) {
        echo "  ok   $name\n";
    } else {
        $GLOBALS['fails']++;
        echo "  FAIL $name\n";
    }
}

function same($name, $got, $want)
{
    $GLOBALS['checks']++;
    if ($got === $want) {
        echo "  ok   $name\n";
    } else {
        $GLOBALS['fails']++;
        echo "  FAIL $name (got " . var_export($got, true) . ", want " . var_export($want, true) . ")\n";
    }
}

/** Translate one MySQL statement from bitsy.sql so it also runs on SQLite. */
function sqlite_ddl($stmt)
{
    $s = preg_replace('/\bINT\s+AUTO_INCREMENT\s+PRIMARY\s+KEY\b/i', 'INTEGER PRIMARY KEY AUTOINCREMENT', $stmt);
    $s = preg_replace('/\bENUM\s*\([^)]*\)/i', 'TEXT', $s);
    $s = preg_replace('/\bENGINE\s*=\s*\w+/i', '', $s);
    return trim($s);
}

/**
 * Split a SQL file on ";" while ignoring semicolons inside 'string' literals
 * (bitsy.sql has one, so the simpler split_sql used by the migration runner
 * cannot be used to rebuild the whole schema).
 */
function sql_statements($sql)
{
    $clean = preg_replace('/(^|\s)--[^\n]*/m', '', (string) $sql);
    $out = [];
    $buf = '';
    $inStr = false;
    $len = strlen($clean);
    for ($i = 0; $i < $len; $i++) {
        $ch = $clean[$i];
        if ($ch === "'") {
            $buf .= $ch;
            if ($inStr && $i + 1 < $len && $clean[$i + 1] === "'") {   // escaped ''
                $buf .= $clean[++$i];
            } else {
                $inStr = !$inStr;
            }
            continue;
        }
        if ($ch === ';' && !$inStr) {
            if (trim($buf) !== '') {
                $out[] = trim($buf);
            }
            $buf = '';
            continue;
        }
        $buf .= $ch;
    }
    if (trim($buf) !== '') {
        $out[] = trim($buf);
    }
    return $out;
}

/* ------------------------------------------------------------------- */
group('Normalized gain (Hake 1998)');
same('gain 70 from 25 -> 60%', normalized_gain(70, 25), 60.0);
same('gain 0 -> 100 is 100%', normalized_gain(100, 0), 100.0);
same('no change -> 0%', normalized_gain(25, 25), 0.0);
same('went down -> negative', normalized_gain(50, 75), -100.0);
ok('no current score -> null', normalized_gain(null, 25) === null);
ok('baseline already 100 -> null', normalized_gain(50, 100) === null);

group('Starting level from knowledge-check score');
same('0% -> Easy', start_level_from_score(0), 1);
same('49% -> Easy', start_level_from_score(49), 1);
same('50% -> Medium', start_level_from_score(50), 2);
same('99% -> Medium', start_level_from_score(99), 2);
same('100% -> Hard', start_level_from_score(100), 3);

group('Current game score');
same('average of levels played', game_current([1 => [1 => 80, 2 => 60]], 1), 70.0);
ok('no levels played -> null', game_current([1 => []], 1) === null);

group('Number formatting and gain text');
same('72.5 stays 72.5', fmt_num(72.5), '72.5');
same('100.0 trims to 100', fmt_num(100.0), '100');
same('zero', fmt_num(0), '0');
same('positive gain has a plus', gain_text(60, 25), '+60%');
same('negative gain keeps its sign', gain_text(-20, 25), '-20%');
same('gain from null baseline', gain_text(null, 25), 'Not played yet');
same('already perfect at the start', gain_text(null, 100), 'Already 100% at the start');

group('Game finished / unlock order');
ok('69 is not a pass', game_finished([1 => 70, 2 => 70, 3 => 69]) === false);
ok('all passed', game_finished([1 => 70, 2 => 80, 3 => 100]) === true);
ok('nothing played', game_finished([]) === false);
same('no knowledge check -> only game 1 closed', games_open_state(false, []), [1 => false, 2 => false, 3 => false]);
same('game 1 open after the check', games_open_state(true, []), [1 => true, 2 => false, 3 => false]);
same('finishing game 1 opens game 2', games_open_state(true, [1 => [1 => 70, 2 => 70, 3 => 70]]), [1 => true, 2 => true, 3 => false]);
same('finishing game 2 opens game 3', games_open_state(true, [
    1 => [1 => 70, 2 => 70, 3 => 70],
    2 => [1 => 70, 2 => 70, 3 => 70],
]), [1 => true, 2 => true, 3 => true]);
same('a game already played stays open', games_open_state(false, [2 => [1 => 10]]), [1 => false, 2 => true, 3 => false]);
same('blocker for game 3 is game 2', game_blocker(3, [1 => [1 => 70, 2 => 70, 3 => 70], 2 => []]), 2);
ok('no blocker once games 1 and 2 are done', game_blocker(3, [1 => [1 => 70, 2 => 70, 3 => 70], 2 => [1 => 70, 2 => 70, 3 => 70]]) === null);

group('Entry level');
same('start at Easy', game_entry_level([], [1, 2, 3]), 1);
same('Easy passed -> Medium', game_entry_level([1 => 80], [1, 2, 3]), 2);
same('everything passed -> Easy', game_entry_level([1 => 80, 2 => 80, 3 => 80], [1, 2, 3]), 1);

group('SUS scoring');
$best = [];
for ($i = 1; $i <= 10; $i++) {
    $best[$i] = ($i % 2 === 1) ? 5 : 1;    // strongly worded "good" answers
}
same('best answers -> 100', sus_score($best), 100.0);
same('neutral answers (all 3) -> 50', sus_score(array_fill(1, 10, 3)), 50.0);
same('68 and up is above average', sus_grade(68), 'Above average');
same('below 68 is below average', sus_grade(67.5), 'Below average');

group('Text helpers');
same('slugify a name', slugify('CPU Cooler'), 'cpu-cooler');
same('slugify strips punctuation', slugify('HDMI Cable!'), 'hdmi-cable');
same('blank text becomes "item"', slugify('   '), 'item');
same('first name', first_name('Maria Clara Santos'), 'Maria');
same('first name trims spaces', first_name('  Juan  '), 'Juan');

group('Consent and demographics');
ok('under 13 is a minor', is_minor('under13') === true);
ok('13 to 17 is a minor', is_minor('13-17') === true);
ok('18 and over is not a minor', is_minor('18plus') === false);
ok('no age chosen is not a minor', is_minor(null) === false);
same('three age bands', count(age_bands()), 3);
same('age band label', option_label(age_bands(), '18plus'), '18 or older');
same('school level label', option_label(grade_levels(), 'senior'), 'Senior high school');
same('experience label', option_label(experience_levels(), 'some'), 'A little');
same('unknown code gives a blank label', option_label(grade_levels(), 'nope'), '');
ok('consent version is set', CONSENT_VERSION === '1');

group('Session idle timeout');
ok('a missing timestamp is never expired', session_timed_out(null, 1000000, 60) === false);
ok('recent activity stays logged in', session_timed_out(1000, 1000 + 30 * 60, 60) === false);
ok('exactly at the limit is still logged in', session_timed_out(1000, 1000 + 60 * 60, 60) === false);
ok('one second past the limit logs out', session_timed_out(1000, 1000 + 60 * 60 + 1, 60) === true);
ok('the idle limit is a positive number of minutes', SESSION_IDLE_MINUTES > 0);

group('Password policy');
ok('eight characters with a letter and a number is fine', password_problem('Ab1abcde') === null);
ok('exactly eight characters passes', password_problem('Abcdef1z') === null);
ok('seven characters is too few', password_problem('Abcde1z') !== null);
ok('letters only is rejected', password_problem('abcdefgh') !== null);
ok('numbers only is rejected', password_problem('12345678') !== null);
ok('an extremely long password is rejected', password_problem(str_repeat('a1', 150)) !== null);
ok('a common password is rejected', password_problem('password123') !== null);
ok('a common password in any case is rejected', password_problem('PassWord123') !== null);
ok('a password containing the username is rejected', password_problem('johnny12345', 'johnny') !== null);
ok('a password containing the name is rejected', password_problem('Miguel2k9x', '', 'Miguel') !== null);
ok('a short two-letter name does not block', password_problem('Pa55wordz', 'ab') === null);
ok('a strong, unrelated password is fine', password_problem('Tardis42Wheel', 'learner01', 'Ana Cruz') === null);

group('Schema migrations');
same('statements split on semicolons', count(split_sql('SELECT 1; SELECT 2;')), 2);
same('a comment line is dropped', split_sql("-- note\nSELECT 1")[0], 'SELECT 1');
same('an inline comment is dropped', split_sql('SELECT 1 -- why')[0], 'SELECT 1');
ok('comment-only sql has no statements', split_sql("-- just a note\n") === []);
$mig = array_keys(all_migrations());
$migSorted = $mig;
sort($migSorted);
ok('migration files are listed in order', $mig === $migSorted);
ok('the first migration is present', in_array('001_consent_demographics.sql', $mig, true));
ok('the audit-log migration is present', in_array('002_audit_log.sql', $mig, true));
$firstSql = split_sql((string) file_get_contents(migrations_dir() . '/001_consent_demographics.sql'));
same('the first migration is one statement', count($firstSql), 1);
ok('comments are gone from that statement', strpos($firstSql[0], '--') === false);
$auditSql = split_sql((string) file_get_contents(migrations_dir() . '/002_audit_log.sql'));
same('the audit-log migration is one statement', count($auditSql), 1);
ok('the audit-log migration creates the table', stripos($auditSql[0], 'CREATE TABLE') !== false);
$loginSql = split_sql((string) file_get_contents(migrations_dir() . '/004_login_attempts.sql'));
same('the login-throttle migration is one statement', count($loginSql), 1);
ok('it only creates the table when missing', stripos($loginSql[0], 'CREATE TABLE IF NOT EXISTS login_attempts') !== false);
$schema = (string) file_get_contents(dirname(__DIR__) . '/database/bitsy.sql');
foreach (array_keys(all_migrations()) as $file) {
    ok("bitsy.sql marks $file as applied", strpos($schema, "('$file',") !== false);
}

/* ------------------------------------------------------------------- */
group('Game 3 build check');
same('level 1 tray size', count(g3_tray(1)), 5);
same('level 2 tray size', count(g3_tray(2)), 5);
same('level 3 tray size', count(g3_tray(3)), 10);
same('sata cable has two ends', g3_ends('sata-cable'), 2);
same('a normal part has one', g3_ends('cpu'), 1);

$l1 = ['port-hdmi' => 'monitor', 'port-usb1' => 'keyboard', 'port-usb2' => 'mouse',
       'port-audio' => 'speakers', 'port-power' => 'power-cable'];
$l2 = ['cpu-socket' => 'cpu', 'cooler-mount' => 'cpu-cooler', 'ram-slot-1' => 'ram',
       'm2-slot' => 'ssd', 'pcie-slot' => 'gpu'];
$l3 = ['mb-standoffs' => 'motherboard', 'psu-bay' => 'psu', 'cpu-socket' => 'cpu',
       'cooler-mount' => 'cpu-cooler', 'ram-slot-1' => 'ram', 'pcie-slot' => 'gpu',
       'drive-bay' => 'hdd', 'mb-24pin' => 'atx-24pin', 'mb-sata' => 'sata-cable',
       'hdd-sata' => 'sata-cable', 'port-power' => 'power-cable'];

same('perfect level 1 build', g3_check_build(1, $l1)['correct'], 5);
same('perfect level 2 build', g3_check_build(2, $l2)['correct'], 5);
same('perfect level 3 build', g3_check_build(3, $l3)['correct'], 10);

$oneEnd = $l3;
unset($oneEnd['hdd-sata']);
same('a SATA cable with one end is not installed', g3_check_build(3, $oneEnd)['correct'], 9);

$wrongCpu = $l2;
unset($wrongCpu['cpu-socket'], $wrongCpu['cooler-mount']);
$wrongCpu['pcie-slot'] = 'cpu';           // pcie-slot does not accept a CPU
same('a part in the wrong slot is not counted', g3_check_build(2, $wrongCpu)['correct'], 2);

same('an empty build scores 0', g3_check_build(3, [])['correct'], 0);
same('a keyboard in the LAN port is wrong', g3_check_build(1, [
    'port-hdmi' => 'monitor', 'port-lan' => 'keyboard', 'port-usb2' => 'mouse',
    'port-audio' => 'speakers', 'port-power' => 'power-cable',
])['correct'], 4);

/* ------------------------------------------------------------------- */
group('Game 3 rules match the 3D game (assets/js/build3d/layout.js)');
// The server checks builds with its own copy of the slot rules. Read the
// browser's copy and compare, so a change to one side cannot go unnoticed.
$layout = (string) @file_get_contents(dirname(__DIR__) . '/assets/js/build3d/layout.js');
ok('layout.js is readable', $layout !== '');
$jsList = function ($text) {
    preg_match_all("/'([a-z0-9-]+)'/", $text, $m);
    return $m[1];
};
$jsAccepts = [];
if (preg_match('/const SLOTS = \{(.*?)\n  \};/s', $layout, $m)) {
    preg_match_all("/^\s*'([a-z0-9-]+)':\s*\{.*?accepts:\s*\[([^\]]*)\]/m", $m[1], $rows, PREG_SET_ORDER);
    foreach ($rows as $r) {
        $jsAccepts[$r[1]] = $jsList($r[2]);
    }
}
ok('found the slots in layout.js', count($jsAccepts) >= 15);
foreach ([1, 2, 3] as $lv) {
    $jsTray = $jsSlots = null;
    if (preg_match('/\n    ' . $lv . ': \{(.*?)\n    \}/s', $layout, $lm)) {
        if (preg_match('/tray:\s*\[([^\]]*)\]/', $lm[1], $t)) {
            $jsTray = $jsList($t[1]);
        }
        if (preg_match('/slots:\s*\[([^\]]*)\]/', $lm[1], $t)) {
            $jsSlots = $jsList($t[1]);
        }
    }
    same("level $lv: same parts tray", $jsTray, g3_tray($lv));
    $want = [];
    foreach ((array) $jsSlots as $id) {
        $want[$id] = $jsAccepts[$id] ?? ['(missing in SLOTS)'];
    }
    same("level $lv: same slots and accepted parts", g3_slots($lv), $want);
}
if (preg_match('/const ENDS = \{([^}]*)\}/', $layout, $em)) {
    preg_match_all("/'([a-z0-9-]+)':\s*(\d+)/", $em[1], $ends, PREG_SET_ORDER);
    foreach ($ends as $e) {
        same("{$e[1]} needs {$e[2]} ends on both sides", g3_ends($e[1]), (int) $e[2]);
    }
} else {
    ok('found ENDS in layout.js', false);
}

/* ------------------------------------------------------------------- */
group('Game 1 and 2 answer scoring');
// Game 1, Easy: a level of 10 items asks 8 questions.
$g1pool = array_fill_keys(range(1, 10), true);
$g1known = array_fill_keys(range(1, 30), true);
$right = function ($ids) {
    return array_map(function ($id) { return ['item_id' => $id, 'choice' => $id, 'first_try' => true]; }, $ids);
};
same('easy level asks 8 questions', g1_expected_units(1, 10, 0), 8);
same('hard level adds the match round', g1_expected_units(3, 10, 4), 10);
same('small pool asks fewer questions', g1_expected_units(2, 3, 0), 3);
$r = score_choice_answers(1, 1, $right(range(1, 8)), $g1pool, $g1known);
same('8 right of 8 -> 8/8', [$r['correct'], $r['total']], [8, 8]);
$r = score_choice_answers(1, 1, $right([1]), $g1pool, $g1known);
same('one right answer alone is 1/8, not 100%', [$r['correct'], $r['total']], [1, 8]);
$r = score_choice_answers(1, 1, $right(array_fill(0, 40, 3)), $g1pool, $g1known);
same('the same right answer 40 times counts once', [$r['correct'], $r['total']], [1, 8]);
$r = score_choice_answers(1, 1, $right(range(1, 10)), $g1pool, $g1known);
same('answers beyond the level size are ignored', [$r['correct'], $r['total']], [8, 8]);
$r = score_choice_answers(1, 1, [['item_id' => 1, 'choice' => 2], ['item_id' => 2, 'choice' => 99]], $g1pool, $g1known);
same('wrong and unknown choices', [$r['correct'], $r['total'], count($r['attempts'])], [0, 8, 1]);
$r = score_choice_answers(1, 1, [['item_id' => 1, 'choice' => 1, 'first_try' => false]], $g1pool, $g1known);
same('right only after a retry is wrong', $r['correct'], 0);
same('nothing valid -> total 0', score_choice_answers(1, 1, $right([77]), $g1pool, $g1known)['total'], 0);
// Game 1, Hard: 6 questions + match round; a port item may appear in both.
$hardPool = array_fill_keys(range(1, 8), true);
$ports = array_fill_keys([1, 2, 3], true);
$honest = array_merge($right([1, 2, 4, 5, 6, 7]), $right([1, 2, 3]));
$r = score_choice_answers(1, 3, $honest, $hardPool, $g1known, $ports);
same('hard: honest run with a repeated port item is 9/9', [$r['correct'], $r['total']], [9, 9]);
$r = score_choice_answers(1, 3, $right([1, 1, 1, 1]), $hardPool, $g1known, $ports);
same('hard: a port item counts at most twice', [$r['correct'], $r['total']], [2, 9]);
$r = score_choice_answers(1, 3, $right([4, 4]), $hardPool, $g1known, $ports);
same('hard: an item with no port counts once', $r['correct'], 1);
// Game 2: every item of the level must be sorted.
$g2pool = [1 => 'input', 2 => 'output', 3 => 'storage', 4 => 'input'];
$bins = function ($pairs) {
    $out = [];
    foreach ($pairs as $id => $bin) {
        $out[] = ['item_id' => $id, 'bin' => $bin, 'first_try' => true];
    }
    return $out;
};
$r = score_choice_answers(2, 1, $bins($g2pool), $g2pool);
same('game 2 all sorted right -> 4/4', [$r['correct'], $r['total']], [4, 4]);
$r = score_choice_answers(2, 1, $bins([1 => 'input']), $g2pool);
same('game 2 one item only -> 1/4', [$r['correct'], $r['total'], count($r['attempts'])], [1, 4, 4]);
$r = score_choice_answers(2, 1, array_merge($bins([1 => 'input']), $bins([1 => 'input'])), $g2pool);
same('game 2 repeated item counts once', [$r['correct'], $r['total']], [1, 4]);
same('game 2 "none" is not a bin', score_choice_answers(2, 1, $bins([1 => 'none']), $g2pool)['total'], 0);

group('Game 3 troubleshooting');
$offered = [11 => 'ram', 12 => 'gpu'];
$placed = ['cpu', 'ram', 'gpu'];
same('both problems reported', g3_scenario_results($offered, $placed, [['id' => 11, 'wrong' => 0], ['id' => 12, 'wrong' => 1]]), [11 => 0, 12 => 1]);
same('an unreported problem is null', g3_scenario_results($offered, $placed, [['id' => 11, 'wrong' => 0]]), [11 => 0, 12 => null]);
same('a problem whose part was never placed is skipped', g3_scenario_results($offered, ['ram'], [['id' => 11, 'wrong' => 0]]), [11 => 0]);
same('a problem that was not offered is ignored', g3_scenario_results($offered, $placed, [['id' => 99, 'wrong' => 0]]), [11 => null, 12 => null]);
same('perfect build + both fixed first try = 100', g3_level_score(0, [11 => 0, 12 => 0]), 100);
same('perfect build, troubleshooting left out = 50', g3_level_score(0, [11 => null, 12 => null]), 50);
same('one fixed, one left out = 75', g3_level_score(0, [11 => 0, 12 => null]), 75);
same('retries: 60% and 30%', g3_level_score(0, [11 => 1, 12 => 2]), 73);
same('no problem to solve: build only', g3_level_score(1, []), 80);
same('score never below 0', g3_level_score(9, [11 => null]), 0);
$tabA = [11 => 'ram', 12 => 'gpu'];
$tabB = [13 => 'cpu', 14 => 'hdd'];
$offers = g3_remember_offer(g3_remember_offer([], $tabA), $tabB);
same('two tabs: both sets are remembered', count($offers), 2);
same('two tabs: the first tab\'s report finds its own set', g3_pick_offer($offers, [['id' => 11, 'wrong' => 0]]), $tabA);
same('two tabs: the second tab\'s report finds its set', g3_pick_offer($offers, [['id' => 14, 'wrong' => 0]]), $tabB);
same('an empty report is checked against the newest set', g3_pick_offer($offers, []), $tabB);
same('nothing remembered -> null', g3_pick_offer([], [['id' => 11]]), null);
$many = [];
for ($i = 0; $i < 8; $i++) {
    $many = g3_remember_offer($many, [$i => 'ram']);
}
same('only the last 5 sets are kept', count($many), 5);
same('the oldest kept set is the 4th one added', $many[0], [3 => 'ram']);
same('the newest set is last', $many[4], [7 => 'ram']);

group('Import map addresses (3D game)');
same('a bare path gets ./', import_map_url('assets/vendor/three.module.min.js'), './assets/vendor/three.module.min.js');
same('a ../ path is kept', import_map_url('../assets/x.js'), '../assets/x.js');
same('a ./ path is kept', import_map_url('./x.js'), './x.js');
same('an absolute path is kept', import_map_url('/bitsy/x.js'), '/bitsy/x.js');
same('a CDN url is kept', import_map_url(THREE_CDN), THREE_CDN);
$v = asset_v('assets/js/game-build3d.js');
ok('a file address gets ?v=<time>', (bool) preg_match('#game-build3d\.js\?v=\d+$#', $v));
same('a missing file gets no version', asset_v('assets/js/nope.js'), url('assets/js/nope.js'));
$mm = g3_module_map();
ok('every 3D module gets a versioned address', count($mm) === count(glob(dirname(__DIR__) . "/assets/js/build3d/*.js")) && count($mm) >= 5 && count(array_filter(array_keys($mm), function ($k) { return strpos($k, 'build3d/parts.js') !== false; })) === 1);
ok('module map addresses are valid import-map addresses', count(array_filter(array_merge(array_keys($mm), array_values($mm)), function ($u) { return import_map_url($u) !== $u; })) === 0);

group('CSV export cells');
same('formula gets an apostrophe', csv_safe_cell('=HYPERLINK("x")'), "'=HYPERLINK(\"x\")");
same('plus sign gets one', csv_safe_cell('+1+1'), "'+1+1");
same('at sign gets one', csv_safe_cell('@SUM(A1)'), "'@SUM(A1)");
same('a leading tab gets one', csv_safe_cell("\tx"), "'\tx");
same('a negative number stays a number', csv_safe_cell('-12.5'), '-12.5');
same('an int is untouched', csv_safe_cell(-3), -3);
same('null is untouched', csv_safe_cell(null), null);
same('plain text is untouched', csv_safe_cell('Juan dela Cruz'), 'Juan dela Cruz');

group('Language files');
$filKeys = translations('fil');
ok('Filipino has translations', count($filKeys) > 100);
$audit = i18n_audit();
foreach ($audit as $code => $a) {
    ok("$code: no empty translations", count($a['empty']) === 0);
    ok("$code: no orphaned translation keys", count($a['orphan']) === 0);
    if ($a['empty']) {
        echo '       empty: ' . implode(' | ', array_slice($a['empty'], 0, 6)) . "\n";
    }
    if ($a['orphan']) {
        echo '       orphaned: ' . implode(' | ', array_slice($a['orphan'], 0, 6)) . "\n";
    }
}

/* ------------------------------------------------------------------- */
/*
 * Integration tests on a throwaway SQLite database (no MySQL server needed).
 * includes/db.php honours the BITSY_DSN env var, so we point it at a temp file,
 * build the real schema (database/bitsy.sql, translated to SQLite) and exercise
 * the DB-backed progress, badge and login-throttle paths. Skipped when the
 * pdo_sqlite extension is not available.
 */
if (extension_loaded('pdo_sqlite')) {
    group('Database integration (SQLite)');

    $dbfile = sys_get_temp_dir() . '/bitsy_it_' . getmypid() . '.sqlite';
    @unlink($dbfile);
    putenv('BITSY_DSN=sqlite:' . $dbfile);

    $built = true;
    foreach (sql_statements((string) file_get_contents(dirname(__DIR__) . '/database/bitsy.sql')) as $stmt) {
        if (preg_match('/^(CREATE\s+DATABASE|USE\b|SET\s+FOREIGN_KEY_CHECKS|DROP\s+TABLE)/i', trim($stmt))) {
            continue;
        }
        try {
            db()->exec(sqlite_ddl($stmt));
        } catch (Throwable $e) {
            $built = false;
            echo '       schema: ' . $e->getMessage() . "\n";
            break;
        }
    }
    ok('the shipped schema builds on SQLite', $built);

    q('INSERT INTO users (full_name, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
        ['Test Learner', 'tester', password_hash('Ab1abcde', PASSWORD_DEFAULT), 'learner', now()]);
    $uid = (int) q_val('SELECT id FROM users WHERE username = ?', ['tester']);
    ok('a learner row can be inserted', $uid > 0);

    ok('baseline is null before the knowledge check', baseline($uid, 1) === null);
    same('no levels unlock before the knowledge check', unlocked_levels($uid, 1), []);

    q('INSERT INTO knowledge_checks (user_id, kind, g1_score, g2_score, g3_score, total_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$uid, 'pre', 60, 0, 0, 60, now()]);
    same('baseline reads the matching part of the pre-check', baseline($uid, 1), 60);
    same('a game the check did not cover is 0', baseline($uid, 2), 0);
    same('a 60% baseline opens Easy and Medium', unlocked_levels($uid, 1), [1, 2]);

    $addScore = function ($game, $level, $score) use ($uid) {
        q('INSERT INTO scores (user_id, game, level, score, correct, total, mistakes, created_at) VALUES (?, ?, ?, ?, 0, 0, 0, ?)',
            [$uid, $game, $level, $score, now()]);
    };
    $addScore(1, 1, 80);
    $addScore(1, 1, 90);
    $addScore(1, 2, 55);
    same('best score keeps the highest per level', best_scores($uid)[1][1], 90);
    same('55 on level 2 does not open level 3', unlocked_levels($uid, 1), [1, 2]);
    $addScore(1, 2, 75);
    same('passing level 2 opens level 3', unlocked_levels($uid, 1), [1, 2, 3]);
    same('game current averages the best scores', game_current(best_scores($uid), 1), 82.5);

    $new1 = award_badges($uid);
    ok('a first play earns the first-steps badge', in_array('first-steps', $new1, true));
    ok('a large gain earns the big-improver badge', in_array('big-improver', $new1, true));
    same('badges are never awarded twice', award_badges($uid), []);
    $addScore(1, 1, 100);
    $new2 = award_badges($uid);
    ok('a perfect score earns the perfect-score badge', in_array('perfect-score', $new2, true));

    $summary = progress_summary($uid);
    same('progress counts the levels played', $summary['levels_played'], 2);
    ok('progress reports the game baseline', $summary['games'][1]['baseline'] === 60);

    q('DELETE FROM users WHERE id = ?', [$uid]);
    same('deleting a learner cascades to their scores', (int) q_val('SELECT COUNT(*) FROM scores WHERE user_id = ?', [$uid]), 0);

    $_SERVER['REMOTE_ADDR'] = '10.0.0.1';
    same('no lock before any failure', login_lock_seconds('bob'), 0);
    for ($i = 0; $i < 5; $i++) {
        login_record_failure('bob');
    }
    ok('five failures lock the account', login_lock_seconds('bob') > 0);
    $_SERVER['REMOTE_ADDR'] = '10.0.0.2';
    same('a different IP is not locked', login_lock_seconds('bob'), 0);
    $_SERVER['REMOTE_ADDR'] = '10.0.0.1';
    login_clear_failures('bob');
    same('a successful login clears the lock', login_lock_seconds('bob'), 0);

    @unlink($dbfile);
} else {
    group('Database integration (SQLite)');
    echo "  skip (pdo_sqlite extension not available)\n";
}

/* ------------------------------------------------------------------- */
echo "\n" . $GLOBALS['checks'] . " checks, " . $GLOBALS['fails'] . " failed\n";
exit($GLOBALS['fails'] === 0 ? 0 : 1);
