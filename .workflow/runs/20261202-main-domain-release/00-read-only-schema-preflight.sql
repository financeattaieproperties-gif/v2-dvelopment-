-- READ ONLY: run separately in each VERIFIED application database in phpMyAdmin.
-- This selects schema metadata only; no customer records, passwords or user emails.
-- Save results privately. It does not authorize or automatically select upgrades.
SELECT DATABASE() AS selected_database, VERSION() AS engine_version,
       @@version_comment AS engine_name;

SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME,
       REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- Migration 120 detection applies ONLY to INTERNAL CRM.
-- Zero here in another database is expected, not a reason to import CRM SQL there.
SELECT 'core_management_tasks.progress_percent' AS feature,
       COUNT(*) AS present
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='core_management_tasks'
  AND COLUMN_NAME='progress_percent'
UNION ALL
SELECT 'core_management_tasks.progress_updated_at', COUNT(*)
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='core_management_tasks'
  AND COLUMN_NAME='progress_updated_at'
UNION ALL
SELECT 'core_management_tasks.progress_updated_by', COUNT(*)
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='core_management_tasks'
  AND COLUMN_NAME='progress_updated_by'
UNION ALL
SELECT 'core_task_attachments table', COUNT(*)
FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='core_task_attachments'
UNION ALL
SELECT 'inv_apartments.secondary_floor', COUNT(*)
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='inv_apartments'
  AND COLUMN_NAME='secondary_floor';

-- Presence alone is insufficient: compare types, indexes and foreign keys above.
-- A partial migration requires reviewed missing-only SQL, never a blind retry.
