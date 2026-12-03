-- READ ONLY. Verify the separate V2 target first; never use V1.
SELECT DATABASE() AS selected_database, VERSION() AS engine;
SELECT id, role, active,
 CASE WHEN username REGEXP '@example[.](invalid|test)$' THEN 'reserved_email_domain'
      ELSE 'explicit_fixture_uid' END AS candidate_reason
FROM core_users
WHERE username REGEXP '@example[.](invalid|test)$'
   OR firebase_uid REGEXP '^(fictional|fixture|preview)-';
-- No DELETE is authorized by this report alone. Inspect dependencies and exact identities first.
