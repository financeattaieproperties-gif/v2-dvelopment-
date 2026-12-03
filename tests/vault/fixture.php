<?php
// This fixture only provisions randomly named disposable databases on loopback.
$database = getenv('VAULT_TEST_DATABASE');
if (!preg_match('/^attaie_vault_test_[a-f0-9]{20}$/D', $database ?: '')) exit(1);
$db = new mysqli('127.0.0.1', 'root', '', '', 3397);
if ($argv[1] === 'drop') {
    $db->query("DROP DATABASE IF EXISTS `$database`");
    exit;
}
if ($argv[1] === 'seed-edge-cases') {
    $db->select_db($database);
    $db->query("INSERT INTO digital_vault_files (id, original_name, stored_filename, file_url, mime_type) VALUES (800, 'legacy.pdf', 'vault_abc.123.pdf', '/uploads/vault/vault_abc.123.pdf', 'application/pdf')");
    $db->query("INSERT INTO digital_vault_folders (id,name,parent_id) VALUES (800,'cycle one',801),(801,'cycle two',800)");
    exit;
}
if ($argv[1] === 'fail-writes') {
    $db->select_db($database);
    $db->query("CREATE TRIGGER fail_vault_insert BEFORE INSERT ON digital_vault_files FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'private fixture detail'");
    $db->query("CREATE TRIGGER fail_vault_delete BEFORE DELETE ON digital_vault_files FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'private fixture detail'");
    exit;
}
if ($argv[1] === 'resume-writes') {
    $db->select_db($database);
    $db->query('DROP TRIGGER fail_vault_insert');
    $db->query('DROP TRIGGER fail_vault_delete');
    exit;
}
if ($argv[1] !== 'setup') exit(1);
$db->query("CREATE DATABASE `$database`");
$db->select_db($database);
$schema = file_get_contents('public/api/schema.sql');
preg_match_all('/CREATE TABLE IF NOT EXISTS digital_vault_(?:folders|files) [\s\S]*?;/m', $schema, $matches);
if (count($matches[0]) !== 2) throw new RuntimeException('Expected both vault tables in the schema');
foreach ($matches[0] as $statement) $db->query($statement);
$db->query('CREATE TABLE core_branches (id INT PRIMARY KEY, active INT NOT NULL)');
$db->query('CREATE TABLE core_users (id INT PRIMARY KEY, name VARCHAR(150), role VARCHAR(60), active INT, auth_version INT, branch_id INT)');
$db->query('INSERT INTO core_branches VALUES (1,1),(2,0)');
$db->query("INSERT INTO core_users VALUES (1,'Verified Staff','sales_agent',1,1,1),(2,'Inactive Branch','sales_agent',1,1,2),(3,'Customer','customer',1,1,1),(4,'Fictional CEO','ceo',1,1,1)");
