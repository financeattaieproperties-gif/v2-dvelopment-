<?php
declare(strict_types=1);
namespace Customer;

require_once __DIR__ . '/ApiError.php';
require_once __DIR__ . '/Input.php';
require_once __DIR__ . '/Store.php';
require_once __DIR__ . '/Listings.php';
require_once __DIR__ . '/Community.php';
require_once __DIR__ . '/Media.php';
require_once __DIR__ . '/Service.php';

final class Bootstrap
{
    public static function config(string $file): array
    {
        if (!self::privatePath($file)) {
            throw new ApiError(503, 'NOT_CONFIGURED', 'Customer service is not configured.');
        }

        $config = require $file;
        if (!is_array($config) || !is_array($config['other_document_roots'] ?? [])
            || !self::privatePath($file, $config['other_document_roots'])
            || !self::privatePath(dirname(__DIR__), $config['other_document_roots'])) {
            throw new ApiError(503, 'NOT_CONFIGURED', 'Customer service is not configured.');
        }
        return $config;
    }

    public static function service(string $configFile): Service
    {
        return self::connect(self::config($configFile));
    }

    public static function connect(array $config): Service
    {
        $db = $config['database'] ?? [];
        $cap = $config['individual_active_limit'] ?? null;
        $branch = $config['intake_branch_id'] ?? null;

        if (!is_string($db['dsn'] ?? null) || !str_starts_with($db['dsn'], 'mysql:')
            || !is_string($db['user'] ?? null) || !is_string($db['password'] ?? null)
            || ($cap !== null && (!is_int($cap) || $cap < 0))
            || ($branch !== null && (!is_string($branch) || !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/D', $branch)))) {
            throw new ApiError(503, 'NOT_CONFIGURED', 'Customer service is not configured.');
        }

        $pdo = new \PDO($db['dsn'], $db['user'], $db['password'], [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_EMULATE_PREPARES => false,
            \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
        ]);
        $pdo->exec("SET time_zone = '+00:00'");
        self::schemaUpdate($pdo, $config);
        $pdo->exec('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
        return new Service(new Store($pdo), $cap, $branch);
    }

    private static function schemaUpdate(\PDO $connection, array $config): void
    {
        $options = $config['schema_updates'] ?? [];
        if (($options['enabled'] ?? false) !== true) return;
        $file = $options['bootstrap'] ?? null;
        if (!is_string($file) || !is_file($file) || !self::privatePath($file, [$_SERVER['CONTEXT_DOCUMENT_ROOT'] ?? '', ...($config['other_document_roots'] ?? [])])) {
            throw new ApiError(503, 'SCHEMA_UNAVAILABLE', 'Customer database update is unavailable.');
        }
        require_once $file;
        \Attaie\Schema\bootstrap($connection, 'customer', $options);
    }

    public static function verifier(array $config): \Staff\FirebaseAuth
    {
        $firebase = $config['firebase'] ?? [];
        if (!is_string($firebase['project_id'] ?? null) || $firebase['project_id'] === ''
            || !is_string($firebase['web_api_key'] ?? null) || $firebase['web_api_key'] === ''
            || !is_string($firebase['verifier_file'] ?? null) || !self::privatePath($firebase['verifier_file'], $config['other_document_roots'] ?? [])) {
            throw new ApiError(503, 'NOT_CONFIGURED', 'Customer authentication is not configured.');
        }

        require_once $firebase['verifier_file'];
        return new \Staff\FirebaseAuth($firebase['project_id'], $firebase['web_api_key']);
    }

    public static function privatePath(string $path, array $otherRoots = []): bool
    {
        $resolved = realpath($path);
        if ($resolved === false) {
            return false;
        }
        $normalize = static function (string $value): string {
            $value = rtrim(str_replace('\\', '/', $value), '/') . '/';
            return DIRECTORY_SEPARATOR === '\\' ? strtolower($value) : $value;
        };
        foreach ([$_SERVER['DOCUMENT_ROOT'] ?? '', ...$otherRoots] as $root) {
            if ($root === '') {
                continue;
            }
            if (!is_string($root) || ($resolvedRoot = realpath($root)) === false
                || str_starts_with($normalize($resolved), $normalize($resolvedRoot))) {
                return false;
            }
        }
        return true;
    }
}
