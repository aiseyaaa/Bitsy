<?php
/*
 * Command-line schema updater.
 *
 *   php database/migrate.php            apply any pending migrations
 *   php database/migrate.php --status   only show what is pending
 *
 * XAMPP: run it with XAMPP's PHP, e.g.  C:\xampp\php\php.exe database\migrate.php
 * (or just use the "Database" page in the admin area). Exits 1 if a migration fails.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('This script can only be run from the command line. Use the Database page in the admin area instead.');
}

define('ROOT', '');
// The web app starts a session; keep CLI runs from writing next to the project.
@ini_set('session.save_path', sys_get_temp_dir());
require __DIR__ . '/../includes/bootstrap.php';

$statusOnly = in_array('--status', $argv ?? [], true);

try {
    $pending = pending_migrations();
} catch (Throwable $e) {
    fwrite(STDERR, 'Cannot read the database: ' . $e->getMessage() . "\n");
    exit(1);
}

$total = count(all_migrations());

if (!$pending) {
    echo "Database is up to date ($total migration(s) applied).\n";
    exit(0);
}

echo count($pending) . " migration(s) to run:\n";
foreach (array_keys($pending) as $file) {
    echo "  - $file\n";
}
if ($statusOnly) {
    exit(0);
}

$failed = false;
foreach (run_pending_migrations() as $file => $result) {
    if ($result === 'ok') {
        echo "  applied $file\n";
    } else {
        $failed = true;
        fwrite(STDERR, "  FAILED  $file: $result\n");
    }
}

if ($failed) {
    exit(1);
}
echo "Done.\n";
exit(0);
