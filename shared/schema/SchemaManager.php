<?php
declare(strict_types=1);

namespace Attaie\Schema;

use mysqli;
use PDO;
use RuntimeException;
use Throwable;

final class SchemaError extends RuntimeException {}

/**
 * Applies only reviewed, additive schema definitions to an explicitly bound V2 database.
 * MySQL DDL commits independently: every operation is inspected on retry and recorded
 * separately. No historical SQL files, business seeds or filesystem markers are used.
 */
final class SchemaManager
{
    private const LEDGER = 'attaie_schema_migrations';
    private const DEFAULT_TABLES = ['seo_settings', 'seo_keywords', 'core_modules', 'core_module_versions',
        'core_departments', 'core_roles', 'core_permissions', 'core_role_permissions', 'core_branches'];

    private array $history = [];
    private bool $mariaDb = false;

    private function __construct(private PDO|mysqli $db) {}

    public static function run(PDO|mysqli $db, string $role, array $options, ?array $catalog = null): void
    {
        if (($options['enabled'] ?? false) !== true) return;
        if (($options['v2_confirmed'] ?? false) !== true || !is_string($options['database'] ?? null) || $options['database'] === '') {
            throw new SchemaError('Automatic schema updates require an exact database binding and V2 confirmation.');
        }
        $runner = new self($db);
        try {
            $identity = $runner->rows('SELECT DATABASE() AS name, VERSION() AS version')[0];
            $actual = $identity['name'] ?? null;
            $runner->mariaDb = stripos((string)($identity['version'] ?? ''), 'MariaDB') !== false;
            if (!is_string($actual) || !hash_equals($options['database'], $actual)) {
                throw new SchemaError('Automatic schema database binding does not match the selected database.');
            }
            if ($runner->inTransaction()) {
                throw new SchemaError('Automatic schema startup must run before application transactions.');
            }
            $catalog ??= json_decode((string)file_get_contents(__DIR__.'/catalog.json'), true, 512, JSON_THROW_ON_ERROR);
            $runner->validateCatalog($catalog, $role);
            $lock = 'attaie-schema:'.substr(hash('sha256', $actual), 0, 40);
            $timeout = $options['lock_timeout'] ?? 15;
            if (!is_int($timeout) || $timeout < 0 || $timeout > 60) throw new SchemaError('Invalid schema lock timeout.');
            if ((int)($runner->rows('SELECT GET_LOCK(?, ?) AS acquired', [$lock, $timeout])[0]['acquired'] ?? 0) !== 1) {
                throw new SchemaError('Automatic schema update is busy; retry the request.');
            }
            try {
                $runner->apply($catalog, $role, $actual);
            } finally {
                $runner->rows('SELECT RELEASE_LOCK(?) AS released', [$lock]);
            }
        } catch (SchemaError $error) {
            throw $error;
        } catch (Throwable $error) {
            // Detailed driver errors stay chained for private logs, never in public responses.
            throw new SchemaError('Automatic schema update failed. Inspect the private service log and migration ledger.', 0, $error);
        }
    }

