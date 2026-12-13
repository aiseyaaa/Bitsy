<?php
/*
 * The content manager's own account forms: change the password, change the name.
 * The same fields are used in the pop-up windows that open from the gear on the
 * profile in the side panel (includes/admin-menu.php) and on admin/account.php
 * (shown while the default password is still set, and without JavaScript).
 * Both post to admin/account.php.
 */

/** The error under a field (hidden while there is none; the pop-ups fill it in). */
function account_err(array $errors, $key)
{
    $msg = $errors[$key] ?? '';
    return '<em class="err" data-err="' . h($key) . '"' . ($msg === '' ? ' hidden' : '') . '>' . h($msg === '' ? '' : t($msg)) . '</em>';
}

/** One password box with a button that shows or hides what was typed. */
function account_pw_field($id, $name, $label, $autocomplete, array $errors)
{
    $show = t('Show password');
    return '<div class="field"><label for="' . h($id) . '">' . h(t($label)) . '</label>'
        . '<div class="pw-wrap"><input type="password" id="' . h($id) . '" name="' . h($name) . '" autocomplete="' . h($autocomplete) . '"'
        . ($name === 'current' ? '' : ' minlength="8"') . ' required' . (isset($errors[$name]) ? ' aria-invalid="true"' : '') . '>'
        . '<button class="pw-eye" type="button" aria-pressed="false" aria-label="' . h($show) . '" title="' . h($show) . '"'
        . ' data-show="' . h($show) . '" data-hide="' . h(t('Hide password')) . '">' . ui_icon('eye', 18) . ui_icon('eye-off', 18) . '</button></div>'
        . account_err($errors, $name) . '</div>';
}

/** Current password, new password (with the rule) and the new password again. */
function account_password_fields($prefix, array $errors = [])
{
    return account_pw_field($prefix . '-current', 'current', 'Current password', 'current-password', $errors)
        . account_pw_field($prefix . '-new', 'new', 'New password', 'new-password', $errors)
        . account_pw_field($prefix . '-new2', 'new2', 'New password again', 'new-password', $errors)
        . '<p class="muted small pw-rule">' . h(t('At least 8 characters, with a letter and a number.')) . '</p>';
}

/** The name shown in the side panel and on the People page. */
function account_name_field($prefix, $value, array $errors = [])
{
    return '<div class="field"><label for="' . h($prefix) . '-name">' . h(t('Your name')) . '</label>'
        . '<input id="' . h($prefix) . '-name" name="full_name" value="' . h($value) . '" maxlength="100" autocomplete="name" required'
        . (isset($errors['full_name']) ? ' aria-invalid="true"' : '') . '>'
        . account_err($errors, 'full_name') . '</div>';
}
