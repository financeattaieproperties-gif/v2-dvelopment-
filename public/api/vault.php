<?php
declare(strict_types=1);

/**
 * Shared Digital Vault for authenticated Website Admin and staff sessions.
 */
ini_set('display_errors', '0');
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/vault-policy.php';

const VAULT_MAX_DEPTH = 64;
const VAULT_INLINE_TYPES = [
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf',
    'video/mp4', 'video/webm',
];

function vault_path_is_within(string $path, string $root): bool {
    $normalize = static function (string $value): string {
        $value = rtrim(str_replace('\\', '/', $value), '/');
        return DIRECTORY_SEPARATOR === '\\' ? strtolower($value) : $value;
    };
    $path = $normalize($path);
    $root = $normalize($root);
    return $path === $root || str_starts_with($path, $root . '/');
}

function vault_private_path(string $path, bool $directory = false): ?string {
    $real = $path !== '' ? realpath($path) : false;
    if ($real === false) return null;
    $roots = [dirname(__DIR__), $_SERVER['DOCUMENT_ROOT'] ?? '', $_SERVER['CONTEXT_DOCUMENT_ROOT'] ?? ''];
    foreach ($roots as $candidate) {
        $root = $candidate !== '' ? realpath($candidate) : false;
        if ($root !== false && (vault_path_is_within($real, $root) || ($directory && vault_path_is_within($root, $real)))) {
            return null;
        }
    }
    return $real;
}

function vault_load_staff_config(): array {
    $locator = dirname(__DIR__) . '/staff-api/paths.php';
    $file = getenv('STAFF_CONFIG_FILE') ?: '';
    if (is_file($locator)) {
        $paths = require $locator;
        $file = is_array($paths) && is_string($paths['config_file'] ?? null) ? $paths['config_file'] : '';
    }
    $real = vault_private_path($file);
    if ($real === null || !is_file($real) || !is_readable($real)) {
        throw new VaultRequestError(503, 'Staff vault access is temporarily unavailable');
    }
    $config = require $real;
    if (!is_array($config) || !str_starts_with((string)($config['dsn'] ?? ''), 'mysql:')) {
        throw new VaultRequestError(503, 'Staff vault access is temporarily unavailable');
    }
    return $config;
}

function vault_origin_allowed(string $origin, string $serverOrigin): bool {
    if ($origin === '' || $origin === 'null') return false;
    $configured = array_map('trim', explode(',', ctc_env('WEBSITE_VAULT_ALLOWED_ORIGINS')));
    return $origin === $serverOrigin || in_array($origin, $configured, true);
}