    private function apply(array $catalog, string $role, string $database): void
    {
        $definition = $catalog['databases'][$role];
        $tables = $definition['tables'];
        $existing = array_map(static fn(array $row): string => (string)array_values($row)[0], $this->rows('SHOW FULL TABLES'));
        // Reject another service's recognizable tables before creating even the ledger.
        foreach ($catalog['databases'] as $otherRole=>$other) {
            if ($otherRole === $role) continue;
            foreach ($other['tables'] as $table=>$ignored) {
                if (!isset($tables[$table]) && in_array($table, $existing, true)) {
                    throw new SchemaError('Database contains tables belonging to a different V2 service role.');
                }
            }
        }
        $binding = hash('sha256', $database."\0".$role);
        if (in_array(self::LEDGER, $existing, true)) {
            $this->loadHistory();
            // CREATE TABLE commits before the binding insert. An interruption between
            // those operations leaves an empty ledger, which is safe to finish under
            // the database lock and the already verified explicit role/name binding.
            if (!$this->history) $this->record('@binding', $binding, 'applied');
            if (!isset($this->history['@binding']) || !hash_equals($binding, $this->history['@binding']['checksum'])
                || $this->history['@binding']['status'] !== 'applied') {
                throw new SchemaError('Database is already bound to a different schema role or identity.');
            }
        } else {
            $this->exec('CREATE TABLE `'.self::LEDGER.'` ('
                .'migration_key varchar(191) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,'
                .'checksum char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,'
                .'status varchar(16) NOT NULL, attempts int unsigned NOT NULL DEFAULT 1,'
                .'updated_at datetime NOT NULL, error_code varchar(80) DEFAULT NULL'
                .') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
            $this->record('@binding', $binding, 'applied');
        }
        $steps = $this->steps($definition);
        foreach ($this->history as $key=>$entry) {
            if (str_starts_with($key, '@')) continue;
            if (!isset($steps[$key])) {
                if ($entry['status'] === 'applied') throw new SchemaError('An applied schema definition was removed from the catalog.');
                continue;
            }
            if (!hash_equals($entry['checksum'], $steps[$key]['checksum'])) {
                throw new SchemaError('An existing schema migration checksum changed: '.$key);
            }
        }
        $release = '@release:'.hash('sha256', self::canonical($definition));
        if (($this->history[$release]['status'] ?? '') === 'applied') return;

        // Create tables without foreign keys, then add columns/indexes, defaults and constraints.
        foreach ($tables as $table=>$shape) {
            $key = 'table:'.$table;
            $this->step($key, $steps[$key]['checksum'], function() use ($table, $shape): void {
                $collation=$shape['collation'] ?? 'utf8mb4_unicode_ci';
                $found = $this->rows('SELECT ENGINE, TABLE_COLLATION, TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?', [$table]);
                if ($found) {
                    if (strtoupper((string)$found[0]['ENGINE']) !== 'INNODB' || $found[0]['TABLE_TYPE'] !== 'BASE TABLE'
                        || strtolower((string)$found[0]['TABLE_COLLATION']) !== $collation) {
                        throw new SchemaError('Existing table is not a compatible InnoDB table: '.$table);
                    }
                    return;
                }
                $parts = array_column($shape['columns'], 'sql');
                foreach ($shape['indexes'] as $index) $parts[] = $index['sql'];
                $this->exec('CREATE TABLE '.self::id($table).' ('.implode(', ', $parts).') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE='.$collation);
            });
            foreach ($shape['columns'] as $column=>$expected) {
                $key = 'column:'.$table.':'.$column;
                $this->step($key, $steps[$key]['checksum'], function() use ($table, $column, $expected): void {
                    $found = $this->rows('SHOW FULL COLUMNS FROM '.self::id($table).' WHERE Field=?', [$column]);
                    if (!$found) {
                        if (!$expected['nullable'] && $expected['default'] === null && !str_contains($expected['extra'], 'auto_increment')
                            && $this->rows('SELECT 1 AS present FROM '.self::id($table).' LIMIT 1')) {
                            throw new SchemaError('Cannot add a required column without a reviewed value to existing rows: '.$table.'.'.$column);
                        }
                        if (str_contains($expected['extra'], 'auto_increment')) {
                            throw new SchemaError('Adding an auto-increment identity to an existing table requires an explicit migration.');
                        }
                        $this->exec('ALTER TABLE '.self::id($table).' ADD COLUMN '.$expected['sql']);
                        $found = $this->rows('SHOW FULL COLUMNS FROM '.self::id($table).' WHERE Field=?', [$column]);
                    }
                    $actual = $found[0];
                    if (self::type($actual['Type']) !== self::type($expected['type'])
                        || ($actual['Null'] === 'YES') !== $expected['nullable']
                        || (array_key_exists('collation', $expected) && $actual['Collation'] !== $expected['collation'])
                        || self::expression((string)$actual['Extra']) !== self::expression($expected['extra'])
                        || self::defaultValue($actual['Default'], $this->mariaDb) !== self::defaultValue($expected['default'], true)) {
                        throw new SchemaError('Existing column differs from the reviewed definition: '.$table.'.'.$column);
                    }
                });
            }
            foreach ($shape['indexes'] as $name=>$expected) {
                $key = 'index:'.$table.':'.$name;
                $this->step($key, $steps[$key]['checksum'], function() use ($table, $name, $expected): void {
                    $indexes = $this->indexes($table);
                    if (!isset($indexes[$name])) {
                        $this->exec('ALTER TABLE '.self::id($table).' ADD '.$expected['sql']);
                        $indexes = $this->indexes($table);
                    }
                    $actual = $indexes[$name];
                    if ($actual['unique'] !== $expected['unique'] || strtoupper($actual['type']) !== strtoupper($expected['type'])
                        || $actual['columns'] !== $expected['columns']) {
                        throw new SchemaError('Existing index differs from the reviewed definition: '.$table.'.'.$name);
                    }
                });
            }
        }
        foreach ($this->orderedSeeds($definition) as $table) {
            foreach ($definition['seeds'][$table] as $row) {
                $key = $this->seedKey($table, $row, $tables[$table]);
                $this->step($key, $steps[$key]['checksum'], fn()=>$this->insertMissingDefault($table, $row, $tables[$table]));
            }
        }
        foreach ($tables as $table=>$shape) {
            foreach ($shape['foreign_keys'] as $sql) {
                $foreign = self::foreign($sql);
                $key = 'foreign:'.$table.':'.$foreign['name'];
                $this->step($key, $steps[$key]['checksum'], function() use ($table, $sql, $foreign): void {
                    $found = $this->rows('SELECT CONSTRAINT_NAME FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME=? AND CONSTRAINT_NAME=?', [$table, $foreign['name']]);
                    if (!$found) $this->exec('ALTER TABLE '.self::id($table).' ADD '.$sql);
                    $actual = $this->rows('SELECT k.COLUMN_NAME, k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME, r.DELETE_RULE, r.UPDATE_RULE FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.TABLE_NAME=k.TABLE_NAME AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME WHERE k.CONSTRAINT_SCHEMA=DATABASE() AND k.TABLE_NAME=? AND k.CONSTRAINT_NAME=? ORDER BY k.ORDINAL_POSITION', [$table, $foreign['name']]);
                    if (array_column($actual, 'COLUMN_NAME') !== $foreign['columns'] || array_column($actual, 'REFERENCED_COLUMN_NAME') !== $foreign['reference_columns']
                        || ($actual[0]['REFERENCED_TABLE_NAME'] ?? null) !== $foreign['reference_table']
                        || self::rule($actual[0]['DELETE_RULE'] ?? '') !== self::rule($foreign['delete'])
                        || self::rule($actual[0]['UPDATE_RULE'] ?? '') !== self::rule($foreign['update'])) {
                        throw new SchemaError('Existing foreign key differs from the reviewed definition: '.$table.'.'.$foreign['name']);
                    }
                });
            }
        }
        $this->record($release, hash('sha256', self::canonical($definition)), 'applied');
    }

    private function steps(array $definition): array
    {
        $steps = [];
        $add = static function(string $key, mixed $value) use (&$steps): void { $steps[$key] = ['checksum'=>hash('sha256', self::canonical($value))]; };
        foreach ($definition['tables'] as $table=>$shape) {
            $add('table:'.$table, ['table'=>$table, 'engine'=>'InnoDB', 'charset'=>'utf8mb4', 'collation'=>$shape['collation'] ?? 'utf8mb4_unicode_ci']);
            foreach ($shape['columns'] as $name=>$column) $add('column:'.$table.':'.$name, $column);
            foreach ($shape['indexes'] as $name=>$index) $add('index:'.$table.':'.$name, $index);
            foreach ($shape['foreign_keys'] as $sql) $add('foreign:'.$table.':'.self::foreign($sql)['name'], $sql);
        }
        foreach ($definition['seeds'] as $table=>$rows) foreach ($rows as $row) $add($this->seedKey($table, $row, $definition['tables'][$table]), $row);
        return $steps;
    }

    private function step(string $key, string $checksum, callable $operation): void
    {
        if (($this->history[$key]['status'] ?? '') === 'applied') return;
        $this->record($key, $checksum, 'started');
        try {
            $operation();
            $this->record($key, $checksum, 'applied');
        } catch (Throwable $error) {
            $this->record($key, $checksum, 'failed', get_class($error).':'.(string)$error->getCode());
            throw $error;
        }
    }

    private function loadHistory(): void
    {
        foreach ($this->rows('SELECT migration_key, checksum, status FROM `'.self::LEDGER.'`') as $row) $this->history[$row['migration_key']] = $row;
    }

    private function record(string $key, string $checksum, string $status, ?string $error = null): void
    {
        $this->exec('INSERT INTO `'.self::LEDGER.'` (migration_key, checksum, status, updated_at, error_code) VALUES (?, ?, ?, UTC_TIMESTAMP(), ?) ON DUPLICATE KEY UPDATE status=VALUES(status), updated_at=VALUES(updated_at), error_code=VALUES(error_code), attempts=attempts+IF(VALUES(status)=\'started\', 1, 0)', [$key, $checksum, $status, $error]);
        $this->history[$key] = ['checksum'=>$checksum, 'status'=>$status];
    }

    private function indexes(string $table): array
    {
        $result = [];
        foreach ($this->rows('SHOW INDEX FROM '.self::id($table)) as $row) {
            $name = $row['Key_name'];
            $result[$name]['unique'] = (int)$row['Non_unique'] === 0;
            $result[$name]['type'] = $row['Index_type'];
            $result[$name]['columns'][(int)$row['Seq_in_index']-1] = [$row['Column_name'], $row['Sub_part'] === null ? null : (int)$row['Sub_part']];
        }
        foreach ($result as &$index) { ksort($index['columns']); $index['columns'] = array_values($index['columns']); }
        return $result;
    }

    private function seedKey(string $table, array $row, array $shape): string
    {
        $primary = $shape['indexes']['PRIMARY']['columns'] ?? [];
        if (!$primary) throw new SchemaError('Reviewed system defaults require a primary key.');
        $identity = [];
        foreach ($primary as [$column]) {
            if (!array_key_exists($column, $row)) throw new SchemaError('System default has no primary-key value.');
            $identity[$column] = $row[$column];
        }
        return 'seed:'.$table.':'.hash('sha256', self::canonical($identity));
    }

    private function insertMissingDefault(string $table, array $row, array $shape): void
    {
        // Preserve any existing row that collides on a primary or natural unique key.
        // Never use INSERT IGNORE: it also hides invalid data and other SQL errors.
        foreach ($shape['indexes'] as $index) {
            if (!$index['unique']) continue;
            $where = []; $params = [];
            foreach ($index['columns'] as [$column, $prefix]) {
                if (!isset($row[$column]) || $row[$column] === '@UTC_NOW@') { $where=[]; break; }
                $where[] = $prefix === null ? self::id($column).' = ?' : 'LEFT('.self::id($column).', '.(int)$prefix.') = LEFT(?, '.(int)$prefix.')';
                $params[] = $row[$column];
            }
            if ($where) {
                $found=$this->rows('SELECT * FROM '.self::id($table).' WHERE '.implode(' AND ', $where).' LIMIT 1', $params);
                if ($found) {
                    // IDs in system dictionaries are referenced by later defaults.
                    // A primary/natural-key collision with a different identity must
                    // stop, otherwise permissions can attach to another role/branch.
                    if (!in_array($table, ['seo_settings', 'seo_keywords'], true)) {
                        foreach ($shape['indexes'] as $identityIndex) {
                            if (!$identityIndex['unique']) continue;
                            foreach ($identityIndex['columns'] as [$column]) {
                                if (array_key_exists($column, $row) && $row[$column] !== '@UTC_NOW@'
                                    && (string)$found[0][$column] !== (string)$row[$column]) {
                                    throw new SchemaError('System-default identity conflicts with existing data: '.$table);
                                }
                            }
                        }
                    }
                    return;
                }
            }
        }
        $values=[]; $params=[];
        foreach ($row as $value) {
            if ($value === '@UTC_NOW@') $values[] = 'UTC_TIMESTAMP()';
            else { $values[] = '?'; $params[] = $value; }
        }
        $this->exec('INSERT INTO '.self::id($table).' ('.implode(', ', array_map(self::id(...), array_keys($row))).') VALUES ('.implode(', ', $values).')', $params);
    }

    private function orderedSeeds(array $definition): array
    {
        $pending = array_keys($definition['seeds']); $ordered=[];
        while ($pending) {
            $progress=false;
            foreach ($pending as $i=>$table) {
                foreach ($definition['tables'][$table]['foreign_keys'] as $sql) {
                    $dependency=self::foreign($sql)['reference_table'];
                    if ($dependency !== $table && in_array($dependency, $pending, true)) continue 2;
                }
                $ordered[]=$table; unset($pending[$i]); $progress=true;
            }
            if (!$progress) throw new SchemaError('System-default dependencies are cyclic; register an explicit migration.');
        }
        return $ordered;
    }

    private function validateCatalog(array $catalog, string $role): void
    {
        if (($catalog['format'] ?? null) !== 1 || !in_array($role, ['website','internal-crm','submissions','customer'], true)
            || !isset($catalog['databases'][$role]) || !is_array($catalog['databases'])) throw new SchemaError('Unknown schema catalog format or service role.');
        foreach ($catalog['databases'] as $database) {
            if (!is_array($database['tables'] ?? null) || !is_array($database['seeds'] ?? null)) throw new SchemaError('Invalid schema database definition.');
            foreach ($database['tables'] as $table=>$shape) {
                self::id($table);
                if (isset($shape['collation']) && (!is_string($shape['collation']) || !preg_match('/^utf8mb4_[a-z0-9_]+$/D',$shape['collation']))) throw new SchemaError('Invalid reviewed table collation.');
                if ($table === self::LEDGER || !is_array($shape['columns'] ?? null) || !$shape['columns'] || !is_array($shape['indexes'] ?? null) || !is_array($shape['foreign_keys'] ?? null)) throw new SchemaError('Invalid table definition.');
                foreach ($shape['columns'] as $name=>$column) {
                    self::id($name);
                    if (!is_string($column['sql'] ?? null) || !str_starts_with($column['sql'], self::id($name).' ') || !is_string($column['type'] ?? null)
                        || !is_bool($column['nullable'] ?? null) || !array_key_exists('default', $column) || !is_string($column['extra'] ?? null)) throw new SchemaError('Invalid column definition.');
                    self::fragment($column['sql']);
                }
                foreach ($shape['indexes'] as $name=>$index) {
                    self::id($name);
                    if (!is_bool($index['unique'] ?? null) || !is_string($index['type'] ?? null) || !is_array($index['columns'] ?? null) || !$index['columns']
                        || !is_string($index['sql'] ?? null) || !preg_match('/^(?:PRIMARY KEY|(?:UNIQUE |FULLTEXT |SPATIAL )?KEY `'.preg_quote($name, '/').'`)\s*\(/', $index['sql'])) throw new SchemaError('Invalid index definition.');
                    self::fragment($index['sql']);
                    foreach ($index['columns'] as $part) if (!is_array($part) || count($part) !== 2 || !isset($shape['columns'][$part[0]]) || ($part[1] !== null && (!is_int($part[1]) || $part[1] < 1))) throw new SchemaError('Invalid index column.');
                }
                foreach ($shape['foreign_keys'] as $sql) {
                    if (!is_string($sql)) throw new SchemaError('Invalid foreign key.');
                    self::fragment($sql); $foreign=self::foreign($sql);
                    if (!isset($database['tables'][$foreign['reference_table']]) || count($foreign['columns']) !== count($foreign['reference_columns'])) throw new SchemaError('Cross-database or missing foreign-key target.');
                    foreach ($foreign['columns'] as $column) if (!isset($shape['columns'][$column])) throw new SchemaError('Missing foreign-key column.');
                    foreach ($foreign['reference_columns'] as $column) if (!isset($database['tables'][$foreign['reference_table']]['columns'][$column])) throw new SchemaError('Missing foreign-key target column.');
                }
            }
            foreach ($database['seeds'] as $table=>$rows) {
                if (!in_array($table, self::DEFAULT_TABLES, true) || !isset($database['tables'][$table]) || !is_array($rows) || !array_is_list($rows)) throw new SchemaError('Catalog contains unreviewed business or user defaults.');
                foreach ($rows as $row) {
                    if (!is_array($row) || !$row) throw new SchemaError('Invalid default row.');
                    foreach ($row as $column=>$value) if (!isset($database['tables'][$table]['columns'][$column]) || (!is_scalar($value) && $value !== null)) throw new SchemaError('Invalid default value.');
                }
            }
        }
    }

    private static function id(string $identifier): string
    {
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]{0,63}$/D', $identifier)) throw new SchemaError('Invalid schema identifier.');
        return '`'.$identifier.'`';
    }

