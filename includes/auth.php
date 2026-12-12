<?php
/*
 * Sessions, login checks and CSRF protection.
 */

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.use_strict_mode', '1');
    session_name('bitsy_sid');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'secure' => is_https(),
        'samesite' => 'Lax',
    ]);
    session_start();
}

// Log a session out once it has been idle longer than SESSION_IDLE_MINUTES.
// The check runs before any page logic; the message is shown on the login page.
if (!empty($_SESSION['uid'])
    && session_timed_out($_SESSION['last_active'] ?? null, time(), SESSION_IDLE_MINUTES)) {
    $_SESSION = [];
    session_regenerate_id(true);
    flash('You were logged out after being inactive for a while. Please log in again.', 'info');
}
// Stamp the time of this request, logged in or not, so the clock keeps ticking.
$_SESSION['last_active'] = time();

function current_user()
{
    static $user = false;
    if ($user !== false) {
        return $user;
    }
    $user = null;
    if (!empty($_SESSION['uid'])) {
        $user = q_row('SELECT id, full_name, username, role, created_at FROM users WHERE id = ?', [(int) $_SESSION['uid']]);
        if (!$user) {
            unset($_SESSION['uid']);
        }
    }
    return $user;
}

function is_admin()
{
    $u = current_user();
    return $u && $u['role'] === 'admin';
}

function login_user(array $user)
{
    session_regenerate_id(true);
    $_SESSION['uid'] = (int) $user['id'];
    $_SESSION['last_active'] = time();
}

function logout_user()
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
}

/* ---------------------------------------------------------------------
 * Login throttling: slow down password guessing. Best-effort, backed by a
 * small table that is created on demand so no manual migration is needed.
 *
 * The counter is keyed by username + IP on purpose, so a whole class behind
 * one school IP is never locked out (see README). The trade-off is that a
 * determined attacker who uses many IPs can stay under the limit for a single
 * account; a deployment that cares about that should add a per-IP or per-IP
 * rate limit at the web server / reverse proxy, which sees the real client IP.
 * ------------------------------------------------------------------- */

/** Seconds the caller must wait before trying again (0 = allowed). */
function login_lock_seconds($username)
{
    $row = login_throttle_row(login_throttle_key($username));
    if ($row && $row['locked_until'] && strtotime($row['locked_until']) > time()) {
        return strtotime($row['locked_until']) - time();
    }
    return 0;
}

/** Record one failed attempt for this username + IP; lock after 5 failures. */
function login_record_failure($username)
{
    try {
        $k = login_throttle_key($username);
        $row = login_throttle_row($k);
        $fails = $row ? ((int) $row['fails'] + 1) : 1;
        $locked = ($fails >= 5) ? date('Y-m-d H:i:s', time() + 15 * 60) : null;
        if ($row) {
            q('UPDATE login_attempts SET fails = ?, locked_until = ?, updated_at = ? WHERE k = ?',
                [$fails, $locked, now(), $k]);
        } else {
            q('INSERT INTO login_attempts (k, fails, locked_until, updated_at) VALUES (?, ?, ?, ?)',
                [$k, $fails, $locked, now()]);
        }
    } catch (Throwable $e) {
        // Throttling is best-effort; never break login because of it.
    }
}

/** Clear the failures after a successful login. */
function login_clear_failures($username)
{
    try {
        q('DELETE FROM login_attempts WHERE k = ?', [login_throttle_key($username)]);
    } catch (Throwable $e) {
    }
}

function login_throttle_key($username)
{
    return hash('sha256', strtolower(trim((string) $username)) . '|' . ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'));
}

function login_throttle_row($k)
{
    try {
        $pdo = db();
        $pdo->exec('CREATE TABLE IF NOT EXISTS login_attempts ('
            . 'k VARCHAR(64) NOT NULL PRIMARY KEY, '
            . 'fails INT NOT NULL DEFAULT 0, '
            . 'locked_until DATETIME NULL, '
            . 'updated_at DATETIME NOT NULL)');
        return q_row('SELECT fails, locked_until FROM login_attempts WHERE k = ?', [$k]);
    } catch (Throwable $e) {
        return null;   // cannot throttle; do not block logins
    }
}

/** True while the admin account still uses the password shipped in bitsy.sql. */
function using_default_admin_password()
{
    $u = current_user();
    if (!$u || $u['role'] !== 'admin') {
        return false;
    }
    return password_verify('admin123', (string) q_val('SELECT password_hash FROM users WHERE id = ?', [(int) $u['id']]));
}

function require_login()
{
    if (!current_user()) {
        flash('Please log in first.', 'info');
        redirect('login.php');
    }
}

/** Pages for learners only. Admins are sent to the admin panel. */
function require_learner()
{
    require_login();
    if (is_admin()) {
        redirect('admin/index.php');
    }
}

function require_admin()
{
    require_login();
    if (!is_admin()) {
        http_response_code(403);
        exit('This page is for the content manager only.');
    }
    // Keep admins on the account page until the shipped default password is
    // changed, so the known default can never be used to run the app.
    if (using_default_admin_password() && basename($_SERVER['PHP_SELF']) !== 'account.php') {
        flash('For security, please change the default password before continuing.', 'info');
        redirect('admin/account.php');
    }
}

function csrf_token()
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field()
{
    return '<input type="hidden" name="csrf" value="' . h(csrf_token()) . '">';
}

function verify_csrf($token = null)
{
    if ($token === null) {
        $token = $_POST['csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    }
    if (!is_string($token) || !hash_equals(csrf_token(), $token)) {
        http_response_code(400);
        exit('Your session expired. Go back, refresh the page and try again.');
    }
}
