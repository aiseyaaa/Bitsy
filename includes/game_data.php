<?php
/*
 * Fixed game information: the three games, their levels, badges and the
 * parts of the 3D computer that troubleshooting scenarios can use.
 */

function games()
{
    return [
        1 => [
            'name' => t('Identification'),
            'tagline' => t('Name that part'),
            'desc' => t('Identify parts, devices and cables, match cables to ports, and learn what each one does.'),
            'color' => '#3a7bfd',
            'levels' => [1 => t('Peripherals and common devices'), 2 => t('System unit parts'), 3 => t('Cables and ports')],
        ],
        2 => [
            'name' => t('Classification'),
            'tagline' => t('Sort it out'),
            'desc' => t('Sort each device into Input, Output or Storage.'),
            'color' => '#ff7a45',
            'levels' => [1 => t('Clear examples'), 2 => t('Everyday devices'), 3 => t('Less obvious devices')],
        ],
        3 => [
            'name' => t('Build-a-PC 3D'),
            'tagline' => t('Build and fix'),
            'desc' => t('Put a 3D computer together, press Power On, then find and fix what is wrong.'),
            'color' => '#2bb5a0',
            'levels' => [1 => t('Peripheral devices'), 2 => t('Motherboard components'), 3 => t('Full system unit with power and data cables')],
        ],
    ];
}

function level_names()
{
    return [1 => t('Easy'), 2 => t('Medium'), 3 => t('Hard')];
}

function category_names()
{
    return ['peripheral' => t('Peripheral / device'), 'system_unit' => t('System unit part'), 'cable' => t('Cable')];
}

function class_names()
{
    return ['input' => t('Input'), 'output' => t('Output'), 'storage' => t('Storage'), 'none' => t('Not a device type (not used in Game 2)')];
}

/*
 * Parts of the 3D computer, and the levels where each part is in the scene.
 * Troubleshooting scenarios must use one of these. The 3D scene itself is in
 * assets/js/game-build3d.js.
 */
function g3_components()
{
    return [
        'monitor' => ['name' => t('Monitor (video cable)'), 'levels' => [1, 2, 3]],
        'keyboard' => ['name' => t('Keyboard'), 'levels' => [1, 2, 3]],
        'mouse' => ['name' => t('Mouse'), 'levels' => [1, 2, 3]],
        'speakers' => ['name' => t('Speakers'), 'levels' => [1, 2, 3]],
        'power-cable' => ['name' => t('Power cable'), 'levels' => [1, 2, 3]],
        'motherboard' => ['name' => t('Motherboard'), 'levels' => [2, 3]],
        'psu' => ['name' => t('Power supply (PSU)'), 'levels' => [2, 3]],
        'atx-24pin' => ['name' => t('24-pin ATX power cable'), 'levels' => [2, 3]],
        'cpu' => ['name' => t('CPU'), 'levels' => [2, 3]],
        'cpu-cooler' => ['name' => t('CPU cooler'), 'levels' => [2, 3]],
        'ram' => ['name' => t('RAM'), 'levels' => [2, 3]],
        'gpu' => ['name' => t('Graphics card (GPU)'), 'levels' => [2, 3]],
        'ssd' => ['name' => t('SSD (M.2)'), 'levels' => [2]],
        'hdd' => ['name' => t('Hard disk drive'), 'levels' => [3]],
        'sata-cable' => ['name' => t('SATA data cable'), 'levels' => [3]],
    ];
}

/** Parts the learner places in each 3D level (used to log which parts are missed). */
function g3_tray($level)
{
    $trays = [
        1 => ['monitor', 'keyboard', 'mouse', 'speakers', 'power-cable'],
        2 => ['cpu', 'cpu-cooler', 'ram', 'ssd', 'gpu'],
        3 => ['motherboard', 'psu', 'cpu', 'cpu-cooler', 'ram', 'gpu', 'hdd', 'atx-24pin', 'sata-cable', 'power-cable'],
    ];
    return $trays[$level] ?? [];
}

/** How many spots a part has to be plugged into (mirrors ENDS in game-build3d.js). */
function g3_ends($slug)
{
    return $slug === 'sata-cable' ? 2 : 1;
}

/*
 * Which parts each slot accepts, and which slots belong to each level.
 * This mirrors the SLOTS map in assets/js/game-build3d.js. The server uses it
 * to check a learner's 3D build itself instead of trusting the browser.
 * Returns: slotId => [list of slugs it accepts].
 */
