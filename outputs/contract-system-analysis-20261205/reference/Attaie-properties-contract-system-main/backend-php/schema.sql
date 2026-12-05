-- ====================================================================
-- Attaie Properties - Pre-Sale Apartment Contract Management System
-- Clean, Sanitized MySQL Migration Script for cPanel / phpMyAdmin
-- Compatible with MySQL 5.7+, MySQL 8.0+, and MariaDB
-- ====================================================================

-- Step 1: Temporarily disable foreign key checks to prevent Errno 150 order issues
SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO';
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ====================================================================
-- 1. System Users Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password` VARCHAR(255) DEFAULT NULL,
  `role` ENUM('admin', 'finance', 'user') NOT NULL DEFAULT 'user',
  `title_fa` VARCHAR(150) DEFAULT NULL,
  `title_en` VARCHAR(150) DEFAULT NULL,
  `avatar_url` TEXT DEFAULT NULL,
  `permissions` JSON DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- 2. Projects Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS `projects` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(50) NOT NULL,
  `address` TEXT NOT NULL,
  `description` TEXT DEFAULT NULL,
  `logo_url` TEXT DEFAULT NULL,
  `sellers` JSON DEFAULT NULL,
  `construction_responsible` JSON DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_projects_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- 3. Properties (Apartments Inventory) Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS `properties` (
  `id` VARCHAR(64) NOT NULL,
  `project_id` VARCHAR(64) NOT NULL,
  `serial_number` VARCHAR(100) NOT NULL,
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
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_properties_serial` (`serial_number`),
  KEY `idx_properties_project_id` (`project_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- 4. Contracts (Bayana Khatt) Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS `contracts` (
  `id` VARCHAR(64) NOT NULL,
  `contract_number` VARCHAR(100) NOT NULL,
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
  `sales_agent_name` VARCHAR(150) DEFAULT NULL,
  `price` DECIMAL(15,2) DEFAULT NULL,
  `currency` ENUM('USD', 'AFN', 'EUR') NOT NULL DEFAULT 'USD',
  `status` ENUM('draft', 'submitted', 'under_review', 'rejected', 'approved', 'signed', 'active', 'completed', 'cancelled', 'archived') NOT NULL DEFAULT 'draft',
  `rejection_reason` TEXT DEFAULT NULL,
  `clauses` JSON DEFAULT NULL,
  `documents` JSON DEFAULT NULL,
  `locked` TINYINT(1) DEFAULT 0,
  `locked_at` DATETIME DEFAULT NULL,
  `locked_by` VARCHAR(150) DEFAULT NULL,
  `approved_at` DATETIME DEFAULT NULL,
  `approved_by` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_contracts_number` (`contract_number`),
  KEY `idx_contracts_serial` (`serial_number`),
  KEY `idx_contracts_project_id` (`project_id`),
  KEY `idx_contracts_property_id` (`property_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- 5. Installments (Payment Schedule) Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS `installments` (
  `id` VARCHAR(64) NOT NULL,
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
  PRIMARY KEY (`id`),
  KEY `idx_installments_contract_id` (`contract_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- 6. Payments (Receipts & Transactions) Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS `payments` (
  `id` VARCHAR(64) NOT NULL,
  `contract_id` VARCHAR(64) NOT NULL,
  `installment_id` VARCHAR(64) DEFAULT NULL,
  `receipt_number` VARCHAR(100) NOT NULL,
  `amount` DECIMAL(15,2) NOT NULL,
  `payment_date` VARCHAR(50) NOT NULL,
  `payment_method` ENUM('cash', 'bank_transfer', 'cheque', 'other') NOT NULL DEFAULT 'cash',
  `method` VARCHAR(50) DEFAULT 'cash',
  `notes` TEXT DEFAULT NULL,
  `recorded_by` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_payments_receipt` (`receipt_number`),
  KEY `idx_payments_contract_id` (`contract_id`),
  KEY `idx_payments_installment_id` (`installment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- 7. Audit Logs Table (Tamper-evident logs)
-- ====================================================================
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL,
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
  PRIMARY KEY (`id`),
  KEY `idx_audit_contract_id` (`contract_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- Step 2: Idempotent Foreign Key Constraints via Stored Procedure
-- Adds foreign keys safely ONLY IF NOT EXISTS to eliminate errno: 150
-- ====================================================================
DELIMITER //

DROP PROCEDURE IF EXISTS AddForeignKeySafe //
CREATE PROCEDURE AddForeignKeySafe(
    IN p_table_name VARCHAR(64),
    IN p_constraint_name VARCHAR(64),
    IN p_foreign_key_column VARCHAR(64),
    IN p_reference_table VARCHAR(64),
    IN p_reference_column VARCHAR(64),
    IN p_on_delete VARCHAR(32)
)
BEGIN
    DECLARE v_count INT DEFAULT 0;
    
    SELECT COUNT(*) INTO v_count
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table_name
      AND CONSTRAINT_NAME = p_constraint_name;
      
    IF v_count = 0 THEN
        SET @sql_cmd = CONCAT(
            'ALTER TABLE `', p_table_name, '` ADD CONSTRAINT `', p_constraint_name, 
            '` FOREIGN KEY (`', p_foreign_key_column, '`) REFERENCES `', 
            p_reference_table, '` (`', p_reference_column, '`) ON DELETE ', p_on_delete
        );
        PREPARE stmt FROM @sql_cmd;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //

DELIMITER ;

-- Apply constraints safely
CALL AddForeignKeySafe('properties', 'fk_property_project', 'project_id', 'projects', 'id', 'CASCADE');
CALL AddForeignKeySafe('contracts', 'fk_contract_project', 'project_id', 'projects', 'id', 'SET NULL');
CALL AddForeignKeySafe('contracts', 'fk_contract_property', 'property_id', 'properties', 'id', 'SET NULL');
CALL AddForeignKeySafe('installments', 'fk_installment_contract', 'contract_id', 'contracts', 'id', 'CASCADE');
CALL AddForeignKeySafe('payments', 'fk_payment_contract', 'contract_id', 'contracts', 'id', 'CASCADE');

-- Clean up temporary procedure
DROP PROCEDURE IF EXISTS AddForeignKeySafe;

-- ====================================================================
-- Step 3: Insert Default System Users (IDEMPOTENT with ON DUPLICATE)
-- ====================================================================
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `title_fa`, `title_en`, `avatar_url`, `permissions`) VALUES
('user-admin-1', 'الحاج بشیر احمد عطایی', 'admin@attaieproperties.com', NULL, 'admin', 'مسول عمومی و صاحب امتیاز (مسولیت کل)', 'Executive Director & Chief Administrator', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces', '["manage_inventory","approve_contracts","lock_contracts","edit_clauses","view_audit","view_all_contracts","view_payments","manage_settings"]'),
('user-finance-1', 'سید عبدالجلیل حسینی', 'finance@attaieproperties.com', NULL, 'finance', 'مسول امور مالی و خزانه‌دار (مسول مالی)', 'Chief Financial Officer & Treasury', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=faces', '["view_payments","record_payments","view_all_contracts","print_receipts","verify_qr"]'),
('user-agent-1', 'احمد شاکر رحیمی', 'agent@attaieproperties.com', NULL, 'user', 'کارمند رسمی فروش و ایجنت', 'Sales Agent (Normal User)', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=faces', '["create_contracts","view_own_contracts","submit_contracts","print_deeds","verify_qr"]')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `role` = VALUES(`role`), `title_fa` = VALUES(`title_fa`), `permissions` = VALUES(`permissions`);

-- Step 4: Restore database state
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
SET SQL_MODE=@OLD_SQL_MODE;
