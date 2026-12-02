/*
 * Bitsy built-in drawings of parts, devices, cables and ports.
 * All drawings are original, made from simple shapes (no outside images).
 * Usage: BitsyIcons.svg('monitor')  ->  '<svg ...>...</svg>'
 */
(function () {
  var INK = '#1d2340', DARK = '#3b4263', MID = '#6b7190', LIGHT = '#d9dce8', METAL = '#c7ccd9',
      PALE = '#eef0f6', SCREEN = '#8fd3ff', PCB = '#2e9e6b', ORANGE = '#ff7a45', YELLOW = '#ffc94a',
      TEAL = '#2bb5a0', BLUE = '#3a7bfd', RED = '#e5484d';

  function rep(n, fn) { var s = ''; for (var i = 0; i < n; i++) s += fn(i); return s; }
  function cable(color) {
    return '<path d="M60 116 C60 104 60 96 60 84" stroke="' + INK + '" stroke-width="10" fill="none"/>' +
           '<path d="M60 116 C60 104 60 96 60 84" stroke="' + (color || DARK) + '" stroke-width="5" fill="none"/>';
  }
  function panel() { return '<rect x="8" y="18" width="104" height="84" rx="10" fill="' + METAL + '"/>' +
    '<circle cx="18" cy="28" r="3" fill="' + MID + '" stroke="none"/><circle cx="102" cy="28" r="3" fill="' + MID + '" stroke="none"/>' +
    '<circle cx="18" cy="92" r="3" fill="' + MID + '" stroke="none"/><circle cx="102" cy="92" r="3" fill="' + MID + '" stroke="none"/>'; }
  function label(x, y, text, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="' +
      (size || 12) + '" fill="' + (color || '#fff') + '" stroke="none">' + text + '</text>';
  }

  var D = {
    /* ---------- Peripherals and common devices ---------- */
    'monitor':
      '<rect x="12" y="16" width="96" height="66" rx="6" fill="' + DARK + '"/>' +
      '<rect x="19" y="23" width="82" height="51" rx="2" fill="' + SCREEN + '"/>' +
      '<path d="M26 64 L46 44 L58 56 L72 38 L94 64 Z" fill="#c9ecff" stroke="none"/>' +
      '<circle cx="34" cy="36" r="5" fill="' + YELLOW + '" stroke="none"/>' +
      '<path d="M52 82 L48 98 H72 L68 82" fill="' + METAL + '"/>' +
      '<rect x="36" y="98" width="48" height="7" rx="3.5" fill="' + DARK + '"/>',

    'keyboard':
      '<rect x="6" y="36" width="108" height="50" rx="7" fill="' + DARK + '"/>' +
      rep(9, function (i) { return '<rect x="' + (13 + i * 10.6) + '" y="44" width="8" height="8" rx="1.5" fill="' + LIGHT + '" stroke="none"/>'; }) +
      rep(9, function (i) { return '<rect x="' + (13 + i * 10.6) + '" y="56" width="8" height="8" rx="1.5" fill="' + LIGHT + '" stroke="none"/>'; }) +
      '<rect x="13" y="68" width="18" height="9" rx="1.5" fill="' + LIGHT + '" stroke="none"/>' +
      '<rect x="35" y="68" width="50" height="9" rx="1.5" fill="' + LIGHT + '" stroke="none"/>' +
      '<rect x="89" y="68" width="18" height="9" rx="1.5" fill="' + LIGHT + '" stroke="none"/>',

    'mouse':
      '<path d="M60 14 C38 14 30 36 30 58 C30 88 44 106 60 106 C76 106 90 88 90 58 C90 36 82 14 60 14 Z" fill="' + LIGHT + '"/>' +
      '<path d="M60 14 V52 M31 52 H89" fill="none"/>' +
      '<rect x="55" y="26" width="10" height="16" rx="5" fill="' + ORANGE + '"/>',

    'system-unit':
      '<rect x="32" y="8" width="56" height="104" rx="6" fill="' + DARK + '"/>' +
      '<rect x="40" y="18" width="40" height="9" rx="2" fill="' + LIGHT + '"/>' +
      '<rect x="40" y="32" width="40" height="9" rx="2" fill="' + LIGHT + '"/>' +
      '<path d="M42 56 H78 M42 64 H78 M42 72 H78" stroke="' + MID + '"/>' +
      '<circle cx="60" cy="92" r="8" fill="' + TEAL + '"/>' +
      '<path d="M60 88 V93" stroke="#fff" stroke-width="2.5"/>',

    'printer':
      '<rect x="32" y="10" width="56" height="32" fill="#fff"/>' +
      '<rect x="10" y="38" width="100" height="42" rx="7" fill="' + LIGHT + '"/>' +
      '<circle cx="94" cy="50" r="4" fill="' + TEAL + '"/>' +
      '<rect x="28" y="68" width="64" height="40" fill="#fff"/>' +
      '<path d="M38 80 H82 M38 89 H82 M38 98 H66" stroke="' + MID + '"/>',

    'microphone':
      '<rect x="42" y="10" width="36" height="58" rx="18" fill="' + METAL + '"/>' +
      '<path d="M48 26 H72 M46 36 H74 M46 46 H74 M48 56 H72" stroke="' + MID + '"/>' +
      '<path d="M30 50 C30 74 44 84 60 84 C76 84 90 74 90 50" fill="none"/>' +
      '<path d="M60 84 V102 M40 106 H80" stroke-width="5"/>',

    'flash-drive':
      '<rect x="40" y="8" width="40" height="32" fill="' + METAL + '"/>' +
      '<rect x="48" y="16" width="9" height="9" fill="' + DARK + '" stroke="none"/><rect x="63" y="16" width="9" height="9" fill="' + DARK + '" stroke="none"/>' +
      '<rect x="30" y="38" width="60" height="74" rx="12" fill="' + ORANGE + '"/>' +
      '<circle cx="60" cy="96" r="6" fill="#fff"/>' +
      '<path d="M52 56 H68 M52 66 H68" stroke="#fff" stroke-width="3"/>',

    'speakers':
      '<rect x="10" y="20" width="44" height="86" rx="7" fill="' + DARK + '"/>' +
      '<circle cx="32" cy="42" r="9" fill="' + METAL + '"/>' +
      '<circle cx="32" cy="76" r="16" fill="' + METAL + '"/><circle cx="32" cy="76" r="6" fill="' + DARK + '"/>' +
      '<rect x="66" y="20" width="44" height="86" rx="7" fill="' + DARK + '"/>' +
      '<circle cx="88" cy="42" r="9" fill="' + METAL + '"/>' +
      '<circle cx="88" cy="76" r="16" fill="' + METAL + '"/><circle cx="88" cy="76" r="6" fill="' + DARK + '"/>',

    'webcam':
      '<circle cx="60" cy="48" r="36" fill="' + DARK + '"/>' +
      '<circle cx="60" cy="48" r="18" fill="' + SCREEN + '"/>' +
      '<circle cx="60" cy="48" r="7" fill="' + INK + '"/>' +
      '<circle cx="66" cy="42" r="3" fill="#fff" stroke="none"/>' +
      '<circle cx="86" cy="26" r="4" fill="' + RED + '" stroke="none"/>' +
      '<path d="M50 84 L42 104 H78 L70 84" fill="' + METAL + '"/>',

    'headphones':
      '<path d="M22 72 V56 C22 30 40 14 60 14 C80 14 98 30 98 56 V72" fill="none" stroke-width="10"/>' +
      '<path d="M22 72 V56 C22 30 40 14 60 14 C80 14 98 30 98 56 V72" fill="none" stroke="' + MID + '" stroke-width="4"/>' +
      '<rect x="10" y="60" width="26" height="44" rx="10" fill="' + ORANGE + '"/>' +
      '<rect x="84" y="60" width="26" height="44" rx="10" fill="' + ORANGE + '"/>',

    'game-controller':
      '<path d="M30 38 H90 C106 38 114 60 114 80 C114 96 102 102 93 93 L83 80 H37 L27 93 C18 102 6 96 6 80 C6 60 14 38 30 38 Z" fill="' + DARK + '"/>' +
      '<path d="M32 52 V72 M22 62 H42" stroke="#fff" stroke-width="6"/>' +
      '<circle cx="82" cy="54" r="6" fill="' + ORANGE + '"/><circle cx="94" cy="66" r="6" fill="' + TEAL + '"/>' +
      '<circle cx="70" cy="66" r="6" fill="' + YELLOW + '"/><circle cx="82" cy="78" r="6" fill="' + BLUE + '"/>',

    'scanner':
      '<path d="M10 56 L24 22 H96 L110 56" fill="' + DARK + '"/>' +
      '<rect x="8" y="54" width="104" height="40" rx="7" fill="' + LIGHT + '"/>' +
      '<rect x="18" y="62" width="84" height="12" rx="2" fill="' + SCREEN + '"/>' +
      '<rect x="20" y="66" width="80" height="4" fill="' + TEAL + '" stroke="none"/>' +
      '<circle cx="96" cy="84" r="4" fill="' + TEAL + '"/>' +
      '<rect x="28" y="82" width="40" height="5" rx="2.5" fill="' + MID + '" stroke="none"/>',

    'projector':
      '<path d="M78 52 L114 30 V98 L78 78 Z" fill="' + YELLOW + '" opacity=".55" stroke="none"/>' +
      '<rect x="8" y="42" width="80" height="44" rx="9" fill="' + LIGHT + '"/>' +
      '<circle cx="64" cy="64" r="16" fill="' + DARK + '"/><circle cx="64" cy="64" r="7" fill="' + SCREEN + '"/>' +
      '<rect x="18" y="52" width="24" height="5" rx="2.5" fill="' + MID + '" stroke="none"/>' +
      '<rect x="18" y="62" width="16" height="5" rx="2.5" fill="' + MID + '" stroke="none"/>' +
      '<path d="M22 86 V96 M76 86 V96" stroke-width="5"/>',

    'memory-card':
      '<path d="M32 10 H74 L90 26 V110 H32 Z" fill="' + DARK + '"/>' +
      rep(5, function (i) { return '<path d="M' + (42 + i * 9) + ' 14 V30" stroke="' + YELLOW + '" stroke-width="4"/>'; }) +
      '<rect x="40" y="54" width="42" height="34" rx="4" fill="' + ORANGE + '"/>' +
      label(61, 77, 'SD', 18),

    'graphics-tablet':
      '<rect x="8" y="24" width="88" height="74" rx="9" fill="' + DARK + '"/>' +
      '<rect x="20" y="34" width="64" height="54" rx="3" fill="' + MID + '"/>' +
      '<path d="M28 76 C40 52 52 82 66 56" stroke="#fff" stroke-width="3" fill="none"/>' +
      '<path d="M104 14 L114 24 L76 70 L64 76 L70 64 Z" fill="' + ORANGE + '"/>',

    'barcode-reader':
      '<path d="M92 32 L116 22 V60 L92 50" fill="' + RED + '" opacity=".45" stroke="none"/>' +
      '<rect x="10" y="24" width="84" height="32" rx="10" fill="' + DARK + '"/>' +
      '<path d="M40 54 H62 L70 104 H48 Z" fill="' + DARK + '"/>' +
      '<rect x="82" y="30" width="8" height="20" rx="2" fill="' + RED + '"/>' +
      '<circle cx="54" cy="68" r="4" fill="' + ORANGE + '"/>',

    /* ---------- System unit parts ---------- */
    'motherboard':
      '<rect x="10" y="10" width="100" height="100" rx="5" fill="' + PCB + '"/>' +
      '<path d="M60 40 H72 M46 54 V70 M24 30 H34" stroke="' + YELLOW + '" stroke-width="2"/>' +
      '<rect x="32" y="24" width="28" height="28" fill="' + METAL + '"/>' +
      '<rect x="36" y="28" width="20" height="20" fill="' + PALE + '" stroke="none"/>' +
      '<rect x="70" y="18" width="6" height="46" fill="' + INK + '" stroke="none"/><rect x="80" y="18" width="6" height="46" fill="' + INK + '" stroke="none"/>' +
      '<rect x="94" y="26" width="9" height="32" rx="1" fill="' + PALE + '"/>' +
      '<rect x="20" y="72" width="62" height="7" fill="' + INK + '" stroke="none"/>' +
      '<rect x="20" y="88" width="46" height="7" fill="' + INK + '" stroke="none"/>' +
      '<circle cx="92" cy="90" r="7" fill="' + METAL + '"/>' +
      '<rect x="14" y="14" width="12" height="34" fill="' + MID + '"/>',

    'cpu':
      rep(6, function (i) { var p = 32 + i * 11.2; return '<path d="M' + p + ' 12 V22 M' + p + ' 98 V108 M12 ' + p + ' H22 M98 ' + p + ' H108" stroke="' + YELLOW + '" stroke-width="3"/>'; }) +
      '<rect x="22" y="22" width="76" height="76" rx="5" fill="' + PCB + '"/>' +
      '<rect x="33" y="33" width="54" height="54" rx="4" fill="' + METAL + '"/>' +
      label(60, 65, 'CPU', 15, MID) +
      '<path d="M26 94 L26 84 L36 94 Z" fill="' + YELLOW + '" stroke="none"/>',

    'ram':
      '<rect x="6" y="36" width="108" height="40" rx="3" fill="' + PCB + '"/>' +
      rep(4, function (i) { return '<rect x="' + (14 + i * 25) + '" y="44" width="19" height="22" rx="1.5" fill="' + INK + '" stroke="none"/>'; }) +
      rep(23, function (i) { var x = 10 + i * 4.4; if (x > 52 && x < 60) return ''; return '<path d="M' + x + ' 78 V86" stroke="' + YELLOW + '" stroke-width="2.4"/>'; }) +
      '<path d="M6 76 H114" />',

    'ssd':
      '<rect x="8" y="44" width="104" height="32" rx="3" fill="' + DARK + '"/>' +
      '<rect x="30" y="50" width="26" height="20" rx="1.5" fill="' + MID + '" stroke="none"/>' +
      '<rect x="62" y="50" width="26" height="20" rx="1.5" fill="' + MID + '" stroke="none"/>' +
      rep(6, function (i) { return '<path d="M' + (10 + i * 0) + ' ' + (48 + i * 4.6) + ' H18" stroke="' + YELLOW + '" stroke-width="2"/>'; }) +
      '<circle cx="104" cy="60" r="4.5" fill="#fff"/>' +
      label(43, 64, 'SSD', 10, '#fff'),

    'hdd':
      '<rect x="20" y="8" width="80" height="104" rx="7" fill="' + METAL + '"/>' +
      '<circle cx="60" cy="50" r="30" fill="' + PALE + '"/>' +
      '<circle cx="60" cy="50" r="18" fill="none" stroke="' + LIGHT + '" stroke-width="2"/>' +
      '<circle cx="60" cy="50" r="6" fill="' + MID + '"/>' +
      '<path d="M86 94 L64 58" stroke-width="6"/>' +
      '<circle cx="86" cy="94" r="7" fill="' + MID + '"/>' +
      '<circle cx="28" cy="16" r="2.5" fill="' + MID + '" stroke="none"/><circle cx="92" cy="16" r="2.5" fill="' + MID + '" stroke="none"/>' +
      '<circle cx="28" cy="104" r="2.5" fill="' + MID + '" stroke="none"/>',

    'psu':
      '<rect x="8" y="24" width="104" height="72" rx="6" fill="' + DARK + '"/>' +
      '<circle cx="44" cy="60" r="26" fill="' + MID + '"/>' +
      '<path d="M18 60 H70 M44 34 V86 M26 42 L62 78 M62 42 L26 78" stroke="' + DARK + '" stroke-width="2.5"/>' +
      '<circle cx="44" cy="60" r="7" fill="' + DARK + '"/>' +
      '<rect x="80" y="36" width="22" height="16" rx="2" fill="' + INK + '"/>' +
      '<rect x="84" y="62" width="14" height="20" rx="2" fill="' + ORANGE + '"/>' +
      '<path d="M91 66 V72" stroke="#fff" stroke-width="2.5"/>',

    'gpu':
      '<rect x="14" y="80" width="62" height="10" fill="' + YELLOW + '"/>' +
      '<rect x="4" y="28" width="112" height="54" rx="7" fill="' + DARK + '"/>' +
      '<circle cx="36" cy="55" r="19" fill="' + MID + '"/><circle cx="84" cy="55" r="19" fill="' + MID + '"/>' +
      '<path d="M36 38 V72 M19 55 H53 M84 38 V72 M67 55 H101" stroke="' + DARK + '" stroke-width="3"/>' +
      '<circle cx="36" cy="55" r="6" fill="' + ORANGE + '"/><circle cx="84" cy="55" r="6" fill="' + ORANGE + '"/>',

    'cpu-cooler':
      '<rect x="20" y="72" width="80" height="22" fill="' + METAL + '"/>' +
      rep(9, function (i) { return '<path d="M' + (28 + i * 8) + ' 74 V92" stroke="' + MID + '" stroke-width="2"/>'; }) +
      '<rect x="24" y="16" width="72" height="58" rx="8" fill="' + DARK + '"/>' +
      '<circle cx="60" cy="45" r="23" fill="' + MID + '"/>' +
      '<path d="M60 22 C70 34 70 40 60 45 C50 50 50 56 60 68 M37 45 C49 35 55 35 60 45 C65 55 71 55 83 45" stroke="' + LIGHT + '" stroke-width="3" fill="none"/>' +
      '<circle cx="60" cy="45" r="7" fill="' + ORANGE + '"/>' +
      '<path d="M28 94 V104 M92 94 V104" stroke-width="5"/>',

    'case-fan':
      '<rect x="12" y="12" width="96" height="96" rx="12" fill="' + DARK + '"/>' +
      '<circle cx="60" cy="60" r="40" fill="' + MID + '"/>' +
      '<path d="M60 26 C76 34 76 48 60 60 C44 72 44 86 60 94 M26 60 C34 44 48 44 60 60 C72 76 86 76 94 60" stroke="' + LIGHT + '" stroke-width="5" fill="none"/>' +
      '<circle cx="60" cy="60" r="11" fill="' + DARK + '"/>' +
      '<circle cx="22" cy="22" r="3.5" fill="' + LIGHT + '" stroke="none"/><circle cx="98" cy="22" r="3.5" fill="' + LIGHT + '" stroke="none"/>' +
      '<circle cx="22" cy="98" r="3.5" fill="' + LIGHT + '" stroke="none"/><circle cx="98" cy="98" r="3.5" fill="' + LIGHT + '" stroke="none"/>',

    'optical-drive':
      '<circle cx="56" cy="38" r="28" fill="' + PALE + '"/>' +
      '<path d="M36 26 A24 24 0 0 1 66 16" stroke="' + SCREEN + '" stroke-width="4" fill="none"/>' +
      '<circle cx="56" cy="38" r="7" fill="#fff"/>' +
      '<rect x="6" y="50" width="108" height="44" rx="5" fill="' + DARK + '"/>' +
      '<rect x="16" y="58" width="72" height="9" rx="2" fill="' + INK + '"/>' +
      '<circle cx="100" cy="80" r="5" fill="' + TEAL + '"/>' +
      '<rect x="16" y="78" width="30" height="5" rx="2.5" fill="' + MID + '" stroke="none"/>',

    /* ---------- Cables ---------- */
    'usb-cable':
      cable() +
      '<rect x="46" y="12" width="28" height="40" fill="' + METAL + '"/>' +
      '<rect x="50" y="20" width="20" height="9" fill="' + DARK + '" stroke="none"/>' +
      '<rect x="42" y="48" width="36" height="38" rx="5" fill="' + DARK + '"/>' +
      '<path d="M60 78 V58 M54 64 L60 56 L66 64 M60 70 L68 66 M60 74 L52 68" stroke="#fff" stroke-width="2.5" fill="none"/>',

    'usb-c-cable':
      cable() +
      '<rect x="49" y="16" width="22" height="36" rx="11" fill="' + METAL + '"/>' +
      '<rect x="55" y="24" width="10" height="20" rx="5" fill="' + DARK + '" stroke="none"/>' +
      '<rect x="44" y="48" width="32" height="38" rx="8" fill="' + DARK + '"/>',

    'hdmi-cable':
      cable() +
      '<path d="M36 18 H84 V38 L77 50 H43 L36 38 Z" fill="' + METAL + '"/>' +
      '<rect x="44" y="26" width="32" height="9" fill="' + DARK + '" stroke="none"/>' +
      '<rect x="38" y="48" width="44" height="38" rx="5" fill="' + DARK + '"/>' +
      label(60, 72, 'HDMI', 11),

    'vga-cable':
      cable(BLUE) +
      '<path d="M28 18 H92 L84 52 H36 Z" fill="' + METAL + '"/>' +
      rep(5, function (i) { return '<circle cx="' + (42 + i * 9) + '" cy="28" r="2.4" fill="' + DARK + '" stroke="none"/>'; }) +
      rep(5, function (i) { return '<circle cx="' + (44 + i * 8) + '" cy="36" r="2.4" fill="' + DARK + '" stroke="none"/>'; }) +
      rep(5, function (i) { return '<circle cx="' + (46 + i * 7) + '" cy="44" r="2.4" fill="' + DARK + '" stroke="none"/>'; }) +
      '<rect x="18" y="50" width="84" height="36" rx="6" fill="' + BLUE + '"/>' +
      '<circle cx="14" cy="68" r="7" fill="' + METAL + '"/><circle cx="106" cy="68" r="7" fill="' + METAL + '"/>',

    'displayport-cable':
      cable() +
      '<path d="M36 18 H84 V50 H44 L36 42 Z" fill="' + METAL + '"/>' +
      '<rect x="44" y="27" width="32" height="9" fill="' + DARK + '" stroke="none"/>' +
      '<rect x="38" y="48" width="44" height="38" rx="5" fill="' + DARK + '"/>' +
      label(60, 72, 'DP', 13),

    'ethernet-cable':
      cable(TEAL) +
      '<rect x="40" y="16" width="40" height="42" rx="3" fill="#e3f6ff"/>' +
      rep(8, function (i) { return '<path d="M' + (45 + i * 4.3) + ' 19 V30" stroke="' + YELLOW + '" stroke-width="2"/>'; }) +
      '<path d="M50 58 L54 70 H66 L70 58" fill="#e3f6ff"/>' +
      '<rect x="44" y="56" width="32" height="30" rx="5" fill="' + TEAL + '"/>',

    'audio-cable':
      cable(PCB) +
      '<rect x="54" y="12" width="12" height="48" rx="6" fill="' + METAL + '"/>' +
      '<path d="M54 28 H66 M54 40 H66" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="46" y="54" width="28" height="32" rx="7" fill="' + PCB + '"/>',

    'power-cable':
      '<path d="M60 116 C60 104 60 96 60 86" stroke="' + INK + '" stroke-width="14" fill="none"/>' +
      '<rect x="32" y="20" width="56" height="66" rx="9" fill="' + DARK + '"/>' +
      '<path d="M40 28 H80 V48 L71 58 H49 L40 48 Z" fill="' + INK + '"/>' +
      '<rect x="48" y="35" width="5" height="12" fill="' + METAL + '" stroke="none"/><rect x="58" y="35" width="5" height="12" fill="' + METAL + '" stroke="none"/><rect x="68" y="35" width="5" height="12" fill="' + METAL + '" stroke="none"/>' +
      '<path d="M64 64 L54 76 H62 L56 84" stroke="' + YELLOW + '" stroke-width="3" fill="none"/>',

    'sata-cable':
      '<path d="M22 112 C28 84 72 92 70 64" stroke="' + INK + '" stroke-width="14" fill="none"/>' +
      '<path d="M22 112 C28 84 72 92 70 64" stroke="' + RED + '" stroke-width="8" fill="none"/>' +
      '<rect x="48" y="18" width="44" height="48" rx="4" fill="' + RED + '"/>' +
      '<path d="M56 28 H84 V38 H64 V52 H56 Z" fill="' + INK + '" stroke="none"/>' +
      '<rect x="60" y="56" width="20" height="7" fill="' + METAL + '"/>',

    'atx-24pin':
      rep(8, function (i) {
        var cols = [YELLOW, RED, INK, ORANGE, MID, RED, INK, YELLOW];
        var x = 30 + i * 8.5;
        return '<path d="M' + x + ' 56 C' + x + ' 80 ' + (x + 6) + ' 96 ' + (x + 6) + ' 116" stroke="' + cols[i] + '" stroke-width="4" fill="none"/>';
      }) +
      '<rect x="50" y="10" width="20" height="12" rx="2" fill="' + PALE + '"/>' +
      '<rect x="18" y="20" width="84" height="38" rx="4" fill="' + PALE + '"/>' +
      rep(12, function (i) { return '<rect x="' + (23 + i * 6.4) + '" y="26" width="4.5" height="10" fill="' + INK + '" stroke="none"/><rect x="' + (23 + i * 6.4) + '" y="42" width="4.5" height="10" fill="' + INK + '" stroke="none"/>'; }),

    /* ---------- Ports ---------- */
    'port-usb-a':
      panel() + '<rect x="34" y="44" width="52" height="30" rx="2" fill="' + INK + '"/>' +
      '<rect x="40" y="50" width="40" height="10" fill="' + BLUE + '" stroke="none"/>',

    'port-usb-c':
      panel() + '<rect x="32" y="48" width="56" height="24" rx="12" fill="' + INK + '"/>' +
      '<rect x="43" y="56" width="34" height="8" rx="4" fill="' + METAL + '" stroke="none"/>',

    'port-hdmi':
      panel() + '<path d="M26 44 H94 V60 L85 74 H35 L26 60 Z" fill="' + INK + '"/>' +
      '<rect x="38" y="53" width="44" height="7" fill="' + YELLOW + '" stroke="none"/>',

    'port-vga':
      panel() + '<path d="M28 40 H92 L84 80 H36 Z" fill="' + BLUE + '"/>' +
      rep(5, function (i) { return '<circle cx="' + (42 + i * 9) + '" cy="51" r="3" fill="' + INK + '" stroke="none"/>'; }) +
      rep(5, function (i) { return '<circle cx="' + (44 + i * 8) + '" cy="60" r="3" fill="' + INK + '" stroke="none"/>'; }) +
      rep(5, function (i) { return '<circle cx="' + (46 + i * 7) + '" cy="69" r="3" fill="' + INK + '" stroke="none"/>'; }) +
      '<circle cx="20" cy="60" r="5" fill="' + INK + '"/><circle cx="100" cy="60" r="5" fill="' + INK + '"/>',

    'port-displayport':
      panel() + '<path d="M28 44 H92 V76 H38 L28 66 Z" fill="' + INK + '"/>' +
      '<rect x="40" y="54" width="42" height="7" fill="' + YELLOW + '" stroke="none"/>',

    'port-ethernet':
      panel() + '<path d="M34 34 H86 V76 H72 V86 H48 V76 H34 Z" fill="' + INK + '"/>' +
      rep(8, function (i) { return '<path d="M' + (44 + i * 4.6) + ' 38 V48" stroke="' + YELLOW + '" stroke-width="2"/>'; }) +
      '<rect x="88" y="36" width="8" height="6" fill="' + TEAL + '" stroke="none"/><rect x="88" y="46" width="8" height="6" fill="' + ORANGE + '" stroke="none"/>',

    'port-audio':
      panel() + '<circle cx="60" cy="60" r="20" fill="' + PCB + '"/>' +
      '<circle cx="60" cy="60" r="8" fill="' + INK + '"/>',

    'port-power':
      panel() + '<path d="M32 34 H88 V68 L74 84 H46 L32 68 Z" fill="' + INK + '"/>' +
      '<rect x="44" y="48" width="6" height="16" fill="' + METAL + '" stroke="none"/><rect x="57" y="48" width="6" height="16" fill="' + METAL + '" stroke="none"/><rect x="70" y="48" width="6" height="16" fill="' + METAL + '" stroke="none"/>',

    'port-sata':
      panel() + '<rect x="22" y="42" width="76" height="36" rx="3" fill="' + INK + '"/>' +
      '<path d="M30 50 H90 V60 H40 V70 H30 Z" fill="' + RED + '" stroke="none"/>',

    'port-24pin':
      panel() + '<rect x="14" y="38" width="92" height="44" rx="3" fill="' + PALE + '"/>' +
      rep(12, function (i) { return '<rect x="' + (19 + i * 7.2) + '" y="44" width="5" height="12" fill="' + INK + '" stroke="none"/><rect x="' + (19 + i * 7.2) + '" y="64" width="5" height="12" fill="' + INK + '" stroke="none"/>'; }),

    /* ---------- Generic ---------- */
    'chip':
      rep(4, function (i) { var p = 38 + i * 15; return '<path d="M' + p + ' 16 V28 M' + p + ' 92 V104 M16 ' + p + ' H28 M92 ' + p + ' H104" stroke="' + MID + '" stroke-width="4"/>'; }) +
      '<rect x="28" y="28" width="64" height="64" rx="8" fill="' + DARK + '"/>' +
      '<rect x="40" y="40" width="40" height="40" rx="4" fill="' + MID + '"/>'
  };

  function svg(name, opts) {
    var body = D[name] || D.chip;
    var title = opts && opts.title ? '<title>' + String(opts.title).replace(/</g, '&lt;') + '</title>' : '';
    return '<svg class="ico" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"' +
      (opts && opts.title ? ' role="img"' : ' aria-hidden="true"') + '>' + title +
      '<g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + body + '</g></svg>';
  }

  /* Picture for a game item: an uploaded image if there is one, else a built-in drawing. */
  function forItem(item, useTitle) {
    if (item && item.image) {
      return '<img class="ico" src="' + String(item.image).replace(/"/g, '&quot;') + '" alt="' + (useTitle ? String(item.name).replace(/"/g, '&quot;') : '') + '">';
    }
    return svg(item && item.icon, useTitle ? { title: item.name } : null);
  }

  window.BitsyIcons = { svg: svg, forItem: forItem, names: Object.keys(D) };
})();
