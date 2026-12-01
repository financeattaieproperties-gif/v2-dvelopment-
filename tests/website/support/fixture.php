<?php
declare(strict_types=1);
// Only fictional databases created by this test harness may be queried or removed.
if (getenv('STAFF_LOCAL_TEST') !== '1') throw new RuntimeException('Fixture opt-in required');
$name = getenv('WEBSITE_TEST_DATABASE');
if (!is_string($name) || !preg_match('/^attaie_v2_test_[a-f0-9]{20}$/D', $name)) {
    throw new RuntimeException('Refusing nonfixture database');
}
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$db = new mysqli('127.0.0.1', 'root', '', '', 3397);
$action = $argv[1] ?? 'setup';
if ($action === 'drop') { $db->query("DROP DATABASE IF EXISTS `$name`"); exit; }
if ($action === 'setup') $db->query("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
$db->select_db($name);
if ($db->query('SELECT DATABASE()')->fetch_row()[0] !== $name) throw new RuntimeException('Wrong target');
if ($action === 'count') { echo $db->query('SELECT COUNT(*) FROM leads')->fetch_row()[0]; exit; }
if ($action === 'events') { echo json_encode($db->query('SELECT inquiry_id,previous_status,next_status,notes,version FROM website_inquiry_events ORDER BY id')->fetch_all(MYSQLI_ASSOC)); exit; }
if ($action === 'inventory') {
    // IDs deliberately overlap across the independent property/unit tables.
    // This action is reachable only after the fixture database guards above.
    $db->begin_transaction();
    try {
        $db->query("INSERT INTO properties
            (id,serial_number,title,price,location,beds,baths,area,floor,status,type,listing_type,image_url,gallery_images,description)
            VALUES (7,'FIXTURE-H7','Fictional Website House',125000.50,'Fictional Kabul district',3,2,155,2,'available','House','sale','/uploads/fixture-house.jpg','[\"/uploads/fixture-house-gallery.jpg\"]','Fictional inventory for isolated HTTP tests only')");
        $db->query("INSERT INTO projects (id,name,location,status,available_units,total_units)
            VALUES (2,'Fictional Website Tower','Fictional Kabul district','Under Construction',101,101)");
        $statement = $db->prepare("INSERT INTO project_units
            (id,project_id,unit_number,title,beds,baths,area,floor,price,currency,status,image_url,gallery_images,description)
            VALUES (?,2,?,?,2,1,100,1,99000,'USD','available','/uploads/fixture-apartment.jpg','[\"/uploads/fixture-apartment-gallery.jpg\"]','Fictional apartment for isolated HTTP tests only')");
        for ($id = 7; $id <= 107; $id++) {
            $number = sprintf('A%03d', $id);
            $title = 'Fictional Website Apartment ' . $number;
            $statement->bind_param('iss', $id, $number, $title);
            $statement->execute();
        }
        $db->commit();
        echo json_encode(['propertyId'=>7,'projectId'=>2,'unitId'=>7,'unitCount'=>101]);
    } catch (Throwable $error) {
        $db->rollback();
        throw $error;
    }
    exit;
}
if ($action === 'race') {
    require __DIR__ . '/../../../public/api/inquiry-service.php';
    echo json_encode(save_website_inquiry($db, json_decode(getenv('WEBSITE_TEST_PAYLOAD'), true, 512, JSON_THROW_ON_ERROR)));
    exit;
}
if ($action === 'upgrade') {
    // Exercise additive SQL on the historical shape, with a row that must survive unchanged.
    $db->query('DROP TABLE website_inquiry_events');
    $db->query('ALTER TABLE leads DROP INDEX uq_inquiry_request, DROP INDEX uq_inquiry_receipt,
        DROP COLUMN client_request_id, DROP COLUMN payload_hash, DROP COLUMN receipt_reference,
        DROP COLUMN receipt_submitted_at, DROP COLUMN followup_status, DROP COLUMN followup_notes,
        DROP COLUMN followup_at, DROP COLUMN version');
    $db->query("INSERT INTO leads (name,email,phone,stage,status) VALUES ('Legacy fixture','legacy@example.test','0700000000','Contacted','Existing')");
    $db->multi_query(file_get_contents(__DIR__ . '/../../../public/api/migrations/2026-11-13-inquiry-receipts.sql'));
    do { if ($result = $db->store_result()) $result->free(); } while ($db->more_results() && $db->next_result());
    echo json_encode($db->query("SELECT name,stage,status,receipt_reference,client_request_id,followup_status,version FROM leads WHERE email='legacy@example.test'")->fetch_assoc());
    exit;
}
if ($action === 'setup') {
    $db->multi_query(file_get_contents(__DIR__ . '/../../../public/api/schema.sql'));
    do { if ($result = $db->store_result()) $result->free(); } while ($db->more_results() && $db->next_result());
}
