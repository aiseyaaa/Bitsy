<?php
/*
 * Every page starts with: require __DIR__ . '/includes/bootstrap.php';
 * Pages inside /admin first define ROOT as '../' so links still work.
 */
if (!defined('ROOT')) {
    define('ROOT', '');
}
require __DIR__ . '/config.php';
require __DIR__ . '/db.php';
require __DIR__ . '/functions.php';
require __DIR__ . '/game_data.php';
require __DIR__ . '/migrate.php';
require __DIR__ . '/ui.php';
require __DIR__ . '/auth.php';

// Send the hardening headers before any page writes output.
send_security_headers();
