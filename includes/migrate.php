<?php
/*
 * A tiny schema-migration runner.
 *
 * database/migrations/ holds numbered .sql files (001_…, 002_…). Each one runs
 * once, in filename order, and is recorded in the schema_migrations table. Two
 * ways to use it:
 *   - command line:  php database/migrate.php
 *   - admin page:    admin/migrate.php
 *
 * A fresh import of database/bitsy.sql already contains the current schema and
 * marks the shipped migrations as applied, so it starts with nothing pending.
 *
 * The statements are simple DDL split on ";" with "--" comments removed, which
 * is all these migration files need; keep them free of ";" inside string
 * literals. MySQL does not roll DDL back, so the runner stops at the first
 * failing file and leaves the earlier ones recorded. The one exception is a
 * "duplicate column" error, which is skipped so the migrations that add columns
 * stay safely re-runnable on both MariaDB and Oracle MySQL 8.
 */

const MIGRATIONS_TABLE = 'schema_migrations';

function migrations_dir()
{
    return dirname(__DIR__) . '/database/migrations';
}

/** Every migration file as filename => full path, sorted by filename. */
function all_migrations()
{
    $out = [];
    foreach (glob(migrations_dir() . '/*.sql') ?: [] as $path) {
        $out[basename($path)] = $path;
    }
    ksort($out);
    return $out;
}

/** Create the tracking table if it is missing (safe to call often). */
function ensure_migrations_table()
{
    static $done = false;
    if ($done) {
        return;
    }
    db()->exec('CREATE TABLE IF NOT EXISTS ' . MIGRATIONS_TABLE . ' (
        filename VARCHAR(255) NOT NULL PRIMARY KEY,
        applied_at DATETIME NOT NULL
    )');
    $done = true;
}

/** Filenames already recorded as applied, as filename => true. */
function applied_migrations()
{
    ensure_migrations_table();
    $out = [];
    foreach (q_all('SELECT filename FROM ' . MIGRATIONS_TABLE) as $r) {
        $out[$r['filename']] = true;
    }
    return $out;
}

/** Filenames still to run, as filename => full path, in order. */
function pending_migrations()
{
    $applied = applied_migrations();
    $out = [];
    foreach (all_migrations() as $file => $path) {
        if (!isset($applied[$file])) {
            $out[$file] = $path;
        }
    }
    return $out;
}

/** Split a .sql file into single statements, dropping "--" comments. */
function split_sql($sql)
{
    $clean = preg_replace('/(^|\s)--[^\n]*/m', '', (string) $sql);
    $stmts = [];
    foreach (explode(';', $clean) as $stmt) {
        $stmt = trim($stmt);
        if ($stmt !== '') {
            $stmts[] = $stmt;
        }
    }
    return $stmts;
}

/** True for the harmless "column already exists" error of a re-run ADD COLUMN. */
function migration_is_duplicate_column(Throwable $e)
{
    $info = $e instanceof PDOException ? $e->errorInfo : null;
    $errno = is_array($info) ? ($info[1] ?? null) : null;
    // 1060 = ER_DUP_FIELDNAME ("Duplicate column name").
    return $errno === 1060 || $errno === '1060';
}

/**
 * Run every pending migration in order and record it.
 * Returns filename => 'ok' (or an error message), stopping at the first failure.
 */
function run_pending_migrations()
{
    ensure_migrations_table();
    $results = [];
    foreach (pending_migrations() as $file => $path) {
        try {
            foreach (split_sql((string) file_get_contents($path)) as $stmt) {
                try {
                    db()->exec($stmt);
                } catch (PDOException $e) {
                    // Ignore "column already exists" so an ADD COLUMN migration
                    // can be re-run without failing the whole file.
                    if (!migration_is_duplicate_column($e)) {
                        throw $e;
                    }
                }
            }
            q('INSERT INTO ' . MIGRATIONS_TABLE . ' (filename, applied_at) VALUES (?, ?)', [$file, now()]);
            $results[$file] = 'ok';
        } catch (Throwable $e) {
            $results[$file] = $e->getMessage();
            break;
        }
    }
    return $results;
}