function g3_slots($level)
{
    $accepts = [
        'port-usb1' => ['keyboard', 'mouse'],
        'port-usb2' => ['keyboard', 'mouse'],
        'port-lan' => [],
        'port-hdmi' => ['monitor'],
        'port-audio' => ['speakers'],
        'port-power' => ['power-cable'],
        'mb-standoffs' => ['motherboard'],
        'psu-bay' => ['psu'],
        'drive-bay' => ['hdd'],
        'cpu-socket' => ['cpu'],
        'cooler-mount' => ['cpu-cooler'],
        'ram-slot-1' => ['ram'],
        'ram-slot-2' => ['ram'],
        'm2-slot' => ['ssd'],
        'pcie-slot' => ['gpu'],
        'mb-24pin' => ['atx-24pin'],
        'mb-sata' => ['sata-cable'],
        'hdd-sata' => ['sata-cable'],
    ];
    $byLevel = [
        1 => ['port-usb1', 'port-usb2', 'port-lan', 'port-hdmi', 'port-audio', 'port-power'],
        2 => ['cpu-socket', 'cooler-mount', 'ram-slot-1', 'ram-slot-2', 'm2-slot', 'pcie-slot'],
        3 => ['mb-standoffs', 'psu-bay', 'drive-bay', 'cpu-socket', 'cooler-mount', 'ram-slot-1', 'ram-slot-2',
              'pcie-slot', 'mb-24pin', 'mb-sata', 'hdd-sata', 'port-power'],
    ];
    $out = [];
    foreach ($byLevel[$level] ?? [] as $id) {
        $out[$id] = $accepts[$id] ?? [];
    }
    return $out;
}

/*
 * Check a learner's finished 3D build. $placements is slotId => slug, exactly
 * as the browser reports it. A part counts as correctly installed only when
 * every end of it sits in a slot, within this level, that accepts it.
 * Returns ['correct' => int, 'total' => int, 'parts' => [['slug'=>, 'ok'=>], ...]].
 */
function g3_check_build($level, array $placements)
{
    $slots = g3_slots($level);
    $correct = 0;
    $total = 0;
    $parts = [];
    foreach (g3_tray($level) as $slug) {
        // Where did this part end up? Only slots that belong to this level count.
        $mine = [];
        foreach ($slots as $slotId => $accepts) {
            if (isset($placements[$slotId]) && (string) $placements[$slotId] === $slug) {
                $mine[] = $slotId;
            }
        }
        $ok = count($mine) >= g3_ends($slug);
        foreach ($mine as $slotId) {
            if (!in_array($slug, $slots[$slotId], true)) {
                $ok = false;                // put in a slot that does not accept it
                break;
            }
        }
        $total++;
        if ($ok) {
            $correct++;
        }
        $parts[] = ['slug' => $slug, 'ok' => $ok];
    }
    return ['correct' => $correct, 'total' => $total, 'parts' => $parts];
}

/*
 * How many answers a Game 1 level asks for. This mirrors the step list in
 * assets/js/game-identification.js: up to 8 questions (6 on Hard), and on Hard
 * a final round that matches up to 5 cables to their ports.
 */
function g1_expected_units($level, $poolCount, $matchableCount)
{
    $n = min($level === 3 ? 6 : 8, (int) $poolCount);
    if ($level === 3 && $matchableCount >= 2) {
        $n += min(5, (int) $matchableCount);
    }
    return $n;
}

/*
 * Score the answers of a Game 1 or Game 2 level on the server.
 *
 * $pool     item_id => what is correct. Game 1: true (the right choice is the
 *           item itself). Game 2: the item's device class (input|output|storage).
 * $known    Game 1 only: set of real item ids that may be offered as a choice.
 * $matchable Game 1 only: set of item ids in this level that have a port, i.e.
 *           that can also appear in the Hard "match the port" round.
 *
 * The score is always out of the number of answers the level asks for, so
 * sending only the answers you know, or the same right answer many times,
 * cannot raise it. Each item may be counted once (twice on Game 1 Hard for an
 * item that can appear both as a question and in the match round); repeats
 * beyond that are ignored. Questions that were not answered count as wrong.
 *
 * Returns ['correct' => int, 'total' => int, 'attempts' => [[item_id, 0|1], ...]].
 */
