<?php
/*
 * Small line-icon set for the game-style interface (24x24, drawn with currentColor).
 * Usage: <?= ui_icon('play', 22) ?>
 */
function ui_icon($name, $size = 20, $class = '')
{
    static $paths = [
        'gamepad' => '<line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="3"/>',
        'chart' => '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>',
        'logout' => '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
        'login' => '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>',
        'play' => '<polygon points="7 4 20 12 7 20 7 4" fill="currentColor"/>',
        'lock' => '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        'check' => '<polyline points="20 6 9 17 4 12"/>',
        'replay' => '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
        'trophy' => '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
        'bolt' => '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
        'eye' => '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
        'grid' => '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        'wrench' => '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
        'clipboard' => '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
        'cpu' => '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
        'back' => '<line x1="19" x2="5" y1="12" y2="12"/><polyline points="12 19 5 12 12 5"/>',
        'dash' => '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
        'chip' => '<rect width="14" height="14" x="5" y="5" rx="2"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
        'user' => '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        'print' => '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
        'cube' => '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" x2="12" y1="22" y2="12"/>',
        'close' => '<line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/>',
        'search' => '<circle cx="11" cy="11" r="7"/><line x1="21" x2="16.65" y1="21" y2="16.65"/>',
        'key' => '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
        'trash' => '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
        'user-plus' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
        'shield' => '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        'gear' => '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
        'eye-off' => '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
        'menu' => '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
        'zoom-in' => '<circle cx="11" cy="11" r="7"/><line x1="21" x2="16" y1="21" y2="16"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
        'zoom-out' => '<circle cx="11" cy="11" r="7"/><line x1="21" x2="16" y1="21" y2="16"/><line x1="8" x2="14" y1="11" y2="11"/>',
        'spin' => '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
        'reset' => '<path d="M3 12a9 9 0 1 0 2.64-6.36"/><polyline points="3 3 3 9 9 9"/>',
        'prev' => '<polyline points="15 18 9 12 15 6"/>',
        'next' => '<polyline points="9 18 15 12 9 6"/>',
    ];
    $p = $paths[$name] ?? '';
    return '<svg class="uic' . ($class !== '' ? ' ' . h($class) : '') . '" width="' . (int) $size . '" height="' . (int) $size
        . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
        . $p . '</svg>';
}

/**
 * The dashboard's background: glowing colours that drift, faint drawings of
 * computer parts and a grid floor (styled in assets/css/arcade.css). Used on the
 * pages with the dashboard look (body class "arcade"): My games, Study corner and
 * My progress.
 */
function arcade_bg()
{
    // Added by includes/header.php on every page whose body class has "arcade".
    return '<div class="arc-bg" aria-hidden="true"><i class="arc-orb o1"></i><i class="arc-orb o2"></i><i class="arc-orb o3"></i><i class="arc-grid"></i></div>';
}

/**
 * Three.js: the copy in assets/vendor/ (works offline), or the CDN. The copy's
 * address carries its version, so the browser keeps it between pages.
 */
function three_url()
{
    return is_file(dirname(__DIR__) . '/assets/vendor/three.module.min.js') ? asset_v('assets/vendor/three.module.min.js') : THREE_CDN;
}

/**
 * A part's picture that becomes its 3D model (assets/js/items3d.js): the flat
 * drawing first, swapped for the model once it is ready. An uploaded photo stays
 * a photo. $mode: 'card' turns while the mouse is over the nearest element
 * marked data-item3d-card (or the picture), 'live' is dragged to turn, 'still'
 * does not move. $key: the item's slug or a 3D computer part's key.
 */
function item3d_pic($key, $icon, $imagePath = '', $mode = 'card', $class = 'pic3d')
{
    $icon = $icon ?: 'chip';
    if ($imagePath) {
        return '<span class="' . h($class) . '"><img class="ico" src="' . h(url($imagePath)) . '" alt=""></span>';
    }
    return '<span class="' . h($class) . '" data-item3d="' . h($key) . '" data-item3d-icon="' . h($icon) . '" data-3d-mode="' . h($mode) . '">'
        . '<span class="ico" data-icon="' . h($icon) . '"></span></span>';
}

/**
 * A person's initials on a coloured square (the colour comes from the username,
 * so it stays the same everywhere). Decorative: the name is always written next to it.
 */
function avatar_html($name, $username, $class = 'avatar')
{
    return '<span class="' . h($class) . '" style="--h: ' . (crc32((string) $username) % 360) . '" aria-hidden="true">'
        . h(name_initials($name, $username)) . '</span>';
}

