<?php
// Copy to a private V2 directory as config.php. Keep it outside every document root.
return [
    'database' => [
        'dsn' => 'mysql:host=localhost;dbname=CPANEL_USER_customer_v2;charset=utf8mb4',
        'user' => 'CPANEL_USER_customer_v2',
        'password' => '',
    ],
    // One-time opt-in: exact separate V2 customer database, after backup and target verification.
    'schema_updates' => [
        'enabled' => false, 'database' => '', 'v2_confirmed' => false,
        'bootstrap' => '/home/CPANEL_USER/attaie-v2-private/schema/bootstrap.php',
    ],
    'firebase' => [
        'project_id' => '',
        'web_api_key' => '',
        'verifier_file' => '/home/CPANEL_USER/attaie-v2-private/app/src/FirebaseAuth.php',
    ],
    // Local fixtures only. Allow HTTP on PHP's built-in server bound to a loopback address.
    'allow_local_http' => false,
    // Match an enabled staff branch ID exactly. Submissions fail closed when unset.
    'intake_branch_id' => null,
    // Confirm the Individual allowance before setting this nonnegative integer.
    'individual_active_limit' => null,
    // List all other website document roots. The current HTTP document root is checked automatically.
    'other_document_roots' => [],
];
