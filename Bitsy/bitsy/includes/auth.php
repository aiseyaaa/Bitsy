<?php
/*
 * Sessions, login checks and CSRF protection.
 */

if (session_status() === PHP_SESSION_NONE) {
    session_name('bitsy_sid');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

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