    private static function fragment(string $sql): void
    {
        // Strip quoted literals/identifiers before rejecting additional statements or clauses.
        $plain = preg_replace('/\x27(?:[^\x27\\\\]|\\\\.|\x27\x27)*\x27|`[^`]*`/s', '', $sql);
        $plain = preg_replace('/\bON UPDATE current_timestamp(?:\(\))?/i', '', $plain ?? '');
        if ($plain === null || preg_match('/;|--|\/\*|\*\/|#|\b(?:DROP|TRUNCATE|RENAME|ALTER|INSERT|UPDATE|DELETE|SELECT|UNION|INTO|OUTFILE|DIRECTORY|TRIGGER|PROCEDURE|REFERENCES)\b/i', $plain)
            && !str_starts_with($sql, 'CONSTRAINT ')) throw new SchemaError('Unsafe schema definition fragment.');
        if (str_starts_with($sql, 'CONSTRAINT ') && preg_match('/;|--|\/\*|\*\/|#/', $plain ?? '')) throw new SchemaError('Unsafe foreign-key fragment.');
    }

    private static function foreign(string $sql): array
    {
        if (!preg_match('/^CONSTRAINT `([A-Za-z_][A-Za-z0-9_]{0,63})` FOREIGN KEY \((`[A-Za-z_][A-Za-z0-9_]{0,63}`(?:,\s*`[A-Za-z_][A-Za-z0-9_]{0,63}`)*)\) REFERENCES `([A-Za-z_][A-Za-z0-9_]{0,63})` \((`[A-Za-z_][A-Za-z0-9_]{0,63}`(?:,\s*`[A-Za-z_][A-Za-z0-9_]{0,63}`)*)\)((?: ON (?:DELETE|UPDATE) (?:CASCADE|RESTRICT|NO ACTION|SET NULL)){0,2})$/D', $sql, $m)) throw new SchemaError('Invalid reviewed foreign-key definition.');
        preg_match_all('/`([^`]+)`/', $m[2], $columns); preg_match_all('/`([^`]+)`/', $m[4], $references);
        preg_match('/ON DELETE (CASCADE|RESTRICT|NO ACTION|SET NULL)/', $m[5], $delete);
        preg_match('/ON UPDATE (CASCADE|RESTRICT|NO ACTION|SET NULL)/', $m[5], $update);
        return ['name'=>$m[1], 'columns'=>$columns[1], 'reference_table'=>$m[3], 'reference_columns'=>$references[1], 'delete'=>$delete[1] ?? 'RESTRICT', 'update'=>$update[1] ?? 'RESTRICT'];
    }