function vault_staff_actor(string $method, array $config): array {
    if (empty($_COOKIE['attaie_staff_session'])) throw new VaultRequestError(401, 'Unauthorized');
    $sessions = vault_private_path((string)($config['session_directory'] ?? ''), true);
    $local = in_array($_SERVER['SERVER_NAME'] ?? '', ['127.0.0.1', 'localhost'], true) && ($config['allow_local_http'] ?? false);
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    if ($sessions === null || !is_dir($sessions) || !is_writable($sessions) || (!$local && (!$https || !str_starts_with($config['origin'] ?? '', 'https://')))) {
        throw new VaultRequestError(503, 'Staff vault access is temporarily unavailable');
    }
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $serverOrigin = ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '');
    $crossOrigin = $origin !== '' && $origin !== $serverOrigin && $origin !== ($config['origin'] ?? '');
    session_name('attaie_staff_session');
    session_save_path($sessions);
    ini_set('session.use_strict_mode', '1');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !$local, 'httponly' => true, 'samesite' => $crossOrigin && !$local ? 'None' : 'Strict']);
    if (!session_start()) throw new VaultRequestError(503, 'Staff vault access is temporarily unavailable');
    try {
        if (empty($_SESSION['user_id']) || time() - (int)($_SESSION['last_seen'] ?? 0) > 1800) {
            throw new VaultRequestError(401, 'Unauthorized');
        }
        $db = new PDO($config['dsn'], $config['database_user'], $config['database_password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        attaie_configured_schema_update($db, 'internal-crm', [
            ...($config['schema_updates'] ?? []), 'other_document_roots'=>$config['other_document_roots'] ?? [],
        ]);
        $statement = $db->prepare('SELECT u.id, u.name, u.role, u.active, u.auth_version, b.active AS branch_active FROM core_users u LEFT JOIN core_branches b ON b.id = u.branch_id WHERE u.id = ?');
        $statement->execute([$_SESSION['user_id']]);
        $user = $statement->fetch();
        if (!$user || !$user['active'] || in_array($user['role'], ['finance_assistant', 'customer'], true)
            || $user['auth_version'] !== ($_SESSION['auth_version'] ?? null)
            || ($user['role'] !== 'ceo' && !$user['branch_active'])) {
            throw new VaultRequestError(401, 'Unauthorized');
        }
        if ($method !== 'GET') {
            $expected = (string)($_SESSION['csrf'] ?? '');
            $provided = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
            if ($origin === '' || $expected === '' || !hash_equals($expected, $provided)) {
                throw new VaultRequestError(403, 'Invalid origin or missing or expired CSRF token');
            }
        }
        $_SESSION['last_seen'] = time();
        return ['name' => $user['name'], 'uid' => 'staff:' . $user['id'], 'role' => $user['role']];
    } finally {
        session_write_close();
    }
}

function vault_admin_actor(string $method): ?array {
    if (!isset($_COOKIE[session_name()])) return null;
    init_secure_session();
    if (empty($_SESSION['admin'])) {
        session_write_close();
        return null;
    }
    if ($method !== 'GET') verify_csrf_token();
    $name = (string)($_SESSION['admin_user'] ?? 'Admin');
    session_write_close();
    return ['name' => $name, 'uid' => 'admin:' . $name, 'role' => 'admin'];
}

function vault_store(): string {
    $directory = vault_private_path(ctc_env('WEBSITE_VAULT_STORE_DIR'), true);
    if ($directory === null || !is_dir($directory) || !is_readable($directory) || !is_writable($directory)) {
        throw new VaultRequestError(503, 'Private vault storage is temporarily unavailable');
    }
    return $directory;
}

function vault_file_path(string $directory, string $filename): string {
    // Accept the original generated filenames so admins can relocate legacy bytes without changing DB rows.
    if (!preg_match('/^vault_[a-z0-9_]+(?:\.[a-z0-9]+){0,2}$/iD', $filename)) {
        throw new VaultRequestError(409, 'Vault file storage could not be verified');
    }
    $path = $directory . DIRECTORY_SEPARATOR . $filename;
    if (is_link($path) || (file_exists($path) && !is_file($path))) {
        throw new VaultRequestError(409, 'Vault file storage could not be verified');
    }
    return $path;
}

function vault_query(mysqli $db, string $sql, array $parameters = []): mysqli_stmt {
    $statement = $db->prepare($sql);
    $statement->execute($parameters);
    return $statement;
}

function vault_id(mixed $value, bool $nullable = false): ?int {
    if ($nullable && ($value === null || $value === '' || $value === 0 || $value === '0')) return null;
    $id = is_string($value) || is_int($value) ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) : false;
    if ($id === false) throw new VaultRequestError(400, 'Valid id is required');
    return $id;
}

function vault_name(mixed $value, string $message): string {
    $name = is_string($value) ? trim($value) : '';
    if (!preg_match('/^.{1,255}$/usD', $name) || strpbrk($name, '/\\') !== false || preg_match('/[\x00-\x1f\x7f]/', $name)) {
        throw new VaultRequestError(400, $message);
    }
    return $name;
}

