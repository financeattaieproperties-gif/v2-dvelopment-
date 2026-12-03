-- READ ONLY. Verify the separate V2 target first; never use V1.
SELECT DATABASE() AS selected_database, VERSION() AS engine;
SELECT id, 'reserved_email_domain' AS candidate_reason FROM leads WHERE email REGEXP '@example[.](invalid|test)$';
SELECT id, 'reserved_email_domain' AS candidate_reason FROM agents WHERE email REGEXP '@example[.](invalid|test)$';
SELECT id, 'reserved_email_domain' AS candidate_reason FROM career_applications WHERE email REGEXP '@example[.](invalid|test)$';
-- Properties/projects with real-looking names require exact provenance; no broad title matching.
