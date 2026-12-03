-- READ ONLY. Verify the separate V2 target first; never use V1.
SELECT DATABASE() AS selected_database, VERSION() AS engine;
SELECT id, publish_status, website_property_id, 'explicit_fixture_serial' AS candidate_reason
FROM sub_posts WHERE serial_number REGEXP '^(FIXTURE|FICTIONAL|PREVIEW)[-_]';
-- Review linked website publication and private-photo copies before any targeted removal.
