<?php
// Keep real config outside ALL document roots. Use a NEW staff database only.
return [
    'dsn' => 'mysql:host=localhost;dbname=NEW_STAFF_DATABASE;charset=utf8mb4',
    'database_user' => 'NEW_STAFF_RUNTIME_USER',
    'database_password' => '',
    // Opt in once, only after confirming the exact separate V2 database and taking a backup.
    'schema_updates' => [
        'enabled' => false, 'database' => '', 'v2_confirmed' => false,
        'bootstrap' => '/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php',
    ],
    'origin' => 'https://attaieproperties.com',
    'allowed_origins' => ['https://www.attaieproperties.com'],
    'session_directory' => '/home/CPANEL_USER/private-staff/sessions',
    'allow_local_http' => false,
    'firebase_project_id' => 'YOUR_V2_FIREBASE_PROJECT_ID',
    'firebase_api_key' => 'YOUR_V2_FIREBASE_WEB_API_KEY',
    // Optional isolated customer-review bridge; CEO/Manager only. Both paths stay private.
    'customer_service_directory' => '/home/CPANEL_USER/attaie-v2-private/customer',
    'customer_config_file' => '/home/CPANEL_USER/attaie-v2-private/customer/config.php',
    // Third database: no CRM or website runtime credentials. Leave blank to keep outbox pending.
    'submission_dsn' => 'mysql:host=localhost;dbname=NEW_SUBMISSION_DATABASE;charset=utf8mb4',
    'submission_user' => 'NEW_SUBMISSION_RUNTIME_USER',
    'submission_password' => '',
    'submission_schema_updates' => [
        'enabled' => false, 'database' => '', 'v2_confirmed' => false,
        'bootstrap' => '/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php',
    ],
];
