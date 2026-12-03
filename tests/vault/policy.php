<?php
// Pure policies do not connect to a database, open sessions, or allocate upload-size buffers.
declare(strict_types=1);
require __DIR__ . '/../../public/api/vault-policy.php';

$assertions = 0;
function expect_vault_error(callable $operation, int $status): void {
    global $assertions;
    try {
        $operation();
    } catch (VaultRequestError $error) {
        if ($error->status !== $status) throw new RuntimeException('Incorrect status: ' . $error->status);
        $assertions++;
        return;
    }
    throw new RuntimeException('Expected Vault rejection ' . $status);
}
function check_vault(bool $passed): void {
    global $assertions;
    if (!$passed) throw new RuntimeException('Vault assertion failed');
    $assertions++;
}

// These are resolved actor fixtures, matching the endpoint's authenticated actor contract.
vault_require_delete_actor(['uid' => 'staff:1', 'name' => 'Fictional CEO', 'role' => 'ceo']);
check_vault(true);
foreach (['manager','sales_leader','sales','callcenter','architect','graphic_designer','visual_designer_3d','finance_manager','marketing_manager','videographer','editor','admin','customer','finance_assistant',''] as $role) {
    expect_vault_error(fn() => vault_require_delete_actor(['uid' => 'staff:2', 'role' => $role]), 403);
}
expect_vault_error(fn() => vault_require_delete_actor([]), 403);
expect_vault_error(fn() => vault_require_delete_actor(['role' => null]), 403);
check_vault(VAULT_MAX_BYTES === 500 * 1024 * 1024);
vault_validate_file_size(VAULT_MAX_BYTES);
check_vault(true);
expect_vault_error(fn() => vault_validate_file_size(VAULT_MAX_BYTES + 1), 413);
expect_vault_error(fn() => vault_validate_file_size(0), 400);
expect_vault_error(fn() => vault_validate_file_size(false), 400);
expect_vault_error(fn() => vault_validate_file_size(-1), 400);
vault_validate_file_size(VAULT_BASE64_MAX_BYTES, true);
check_vault(true);
expect_vault_error(fn() => vault_validate_file_size(VAULT_BASE64_MAX_BYTES + 1, true), 413);
check_vault(vault_json_body_limit() < 28 * 1024 * 1024);
check_vault(VAULT_MULTIPART_OVERHEAD_BYTES >= 65536);

// Confirm the role policy is applied to resolved actors before opening a writable DB.
$endpoint = file_get_contents(__DIR__ . '/../../public/api/vault.php');
$guard = strpos($endpoint, "if (\$method === 'DELETE') vault_require_delete_actor(\$actor)");
$db = strpos($endpoint, '    $db = db();');
check_vault($guard !== false && $db !== false && $guard < $db);
check_vault(str_contains($endpoint, '@move_uploaded_file('));
check_vault(str_contains($endpoint, "file_get_contents(\$upload['tmp_name'], false, null, 0, 8192)"));
echo "$assertions Vault policy assertions passed\n";