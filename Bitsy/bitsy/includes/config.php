<?php
/*
 * Bitsy settings. The defaults match a fresh XAMPP install
 * (MySQL user "root" with no password).
 */

define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'bitsy');
define('DB_USER', 'root');
define('DB_PASS', '');

define('APP_NAME', 'Bitsy');

// Score (in %) a learner needs on a level to unlock the next level.
define('PASS_MARK', 70);

// Three.js for the 3D game. If assets/vendor/three.module.min.js exists it is
// used (works offline in a computer lab); otherwise it loads from this CDN.
define('THREE_CDN', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');

// Largest picture the admin can upload for a part (bytes).
define('MAX_UPLOAD_BYTES', 2 * 1024 * 1024);

date_default_timezone_set('Asia/Manila');
