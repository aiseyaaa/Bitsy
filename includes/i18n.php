<?php
/*
 * Language support (i18n).
 *
 * English is the source language: every visible string is written in English in
 * the code, and a language file maps that English text to its translation. When
 * a string has no translation, or the current language is English, the original
 * text is returned unchanged, so an untranslated page keeps working.
 *
 * Loaded from functions.php, which also keeps the test runner happy (it loads
 * functions.php without a session, and current_lang() falls back to English).
 */

/** Language code => name, in the order shown in the switcher. */
function supported_langs()
{
    return [
        'en' => 'English',
        'fil' => 'Filipino',
    ];
}

/** The source language. */
function default_lang()
{
    return 'en';
}

/** The language in use for this request: the session choice, else the default. */
function current_lang()
{
    static $lang = null;
    if ($lang !== null) {
        return $lang;
    }
    $lang = default_lang();
    if (!empty($_SESSION['lang']) && isset(supported_langs()[$_SESSION['lang']])) {
        $lang = $_SESSION['lang'];
    }
    return $lang;
}

/** True when a language code is one we support. */
function is_supported_lang($code)
{
    return isset(supported_langs()[$code]);
}

/**
 * Remember a language choice for this session, and (best effort) save it on the
 * logged-in account so it is remembered next time. Never throws.
 */
function set_lang($code)
{
    if (!is_supported_lang($code)) {
        return false;
    }
    $_SESSION['lang'] = $code;
    $u = function_exists('current_user') ? current_user() : null;
    if ($u) {
        try {
            q('UPDATE users SET language = ? WHERE id = ?', [$code, (int) $u['id']]);
        } catch (Throwable $e) {
            // The column may not exist yet (older install); a session choice is enough.
        }
    }
    return true;
}

/** The language saved on an account, or null when there is none / no column. */
function saved_language($uid)
{
    try {
        $v = q_val('SELECT language FROM users WHERE id = ?', [(int) $uid]);
        return is_supported_lang((string) $v) ? (string) $v : null;
    } catch (Throwable $e) {
        return null;
    }
}

/** The translation table for a language (cached per request). English is empty. */
function translations($lang = null)
{
    static $cache = [];
    $lang = $lang ?: current_lang();
    if ($lang === default_lang()) {
        return [];
    }
    if (!isset($cache[$lang])) {
        $file = dirname(__DIR__) . '/lang/' . $lang . '.php';
        $cache[$lang] = is_file($file) ? (array) require $file : [];
    }
    return $cache[$lang];
}

/** Replace :name tokens in a string with the given values. */
function fill_tokens($text, array $vars)
{
    if (!$vars) {
        return $text;
    }
    $pairs = [];
    foreach ($vars as $k => $v) {
        $pairs[':' . $k] = (string) $v;
    }
    return strtr($text, $pairs);
}

/**
 * Translate an English string into the current language.
 * Unknown strings come back unchanged, so the app never shows a blank.
 * Use :name placeholders for values, e.g. t('Hello, :name', ['name' => $n]).
 */
function t($text, array $vars = [])
{
    $text = (string) $text;
    if ($vars) {
        // Tokens are filled after translating, so a translator can move them.
        $out = translations()[$text] ?? $text;
        return fill_tokens($out, $vars);
    }
    return translations()[$text] ?? $text;
}

/** The dictionary handed to JavaScript (empty for English). */
function js_i18n()
{
    return translations();
}

/**
 * Audit every non-source language against the code.
 *
 * Returns, for each such language, the keys whose translation is empty and the
 * keys that no longer appear anywhere in the code (orphaned). The test runner
 * calls this so a stale or half-filled translation is caught before it ships.
 *
 * Matching is tolerant: whitespace is collapsed, so a key written over several
 * lines in the code still counts as used, and the backslashes that escape a
 * quote are removed. Short keys that appear inside other words are treated as
 * used, which is deliberately conservative (it never invents orphans).
 */
function i18n_audit()
{
    $root = dirname(__DIR__);
    $norm = static function ($s) {
        $s = str_replace(['\\\'', '\\"'], ["'", '"'], (string) $s);
        return trim((string) preg_replace('/\s+/', ' ', $s));
    };

    // The language files themselves are not "uses", and vendored code is skipped.
    $skip = ['lang', 'vendor', 'node_modules', '.git', 'uploads'];
    $haystack = '';
    $walk = function ($dir) use (&$walk, &$haystack, $skip) {
        foreach (scandir($dir) ?: [] as $entry) {
            if ($entry === '.' || $entry === '..') {
                continue;
            }
            $path = $dir . '/' . $entry;
            if (is_dir($path)) {
                if (!in_array($entry, $skip, true)) {
                    $walk($path);
                }
                continue;
            }
            $ext = strtolower(pathinfo($entry, PATHINFO_EXTENSION));
            if ($ext === 'php' || $ext === 'js') {
                $haystack .= "\n" . (string) file_get_contents($path);
            }
        }
    };
    $walk($root);
    $haystack = $norm($haystack);

    $out = [];
    foreach (array_keys(supported_langs()) as $code) {
        if ($code === default_lang()) {
            continue;
        }
        $empty = $orphan = [];
        foreach (translations($code) as $key => $value) {
            $key = (string) $key;
            if (trim((string) $value) === '') {
                $empty[] = $key;
            } elseif (strpos($haystack, $norm($key)) === false) {
                $orphan[] = $key;
            }
        }
        $out[$code] = ['empty' => $empty, 'orphan' => $orphan];
    }
    return $out;
}

/**
 * Pick the translated value of a database field for the current language,
 * falling back to the plain English column when there is no translation.
 * For example tr_field($row, 'name') reads "name_fil" when Filipino is on.
 */
function tr_field(array $row, $field)
{
    $lang = current_lang();
    if ($lang !== default_lang()) {
        $key = $field . '_' . $lang;
        if (isset($row[$key]) && $row[$key] !== '' && $row[$key] !== null) {
            return $row[$key];
        }
    }
    return $row[$field] ?? '';
}
