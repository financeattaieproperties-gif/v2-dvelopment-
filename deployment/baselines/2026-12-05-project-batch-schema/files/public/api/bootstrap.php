<?php
/**
 * Production Bootstrap & Auto-Migration Helper for Attaie Properties
 *
 * Ensures full compatibility with existing cPanel `api/db.php` files and
 * automatically upgrades the current MySQL database schema (tables & columns)
 * on first run without requiring manual phpMyAdmin SQL imports or losing data.
 */

mysqli_report(MYSQLI_REPORT_OFF);

if (is_file(__DIR__ . '/db.php')) {
    require_once __DIR__ . '/db.php';
}

mysqli_report(MYSQLI_REPORT_OFF);

if (!function_exists('ctc_env')) {
    function ctc_env(string $key, string $default = ''): string {
        $envVal = getenv($key);
        if ($envVal !== false && trim((string) $envVal) !== '') {
            return trim((string) $envVal);
        }
        if (!empty($_ENV[$key])) {
            return trim((string) $_ENV[$key]);
        }
        if (!empty($_SERVER[$key])) {
            return trim((string) $_SERVER[$key]);
        }
        if (defined($key) && trim((string) constant($key)) !== '') {
            return trim((string) constant($key));
        }
        return $default;
    }
}

if (!function_exists('init_secure_session')) {
    function init_secure_session(): void {
        if (session_status() === PHP_SESSION_NONE) {
            $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
            session_set_cookie_params([
                'lifetime' => 0,
                'path'     => '/',
                'secure'   => $isHttps,
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
            @session_start();
        }
    }
}

if (!function_exists('csrf_token')) {
    function csrf_token(): string {
        init_secure_session();
        if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }
}

if (!function_exists('verify_csrf_token')) {
    function verify_csrf_token(): void {
        $expected = csrf_token();
        $provided = trim((string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''));
        if ($provided === '' || !hash_equals($expected, $provided)) {
            json_out(['error' => 'Invalid or missing CSRF token'], 403);
        }
    }
}

/**
 * Ensures CORS headers support www.attaieproperties.com and X-CSRF-Token
 * even when running alongside an older `api/db.php` on the server.
 */
function attaie_augment_cors(): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (
        $origin !== '' &&
        preg_match('#^https?://([a-z0-9-]+\.)*attaieproperties\.(com|af)$#i', $origin)
    ) {
        header("Access-Control-Allow-Origin: $origin");
        header('Access-Control-Allow-Credentials: true');
    }
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
}

attaie_augment_cors();

/**
 * Run registered additive changes only for an explicitly opted-in V2 database.
 * Existing configurations retain manual SQL mode. Database ledger and locks replace
 * legacy filesystem markers; failures stop dependent queries with a service error.
 */
require_once __DIR__ . '/schema-updates.php';
function attaie_ensure_schema(): void {
    static $checked = false;
    if ($checked || !defined('ATTAIE_SCHEMA_ENABLED') || ATTAIE_SCHEMA_ENABLED !== true) return;
    if (!function_exists('db')) {
        http_response_code(503);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error' => 'Database update is unavailable.']);
        exit;
    }
    attaie_ensure_connection_schema(db(), 'website');
    $checked = true;
}

attaie_ensure_schema();