function vault_breadcrumbs(mysqli $db, ?int $id, bool $lock = false): array {
    $rows = [];
    for ($cursor = $id; $cursor !== null;) {
        if (isset($rows[$cursor]) || count($rows) >= VAULT_MAX_DEPTH) {
            throw new VaultRequestError(409, 'Vault folder hierarchy is invalid or too deep');
        }
        $row = vault_query($db, 'SELECT id, name, parent_id FROM digital_vault_folders WHERE id = ?' . ($lock ? ' FOR UPDATE' : ''), [$cursor])->get_result()->fetch_assoc();
        if (!$row) throw new VaultRequestError(404, 'Vault folder was not found');
        $rows[$cursor] = $row;
        $cursor = $row['parent_id'] === null ? null : (int)$row['parent_id'];
    }
    return array_reverse(array_values($rows));
}

function vault_file_response(array $row): array {
    unset($row['stored_filename'], $row['uploader_uid']);
    $row['file_url'] = '/api/vault.php?download_id=' . (int)$row['id'];
    return $row;
}

function vault_listing(mysqli $db, array $actor): void {
    $folder = vault_id($_GET['folder_id'] ?? null, true);
    $search = is_string($_GET['q'] ?? null) ? trim($_GET['q']) : '';
    $breadcrumbs = vault_breadcrumbs($db, $folder);
    if ($search !== '') {
        $like = '%' . substr($search, 0, 255) . '%';
        $folders = vault_query($db, 'SELECT id, name, parent_id, created_by_name, created_at FROM digital_vault_folders WHERE name LIKE ? ORDER BY name', [$like])->get_result();
        $files = vault_query($db, 'SELECT * FROM digital_vault_files WHERE original_name LIKE ? OR uploader_name LIKE ? ORDER BY created_at DESC', [$like, $like])->get_result();
    } else {
        $folders = vault_query($db, 'SELECT id, name, parent_id, created_by_name, created_at FROM digital_vault_folders WHERE parent_id <=> ? ORDER BY name', [$folder])->get_result();
        $files = vault_query($db, 'SELECT * FROM digital_vault_files WHERE folder_id <=> ? ORDER BY created_at DESC', [$folder])->get_result();
    }
    json_out([
        'folder_id' => $folder,
        'breadcrumbs' => $breadcrumbs,
        'folders' => $folders->fetch_all(MYSQLI_ASSOC),
        'files' => array_map('vault_file_response', $files->fetch_all(MYSQLI_ASSOC)),
        'actor' => ['name' => $actor['name'], 'role' => $actor['role']],
    ]);
}

function vault_download(mysqli $db, int $id): void {
    $row = vault_query($db, 'SELECT original_name, stored_filename FROM digital_vault_files WHERE id = ?', [$id])->get_result()->fetch_assoc();
    if (!$row) throw new VaultRequestError(404, 'Vault file was not found');
    $path = vault_file_path(vault_store(), $row['stored_filename']);
    $handle = @fopen($path, 'rb');
    if (!$handle) throw new VaultRequestError(404, 'Vault file is unavailable');
    try {
        $sample = fread($handle, 8192);
        rewind($handle);
        $mime = $sample !== false ? (new finfo(FILEINFO_MIME_TYPE))->buffer($sample) : false;
        $preview = ($_GET['preview'] ?? '') === '1';
        if ($preview && (!in_array($mime, VAULT_INLINE_TYPES, true) || ($mime === 'application/pdf' && !str_starts_with($sample, '%PDF-')))) {
            throw new VaultRequestError(415, 'This file cannot be previewed');
        }
        header('Content-Type: ' . ($preview ? $mime : 'application/octet-stream'));
        header('Content-Disposition: ' . ($preview ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($row['original_name']));
        header("Content-Security-Policy: default-src 'none'; sandbox");
        header('Content-Length: ' . fstat($handle)['size']);
        fpassthru($handle);
    } finally {
        fclose($handle);
    }
}

function vault_json_body(): array {
    $limit = vault_json_body_limit();
    $tooLarge = 'Base64 uploads may be up to 20 MB. Use multipart for files up to 500 MB.';
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) throw new VaultRequestError(413, $tooLarge);
    $raw = file_get_contents('php://input', false, null, 0, $limit + 1);
    if ($raw === false) throw new VaultRequestError(400, 'A valid JSON object is required');
    if (strlen($raw) > $limit) throw new VaultRequestError(413, $tooLarge);
    $data = json_decode($raw, true);
    if (!is_array($data) || array_is_list($data)) throw new VaultRequestError(400, 'A valid JSON object is required');
    return $data;
}

