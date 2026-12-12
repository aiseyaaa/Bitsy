<?php
/*
 * Bitsy settings.
 *
 * Database credentials are resolved in this order (first one wins):
 *   1. includes/config.local.php  - optional, git-ignored, per-computer settings
 *   2. environment variables      - BITSY_DB_HOST / _PORT / _NAME / _USER / _PASS
 *   3. XAMPP defaults             - MySQL user "root" with no password
 *
 * For local work, copy includes/config.local.php.example to
 * includes/config.local.php and set your own values there. That file is never
 * committed, so your password stays off GitHub, and it works with both the PHP
 * built-in server and XAMPP Apache.
 */

// 1) Optional per-computer overrides kept out of version control. The file may
//    define DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS and/or BITSY_DEBUG;
//    anything it leaves out falls through to the environment and defaults below.
if (is_file(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}

// 2) Environment variables, then 3) XAMPP defaults.
if (!defined('DB_HOST')) define('DB_HOST', getenv('BITSY_DB_HOST') ?: '127.0.0.1');
if (!defined('DB_PORT')) define('DB_PORT', getenv('BITSY_DB_PORT') ?: '3306');
if (!defined('DB_NAME')) define('DB_NAME', getenv('BITSY_DB_NAME') ?: 'bitsy');
if (!defined('DB_USER')) define('DB_USER', getenv('BITSY_DB_USER') ?: 'root');
if (!defined('DB_PASS')) define('DB_PASS', getenv('BITSY_DB_PASS') !== false ? getenv('BITSY_DB_PASS') : '');

// Show technical error details on screen. Never enable this on a public server.
if (!defined('BITSY_DEBUG')) define('BITSY_DEBUG', getenv('BITSY_DEBUG') === '1');

define('APP_NAME', 'Bitsy');

// Score (in %) a learner needs on a level to unlock the next level.
define('PASS_MARK', 70);

// Log a person out after this many minutes without any activity.
define('SESSION_IDLE_MINUTES', 60);

// Three.js for the 3D game. If assets/vendor/three.module.min.js exists it is
// used (works offline in a computer lab); otherwise it loads from this CDN.
define('THREE_CDN', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');

// Largest picture the admin can upload for a part (bytes).
define('MAX_UPLOAD_BYTES', 2 * 1024 * 1024);

// Reverse proxies (load balancers) whose X-Forwarded-Proto header may be
// trusted for HTTPS detection. Empty by default, so only the web server's own
// HTTPS flag counts and a client cannot spoof the header. List one or more IPs
// here (or in config.local.php, or via BITSY_TRUSTED_PROXIES as a comma list).
if (!defined('TRUSTED_PROXIES')) {
    $proxies = getenv('BITSY_TRUSTED_PROXIES');
    define('TRUSTED_PROXIES', $proxies ? array_values(array_filter(array_map('trim', explode(',', $proxies)))) : []);
}

date_default_timezone_set('Asia/Manila');
