<?php
/*
 * Shared helpers: output escaping, redirects, flash messages, and the
 * progress logic (starting levels, unlocking, normalized gain, badges).
 */

// Language support (t(), current_lang(), tr_field(), ...). Loaded here too so
// the test runner, which includes this file directly, has it available.
require_once __DIR__ . '/i18n.php';

function h($s)
{
    return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
}

/** Build a link relative to the Bitsy folder (works from /admin pages too). */
function url($path = '')
{
    return ROOT . $path;
}

function redirect($path)
{
    header('Location: ' . url($path));
    exit;
}

function now()
{
    return date('Y-m-d H:i:s');
}

function flash($msg = null, $type = 'ok')
{
    if ($msg === null) {
        $all = $_SESSION['flash'] ?? [];
        unset($_SESSION['flash']);
        return $all;
    }
    $_SESSION['flash'][] = ['msg' => $msg, 'type' => $type];
}

/**
 * An address the browser accepts in an import map. Import-map addresses must be
 * full URLs or start with "/", "./" or "../"; a bare "assets/..." path is
 * ignored, which stops the 3D game from loading Three.js.
 */
function import_map_url($u)
{
    $u = (string) $u;
    return preg_match('#^([a-z][a-z0-9+.-]*:|/|\./|\.\./)#i', $u) ? $u : './' . $u;
}

/**
 * The address of a file in this app with "?v=<last change time>" added, so a
 * browser fetches it again after an update instead of reusing an old copy.
 */
function asset_v($path)
{
    $file = dirname(__DIR__) . '/' . ltrim((string) $path, '/');
    return url($path) . (is_file($file) ? '?v=' . filemtime($file) : '');
}

/**
 * Import-map entries that give every 3D game module a version, so its
 * imports (./build3d/*.js) are never mixed with stale copies from the cache.
 */
function g3_module_map()
{
    $map = [];
    foreach (glob(dirname(__DIR__) . '/assets/js/build3d/*.js') ?: [] as $file) {
        $rel = 'assets/js/build3d/' . basename($file);
        $map[import_map_url(url($rel))] = import_map_url(asset_v($rel));
    }
    return $map;
}

/** JSON for embedding inside a <script> tag. */
function js_json($data)
{
    return json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE);
}

function json_out($data, $code = 200)
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Proxy addresses whose X-Forwarded-Proto header may be trusted (see config.php). */
function trusted_proxies()
{
    return defined('TRUSTED_PROXIES') ? (array) TRUSTED_PROXIES : [];
}

/** True when the request arrived over HTTPS. */
function is_https()
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    // The reverse-proxy header is only trusted when it came from a proxy we
    // know about. A direct client could otherwise spoof it to flip the Secure
    // cookie flag or HSTS on a plain-HTTP request.
    return isset($_SERVER['HTTP_X_FORWARDED_PROTO'])
        && in_array($_SERVER['REMOTE_ADDR'] ?? '', trusted_proxies(), true)
        && strtolower((string) $_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https';
}

/**
 * Per-request nonce for inline <script> blocks. Created once per request and
 * echoed both into the CSP header and into each inline script's nonce
 * attribute, so the policy can drop script-src 'unsafe-inline'.
 */
function csp_nonce()
{
    static $nonce = null;
    if ($nonce === null) {
        $nonce = rtrim(strtr(base64_encode(random_bytes(18)), '+/', '-_'), '=');
    }
    return $nonce;
}

