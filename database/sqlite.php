<?php
/*
 * Build the Bitsy database on SQLite from database/bitsy.sql (schema and starter content).
 *
 * Bitsy runs on MySQL / MariaDB. SQLite is used by the automated tests, and by the
 * dev container (.devcontainer/start.sh) as a fallback when no MariaDB is reachable.
 *
 * Command line:  php database/sqlite.php path/to/bitsy.sqlite
 * Then run Bitsy with BITSY_DSN=sqlite:path/to/bitsy.sqlite
 */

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

/** Run every statement of a MySQL dump (bitsy.sql) on an SQLite PDO connection. */
function sqlite_build(PDO $pdo, $sqlFile)
{
    foreach (sql_statements((string) file_get_contents($sqlFile)) as $stmt) {
        if (preg_match('/^(CREATE\s+DATABASE|USE\b|SET\s+FOREIGN_KEY_CHECKS|DROP\s+TABLE)/i', trim($stmt))) {
            continue;
        }
        $pdo->exec(sqlite_ddl($stmt));
    }
}

if (PHP_SAPI === 'cli' && isset($argv[0]) && realpath($argv[0]) === __FILE__) {
    if (empty($argv[1])) {
        fwrite(STDERR, "Usage: php database/sqlite.php path/to/bitsy.sqlite\n");
        exit(2);
    }
    if (file_exists($argv[1])) {
        fwrite(STDERR, "{$argv[1]} already exists; delete it first to start again.\n");
        exit(1);
    }
    $pdo = new PDO('sqlite:' . $argv[1], null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    sqlite_build($pdo, __DIR__ . '/bitsy.sql');
    echo "Built {$argv[1]} from bitsy.sql\n";
}
