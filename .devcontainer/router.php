<?php
/*
 * Router for PHP's built-in web server in the codespace (bash .devcontainer/start.sh).
 *
 * The built-in server sends files without any caching headers, so the browser
 * downloads every script, font and the 3D library (Three.js, about 670 KB) again on
 * every page, which makes a game slow to start. This router sends the files in
 * assets/ itself, with headers that let the browser keep them:
 *  - an address with ?v=... (from asset_v(), which changes when the file changes)
 *    is kept for a year without asking again;
 *  - the fonts (which never change) are kept for 30 days;
 *  - any other file is kept but checked each time: the answer is a short
 *    "304 Not Modified" while it has not changed.
 * Everything else (the PHP pages) is handled by the built-in server as before.
 * For development only: Apache or nginx (XAMPP, a real host) do this themselves.
 */
$path = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
if (strncmp($path, '/assets/', 8) !== 0) {
    return false;
}
$assets = realpath($_SERVER['DOCUMENT_ROOT'] . '/assets');
$file = realpath($_SERVER['DOCUMENT_ROOT'] . $path);
if ($assets === false || $file === false || strpos($file, $assets . DIRECTORY_SEPARATOR) !== 0 || !is_file($file)) {
    return false;   // not a file in assets/: the built-in server answers (404)
}
$types = [
    'js' => 'text/javascript; charset=utf-8', 'mjs' => 'text/javascript; charset=utf-8',
    'css' => 'text/css; charset=utf-8', 'json' => 'application/json', 'txt' => 'text/plain; charset=utf-8',
    'svg' => 'image/svg+xml', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
    'webp' => 'image/webp', 'gif' => 'image/gif', 'ico' => 'image/x-icon',
    'woff2' => 'font/woff2', 'woff' => 'font/woff', 'glb' => 'model/gltf-binary',
    'webmanifest' => 'application/manifest+json',
];
$ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
if (!isset($types[$ext])) {
    return false;
}

$mtime = (int) filemtime($file);
$size = (int) filesize($file);
$etag = '"' . dechex($mtime) . '-' . dechex($size) . '"';
header('Content-Type: ' . $types[$ext]);
header('Last-Modified: ' . gmdate('D, d M Y H:i:s', $mtime) . ' GMT');
header('ETag: ' . $etag);
if (isset($_GET['v'])) {
    header('Cache-Control: public, max-age=31536000, immutable');
} elseif ($ext === 'woff2' || $ext === 'woff') {
    header('Cache-Control: public, max-age=2592000');   // the bundled fonts never change: kept 30 days
} else {
    header('Cache-Control: no-cache');
}
header('X-Content-Type-Options: nosniff');

$match = $_SERVER['HTTP_IF_NONE_MATCH'] ?? null;
$since = $_SERVER['HTTP_IF_MODIFIED_SINCE'] ?? null;
if (($match !== null && trim($match) === $etag) || ($match === null && $since !== null && strtotime($since) >= $mtime)) {
    http_response_code(304);
    return true;
}
header('Content-Length: ' . $size);
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
    readfile($file);
}
return true;
