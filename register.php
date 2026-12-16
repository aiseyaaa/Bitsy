<?php
require __DIR__ . '/includes/bootstrap.php';

if (current_user()) {
    redirect('dashboard.php');
}

$errors = [];
$old = [
    'full_name' => '',
    'username' => '',
    'age_band' => '',
    'grade_level' => '',
    'prior_experience' => '',
];
$oldConsent = false;
$oldGuardian = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $old['full_name'] = trim($_POST['full_name'] ?? '');
    $old['username'] = strtolower(trim($_POST['username'] ?? ''));
    $old['age_band'] = (string) ($_POST['age_band'] ?? '');
    $old['grade_level'] = (string) ($_POST['grade_level'] ?? '');
    $old['prior_experience'] = (string) ($_POST['prior_experience'] ?? '');
    $pass = (string) ($_POST['password'] ?? '');
    $pass2 = (string) ($_POST['password2'] ?? '');
    $oldConsent = ($_POST['consent'] ?? '') === '1';
    $oldGuardian = ($_POST['guardian'] ?? '') === '1';

    // Simple human check: a hidden field a person never fills in, plus a sum.
    $honey = trim($_POST['website'] ?? '');
    $answer = trim($_POST['captcha'] ?? '');
    $expected = $_SESSION['reg_captcha'] ?? null;
    unset($_SESSION['reg_captcha']);
    if ($honey !== '') {
        $errors['captcha'] = t('Something looked automated. Please try again.');
    } elseif ($expected === null || !preg_match('/^\d+$/', $answer) || (int) $answer !== (int) $expected) {
        $errors['captcha'] = t('That is not the right answer to the sum. Please try again.');
    }

    if ($old['full_name'] === '' || mb_strlen($old['full_name']) > 100) {
        $errors['full_name'] = t('Please type your name (up to 100 letters).');
    }
    if (!preg_match('/^[a-z0-9_.]{3,30}$/', $old['username'])) {
        $errors['username'] = t('Use 3 to 30 letters, numbers, dots or underscores. No spaces.');
    } elseif (q_val('SELECT id FROM users WHERE username = ?', [$old['username']])) {
        $errors['username'] = t('That username is taken. Try another one.');
    }
    $passProblem = password_problem($pass, $old['username'], $old['full_name']);
    if ($passProblem !== null) {
        $errors['password'] = t($passProblem);
    } elseif ($pass !== $pass2) {
        $errors['password2'] = t('The two passwords are not the same.');
    }

    // Demographics: pick one option from each list.
    if (!isset(age_bands()[$old['age_band']])) {
        $errors['age_band'] = t('Please choose your age group.');
    }
    if (!isset(grade_levels()[$old['grade_level']])) {
        $errors['grade_level'] = t('Please choose your school level.');
    }
    if (!isset(experience_levels()[$old['prior_experience']])) {
        $errors['prior_experience'] = t('Please choose one.');
    }

    // Consent. Under-18s also need a parent or guardian to agree.
    $minor = is_minor($old['age_band']);
    if (!$oldConsent) {
        $errors['consent'] = t('Please tick the box to say you want to take part.');
    } elseif ($minor && !$oldGuardian) {
        $errors['guardian'] = t('Ask a parent or guardian to tick this box for you.');
    }

    if (!$errors) {
        q('INSERT INTO users
             (full_name, username, password_hash, role, age_band, grade_level, prior_experience,
              consent_version, consented_at, guardian_consent, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $old['full_name'], $old['username'], password_hash($pass, PASSWORD_DEFAULT), 'learner',
                $old['age_band'], $old['grade_level'], $old['prior_experience'],
                CONSENT_VERSION, now(), $minor ? 1 : 0, now(),
            ]);
        $user = q_row('SELECT * FROM users WHERE username = ?', [$old['username']]);
        login_user($user);
        flash(t('Welcome to Bitsy, :name! Start with a quick knowledge check.', ['name' => first_name($user['full_name'])]));
        redirect('knowledge-check.php');
    }
}

// A fresh challenge for every view of the form.
$a = random_int(2, 9);
$b = random_int(2, 9);
$_SESSION['reg_captcha'] = $a + $b;

