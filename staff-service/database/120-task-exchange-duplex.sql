-- V2 INTERNAL CRM only. Back up and inspect schema before applying once after 110.
-- Additive upgrade: preserves tasks, accounts, inventory identifiers and business records.
ALTER TABLE core_management_tasks
 ADD progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
 ADD progress_updated_at DATETIME NULL,
 ADD progress_updated_by VARCHAR(120) NULL;
CREATE TABLE core_task_attachments (
 id CHAR(32) PRIMARY KEY,
 task_id INT UNSIGNED NOT NULL,
 file_id CHAR(32) NOT NULL UNIQUE,
 direction ENUM('assignment','submission','review') NOT NULL,
 uploaded_by INT UNSIGNED NOT NULL,
 note VARCHAR(240) NOT NULL DEFAULT '',
 created_at DATETIME NOT NULL,
 FOREIGN KEY(task_id) REFERENCES core_management_tasks(id),
 FOREIGN KEY(file_id) REFERENCES core_private_files(id),
 FOREIGN KEY(uploaded_by) REFERENCES core_users(id),
 INDEX(task_id,created_at)
) ENGINE=InnoDB;
ALTER TABLE inv_apartments ADD secondary_floor INT NULL;
INSERT IGNORE INTO core_module_versions VALUES ('core',4,UTC_TIMESTAMP());