/** Baseline browser-hardening headers. Call once, before any page output. */
function send_security_headers()
{
    if (headers_sent()) {
        return;
    }
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: geolocation=(), microphone=(), camera=()');
    $nonce = csp_nonce();
    header(
        "Content-Security-Policy: default-src 'self'; "
        . "script-src 'self' 'nonce-$nonce' https://cdn.jsdelivr.net; "
        . "style-src 'self' 'unsafe-inline'; "
        . "img-src 'self' data: blob:; "
        . "font-src 'self' data:; "
        . "connect-src 'self' https://cdn.jsdelivr.net; "
        . "media-src 'self' blob:; "
        . "worker-src 'self' blob:; "
        . "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    );
    if (is_https()) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

function first_name($full)
{
    $parts = preg_split('/\s+/', trim((string) $full));
    return $parts[0] ?? $full;
}

/**
 * True when a session last active at $lastActive (a unix time) has been idle
 * longer than $minutes. A missing timestamp is treated as "just now".
 */
function session_timed_out($lastActive, $now, $minutes)
{
    if ($lastActive === null) {
        return false;
    }
    return ($now - (int) $lastActive) > $minutes * 60;
}

/** Passwords that are too common to allow. Compared in lower case. */
function common_passwords()
{
    return [
        'password', 'password1', 'password123', '12345678', '123456789', '1234567890',
        'qwertyuiop', 'qwerty123', 'letmein123', 'iloveyou', 'admin123', 'welcome1',
        'football', 'baseball', 'sunshine', 'princess', 'abc12345', 'monkey123',
    ];
}

/**
 * Check a new password. Returns a friendly message when it is too weak, or null
 * when it is fine. A password is rejected if it contains the username or name.
 * Used everywhere a password is set, so the rules stay the same.
 */
function password_problem($password, $username = '', $name = '')
{
    $password = (string) $password;
    if (strlen($password) < 8) {
        return 'Your password needs at least 8 characters.';
    }
    if (strlen($password) > 200) {
        return 'That password is too long. Keep it under 200 characters.';
    }
    if (!preg_match('/[a-z]/i', $password) || !preg_match('/\d/', $password)) {
        return 'Please add at least one letter and one number.';
    }
    $lower = strtolower($password);
    if (in_array($lower, common_passwords(), true)) {
        return 'That password is too common. Please pick another one.';
    }
    foreach ([$username, $name] as $part) {
        $part = strtolower(trim((string) $part));
        if (mb_strlen($part) >= 3 && strpos($lower, $part) !== false) {
            return 'Please do not use your name or username inside the password.';
        }
    }
    return null;
}

/**
 * Make one CSV cell safe to open in a spreadsheet. Text that starts with
 * = + - @ (or a tab / carriage return) would run as a formula in Excel or
 * Google Sheets, so it gets a leading apostrophe. Numbers are left alone,
 * so negative scores and gains stay numeric.
 */
function csv_safe_cell($value)
{
    if ($value === null || is_int($value) || is_float($value) || is_bool($value)) {
        return $value;
    }
    $value = (string) $value;
    if ($value !== '' && is_numeric($value)) {
        return $value;
    }
    if ($value !== '' && strpos("=+-@\t\r", $value[0]) !== false) {
        return "'" . $value;
    }
    return $value;
}

/* ---------------------------------------------------------------------
 * Audit log
 * ------------------------------------------------------------------- */

/**
 * Record an admin action in the audit_log table. Best-effort: if the table
 * is missing or the insert fails, the action still goes through, so logging
 * never breaks a page. $detail is trimmed to fit the column.
 */
function audit_log($action, $detail = '')
{
    try {
        $me = current_user();
        q('INSERT INTO audit_log (actor_id, actor_username, actor_role, action, detail, ip, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
                $me ? (int) $me['id'] : null,
                $me['username'] ?? null,
                $me['role'] ?? null,
                (string) $action,
                mb_substr((string) $detail, 0, 255),
                $_SERVER['REMOTE_ADDR'] ?? null,
                now(),
            ]);
    } catch (Throwable $e) {
        // Logging must never break the page.
    }
}

/* ---------------------------------------------------------------------
 * Items (parts, devices, cables)
 * ------------------------------------------------------------------- */

/** Shape an item row for the games (adds the picture URL, applies translations). */
function item_for_game(array $r)
{
    return [
        'id' => (int) $r['id'],
        'slug' => $r['slug'],
        'name' => tr_field($r, 'name'),
        'category' => $r['category'],
        'device_class' => $r['device_class'],
        'description' => tr_field($r, 'description'),
        'icon' => $r['icon'],
        'image' => $r['image_path'] ? url($r['image_path']) : null,
        'port_name' => tr_field($r, 'port_name'),
        'port_icon' => $r['port_icon'],
    ];
}

function slugify($text)
{
    $s = strtolower(trim((string) $text));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    $s = trim($s, '-');
    return $s !== '' ? substr($s, 0, 50) : 'item';
}

/* ---------------------------------------------------------------------
 * Knowledge check and levels
 * ------------------------------------------------------------------- */

/** Latest knowledge check of a kind ('pre' or 'post'), or null. */
function knowledge_check($uid, $kind = 'pre')
{
    return q_row('SELECT * FROM knowledge_checks WHERE user_id = ? AND kind = ? ORDER BY id DESC LIMIT 1', [(int) $uid, $kind]);
}

/** Baseline for a game = that game's part of the starting knowledge check (0-100). */
function baseline($uid, $game)
{
    $kc = knowledge_check($uid, 'pre');
    return $kc ? (int) $kc['g' . (int) $game . '_score'] : null;
}

/** Starting level from a knowledge-check part score: 0-25% Easy, 50-75% Medium, 100% Hard. */
function start_level_from_score($score)
{
    if ($score >= 100) {
        return 3;
    }
    if ($score >= 50) {
        return 2;
    }
    return 1;
}

/** Best score per game and level: [game][level] => score. */
function best_scores($uid)
{
    $out = [1 => [], 2 => [], 3 => []];
    $rows = q_all('SELECT game, level, MAX(score) AS best FROM scores WHERE user_id = ? GROUP BY game, level', [(int) $uid]);
    foreach ($rows as $r) {
        $out[(int) $r['game']][(int) $r['level']] = (int) $r['best'];
    }
    return $out;
}

/** Levels a learner may play in a game. */
function unlocked_levels($uid, $game, $best = null)
{
    $base = baseline($uid, $game);
    if ($base === null) {
        return [];
    }
    $best = $best ?? best_scores($uid);
    $start = start_level_from_score($base);
    $levels = [];
    foreach ([1, 2, 3] as $lv) {
        $prevPassed = $lv > 1 && isset($best[$game][$lv - 1]) && $best[$game][$lv - 1] >= PASS_MARK;
        if ($lv <= $start || $prevPassed || isset($best[$game][$lv])) {
            $levels[] = $lv;
        }
    }
    return $levels;
}

/** Current score in a game = average of the best score of each level played so far. */
function game_current($best, $game)
{
    if (empty($best[$game])) {
        return null;
    }
    return round(array_sum($best[$game]) / count($best[$game]), 1);
}

/**
 * Normalized gain (Hake, 1998): (current - baseline) / (100 - baseline), as a percent.
 * Returns null when it cannot be computed (no score yet, or baseline already 100).
 */
function normalized_gain($current, $baseline)
{
    if ($current === null || $baseline === null || $baseline >= 100) {
        return null;
    }
    return round(($current - $baseline) / (100 - $baseline) * 100, 1);
}

/** 72.50 -> "72.5", 100.0 -> "100" */
function fmt_num($n)
{
    return rtrim(rtrim(number_format((float) $n, 1, '.', ''), '0'), '.');
}

function gain_text($gain, $baseline = null)
{
    if ($gain === null) {
        return $baseline !== null && $baseline >= 100 ? t('Already 100% at the start') : t('Not played yet');
    }
    return ($gain > 0 ? '+' : '') . fmt_num($gain) . '%';
}

/** Everything the progress pages need for one learner. */
function progress_summary($uid)
{
    $best = best_scores($uid);
    $pre = knowledge_check($uid, 'pre');
    $games = [];
    foreach (games() as $g => $info) {
        $base = $pre ? (int) $pre['g' . $g . '_score'] : null;
        $cur = game_current($best, $g);
        $games[$g] = [
            'baseline' => $base,
            'current' => $cur,
            'gain' => normalized_gain($cur, $base),
            'best' => $best[$g],
            'unlocked' => $pre ? unlocked_levels($uid, $g, $best) : [],
            'start_level' => $base !== null ? start_level_from_score($base) : null,
        ];
    }
    $played = 0;
    $passed = 0;
    foreach ($best as $levels) {
        foreach ($levels as $s) {
            $played++;
            if ($s >= PASS_MARK) {
                $passed++;
            }
        }
    }
    // Overall: averages across the games that have been played.
    $bases = [];
    $curs = [];
    foreach ($games as $g) {
        if ($g['current'] !== null && $g['baseline'] !== null) {
            $bases[] = $g['baseline'];
            $curs[] = $g['current'];
        }
    }
    $overallBase = $bases ? round(array_sum($bases) / count($bases), 1) : null;
    $overallCur = $curs ? round(array_sum($curs) / count($curs), 1) : null;

    return [
        'pre' => $pre,
        'post' => knowledge_check($uid, 'post'),
        'games' => $games,
        'levels_played' => $played,
        'levels_passed' => $passed,
        'all_played' => $played === 9,
        'every_game_started' => !empty($best[1]) && !empty($best[2]) && !empty($best[3]),
        'overall_baseline' => $overallBase,
        'overall_current' => $overallCur,
        'overall_gain' => normalized_gain($overallCur, $overallBase),
    ];
}

/* ---------------------------------------------------------------------
 * Badges
 * ------------------------------------------------------------------- */

function user_badges($uid)
{
    $rows = q_all('SELECT badge_key, earned_at FROM user_badges WHERE user_id = ?', [(int) $uid]);
    $out = [];
    foreach ($rows as $r) {
        $out[$r['badge_key']] = $r['earned_at'];
    }
    return $out;
}

/**
 * Check every badge rule and give the learner any new badges.
 * $ctx['fixer'] is true when the level just played had all problems fixed first try.
 * Returns the keys of newly earned badges.
 */
function award_badges($uid, array $ctx = [])
{
    $have = user_badges($uid);
    $best = best_scores($uid);
    $passed = function ($g, $l) use ($best) {
        return isset($best[$g][$l]) && $best[$g][$l] >= PASS_MARK;
    };
    $allPassed = function ($g) use ($passed) {
        return $passed($g, 1) && $passed($g, 2) && $passed($g, 3);
    };
    $maxScore = 0;
    $anyPlayed = false;
    foreach ($best as $levels) {
        foreach ($levels as $s) {
            $anyPlayed = true;
            $maxScore = max($maxScore, $s);
        }
    }
    $bigGain = false;
    foreach ([1, 2, 3] as $g) {
        $gain = normalized_gain(game_current($best, $g), baseline($uid, $g));
        if ($gain !== null && $gain >= 50) {
            $bigGain = true;
        }
    }

    $rules = [
        'first-steps' => $anyPlayed,
        'part-spotter' => $allPassed(1),
        'sorting-star' => $allPassed(2),
        'pc-builder' => $allPassed(3),
        'perfect-score' => $maxScore >= 100,
        'fixer' => !empty($ctx['fixer']),
        'big-improver' => $bigGain,
        'graduate' => $allPassed(1) && $allPassed(2) && $allPassed(3),
    ];

    $new = [];
    foreach ($rules as $key => $ok) {
        if ($ok && !isset($have[$key])) {
            q('INSERT INTO user_badges (user_id, badge_key, earned_at) VALUES (?, ?, ?)', [(int) $uid, $key, now()]);
            $new[] = $key;
        }
    }
    return $new;
}

/* ---------------------------------------------------------------------
 * System Usability Scale
 * ------------------------------------------------------------------- */

function sus_statements()
{
    return [
        1 => t('I think that I would like to use this system frequently.'),
        2 => t('I found the system unnecessarily complex.'),
        3 => t('I thought the system was easy to use.'),
        4 => t('I think that I would need the support of a technical person to be able to use this system.'),
        5 => t('I found the various functions in this system were well integrated.'),
        6 => t('I thought there was too much inconsistency in this system.'),
        7 => t('I would imagine that most people would learn to use this system very quickly.'),
        8 => t('I found the system very cumbersome to use.'),
        9 => t('I felt very confident using the system.'),
        10 => t('I needed to learn a lot of things before I could get going with this system.'),
    ];
}

/** SUS score 0-100: odd items (answer - 1), even items (5 - answer), sum x 2.5. */
function sus_score(array $answers)
{
    $sum = 0;
    for ($i = 1; $i <= 10; $i++) {
        $a = (int) $answers[$i];
        $sum += ($i % 2 === 1) ? ($a - 1) : (5 - $a);
    }
    return $sum * 2.5;
}

/** A SUS score of about 68 is usually treated as average. */
function sus_grade($score)
{
    if ($score === null) return '';
    return $score >= 68 ? 'Above average' : 'Below average';
}

/* ---------------------------------------------------------------------
 * Consent and demographics (collected once, at sign-up)
 * ------------------------------------------------------------------- */

// Bump this when the consent wording changes, so responses can be matched to it.
define('CONSENT_VERSION', '1');

/** Age groups. The band decides whether an adult consent or a minor assent is shown. */
function age_bands()
{
    return [
        'under13' => 'Under 13',
        '13-17' => '13 to 17',
        '18plus' => '18 or older',
    ];
}

/** Anyone under 18 is a minor, so a parent or guardian must agree as well. */
function is_minor($age_band)
{
    return $age_band === 'under13' || $age_band === '13-17';
}

function grade_levels()
{
    return [
        'primary' => 'Primary / elementary school',
        'junior' => 'Junior high school',
        'senior' => 'Senior high school',
        'college' => 'College / university',
        'other' => 'Not in school / other',
    ];
}

function experience_levels()
{
    return [
        'none' => 'Never used or built one before',
        'some' => 'A little',
        'lots' => 'A lot',
    ];
}

/** Turn a stored demographic code into its readable label (blank if unknown). */
function option_label(array $options, $key)
{
    return $options[$key] ?? '';
}

/* ---------------------------------------------------------------------
 * Game order: Identification (1) -> Classification (2) -> Build-a-PC (3).
 * A game is finished when all three of its levels are passed (PASS_MARK).
 * Finishing a game opens the next one.
 * ------------------------------------------------------------------- */

/** True when every level (Easy, Medium, Hard) of a game was passed. $bestLevels is [level => best score]. */
function game_finished(array $bestLevels)
{
    foreach ([1, 2, 3] as $lv) {
        if (!isset($bestLevels[$lv]) || $bestLevels[$lv] < PASS_MARK) {
            return false;
        }
    }
    return true;
}

/**
 * Which games a learner may enter: [1 => bool, 2 => bool, 3 => bool].
 * Game 1 needs the knowledge check. Game 2 needs Game 1 finished. Game 3 needs Game 2 finished.
 * A game that already has scores stays open, so learners who played before this rule are not locked out.
 */
function games_open_state($hasPre, array $best)
{
    $open = [1 => (bool) $hasPre, 2 => false, 3 => false];
    foreach ([2, 3] as $g) {
        $open[$g] = ($open[$g - 1] && game_finished($best[$g - 1] ?? [])) || !empty($best[$g]);
    }
    return $open;
}

function games_open($uid)
{
    return games_open_state(knowledge_check($uid, 'pre') !== null, best_scores($uid));
}

/** The earlier game that must be finished before $game can be played, or null. */
function game_blocker($game, array $best)
{
    for ($g = 1; $g < $game; $g++) {
        if (!game_finished($best[$g] ?? [])) {
            return $g;
        }
    }
    return null;
}

/** The level to play next in a game: the first open level that is not passed yet, otherwise Easy. */
function game_entry_level(array $bestLevels, array $unlocked)
{
    foreach ([1, 2, 3] as $lv) {
        if (in_array($lv, $unlocked, true) && (!isset($bestLevels[$lv]) || $bestLevels[$lv] < PASS_MARK)) {
            return $lv;
        }
    }
    return 1;
}
