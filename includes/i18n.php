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
