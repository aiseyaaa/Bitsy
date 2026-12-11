<?php
/*
 * Admin: audit log - a record of who changed what in the admin area.
 * Read-only. Useful as a record of the study setup for the write-up.
 */
define('ROOT', '../');
require __DIR__ . '/../includes/bootstrap.php';
require_admin();

$perPage = 50;
$page = max(1, (int) ($_GET['page'] ?? 1));
$offset = ($page - 1) * $perPage;

try {
    $total = (int) q_val('SELECT COUNT(*) FROM audit_log');
    $rows = q_all('SELECT actor_username, actor_role, action, detail, ip, created_at
                   FROM audit_log ORDER BY id DESC LIMIT ' . $perPage . ' OFFSET ' . $offset);
    $error = null;
} catch (Throwable $e) {
    $error = $e->getMessage();
    $total = 0;
    $rows = [];
}
$pages = max(1, (int) ceil($total / $perPage));

$pageTitle = 'Audit log';
$activeNav = 'audit';
$bodyClass = 'page-admin';
require __DIR__ . '/../includes/header.php';
?>
<section class="admin-head">
  <div>
    <p class="eyebrow">Content manager</p>
    <h1>Audit log</h1>
    <p class="muted">Every change made in the admin area, newest first. Handy as a record of the study setup.</p>
  </div>
</section>

<section class="card table-wrap">
  <?php if ($error !== null): ?>
    <p class="err">Could not read the audit log: <?= h($error) ?></p>
  <?php elseif (!$rows): ?>
    <p class="muted">No changes recorded yet.</p>
  <?php else: ?>
    <table class="table">
      <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th><th>IP</th></tr></thead>
      <tbody>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td class="muted small"><?= h($r['created_at']) ?></td>
          <td><?= h($r['actor_username'] ?: '—') ?><?php if ($r['actor_role']): ?><br><span class="muted small"><?= h($r['actor_role']) ?></span><?php endif; ?></td>
          <td><code><?= h($r['action']) ?></code></td>
          <td><?= h($r['detail']) ?></td>
          <td class="muted small"><?= h($r['ip'] ?: '—') ?></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>

    <div class="row-actions">
      <span class="muted small"><?= (int) $total ?> entr<?= $total === 1 ? 'y' : 'ies' ?>, page <?= $page ?> of <?= $pages ?>.</span>
      <?php if ($page > 1): ?><a class="btn btn-sm btn-ghost" href="audit.php?page=<?= $page - 1 ?>">Newer</a><?php endif; ?>
      <?php if ($page < $pages): ?><a class="btn btn-sm btn-ghost" href="audit.php?page=<?= $page + 1 ?>">Older</a><?php endif; ?>
    </div>
  <?php endif; ?>
</section>
<?php require __DIR__ . '/../includes/footer.php'; ?>