function score_choice_answers($game, $level, array $answers, array $pool, array $known = [], array $matchable = [])
{
    $classes = ['input' => true, 'output' => true, 'storage' => true];
    $matchCount = 0;
    if ($game === 1) {
        $matchCount = count(array_intersect_key($matchable, $pool));
        $expected = g1_expected_units($level, count($pool), $matchCount);
    } else {
        $expected = count($pool);
    }

    $seen = [];
    $correct = 0;
    $counted = 0;
    $attempts = [];
    foreach ($answers as $a) {
        if (!is_array($a) || $counted >= $expected) {
            continue;
        }
        $id = (int) ($a['item_id'] ?? 0);
        if (!isset($pool[$id])) {
            continue;                       // not part of this level
        }
        $maxTimes = ($game === 1 && $level === 3 && $matchCount >= 2 && isset($matchable[$id])) ? 2 : 1;
        if (($seen[$id] ?? 0) >= $maxTimes) {
            continue;                       // already counted as often as it can appear
        }
        if ($game === 1) {
            $choice = (int) ($a['choice'] ?? 0);
            if (!isset($known[$choice])) {
                continue;                   // the chosen option is not a real item
            }
            $ok = ($choice === $id);
        } else {
            $bin = (string) ($a['bin'] ?? '');
            if (!isset($classes[$bin])) {
                continue;                   // not Input / Output / Storage
            }
            $ok = ($pool[$id] === $bin);
        }
        // "First try" can only ever cost points, never add them.
        if ($ok && array_key_exists('first_try', $a) && $a['first_try'] === false) {
            $ok = false;
        }
        $seen[$id] = ($seen[$id] ?? 0) + 1;
        $counted++;
        if ($ok) {
            $correct++;
        }
        $attempts[] = [$id, $ok ? 1 : 0];
    }

    // Game 2 shows every item of the level, so an item left out was not sorted.
    if ($game === 2 && $counted > 0) {
        foreach ($pool as $id => $unused) {
            if (!isset($seen[$id])) {
                $attempts[] = [(int) $id, 0];
            }
        }
    }

    return [
        'correct' => $correct,
        // Nothing valid sent at all stays 0 so the caller can reject it.
        'total' => $counted === 0 ? 0 : max($counted, $expected),
        'attempts' => $attempts,
    ];
}

/*
 * Which troubleshooting problems a Game 3 level must report, and how each went.
 *
 * $offered  scenario_id => fault_component for the problems this level gave
 *           the learner (remembered in the session by play.php).
 * $placed   slugs the learner placed anywhere in the build. The game skips a
 *           problem whose broken part was never placed, so the server does too.
 * $sent     what the browser reported: [ ['id' => , 'wrong' => ], ... ].
 *
 * Returns scenario_id => number of wrong guesses (0-9), or null when a problem
 * the learner had to solve was not reported (it scores nothing).
 */
function g3_scenario_results(array $offered, array $placed, array $sent)
{
    $placedSet = array_flip(array_map('strval', $placed));
    $reported = [];
    foreach ($sent as $s) {
        if (!is_array($s)) {
            continue;
        }
        $id = (int) ($s['id'] ?? 0);
        if (isset($offered[$id]) && !array_key_exists($id, $reported)) {
            $reported[$id] = max(0, min(9, (int) ($s['wrong'] ?? 0)));
        }
    }
    $out = [];
    foreach ($offered as $id => $component) {
        if (isset($placedSet[(string) $component])) {
            $out[(int) $id] = $reported[$id] ?? null;
        }
    }
    return $out;
}

/*
 * Add one set of troubleshooting problems (scenario_id => fault_component) to
 * the list a level keeps in the session, newest last, keeping at most $keep.
 */
function g3_remember_offer(array $offers, array $offer, $keep = 5)
{
    $offers = array_values(array_filter($offers, 'is_array'));
    $offers[] = $offer;
    return array_slice($offers, -$keep);
}

/*
 * Pick which remembered set of problems a Game 3 report belongs to: the set
 * that contains the most of the reported scenario ids, the newest on a tie.
 * Every set still has to be fully reported, so the choice cannot help a
 * learner skip problems. Returns null when nothing is remembered.
 */
function g3_pick_offer(array $offers, array $sent)
{
    $ids = [];
    foreach ($sent as $s) {
        if (is_array($s) && isset($s['id'])) {
            $ids[(int) $s['id']] = true;
        }
    }
    $best = null;
    $bestHits = -1;
    foreach ($offers as $offer) {
        if (!is_array($offer)) {
            continue;
        }
        $hits = count(array_intersect_key($offer, $ids));
        if ($hits >= $bestHits) {          // >= so the newest wins a tie
            $best = $offer;
            $bestHits = $hits;
        }
    }
    return $best;
}