    private static function type(string $value): string
    {
        // Integer display widths are metadata only and are absent in MySQL 8.
        return preg_replace('/\b(tinyint|smallint|mediumint|int|integer|bigint)\(\d+\)/i', '$1', trim($value));
    }

    private static function expression(string $value): string
    {
        return trim(str_replace(['current_timestamp()', 'default_generated'], ['current_timestamp', ''], strtolower(trim($value))));
    }

    private static function defaultValue(mixed $value, bool $quotedMetadata = false): ?string
    {
        // MariaDB SHOW COLUMNS quotes string defaults; MySQL returns the literal
        // value. Catalogs generated on MariaDB retain its quoted metadata.
        if ($quotedMetadata && is_string($value) && strlen($value)>=2 && $value[0]==="'" && str_ends_with($value,"'")) {
            $value = str_replace(["''", "\\'", '\\\\'], ["'", "'", '\\'], substr($value,1,-1));
        }
        return $value === null ? null : (preg_match('/^current_timestamp(?:\(\))?$/i', (string)$value) ? '@CURRENT_TIMESTAMP' : (string)$value);
    }

    private function inTransaction(): bool
    {
        if ($this->db instanceof PDO) return $this->db->inTransaction();
        // mysqli has no transaction-state API. SAVEPOINT does not start or commit
        // a transaction. Outside a transaction RELEASE reports missing savepoint;
        // inside one it succeeds, leaving the caller's transaction untouched.
        // A random name avoids replacing an application-owned savepoint.
        $name='attaie_schema_probe_'.bin2hex(random_bytes(8));
        $this->exec('SAVEPOINT '.self::id($name));
        try {
            if ($this->db->query('RELEASE SAVEPOINT '.self::id($name)) !== false) return true;
            if ($this->db->errno===1305) return false;
            throw new SchemaError('Could not determine schema connection transaction state.');
        } catch (Throwable $error) {
            $cause=$error;
            while ($cause->getPrevious()) $cause=$cause->getPrevious();
            if ((int)$cause->getCode()===1305 || $this->db->errno===1305) return false;
            throw $error;
        }
    }