/** "Maria Clara Reyes" gives "MR"; a blank name falls back to the username's first letter. */
function name_initials($name, $username = '')
{
    $words = preg_split('/\s+/u', trim((string) $name), -1, PREG_SPLIT_NO_EMPTY) ?: [(string) $username];
    $ini = mb_substr($words[0], 0, 1) . (count($words) > 1 ? mb_substr($words[count($words) - 1], 0, 1) : '');
    return mb_strtoupper($ini);
}

/**
 * The scripts for a page (not a game) with part pictures: assets/js/icons.js
 * draws the flat pictures (elements with data-icon), and assets/js/items3d.js
 * turns those marked data-item3d into 3D models. The flat pictures stay when
 * there is no model or no WebGL. Window.BitsyIcons is ready for scripts after it.
 */
function items3d_scripts()
{
    return '<script src="' . h(asset_v('assets/js/icons.js')) . '"></script>' . "\n"
        . '<script nonce="' . csp_nonce() . '">document.querySelectorAll(\'[data-icon]\').forEach(function (el) { el.innerHTML = BitsyIcons.svg(el.dataset.icon); });</script>' . "\n"
        . '<script src="' . h(asset_v('assets/js/common.js')) . '"></script>' . "\n"
        . '<script type="importmap" nonce="' . csp_nonce() . '">' . js_json(['imports' => ['three' => import_map_url(three_url())] + g3_module_map()]) . '</script>' . "\n"
        . '<script type="module" src="' . h(asset_v('assets/js/items3d.js')) . '"></script>' . "\n";
}

/**
 * A small coloured drawing of a peripheral device (monitor, headphones, keyboard
 * or mouse), the same drawings the games use (assets/js/icons.js). Used for the
 * icons floating around the robot on the landing page. Decorative only.
 * $outline: the colour of the outlines (light ones show up on a dark background).
 */
function device_icon_svg($name, $size = 48, $outline = '#1d2340')
{
    $ink = $outline;
    $dark = '#3b4263';
    $mid = '#6b7190';
    $light = '#d9dce8';
    $metal = '#c7ccd9';
    $keys = '';
    foreach ([44, 56] as $y) {
        for ($i = 0; $i < 9; $i++) {
            $keys .= '<rect x="' . round(13 + $i * 10.6, 1) . '" y="' . $y . '" width="8" height="8" rx="1.5" fill="' . $light . '" stroke="none"/>';
        }
    }
    $d = [
        'monitor' => '<rect x="12" y="16" width="96" height="66" rx="6" fill="' . $dark . '"/>'
            . '<rect x="19" y="23" width="82" height="51" rx="2" fill="#8fd3ff"/>'
            . '<path d="M26 64 L46 44 L58 56 L72 38 L94 64 Z" fill="#c9ecff" stroke="none"/>'
            . '<circle cx="34" cy="36" r="5" fill="#ffc94a" stroke="none"/>'
            . '<path d="M52 82 L48 98 H72 L68 82" fill="' . $metal . '"/>'
            . '<rect x="36" y="98" width="48" height="7" rx="3.5" fill="' . $dark . '"/>',
        'headphones' => '<path d="M22 72 V56 C22 30 40 14 60 14 C80 14 98 30 98 56 V72" fill="none" stroke-width="10"/>'
            . '<path d="M22 72 V56 C22 30 40 14 60 14 C80 14 98 30 98 56 V72" fill="none" stroke="' . $mid . '" stroke-width="4"/>'
            . '<rect x="10" y="60" width="26" height="44" rx="10" fill="#ff7a45"/>'
            . '<rect x="84" y="60" width="26" height="44" rx="10" fill="#ff7a45"/>',
        'keyboard' => '<rect x="6" y="36" width="108" height="50" rx="7" fill="' . $dark . '"/>' . $keys
            . '<rect x="13" y="68" width="18" height="9" rx="1.5" fill="' . $light . '" stroke="none"/>'
            . '<rect x="35" y="68" width="50" height="9" rx="1.5" fill="' . $light . '" stroke="none"/>'
            . '<rect x="89" y="68" width="18" height="9" rx="1.5" fill="' . $light . '" stroke="none"/>',
        'mouse' => '<path d="M60 14 C38 14 30 36 30 58 C30 88 44 106 60 106 C76 106 90 88 90 58 C90 36 82 14 60 14 Z" fill="' . $light . '"/>'
            . '<path d="M60 14 V52 M31 52 H89" fill="none"/>'
            . '<rect x="55" y="26" width="10" height="16" rx="5" fill="#ff7a45"/>',
    ];
    return '<svg class="dev-ico" width="' . (int) $size . '" height="' . (int) $size . '" viewBox="0 0 120 120" aria-hidden="true" focusable="false">'
        . '<g stroke="' . $ink . '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' . ($d[$name] ?? $d['monitor']) . '</g></svg>';
}