$pageTitle = 'Sign up';
$bodyClass = 'page-auth';
require __DIR__ . '/includes/header.php';
?>
<div class="auth-card card">
  <div class="auth-head"><?= mascot_svg(64) ?><h1><?= h(t('Create your free account')) ?></h1></div>
  <form method="post" novalidate>
    <?= csrf_field() ?>
    <label class="field">
      <span><?= h(t('Your name')) ?></span>
      <input name="full_name" value="<?= h($old['full_name']) ?>" maxlength="100" autocomplete="name" required>
      <?php if (isset($errors['full_name'])): ?><em class="err"><?= h($errors['full_name']) ?></em><?php endif; ?>
    </label>
    <label class="field">
      <span><?= h(t('Username')) ?></span>
      <input name="username" value="<?= h($old['username']) ?>" maxlength="30" autocomplete="username" autocapitalize="none" required>
      <?php if (isset($errors['username'])): ?><em class="err"><?= h($errors['username']) ?></em><?php endif; ?>
    </label>
    <div class="field">
      <label for="reg-password"><?= h(t('Password')) ?></label>
      <div class="pw-wrap">
        <input id="reg-password" type="password" name="password" autocomplete="new-password" minlength="8" required>
        <button class="pw-eye" type="button" aria-pressed="false" aria-label="<?= h(t('Show password')) ?>" title="<?= h(t('Show password')) ?>" data-show="<?= h(t('Show password')) ?>" data-hide="<?= h(t('Hide password')) ?>"><?= ui_icon('eye', 18) ?><?= ui_icon('eye-off', 18) ?></button>
      </div>
      <?php if (isset($errors['password'])): ?><em class="err"><?= h($errors['password']) ?></em><?php endif; ?>
    </div>
    <div class="field">
      <label for="reg-password2"><?= h(t('Type the password again')) ?></label>
      <div class="pw-wrap">
        <input id="reg-password2" type="password" name="password2" autocomplete="new-password" minlength="8" required>
        <button class="pw-eye" type="button" aria-pressed="false" aria-label="<?= h(t('Show password')) ?>" title="<?= h(t('Show password')) ?>" data-show="<?= h(t('Show password')) ?>" data-hide="<?= h(t('Hide password')) ?>"><?= ui_icon('eye', 18) ?><?= ui_icon('eye-off', 18) ?></button>
      </div>
      <?php if (isset($errors['password2'])): ?><em class="err"><?= h($errors['password2']) ?></em><?php endif; ?>
    </div>

    <fieldset class="field">
      <legend><?= h(t('A bit about you')) ?></legend>
      <p class="muted small"><?= h(t('This helps us see who Bitsy works for. It is only used for the study.')) ?></p>
      <div class="field-row">
        <label class="field">
          <span><?= h(t('How old are you?')) ?></span>
          <select name="age_band" required>
            <option value=""><?= h(t('Choose…')) ?></option>
            <?php foreach (age_bands() as $key => $label): ?>
              <option value="<?= h($key) ?>"<?= $old['age_band'] === $key ? ' selected' : '' ?>><?= h(t($label)) ?></option>
            <?php endforeach; ?>
          </select>
          <?php if (isset($errors['age_band'])): ?><em class="err"><?= h($errors['age_band']) ?></em><?php endif; ?>
        </label>
        <label class="field">
          <span><?= h(t('School level')) ?></span>
          <select name="grade_level" required>
            <option value=""><?= h(t('Choose…')) ?></option>
            <?php foreach (grade_levels() as $key => $label): ?>
              <option value="<?= h($key) ?>"<?= $old['grade_level'] === $key ? ' selected' : '' ?>><?= h(t($label)) ?></option>
            <?php endforeach; ?>
          </select>
          <?php if (isset($errors['grade_level'])): ?><em class="err"><?= h($errors['grade_level']) ?></em><?php endif; ?>
        </label>
      </div>
      <label class="field">
        <span><?= h(t('Have you ever built or used the inside of a computer?')) ?></span>
        <select name="prior_experience" required>
          <option value=""><?= h(t('Choose…')) ?></option>
          <?php foreach (experience_levels() as $key => $label): ?>
            <option value="<?= h($key) ?>"<?= $old['prior_experience'] === $key ? ' selected' : '' ?>><?= h(t($label)) ?></option>
          <?php endforeach; ?>
        </select>
        <?php if (isset($errors['prior_experience'])): ?><em class="err"><?= h($errors['prior_experience']) ?></em><?php endif; ?>
      </label>
    </fieldset>

    <fieldset class="field">
      <legend><?= h(t('Taking part')) ?></legend>
      <p class="small"><?= h(t('Bitsy is a small study to see if these games help people learn about computer parts. Here is what that means:')) ?></p>
      <ul class="small muted">
        <li><?= h(t('We save your answers and scores, plus the choices you made above.')) ?></li>
        <li><?= h(t('Your right and wrong answers are kept without your name, so they stay anonymous.')) ?></li>
        <li><?= h(t('Taking part is up to you. You can stop at any time and nothing bad will happen.')) ?></li>
        <li><?= h(t('Only the people running the study see the saved data.')) ?></li>
      </ul>
      <label class="check field">
        <input type="checkbox" name="consent" value="1"<?= $oldConsent ? ' checked' : '' ?> required>
        <span><?= h(t('Yes, I want to take part in Bitsy.')) ?></span>
      </label>
      <?php if (isset($errors['consent'])): ?><em class="err"><?= h($errors['consent']) ?></em><?php endif; ?>
      <label class="check field">
        <input type="checkbox" name="guardian" value="1"<?= $oldGuardian ? ' checked' : '' ?>>
        <span><?= h(t('A parent or guardian knows about this and says it is OK.')) ?> <span class="muted"><?= h(t('(Only needed if you are under 18.)')) ?></span></span>
      </label>
      <?php if (isset($errors['guardian'])): ?><em class="err"><?= h($errors['guardian']) ?></em><?php endif; ?>
    </fieldset>

    <label class="field">
      <span><?= h(t('Quick check: what is :a + :b?', ['a' => $a, 'b' => $b])) ?></span>
      <input name="captcha" inputmode="numeric" pattern="\d+" autocomplete="off" required>
      <?php if (isset($errors['captcha'])): ?><em class="err"><?= h($errors['captcha']) ?></em><?php endif; ?>
    </label>
    <div style="position:absolute;left:-9999px" aria-hidden="true">
      <label>Website<input name="website" tabindex="-1" autocomplete="off"></label>
    </div>
    <button class="btn btn-lg btn-block" type="submit"><?= h(t('Sign up')) ?></button>
  </form>
  <p class="auth-alt"><?= h(t('Already have an account?')) ?> <a href="login.php"><?= h(t('Log in')) ?></a></p>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
