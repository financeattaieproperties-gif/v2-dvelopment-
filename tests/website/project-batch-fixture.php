<?php
declare(strict_types=1);
if (getenv('STAFF_LOCAL_TEST') !== '1') throw new RuntimeException('Fixture opt-in required');
$name = getenv('WEBSITE_TEST_DATABASE');
if (!is_string($name) || !preg_match('/^attaie_v2_test_[a-f0-9]{20}$/D', $name)) throw new RuntimeException('Refusing nonfixture database');
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$db = new mysqli('127.0.0.1', 'root', '', '', (int) (getenv('WEBSITE_TEST_DB_PORT') ?: 3398));
$action = $argv[1] ?? '';
if ($action === 'drop') { $db->query("DROP DATABASE IF EXISTS `$name`"); exit; }
if ($action === 'setup') $db->query("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
$db->select_db($name);
if ($db->query('SELECT DATABASE()')->fetch_row()[0] !== $name) throw new RuntimeException('Wrong target');
if ($action === 'setup') {
    $db->multi_query(file_get_contents(__DIR__ . '/../../public/api/schema.sql'));
    do { if ($result = $db->store_result()) $result->free(); } while ($db->more_results() && $db->next_result());
} elseif ($action === 'snapshot') {
    echo json_encode(['projects'=>$db->query('SELECT id,name,location FROM projects ORDER BY id')->fetch_all(MYSQLI_ASSOC), 'units'=>$db->query('SELECT * FROM project_units ORDER BY id')->fetch_all(MYSQLI_ASSOC)]);
} elseif ($action === 'fail-late') {
    $db->query("CREATE TRIGGER fixture_batch_failure BEFORE INSERT ON project_units FOR EACH ROW BEGIN IF NEW.unit_number = 'FAIL-LATE' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Fixture late insert failure'; END IF; END");
} elseif ($action === 'legacy-media') {
    $db->query('ALTER TABLE project_units DROP COLUMN gallery_images, DROP COLUMN video_url, DROP COLUMN technical_plan_url');
} elseif ($action === 'nontransactional') {
    $db->query('ALTER TABLE project_units DROP FOREIGN KEY fk_project_units_project');
    $db->query('ALTER TABLE project_units ENGINE=MyISAM');
} else { throw new RuntimeException('Unknown fixture action'); }
