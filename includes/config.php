<?php
/*
 * Bitsy settings. Database credentials can be supplied through environment
 * variables (recommended, keeps secrets out of the source tree) and fall back
 * to a fresh XAMPP install (MySQL user "root" with no password) for local work.
 */

define('DB_HOST', getenv('BITSY_DB_HOST') ?: '127.0.0.1');
define('DB_PORT', getenv('BITSY_DB_PORT') ?: '3306');
define('DB_NAME', getenv('BITSY_DB_NAME') ?: 'bitsy');
define('DB_USER', getenv('BITSY_DB_USER') ?: 'root');
define('DB_PASS', getenv('BITSY_DB_PASS') !== false ? getenv('BITSY_DB_PASS') : '');

// Show technical error details on screen. Never enable this on a public server.
define('BITSY_DEBUG', getenv('BITSY_DEBUG') === '1');

define('APP_NAME', 'Bitsy');

// Score (in %) a learner needs on a level to unlock the next level.
define('PASS_MARK', 70);

// Three.js for the 3D game. If assets/vendor/three.module.min.js exists it is
// used (works offline in a computer lab); otherwise it loads from this CDN.
define('THREE_CDN', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');

// Largest picture the admin can upload for a part (bytes).
define('MAX_UPLOAD_BYTES', 2 * 1024 * 1024);

date_default_timezone_set('Asia/Manila');
