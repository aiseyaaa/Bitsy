<?php
/*
 * Admin: keep the database schema up to date.
 *
 * The migration files live in database/migrations/. This page shows which ones
 * have run and offers a button to apply the rest. Same engine as
 * "php database/migrate.php" for those who prefer the command line.
 */
define('ROOT', '../');
require __DIR__ . '/../includes/bootstrap.php';
require_admin();

$error = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    try {
        $results = run_pending_migrations();
        $failed = 0;
        foreach ($results as $result) {
            if ($result !== 'ok') {
                $failed++;
            }
        }
        if ($failed) {
            flash('A migration could not be applied. See the status below.', 'error');
        } elseif (!$results) {
            flash('Nothing to apply — the database is already up to date.', 'info');
        } else {
            audit_log('database.migrate', 'Applied ' . count($results) . ' migration(s)');
            flash('Applied ' . count($results) . ' migration' . (count($results) === 1 ? '' : 's') . '.', 'ok');
        }
    } catch (Throwable $e) {
        flash('The database could not be reached: ' . $e->getMessage(), 'error');
    }
    redirect('admin/migrate.php');
}

try {
    $applied = [];
    foreach (q_all('SELECT filename, applied_at FROM ' . MIGRATIONS_TABLE) as $r) {
        $applied[$r['filename']] = $r['applied_at'];
    }
    $pending = pending_migrations();
    $files = all_migrations();
} catch (Throwable $e) {
    $error = $e->getMessage();
    $applied = $pending = $files = [];
}

$pageTitle = 'Database';
$activeNav = 'database';
$bodyClass = 'page-admin';
require __DIR__ . '/../includes/header.php';
?>
<section class="admin-head">
  <div>
    <p class="eyebrow">Content manager</p>
    <h1>Database</h1>
    <p class="muted">Bitsy keeps its database schema up to date with small migration files in <code>database/migrations/</code>.</p>
  </div>
</section>

<div class="admin-grid">
  <section class="card">
    <h2>Schema migrations</h2>

    <?php if ($error !== null): ?>
      <p class="err">Could not read the database: <?= h($error) ?></p>
    <?php elseif (!$files): ?>
      <p class="muted">No migration files were found in <code>database/migrations/</code>.</p>
    <?php else: ?>
      <table class="table">
        <thead><tr><th>Migration</th><th>Status</th><th>Applied</th></tr></thead>
        <tbody>
        <?php foreach ($files as $file => $_): ?>
          <?php $done = isset($applied[$file]); ?>
          <tr>
            <td><?= h($file) ?></td>
            <td><?= $done ? '<span class="tag">applied</span>' : '<span class="tag">pending</span>' ?></td>
            <td class="muted small"><?= $done ? h($applied[$file]) : '—' ?></td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>

      <?php if ($pending): ?>
        <form method="post" class="row-actions">
          <?= csrf_field() ?>
          <button class="btn" type="submit">Apply <?= count($pending) ?> pending migration<?= count($pending) === 1 ? '' : 's' ?></button>
        </form>
      <?php else: ?>
        <p class="muted">Everything is up to date. Nothing to do.</p>
      <?php endif; ?>
    <?php endif; ?>

    <p class="muted small">You can also run <code>php database/migrate.php</code> from the command line.</p>
  </section>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