/*
 * Game 3 level score from the build mistakes and the troubleshooting results
 * of g3_scenario_results(). Building is worth 50 points (minus 10 per mistake)
 * and troubleshooting 50 (full points first try, then 60% / 30% / 10%; an
 * unreported problem scores nothing). A level with no problem to solve is
 * scored on the build alone.
 */
function g3_level_score($buildMistakes, array $scenarioResults)
{
    $n = count($scenarioResults);
    if ($n === 0) {
        return max(0, min(100, 100 - 20 * $buildMistakes));
    }
    $points = max(0, 50 - 10 * $buildMistakes);
    foreach ($scenarioResults as $wrong) {
        $factor = $wrong === null ? 0 : ([1, 0.6, 0.3][$wrong] ?? 0.1);
        $points += (50 / $n) * $factor;
    }
    return max(0, min(100, (int) round($points)));
}

function fault_types()
{
    return [
        'unplugged' => t('Unplugged (cable is out)'),
        'loose' => t('Loose (not pushed in fully)'),
        'missing' => t('Missing (part is not there)'),
        'switched_off' => t('Switched off (power supply only)'),
    ];
}

/** Built-in drawings in assets/js/icons.js that the admin can pick. */
function icon_keys()
{
    return [
        'monitor', 'keyboard', 'mouse', 'system-unit', 'printer', 'microphone', 'flash-drive', 'speakers', 'webcam',
        'headphones', 'game-controller', 'scanner', 'projector', 'memory-card', 'graphics-tablet', 'barcode-reader',
        'motherboard', 'cpu', 'ram', 'ssd', 'hdd', 'psu', 'gpu', 'cpu-cooler', 'case-fan', 'optical-drive',
        'usb-cable', 'usb-c-cable', 'hdmi-cable', 'vga-cable', 'displayport-cable', 'ethernet-cable', 'audio-cable',
        'power-cable', 'sata-cable', 'atx-24pin', 'chip',
    ];
}

function port_icon_keys()
{
    return [
        'port-usb-a', 'port-usb-c', 'port-hdmi', 'port-vga', 'port-displayport', 'port-ethernet', 'port-audio',
        'port-power', 'port-sata', 'port-24pin',
    ];
}

function badges()
{
    return [
        'first-steps' => ['name' => t('First Steps'), 'desc' => t('Finish your first level.'), 'color' => '#2bb5a0', 'glyph' => 'star'],
        'part-spotter' => ['name' => t('Part Spotter'), 'desc' => t('Pass all three Identification levels.'), 'color' => '#3a7bfd', 'glyph' => 'eye'],
        'sorting-star' => ['name' => t('Sorting Star'), 'desc' => t('Pass all three Classification levels.'), 'color' => '#ff7a45', 'glyph' => 'boxes'],
        'pc-builder' => ['name' => t('PC Builder'), 'desc' => t('Pass all three Build-a-PC levels.'), 'color' => '#7c5cff', 'glyph' => 'wrench'],
        'perfect-score' => ['name' => t('Perfect Score'), 'desc' => t('Score 100% on any level.'), 'color' => '#f2a900', 'glyph' => 'hundred'],
        'fixer' => ['name' => t('Fixer'), 'desc' => t('Fix every troubleshooting problem in a level on the first try.'), 'color' => '#e5484d', 'glyph' => 'bolt'],
        'big-improver' => ['name' => t('Big Improver'), 'desc' => t('Reach 50% improvement or more in a game.'), 'color' => '#2e9e6b', 'glyph' => 'arrow'],
        'graduate' => ['name' => t('Bitsy Graduate'), 'desc' => t('Pass all nine levels.'), 'color' => '#1d2340', 'glyph' => 'cap'],
    ];
}