/** Short facts shown while a game level loads (game_loader_html()). */
function game_loader_tips()
{
    return [
        t('RAM forgets everything when the power goes off. Storage keeps your files.'),
        t('The CPU is the brain of the computer: it carries out every instruction.'),
        t('Input devices send data into the computer; output devices show or play the result.'),
        t('The power supply turns the power from the wall socket into the low voltages the parts need.'),
        t('Switch off and unplug a computer before you open its case.'),
        t('An SSD has no moving parts, so it is faster and quieter than a hard disk.'),
    ];
}

/**
 * The loading screen of a game level (assets/js/loader.js, styles in arcade.css).
 *
 * On the dashboard ($game = 0) it is hidden, and shows as soon as a level is
 * clicked, while the browser waits for the game page. On the game page it is
 * there from the first moment, the same screen, so the two look like one, and
 * it goes away when the level is ready (Bitsy.levelIntro() in common.js).
 * After a few seconds it offers "Try again" and a way back. The tip depends on
 * the day, game and level, so both pages show the same one.
 */
function game_loader_html($game = 0, $level = 0)
{
    $game = (int) $game;
    $level = (int) $level;
    $games = games();
    $levelNames = level_names();
    $tips = game_loader_tips();
    $seed = (int) date('z');
    $cfg = ['games' => [], 'levels' => $levelNames, 'gameLabel' => t('Game :n', ['n' => '%N%']),
        'msg' => t('Loading the level…'), 'msg3' => t('Getting the 3D computer ready…'),
        'slow' => t('Still loading. This can take a moment on a slow connection.'),
        'error' => t('Something went wrong while loading.'), 'tips' => $tips, 'seed' => $seed];
    foreach ($games as $n => $g) {
        $cfg['games'][$n] = ['name' => $g['name'], 'color' => $g['color'], 'topics' => $g['levels']];
    }
    $info = $games[$game] ?? null;
    $boot = $info !== null && isset($levelNames[$level]);
    $eyebrow = $boot ? t('Game :n', ['n' => $game]) . ' · ' . $levelNames[$level] : '';
    $title = $boot ? $info['name'] . ': ' . $info['levels'][$level] : '';
    $tip = $tips[($seed + $game * 3 + $level) % count($tips)];
    $out = '<div class="gload' . ($boot ? ' is-on is-boot' : '') . '" id="gload"' . ($boot ? '' : ' hidden')
        . ' style="--game: ' . h($info['color'] ?? '#3a7bfd') . '" data-cfg="' . h(json_encode($cfg, JSON_UNESCAPED_UNICODE)) . '">'
        . '<div class="gload-box" role="status" aria-live="polite">'
        . '<div class="gload-bot" aria-hidden="true"><span class="gload-ring"></span>'
        . '<img src="' . h(asset_v('assets/img/bitsy-robot.png')) . '" width="92" height="92" alt=""></div>'
        . '<p class="gload-eyebrow" data-gl="eyebrow">' . h($eyebrow) . '</p>'
        . '<p class="gload-title" data-gl="title">' . h($title) . '</p>'
        . '<div class="gload-bar" aria-hidden="true"><i></i></div>'
        . '<p class="gload-msg" data-gl="msg">' . h($game === 3 ? t('Getting the 3D computer ready…') : t('Loading the level…')) . '</p>'
        . '<p class="gload-tip"><b>' . h(t('Did you know?')) . '</b> <span data-gl="tip">' . h($tip) . '</span></p>'
        . '<div class="gload-slow"><p data-gl="slow">' . h(t('Still loading. This can take a moment on a slow connection.')) . '</p>'
        . '<div class="gload-actions"><button type="button" class="btn btn-sm" data-gl-retry>' . ui_icon('replay', 16) . h(t('Try again')) . '</button>'
        . ($boot
            ? '<a class="btn btn-ghost btn-sm" href="' . h(url('dashboard.php')) . '">' . h(t('Back to my games')) . '</a>'
            : '<button type="button" class="btn btn-ghost btn-sm" data-gl-cancel>' . h(t('Cancel')) . '</button>')
        . '</div></div></div></div>'
        // without JavaScript the games cannot run anyway; do not leave the page covered
        . '<noscript><style>#gload{display:none!important}</style></noscript>';
    return $out;
}
