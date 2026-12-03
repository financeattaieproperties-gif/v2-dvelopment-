-- READ ONLY. In phpMyAdmin select the separate V2 WEBSITE database first.
-- Stop if DATABASE() is not the verified V2 website database. Never use V1.
SELECT DATABASE() AS selected_database, VERSION() AS engine_version, @@version_comment AS engine;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('properties', 'projects', 'project_units', 'leads', 'website_inquiry_events')
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('properties', 'projects', 'project_units', 'leads', 'website_inquiry_events')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

-- Existing pre-receipt leads need the reviewed 2026-11-13-inquiry-receipts.sql upgrade.
-- Never run its full ALTER if any target columns/indexes already exist.
-- No records, passwords, credentials, or customer contact data are selected here.