function badge_svg($key, $size = 64, $earned = true)
{
    $b = badges()[$key] ?? null;
    if (!$b) {
        return '';
    }
    $c = $earned ? $b['color'] : '#c9ccd8';
    $glyphs = [
        'star' => '<path d="M50 30 l6 13 14 1.5 -10.5 9.5 3 14 -12.5 -7 -12.5 7 3 -14 -10.5 -9.5 14 -1.5z" fill="#fff"/>',
        'eye' => '<path d="M28 52 C36 40 64 40 72 52 C64 64 36 64 28 52Z" fill="#fff"/><circle cx="50" cy="52" r="7" fill="' . $c . '"/>',
        'boxes' => '<rect x="30" y="50" width="17" height="15" rx="2" fill="#fff"/><rect x="53" y="50" width="17" height="15" rx="2" fill="#fff"/><rect x="41.5" y="33" width="17" height="15" rx="2" fill="#fff"/>',
        'wrench' => '<path d="M62 32 a11 11 0 0 0 -13 14 L31 64 l5 5 18 -18 a11 11 0 0 0 14 -13 l-7 7 -6 -1 -1 -6z" fill="#fff"/>',
        'hundred' => '<text x="50" y="60" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="22" fill="#fff">100</text>',
        'bolt' => '<path d="M54 30 L36 55 H48 L44 72 L64 46 H52Z" fill="#fff"/>',
        'arrow' => '<path d="M50 30 L68 50 H57 V70 H43 V50 H32Z" fill="#fff"/>',
        'cap' => '<path d="M50 34 L74 45 50 56 26 45Z" fill="#fff"/><path d="M36 50 V60 C42 66 58 66 64 60 V50 L50 57Z" fill="#fff"/>',
    ];
    $g = $glyphs[$b['glyph']] ?? '';
    return '<svg class="badge-svg' . ($earned ? '' : ' is-locked') . '" width="' . (int) $size . '" height="' . (int) $size
        . '" viewBox="0 0 100 100" role="img" aria-label="' . h($b['name']) . '">'
        . '<path d="M34 74 L26 96 L38 90 L44 100 L50 80Z M66 74 L74 96 L62 90 L56 100 L50 80Z" fill="' . ($earned ? '#1d2340' : '#b4b8c7') . '"/>'
        . '<circle cx="50" cy="50" r="34" fill="' . $c . '" stroke="#1d2340" stroke-width="4"/>'
        . '<circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="3 4"/>'
        . $g . '</svg>';
}

/** Bitsy the mascot: a friendly little computer chip. */
function mascot_svg($size = 48, $mood = 'happy')
{
    $mouth = $mood === 'wow'
        ? '<ellipse cx="50" cy="62" rx="6" ry="7" fill="#1d2340"/>'
        : '<path d="M40 59 Q50 69 60 59" fill="none" stroke="#1d2340" stroke-width="4" stroke-linecap="round"/>';
    return '<svg class="mascot" xmlns="http://www.w3.org/2000/svg" width="' . (int) $size . '" height="' . (int) $size . '" viewBox="0 0 100 100" aria-hidden="true">'
        . '<g stroke="#1d2340" stroke-width="4" stroke-linecap="round">'
        . '<path d="M50 18 V8"/><path d="M14 38 H6 M14 52 H6 M14 66 H6 M86 38 H94 M86 52 H94 M86 66 H94 M34 86 V94 M50 86 V94 M66 86 V94"/>'
        . '</g>'
        . '<circle cx="50" cy="8" r="6" fill="#ff7a45" stroke="#1d2340" stroke-width="3"/>'
        . '<rect x="14" y="18" width="72" height="68" rx="16" fill="#2bb5a0" stroke="#1d2340" stroke-width="4"/>'
        . '<rect x="24" y="28" width="52" height="46" rx="10" fill="#eafff9" stroke="#1d2340" stroke-width="3"/>'
        . '<circle cx="40" cy="46" r="5" fill="#1d2340"/><circle cx="60" cy="46" r="5" fill="#1d2340"/>'
        . '<circle cx="41.5" cy="44.5" r="1.6" fill="#fff"/><circle cx="61.5" cy="44.5" r="1.6" fill="#fff"/>'
        . '<circle cx="32" cy="57" r="4" fill="#ff9d7a" opacity=".8"/><circle cx="68" cy="57" r="4" fill="#ff9d7a" opacity=".8"/>'
        . $mouth . '</svg>';
}

function lock_svg()
{
    return '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/>'
        . '<path d="M8 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>';
}

function stars_html($score)
{
    $n = $score === null ? 0 : ($score >= 90 ? 3 : ($score >= PASS_MARK ? 2 : 1));
    $out = '<span class="stars" aria-label="' . $n . ' of 3 stars">';
    for ($i = 1; $i <= 3; $i++) {
        $out .= '<svg width="18" height="18" viewBox="0 0 24 24" class="' . ($i <= $n ? 'on' : 'off') . '"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
    }
    return $out . '</span>';
}
