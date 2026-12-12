<?php
/*
 * Admin: download the collected data as CSV files, for research and records.
 * Links on this page are read-only, so a plain GET download is safe.
 */
define('ROOT', '../');
require __DIR__ . '/../includes/bootstrap.php';
require_admin();

/** Stream rows as a CSV download and stop. */
function csv_download($filename, array $header, array $rows)
{
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Pragma: no-cache');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");   // UTF-8 BOM so spreadsheets read accents correctly.
    fputcsv($out, $header);
    foreach ($rows as $row) {
        fputcsv($out, array_map('csv_safe_cell', array_values($row)));
    }
    fclose($out);
    audit_log('data.export', $filename);
    exit;
}

/** One row per learner for analysis: scores before/after and overall gain. */
function export_summary_rows()
{
    $rows = [];
    foreach (q_all("SELECT id, full_name, username, age_band, grade_level, prior_experience, guardian_consent, created_at
                    FROM users WHERE role = 'learner' ORDER BY id") as $u) {
        $s = progress_summary((int) $u['id']);
        $badges = array_keys(user_badges((int) $u['id']));
        $rows[] = [
            'user_id' => $u['id'],
            'username' => $u['username'],
            'full_name' => $u['full_name'],
            'age_band' => option_label(age_bands(), $u['age_band']),
            'grade_level' => option_label(grade_levels(), $u['grade_level']),
            'prior_experience' => option_label(experience_levels(), $u['prior_experience']),
            'guardian_consent' => (int) $u['guardian_consent'],
            'pre_total' => $s['pre'] ? (int) $s['pre']['total_score'] : '',
            'post_total' => $s['post'] ? (int) $s['post']['total_score'] : '',
            'g1_baseline' => $s['games'][1]['baseline'],
            'g1_current' => $s['games'][1]['current'],
            'g2_baseline' => $s['games'][2]['baseline'],
            'g2_current' => $s['games'][2]['current'],
            'g3_baseline' => $s['games'][3]['baseline'],
            'g3_current' => $s['games'][3]['current'],
            'overall_baseline' => $s['overall_baseline'],
            'overall_current' => $s['overall_current'],
            'overall_gain' => $s['overall_gain'],
            'levels_played' => $s['levels_played'],
            'levels_passed' => $s['levels_passed'],
            'badges' => implode('; ', $badges),
            'created_at' => $u['created_at'],
            // Same 12 questions before and after, so this is the gain to report
            // as learning (Hake). overall_gain compares game scores with the
            // pre-test and is better read as in-game progress.
            'g1_post' => $s['post'] ? (int) $s['post']['g1_score'] : '',
            'g2_post' => $s['post'] ? (int) $s['post']['g2_score'] : '',
            'g3_post' => $s['post'] ? (int) $s['post']['g3_score'] : '',
            'test_gain' => ($s['pre'] && $s['post'])
                ? normalized_gain((int) $s['post']['total_score'], (int) $s['pre']['total_score']) : null,
        ];
    }
    return $rows;
}

$type = (string) ($_GET['type'] ?? '');
$stamp = date('Y-m-d');

switch ($type) {
    case 'learners':
        $rows = [];
        foreach (q_all("SELECT id, full_name, username, age_band, grade_level, prior_experience, guardian_consent, created_at
                        FROM users WHERE role = 'learner' ORDER BY id") as $u) {
            $rows[] = [
                'user_id' => $u['id'],
                'full_name' => $u['full_name'],
                'username' => $u['username'],
                'age_band' => option_label(age_bands(), $u['age_band']),
                'grade_level' => option_label(grade_levels(), $u['grade_level']),
                'prior_experience' => option_label(experience_levels(), $u['prior_experience']),
                'guardian_consent' => (int) $u['guardian_consent'],
                'created_at' => $u['created_at'],
            ];
        }
        csv_download("bitsy-learners-$stamp.csv",
            ['user_id', 'full_name', 'username', 'age_band', 'grade_level', 'prior_experience', 'guardian_consent', 'created_at'],
            $rows);
        break;

    case 'summary':
        csv_download("bitsy-summary-$stamp.csv",
            ['user_id', 'username', 'full_name', 'age_band', 'grade_level', 'prior_experience', 'guardian_consent', 'pre_total', 'post_total',
                'g1_baseline', 'g1_current', 'g2_baseline', 'g2_current', 'g3_baseline', 'g3_current',
                'overall_baseline', 'overall_current', 'overall_gain',
                'levels_played', 'levels_passed', 'badges', 'created_at',
                'g1_post', 'g2_post', 'g3_post', 'test_gain'],
            export_summary_rows());
        break;

    case 'scores':
        csv_download("bitsy-scores-$stamp.csv",
            ['user_id', 'username', 'full_name', 'game', 'level', 'score', 'correct', 'total', 'mistakes', 'created_at'],
            q_all('SELECT s.user_id, u.username, u.full_name, s.game, s.level, s.score, s.correct, s.total, s.mistakes, s.created_at
                   FROM scores s JOIN users u ON u.id = s.user_id
                   ORDER BY s.user_id, s.game, s.level, s.created_at'));
        break;

    case 'knowledge_checks':
        csv_download("bitsy-knowledge-checks-$stamp.csv",
            ['user_id', 'username', 'kind', 'g1_score', 'g2_score', 'g3_score', 'total_score', 'created_at'],
            q_all('SELECT k.user_id, u.username, k.kind, k.g1_score, k.g2_score, k.g3_score, k.total_score, k.created_at
                   FROM knowledge_checks k JOIN users u ON u.id = k.user_id
                   ORDER BY k.user_id, k.created_at'));
        break;

    case 'attempts':
        csv_download("bitsy-attempts-$stamp.csv",
            ['ref_type', 'ref_id', 'label', 'game', 'level', 'is_correct', 'created_at'],
            q_all("SELECT a.ref_type, a.ref_id, COALESCE(i.name, sc.title, '') AS label,
                          a.game, a.level, a.is_correct, a.created_at
                   FROM attempts a
                   LEFT JOIN items i ON a.ref_type = 'item' AND i.id = a.ref_id
                   LEFT JOIN scenarios sc ON a.ref_type = 'scenario' AND sc.id = a.ref_id
                   ORDER BY a.id"));
        break;

    case 'sus':
        csv_download("bitsy-sus-$stamp.csv",
            ['user_id', 'username', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'sus_score', 'comments', 'created_at'],
            q_all('SELECT s.user_id, u.username, s.q1, s.q2, s.q3, s.q4, s.q5, s.q6, s.q7, s.q8, s.q9, s.q10, s.sus_score, s.comments, s.created_at
                   FROM sus_responses s JOIN users u ON u.id = s.user_id
                   ORDER BY s.user_id, s.created_at'));
        break;
}

$counts = [
    'learners' => (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'learner'"),
    'summary' => (int) q_val("SELECT COUNT(*) FROM users WHERE role = 'learner'"),
    'scores' => (int) q_val('SELECT COUNT(*) FROM scores'),
    'knowledge_checks' => (int) q_val('SELECT COUNT(*) FROM knowledge_checks'),
    'attempts' => (int) q_val('SELECT COUNT(*) FROM attempts'),
    'sus' => (int) q_val('SELECT COUNT(*) FROM sus_responses'),
];
$datasets = [
    'summary' => ['Learner summary', 'One row per learner: pre/post totals, scores before and after, in-game gain (overall_gain), pre/post-test gain (test_gain), levels passed and badges. Best starting point for analysis.'],
    'learners' => ['Learners', 'Account list: id, name, username, age group, school level, prior experience, guardian consent and when they signed up.'],
    'scores' => ['Level scores', 'One row per finished level (game, level, score, correct, total, mistakes).'],
    'knowledge_checks' => ['Knowledge checks', 'Every pre-test and post-test with the three game sub-scores and the total.'],
    'attempts' => ['Attempts (anonymous)', 'Every right/wrong answer per item or scenario. No names are stored, so this file stays anonymous.'],
    'sus' => ['SUS survey', 'System Usability Scale answers, the computed score and the comments.'],
];

$pageTitle = 'Download data';
$activeNav = 'data';
$bodyClass = 'page-admin';
require __DIR__ . '/../includes/header.php';
?>
<section class="admin-head">
  <div>
    <p class="eyebrow">Content manager</p>
    <h1>Download data</h1>
    <p class="muted">Export the collected data as CSV files. Open them in Excel, Google Sheets or any statistics program.</p>
  </div>
</section>

<div class="admin-grid">
  <?php foreach ($datasets as $key => $info): ?>
    <section class="card">
      <h2><?= h($info[0]) ?></h2>
      <p class="muted small"><?= h($info[1]) ?></p>
      <p class="muted small"><?= (int) $counts[$key] ?> row<?= (int) $counts[$key] === 1 ? '' : 's' ?> to download.</p>
      <a class="btn" href="export.php?type=<?= h($key) ?>">Download CSV</a>
    </section>
  <?php endforeach; ?>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
