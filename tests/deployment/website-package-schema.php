<?php
declare(strict_types=1);
// Explicit local-only package rehearsal. Never accepts server credentials or an existing database.
if (getenv('ATTAIE_LOCAL_PACKAGE_TEST') !== '1') throw new RuntimeException('Local fixture opt-in required');
$package = realpath($argv[1] ?? '');
$releases = realpath(__DIR__ . '/../../releases');
if (!$package || !$releases || dirname($package) !== $releases || !str_starts_with(basename($package), 'manual-staging-dashboard-completion-')) {
    throw new RuntimeException('Expected a prepared local staging package');
}
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$db = new mysqli('127.0.0.1', 'root', '', '', 3397);
$database = 'attaie_v2_test_' . bin2hex(random_bytes(10));
if (!preg_match('/^attaie_v2_test_[a-f0-9]{20}$/D', $database)) throw new RuntimeException('Invalid fixture database');
$db->query("CREATE DATABASE `$database` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
try {
    $db->select_db($database);
    if ($db->query('SELECT DATABASE()')->fetch_row()[0] !== $database) throw new RuntimeException('Wrong target');
    $db->multi_query(file_get_contents($package . '/database/fresh/01-website.sql'));
    do { if ($result = $db->store_result()) $result->free(); } while ($db->more_results() && $db->next_result());
    $checks = 0;
    foreach (['properties', 'projects', 'project_units', 'leads'] as $table) {
        if ((int)$db->query("SELECT COUNT(*) FROM `$table`")->fetch_row()[0] !== 0) throw new RuntimeException('Fresh catalog contains records');
        $checks++;
    }
    $columns = $db->query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='leads'")->fetch_all(MYSQLI_ASSOC);
    $columns = array_column($columns, 'COLUMN_NAME');
    foreach (['client_request_id','payload_hash','receipt_reference','receipt_submitted_at','followup_status','followup_notes','followup_at','version'] as $column) {
        if (!in_array($column, $columns, true)) throw new RuntimeException('Missing inquiry column');
        $checks++;
    }
    if ((int)$db->query("SELECT COUNT(DISTINCT INDEX_NAME) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='leads' AND INDEX_NAME IN ('uq_inquiry_request','uq_inquiry_receipt') AND NON_UNIQUE=0")->fetch_row()[0] !== 2) throw new RuntimeException('Missing unique inquiry indexes');
    $checks++;
    $db->query('SELECT * FROM website_inquiry_events LIMIT 0'); $checks++;
    $db->multi_query(file_get_contents($package . '/database/upgrade/website/00-read-only-preflight.sql'));
    do { if ($result = $db->store_result()) $result->free(); } while ($db->more_results() && $db->next_result());
    $checks++;
    echo json_encode(['assertions'=>$checks, 'freshWebsiteSchema'=>'passed', 'catalogsEmpty'=>true, 'preflight'=>'passed', 'engine'=>$db->server_info], JSON_THROW_ON_ERROR) . PHP_EOL;
} finally {
    $db->query("DROP DATABASE `$database`");
}
