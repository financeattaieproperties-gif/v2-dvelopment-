<?php
declare(strict_types=1);
namespace Attaie\Schema;

/** Private runtime entry point. Disabled installations retain their manual schema workflow. */
function bootstrap(\PDO|\mysqli $connection, string $role, array $options): void
{
    if (($options['enabled'] ?? false) !== true) return;
    require_once __DIR__ . '/SchemaManager.php';
    SchemaManager::run($connection, $role, $options);
}
