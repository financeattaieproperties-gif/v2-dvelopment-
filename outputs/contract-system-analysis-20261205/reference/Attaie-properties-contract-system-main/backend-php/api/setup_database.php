<?php
// backend-php/api/setup_database.php
// Automated Database Table & Column Creator and Initial Seeder for cPanel / MySQL

// Prevent HTML error output from corrupting the JSON response stream
ini_set('display_errors', '0');
error_reporting(E_ALL);

require_once 'config.php';

http_response_code(404);
echo json_encode(["status" => "error", "message" => "Database setup is disabled in production"]);
exit();

$initialPasswordHash = null;

$method = $_SERVER['REQUEST_METHOD'];

// Allowed methods: GET (status or setup), POST (execute setup)
if ($method !== 'GET' && $method !== 'POST') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method not allowed"], JSON_UNESCAPED_UNICODE);
    exit();
}

$action = $_GET['action'] ?? 'setup';

try {
    // 1. Temporarily disable foreign key checks to avoid errno: 150 dependency order errors
    $conn->exec("SET FOREIGN_KEY_CHECKS = 0;");
    $conn->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;");

    $created_tables = [];
    $updated_tables = [];

    // =========================================================================
    // Table 1: users
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `users` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `name` VARCHAR(150) NOT NULL,
        `email` VARCHAR(150) NOT NULL UNIQUE,
        `password` VARCHAR(255) DEFAULT NULL,
        `role` ENUM('admin', 'finance', 'user') NOT NULL DEFAULT 'user',
        `title_fa` VARCHAR(150) DEFAULT NULL,
        `title_en` VARCHAR(150) DEFAULT NULL,
        `avatar_url` TEXT DEFAULT NULL,
        `permissions` JSON DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'users';

    // Ensure columns exist if table already existed
    ensure_columns($conn, 'users', [
        'title_fa' => "VARCHAR(150) DEFAULT NULL",
        'title_en' => "VARCHAR(150) DEFAULT NULL",
        'avatar_url' => "TEXT DEFAULT NULL",
        'permissions' => "JSON DEFAULT NULL"
    ]);

    // =========================================================================
    // Table 2: projects
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `projects` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `name` VARCHAR(255) NOT NULL,
        `code` VARCHAR(50) NOT NULL UNIQUE,
        `address` TEXT NOT NULL,
        `description` TEXT DEFAULT NULL,
        `logo_url` TEXT DEFAULT NULL,
        `sellers` JSON DEFAULT NULL,
        `construction_responsible` JSON DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'projects';

    ensure_columns($conn, 'projects', [
        'description' => "TEXT DEFAULT NULL",
        'logo_url' => "TEXT DEFAULT NULL",
        'sellers' => "JSON DEFAULT NULL",
        'construction_responsible' => "JSON DEFAULT NULL"
    ]);

    // =========================================================================
    // Table 3: properties
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `properties` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `project_id` VARCHAR(64) NOT NULL,
        `serial_number` VARCHAR(100) NOT NULL UNIQUE,
        `apartment_number` VARCHAR(50) NOT NULL,
        `rooms` VARCHAR(100) DEFAULT NULL,
        `address` TEXT DEFAULT NULL,
        `area_sqm` DECIMAL(10,2) NOT NULL DEFAULT 150.00,
        `floor` VARCHAR(50) DEFAULT NULL,
        `direction` VARCHAR(150) DEFAULT NULL,
        `east_boundary` VARCHAR(255) DEFAULT NULL,
        `west_boundary` VARCHAR(255) DEFAULT NULL,
        `north_boundary` VARCHAR(255) DEFAULT NULL,
        `south_boundary` VARCHAR(255) DEFAULT NULL,
        `price_per_sqm` DECIMAL(12,2) DEFAULT 750.00,
        `total_price` DECIMAL(15,2) DEFAULT 112500.00,
        `sellers` JSON DEFAULT NULL,
        `construction_responsible` JSON DEFAULT NULL,
        `status` ENUM('available', 'reserved', 'contracted', 'sold') NOT NULL DEFAULT 'available',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY `idx_properties_project_id` (`project_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'properties';

    ensure_columns($conn, 'properties', [
        'area_sqm' => "DECIMAL(10,2) NOT NULL DEFAULT 150.00",
        'floor' => "VARCHAR(50) DEFAULT NULL",
        'direction' => "VARCHAR(150) DEFAULT NULL",
        'east_boundary' => "VARCHAR(255) DEFAULT NULL",
        'west_boundary' => "VARCHAR(255) DEFAULT NULL",
        'north_boundary' => "VARCHAR(255) DEFAULT NULL",
        'south_boundary' => "VARCHAR(255) DEFAULT NULL",
        'price_per_sqm' => "DECIMAL(12,2) DEFAULT 750.00",
        'total_price' => "DECIMAL(15,2) DEFAULT 112500.00",
        'sellers' => "JSON DEFAULT NULL",
        'construction_responsible' => "JSON DEFAULT NULL",
        'status' => "ENUM('available', 'reserved', 'contracted', 'sold') NOT NULL DEFAULT 'available'"
    ]);

    // =========================================================================
    // Table 4: contracts
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `contracts` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `contract_number` VARCHAR(100) NOT NULL UNIQUE,
        `serial_number` VARCHAR(100) NOT NULL,
        `project_id` VARCHAR(64) DEFAULT NULL,
        `property_id` VARCHAR(64) DEFAULT NULL,
        `contract_date` DATE NOT NULL,
        `jalali_date` VARCHAR(50) DEFAULT NULL,
        `project_data` JSON DEFAULT NULL,
        `property_data` JSON DEFAULT NULL,
        `property_description` TEXT DEFAULT NULL,
        `sellers` JSON NOT NULL,
        `construction_responsible` JSON NOT NULL,
        `buyer` JSON NOT NULL,
        `buyers` JSON DEFAULT NULL,
        `buyer_photo_url` LONGTEXT DEFAULT NULL,
        `area_sqm` DECIMAL(10,2) NOT NULL,
        `price_per_sqm` DECIMAL(12,2) NOT NULL,
        `total_price` DECIMAL(15,2) NOT NULL,
        `price` DECIMAL(15,2) DEFAULT NULL,
        `currency` ENUM('USD', 'AFN', 'EUR') NOT NULL DEFAULT 'USD',
        `status` ENUM('draft', 'submitted', 'under_review', 'rejected', 'approved', 'signed', 'active', 'completed', 'cancelled', 'archived') NOT NULL DEFAULT 'draft',
        `rejection_reason` TEXT DEFAULT NULL,
        `clauses` JSON DEFAULT NULL,
        `locked` TINYINT(1) DEFAULT 0,
        `locked_at` DATETIME DEFAULT NULL,
        `locked_by` VARCHAR(150) DEFAULT NULL,
        `approved_at` DATETIME DEFAULT NULL,
        `approved_by` VARCHAR(150) DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY `idx_contracts_project_id` (`project_id`),
        KEY `idx_contracts_property_id` (`property_id`),
        KEY `idx_contracts_serial` (`serial_number`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'contracts';

    ensure_columns($conn, 'contracts', [
        'jalali_date' => "VARCHAR(50) DEFAULT NULL",
        'project_data' => "JSON DEFAULT NULL",
        'property_data' => "JSON DEFAULT NULL",
        'property_description' => "TEXT DEFAULT NULL",
        'buyers' => "JSON DEFAULT NULL",
        'buyer_photo_url' => "LONGTEXT DEFAULT NULL",
        'price' => "DECIMAL(15,2) DEFAULT NULL",
        'clauses' => "JSON DEFAULT NULL",
        'documents' => "JSON DEFAULT NULL",
        'locked' => "TINYINT(1) DEFAULT 0",
        'locked_at' => "DATETIME DEFAULT NULL",
        'locked_by' => "VARCHAR(150) DEFAULT NULL",
        'approved_at' => "DATETIME DEFAULT NULL",
        'approved_by' => "VARCHAR(150) DEFAULT NULL"
    ]);

    // =========================================================================
    // Table 5: installments
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `installments` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `contract_id` VARCHAR(64) NOT NULL,
        `installment_number` INT NOT NULL,
        `description` VARCHAR(255) DEFAULT NULL,
        `percentage` DECIMAL(5,2) NOT NULL,
        `due_date` DATE DEFAULT NULL,
        `scheduled_amount` DECIMAL(12,2) NOT NULL,
        `paid_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        `status` ENUM('pending', 'partially_paid', 'paid', 'overdue') NOT NULL DEFAULT 'pending',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY `idx_installments_contract_id` (`contract_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'installments';

    // =========================================================================
    // Table 6: payments
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `payments` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `contract_id` VARCHAR(64) NOT NULL,
        `installment_id` VARCHAR(64) DEFAULT NULL,
        `receipt_number` VARCHAR(100) NOT NULL UNIQUE,
        `amount` DECIMAL(15,2) NOT NULL,
        `payment_date` VARCHAR(50) NOT NULL,
        `payment_method` ENUM('cash', 'bank_transfer', 'cheque', 'other') NOT NULL DEFAULT 'cash',
        `method` VARCHAR(50) DEFAULT 'cash',
        `notes` TEXT DEFAULT NULL,
        `recorded_by` VARCHAR(150) DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        KEY `idx_payments_contract_id` (`contract_id`),
        KEY `idx_payments_installment_id` (`installment_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'payments';

    ensure_columns($conn, 'payments', [
        'method' => "VARCHAR(50) DEFAULT 'cash'",
        'installment_id' => "VARCHAR(64) DEFAULT NULL"
    ]);

    // =========================================================================
    // Table 7: audit_logs
    // =========================================================================
    $conn->exec("CREATE TABLE IF NOT EXISTS `audit_logs` (
        `id` VARCHAR(64) NOT NULL PRIMARY KEY,
        `contract_id` VARCHAR(64) DEFAULT NULL,
        `user_role` VARCHAR(50) DEFAULT NULL,
        `user` VARCHAR(150) DEFAULT NULL,
        `role` ENUM('admin', 'finance', 'user') DEFAULT NULL,
        `action` VARCHAR(150) NOT NULL,
        `details` TEXT NOT NULL,
        `log_timestamp` VARCHAR(50) DEFAULT NULL,
        `timestamp` VARCHAR(100) DEFAULT NULL,
        `ip` VARCHAR(45) DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        KEY `idx_audit_contract_id` (`contract_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    $created_tables[] = 'audit_logs';

    // Re-enable foreign key checks
    $conn->exec("SET FOREIGN_KEY_CHECKS = 1;");

    // =========================================================================
    // Seed initial rows automatically (Users, Default Project, Properties)
    // =========================================================================
    $users_stmt = $conn->prepare("INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `title_fa`, `title_en`, `avatar_url`, `permissions`) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `role` = VALUES(`role`), `title_fa` = VALUES(`title_fa`), `permissions` = VALUES(`permissions`)");

    $users_stmt->execute([
        'user-admin-1',
        'الحاج بشیر احمد عطایی',
        'admin@attaieproperties.com',
        $initialPasswordHash,
        'admin',
        'مسول عمومی و صاحب امتیاز (مسولیت کل)',
        'Executive Director & Chief Administrator',
        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces',
        json_encode(["manage_inventory","approve_contracts","lock_contracts","edit_clauses","view_audit","view_all_contracts","view_payments","manage_settings"])
    ]);

    $users_stmt->execute([
        'user-finance-1',
        'سید عبدالجلیل حسینی',
        'finance@attaieproperties.com',
        $initialPasswordHash,
        'finance',
        'مسول امور مالی و خزانه‌دار (مسول مالی)',
        'Chief Financial Officer & Treasury',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=faces',
        json_encode(["view_payments","record_payments","view_all_contracts","print_receipts","verify_qr"])
    ]);

    $users_stmt->execute([
        'user-agent-1',
        'احمد شاکر رحیمی',
        'agent@attaieproperties.com',
        $initialPasswordHash,
        'user',
        'کارمند رسمی فروش و ایجنت',
        'Sales Agent (Normal User)',
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=faces',
        json_encode(["create_contracts","view_own_contracts","submit_contracts","print_deeds","verify_qr"])
    ]);

    // Check if projects table is empty; if so, insert default flagship project
    $p_count = $conn->query("SELECT COUNT(*) FROM projects")->fetchColumn();
    if ($p_count == 0) {
        $default_sellers = [
            [
                "id" => "seller-1",
                "name" => "الحاج بشیر احمد عطایی",
                "fatherName" => "محمد یوسف",
                "tazkiraNumber" => "۵۴۳۲۱-۰۱-۰۱",
                "phone" => "0799000111",
                "sharePercentage" => 100,
                "photoUrl" => "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop"
            ]
        ];
        $default_cr = [
            "name" => "الحاج بشیر احمد عطایی",
            "fatherName" => "محمد یوسف",
            "tazkiraNumber" => "۵۴۳۲۱-۰۱-۰۱",
            "phone" => "0799000111",
            "photoUrl" => "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop"
        ];

        $ins_proj = $conn->prepare("INSERT INTO projects (id, name, code, address, description, logo_url, sellers, construction_responsible) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $ins_proj->execute([
            'project-1',
            'شهرک رهایشی الماس هرات',
            'ALMAS-01',
            'هرات، جاده ولایت، روبروی پارک ترقی',
            'مجتمع مسکونی و تجاری لوکس با امکانات مدرن و مهندسی زلزله‌نگار',
            'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=200&h=200&fit=crop',
            json_encode($default_sellers, JSON_UNESCAPED_UNICODE),
            json_encode($default_cr, JSON_UNESCAPED_UNICODE)
        ]);

        // Insert initial properties for project-1
        $ins_prop = $conn->prepare("INSERT INTO properties 
            (id, project_id, serial_number, apartment_number, rooms, address, area_sqm, floor, direction, east_boundary, west_boundary, north_boundary, south_boundary, price_per_sqm, total_price, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

        $ins_prop->execute(['prop-101', 'project-1', 'SN-2025-0101', 'A-101', '۴ اطاقه (چهار خوابه)', 'بلاک A، منزل اول غربی', 160.00, 'منزل اول', 'جنوب غربی (آفتاب‌رخ)', 'آپارتمان A-102', 'خیابان ۲۰ متری', 'حویلی مجتمع', 'پارکینگ عمومی', 750.00, 120000.00, 'available']);
        $ins_prop->execute(['prop-102', 'project-1', 'SN-2025-0102', 'A-102', '۳ اطاقه (سه خوابه)', 'بلاک A، منزل اول شرقی', 135.00, 'منزل اول', 'جنوب شرقی', 'خیابان اصلی', 'آپارتمان A-101', 'فضای سبز', 'پارکینگ', 740.00, 99900.00, 'available']);
        $ins_prop->execute(['prop-201', 'project-1', 'SN-2025-0201', 'B-201', '۴ اطاقه VIP', 'بلاک B، منزل دوم جنوبی', 185.00, 'منزل دوم', 'جنوبی کامل', 'راهرو و لفت', 'خیابان فرعی', 'آپارتمان B-202', 'کوچه', 800.00, 148000.00, 'available']);
        $ins_prop->execute(['prop-301', 'project-1', 'SN-2025-0301', 'B-301', 'پنت‌هاوس ۵ اطاقه', 'بلاک B، منزل سوم', 220.00, 'منزل سوم', 'چهار طرف نورگیر', 'پشت‌بام اختصاصی', 'خیابان', 'محوطه شهرک', 'فضای باز', 850.00, 187000.00, 'available']);
    }

    // Insert an initial audit log entry
    $ins_audit = $conn->prepare("INSERT INTO audit_logs (id, contract_id, user_role, user, role, action, details, timestamp) VALUES (?, NULL, 'system', 'سیستم خودکار', 'admin', ?, ?, ?)");
    $ins_audit->execute([
        'audit-init-' . time(),
        'ساخت و راه‌اندازی خودکار جداول دیتابیس',
        'تمامی ۷ جدول، ستون‌ها و ردیف‌های اولیه دیتابیس به صورت خودکار توسط سیستم ایجاد و اعتبارسنجی شدند.',
        date('Y-m-d H:i:s')
    ]);

    // =========================================================================
    // Gather statistics about all tables, columns, and rows
    // =========================================================================
    $tables = ['users', 'projects', 'properties', 'contracts', 'installments', 'payments', 'audit_logs'];
    $summary = [];

    foreach ($tables as $t) {
        $count_stmt = $conn->query("SELECT COUNT(*) as cnt FROM `{$t}`");
        $row_count = $count_stmt ? (int)$count_stmt->fetch()['cnt'] : 0;

        $col_stmt = $conn->query("SELECT COUNT(*) as cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{$t}'");
        $col_count = $col_stmt ? (int)$col_stmt->fetch()['cnt'] : 0;

        $summary[] = [
            "table" => $t,
            "status" => "active",
            "rows" => $row_count,
            "columns" => $col_count
        ];
    }

    http_response_code(200);
    echo json_encode([
        "status" => "success",
        "message" => "تمامی ۷ جدول دیتابیس همراه با ستون‌ها، ایندکس‌ها و ردیف‌های اولیه با موفقیت به صورت خودکار ایجاد و تنظیم شدند.",
        "tables" => $summary,
        "database" => $conn->query("SELECT DATABASE()")->fetchColumn(),
        "timestamp" => date('Y-m-d H:i:s')
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => "خطا در ایجاد خودکار جداول: " . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}

/**
 * Helper function to safely add missing columns to an existing table
 */
function ensure_columns($conn, $table, $columns) {
    try {
        $existing = [];
        $stmt = $conn->query("SHOW COLUMNS FROM `{$table}`");
        while ($row = $stmt->fetch()) {
            $existing[] = strtolower($row['Field']);
        }

        foreach ($columns as $col => $definition) {
            if (!in_array(strtolower($col), $existing)) {
                $conn->exec("ALTER TABLE `{$table}` ADD COLUMN `{$col}` {$definition}");
            }
        }
    } catch (Exception $ex) {
        // Continue gracefully even if column inspect fails
    }
}
?>
