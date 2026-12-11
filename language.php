<?php
/*
 * Switch the interface language. The header shows a small picker that posts
 * here; we remember the choice in the session (and on the account when logged
 * in), then send the learner back to the page they came from.
 */
require __DIR__ . '/includes/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    set_lang((string) ($_POST['lang'] ?? ''));

    // Only ever redirect to a local path, so this cannot be used as an open redirect.
    $next = (string) ($_POST['next'] ?? '');
    $safe = $next !== ''
        && $next[0] === '/'
        && substr($next, 1, 1) !== '/'
        && strpos($next, "\n") === false
        && strpos($next, "\r") === false;
    header('Location: ' . ($safe ? $next : url('')));
    exit;
}

redirect('');
