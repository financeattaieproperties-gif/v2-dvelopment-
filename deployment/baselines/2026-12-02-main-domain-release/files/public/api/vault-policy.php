<?php
declare(strict_types=1);

/** Pure Vault policies shared by the endpoint and its boundary/role tests. */
const VAULT_MAX_BYTES = 500 * 1024 * 1024;
// Legacy JSON clients remain supported, with a bounded in-memory decode.
// Browser uploads use multipart and move_uploaded_file for the 500 MB limit.
const VAULT_BASE64_MAX_BYTES = 20 * 1024 * 1024;
const VAULT_MULTIPART_OVERHEAD_BYTES = 1024 * 1024;

final class VaultRequestError extends RuntimeException {
    public function __construct(public int $status, string $message) {
        parent::__construct($message);
    }
}

function vault_require_delete_actor(array $actor): void {
    if (($actor['role'] ?? null) !== 'ceo') {
        throw new VaultRequestError(403, 'Only CEO can delete vault folders and files.');
    }
}

function vault_validate_file_size(int|false $size, bool $base64 = false): void {
    $limit = $base64 ? VAULT_BASE64_MAX_BYTES : VAULT_MAX_BYTES;
    if ($size !== false && $size > $limit) {
        throw new VaultRequestError(413, $base64
            ? 'Base64 uploads may be up to 20 MB. Use multipart for files up to 500 MB.'
            : 'Vault files may be up to 500 MB');
    }
    if ($size === false || $size < 1) {
        throw new VaultRequestError(400, 'Empty or unreadable files cannot be uploaded');
    }
}

function vault_json_body_limit(): int {
    return (int)ceil(VAULT_BASE64_MAX_BYTES / 3) * 4 + 4096;
}
