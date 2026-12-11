<?php
/*
 * Database connection (PDO). Every query in Bitsy uses prepared statements.
 */

function db()
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    // BITSY_DSN is optional and only used for automated testing.
    $dsn = getenv('BITSY_DSN') ?: 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ];
    if (strpos($dsn, 'mysql:') === 0) {
        $options[PDO::ATTR_EMULATE_PREPARES] = false;
    }

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    } catch (PDOException $e) {
        // Log the real reason, but never show connection details to the browser.
        error_log('Bitsy database connection failed: ' . $e->getMessage());
        http_response_code(500);
        $detail = BITSY_DEBUG
            ? '<p style="color:#777">Details: ' . htmlspecialchars($e->getMessage(), ENT_QUOTES, 'UTF-8') . '</p>'
            : '';
        echo '<!doctype html><meta charset="utf-8"><title>Database error</title>'
           . '<div style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;line-height:1.5">'
           . '<h1>Bitsy cannot reach the database</h1>'
           . '<p>1. Open the XAMPP Control Panel and start <b>Apache</b> and <b>MySQL</b>.</p>'
           . '<p>2. In phpMyAdmin, import <code>database/bitsy.sql</code>.</p>'
           . '<p>3. If your MySQL has a password, set it in the environment (see <code>includes/config.php</code>).</p>'
           . $detail . '</div>';
        exit;
    }

    if (strpos($dsn, 'sqlite:') === 0) {
        $pdo->exec('PRAGMA foreign_keys = ON');
    }
    return $pdo;
}

/** Run a prepared query and return the statement. */
function q($sql, array $params = [])
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

/** Fetch one row (or null). */
function q_row($sql, array $params = [])
{
    $row = q($sql, $params)->fetch();
    return $row === false ? null : $row;
}

/** Fetch all rows. */
function q_all($sql, array $params = [])
{
    return q($sql, $params)->fetchAll();
}

/** Fetch a single value. */
function q_val($sql, array $params = [])
{
    $v = q($sql, $params)->fetchColumn();
    return $v === false ? null : $v;
}