    private static function rule(string $value): string { return $value === 'NO ACTION' ? 'RESTRICT' : $value; }

    private static function canonical(mixed $value): string
    {
        $sort = static function(mixed $item) use (&$sort): mixed {
            if (!is_array($item)) return $item;
            if (!array_is_list($item)) ksort($item);
            foreach ($item as &$child) $child=$sort($child);
            return $item;
        };
        return json_encode($sort($value), JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    }

    private function rows(string $sql, array $parameters = []): array
    {
        if ($this->db instanceof PDO) {
            $statement=$this->db->prepare($sql);
            if (!$statement || !$statement->execute($parameters)) throw new SchemaError('Schema database query failed.');
            return $statement->fetchAll(PDO::FETCH_ASSOC);
        }
        $statement=$this->db->prepare($sql);
        if (!$statement) throw new SchemaError('Schema database query preparation failed.');
        try {
            if ($parameters) $statement->bind_param(str_repeat('s', count($parameters)), ...$parameters);
            if (!$statement->execute()) throw new SchemaError('Schema database query failed.');
            $result=$statement->get_result();
            return $result ? $result->fetch_all(MYSQLI_ASSOC) : [];
        } finally { $statement->close(); }
    }

    private function exec(string $sql, array $parameters = []): void
    {
        if ($this->db instanceof PDO) {
            $statement=$this->db->prepare($sql);
            if (!$statement || !$statement->execute($parameters)) throw new SchemaError('Schema database operation failed.');
            return;
        }
        $this->rows($sql, $parameters);
    }
}
