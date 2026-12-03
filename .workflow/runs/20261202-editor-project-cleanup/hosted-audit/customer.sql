-- READ ONLY. Verify the separate V2 target first; never use V1.
SELECT DATABASE() AS selected_database, VERSION() AS engine;
SELECT CAST(uid AS CHAR) AS candidate_uid, account_type, 'explicit_fixture_uid' AS candidate_reason
FROM customer_accounts WHERE CAST(uid AS CHAR) REGEXP '^(fictional|fixture|preview)-';
-- Inspect listing, media, inquiry, subscription and Firebase dependencies before cleanup.