function vault_create_folder(mysqli $db, array $body, array $actor): array {
    $name = vault_name($body['name'] ?? null, 'A valid folder name is required');
    $parent = vault_id($body['parent_id'] ?? null, true);
    $db->begin_transaction();
    try {
        if (count(vault_breadcrumbs($db, $parent, true)) >= VAULT_MAX_DEPTH) {
            throw new VaultRequestError(409, 'Vault folder hierarchy is too deep');
        }
        $statement = vault_query($db, 'INSERT INTO digital_vault_folders (name, parent_id, created_by_name, created_by_uid) VALUES (?, ?, ?, ?)', [$name, $parent, $actor['name'], $actor['uid']]);
        $id = $statement->insert_id;
        $db->commit();
    } catch (Throwable $error) {
        $db->rollback();
        throw $error;
    }
    return ['id' => $id, 'name' => $name, 'parent_id' => $parent, 'created_by_name' => $actor['name'], 'created_at' => date('Y-m-d H:i:s')];
}

function vault_upload(mysqli $db, ?array $body, array $actor): array {
    $upload = $_FILES['file'] ?? null;
    $raw = null;
    if ($body !== null) {
        $name = vault_name($body['original_name'] ?? null, 'A valid file name is required');
        $folder = vault_id($body['folder_id'] ?? null, true);
        $encoded = $body['content_base64'] ?? '';
        $raw = is_string($encoded) ? base64_decode($encoded, true) : false;
        if ($raw === false || $raw === '') throw new VaultRequestError(400, 'Invalid file payload');
        $size = strlen($raw);
        vault_validate_file_size($size, true);
        $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($raw);
    } else {
        $error = $upload['error'] ?? UPLOAD_ERR_NO_FILE;
        if (in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
            || (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > VAULT_MAX_BYTES + VAULT_MULTIPART_OVERHEAD_BYTES) {
            throw new VaultRequestError(413, 'Vault files may be up to 500 MB');
        }
        if ($error !== UPLOAD_ERR_OK || !is_string($upload['tmp_name'] ?? null) || !is_uploaded_file($upload['tmp_name'])) {
            throw new VaultRequestError(400, 'No complete file was received');
        }
        $name = vault_name($upload['name'] ?? null, 'A valid file name is required');
        $folder = vault_id($_POST['folder_id'] ?? null, true);
        $size = filesize($upload['tmp_name']);
        vault_validate_file_size($size);
        // Inspect a bounded prefix; never read a 500 MB multipart file into PHP memory.
        $sample = file_get_contents($upload['tmp_name'], false, null, 0, 8192);
        if ($sample === false) throw new VaultRequestError(400, 'Uploaded file could not be read');
        $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($sample);
    }
    vault_validate_file_size($size, $body !== null);
    $mime = $mime ?: 'application/octet-stream';
    $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $blockedExtensions = [
        'php', 'php3', 'php4', 'php5', 'php7', 'php8', 'phtml', 'pht', 'phar', 'cgi', 'pl', 'asp', 'aspx', 'jsp', 'sh',
        'bat', 'cmd', 'com', 'exe', 'dll', 'msi', 'scr', 'vbs', 'ps1', 'js', 'mjs', 'html', 'htm', 'xhtml', 'svg', 'svgz',
    ];
    $blockedTypes = [
        'text/html', 'application/xhtml+xml', 'image/svg+xml', 'text/x-php', 'application/x-php', 'text/x-shellscript',
        'application/x-executable', 'application/x-dosexec', 'application/x-msdownload', 'application/x-pie-executable',
        'application/x-sharedlib', 'text/javascript', 'application/javascript',
    ];
    if (in_array($extension, $blockedExtensions, true) || in_array($mime, $blockedTypes, true)) {
        throw new VaultRequestError(415, 'Executable and active web files are not supported');
    }

    $filename = 'vault_' . bin2hex(random_bytes(16));
    $path = vault_file_path(vault_store(), $filename);
    $db->begin_transaction();
    try {
        vault_breadcrumbs($db, $folder, true);
        $written = $raw !== null ? @file_put_contents($path, $raw, LOCK_EX) === $size : @move_uploaded_file($upload['tmp_name'], $path);
        if (!$written) throw new VaultRequestError(503, 'Vault file could not be saved');
        @chmod($path, 0600);
        $statement = vault_query($db, 'INSERT INTO digital_vault_files (folder_id, original_name, stored_filename, file_url, file_size, mime_type, uploader_name, uploader_uid, uploader_role) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [$folder, $name, $filename, '', $size, $mime, $actor['name'], $actor['uid'], $actor['role']]);
        $id = $statement->insert_id;
        $url = '/api/vault.php?download_id=' . $id;
        vault_query($db, 'UPDATE digital_vault_files SET file_url = ? WHERE id = ?', [$url, $id]);
        $db->commit();
    } catch (Throwable $error) {
        $db->rollback();
        if (is_file($path) && !@unlink($path)) error_log('Could not clean up failed vault upload');
        throw $error;
    }
    return [
        'id' => $id, 'folder_id' => $folder, 'original_name' => $name, 'file_url' => $url, 'file_size' => $size,
        'mime_type' => $mime, 'uploader_name' => $actor['name'], 'uploader_role' => $actor['role'], 'created_at' => date('Y-m-d H:i:s'),
    ];
}

function vault_deletion_rows(mysqli $db, string $type, int $id): array {
    if ($type === 'file') {
        $file = vault_query($db, 'SELECT id, stored_filename FROM digital_vault_files WHERE id = ? FOR UPDATE', [$id])->get_result()->fetch_assoc();
        if (!$file) throw new VaultRequestError(404, 'Vault file was not found');
        return [[], [$file]];
    }
    vault_breadcrumbs($db, $id, true);
    $folders = [$id => true];
    $files = [];
    $pending = [[$id, 1]];
    while ($pending) {
        [$folder, $depth] = array_pop($pending);
        $children = vault_query($db, 'SELECT id FROM digital_vault_folders WHERE parent_id = ? FOR UPDATE', [$folder])->get_result();
        while ($child = $children->fetch_assoc()) {
            $childId = (int)$child['id'];
            if (isset($folders[$childId]) || $depth >= VAULT_MAX_DEPTH) {
                throw new VaultRequestError(409, 'Vault folder hierarchy is invalid or too deep');
            }
            $folders[$childId] = true;
            $pending[] = [$childId, $depth + 1];
        }
        $contents = vault_query($db, 'SELECT id, stored_filename FROM digital_vault_files WHERE folder_id = ? FOR UPDATE', [$folder])->get_result();
        while ($file = $contents->fetch_assoc()) $files[] = $file;
    }
    return [array_reverse(array_keys($folders)), $files];
}

function vault_delete(mysqli $db, string $type, int $id): void {
    $staged = [];
    $db->begin_transaction();
    try {
        [$folders, $files] = vault_deletion_rows($db, $type, $id);
        if ($files) $directory = vault_store();
        foreach ($files as $file) {
            $path = vault_file_path($directory, $file['stored_filename']);
            // Missing bytes are possible in old rows. Remove metadata without touching legacy public paths.
            if (is_file($path)) {
                $pending = $directory . DIRECTORY_SEPARATOR . '.deleting_' . bin2hex(random_bytes(16));
                if (!@rename($path, $pending)) throw new VaultRequestError(503, 'Vault file could not be removed');
                $staged[$pending] = $path;
            }
            vault_query($db, 'DELETE FROM digital_vault_files WHERE id = ?', [$file['id']]);
        }
        foreach ($folders as $folder) {
            vault_query($db, 'DELETE FROM digital_vault_folders WHERE id = ?', [$folder]);
        }
        $db->commit();
    } catch (Throwable $error) {
        foreach ($staged as $pending => $original) {
            if (!@rename($pending, $original)) error_log('Could not restore staged vault file after rollback');
        }
        $db->rollback();
        throw $error;
    }
    foreach ($staged as $pending => $original) {
        if (!@unlink($pending)) error_log('Could not clean up staged vault file');
    }
}

header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$explicitStaff = ($_SERVER['HTTP_X_ATTAIE_VAULT_SESSION'] ?? '') === 'staff';

try {
    // Bootstrap's website-wide policy is broader than the Vault's private origin policy.
    header_remove('Access-Control-Allow-Origin');
    header_remove('Access-Control-Allow-Credentials');
    header_remove('Access-Control-Allow-Headers');
    header_remove('Access-Control-Allow-Methods');
    header('Vary: Origin');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    $serverOrigin = ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '');
    if ($origin !== null) {
        if (!vault_origin_allowed($origin, $serverOrigin)) throw new VaultRequestError(403, 'Origin is not allowed');
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-Attaie-Vault-Session, X-Attaie-Desktop');
    }
    if ($method === 'OPTIONS') {
        if ($origin === null) throw new VaultRequestError(403, 'Origin is not allowed');
        http_response_code(204);
        exit;
    }
    if (!in_array($method, ['GET', 'POST', 'DELETE'], true)) {
        throw new VaultRequestError(405, 'Method not allowed');
    }

    $actor = $explicitStaff ? null : vault_admin_actor($method);
    if ($actor === null && !empty($_COOKIE['attaie_staff_session'])) {
        $actor = vault_staff_actor($method, vault_load_staff_config());
    }
    if ($actor === null) throw new VaultRequestError(401, 'Unauthorized');
    // Actor roles above come from the verified staff record, never the request body.
    // Reject forbidden deletion before opening the Vault database or touching storage.
    if ($method === 'DELETE') vault_require_delete_actor($actor);

    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    $db = db();
    if ($method === 'GET') {
        if (array_key_exists('download_id', $_GET)) {
            vault_download($db, vault_id($_GET['download_id']));
            exit;
        }
        vault_listing($db, $actor);
    }

    $isJson = str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json');
    if ($method === 'DELETE') {
        if (!$isJson) throw new VaultRequestError(415, 'JSON is required');
        $body = vault_json_body();
        $type = $body['type'] ?? 'file';
        if (!in_array($type, ['folder', 'file'], true)) throw new VaultRequestError(400, 'Invalid vault item type');
        $id = vault_id($body['id'] ?? null);
        vault_delete($db, $type, $id);
        json_out(['success' => true, 'deleted_' . $type . '_id' => $id]);
    }

    $body = $isJson ? vault_json_body() : null;
    if (($body['action'] ?? '') === 'create_folder') {
        json_out(['success' => true, 'folder' => vault_create_folder($db, $body, $actor)], 201);
    }
    if ($body !== null && ($body['action'] ?? '') !== 'upload_base64') {
        throw new VaultRequestError(400, 'Invalid vault action');
    }
    json_out(['success' => true, 'file' => vault_upload($db, $body, $actor)], 201);
} catch (VaultRequestError $error) {
    json_out(['error' => $error->getMessage()], $error->status);
} catch (Throwable $error) {
    error_log('Vault request failed (' . get_class($error) . ', code ' . $error->getCode() . ')');
    json_out(['error' => 'The vault could not complete this request'], 503);
}
