<?php
declare(strict_types=1);
// Build-time only: no private configuration or hosted connection is accepted.
if (getenv('ATTAIE_SCHEMA_FIXTURE') !== '1') throw new RuntimeException('Local schema fixture opt-in required.');
$root = dirname(__DIR__);
$port = (int)(getenv('ATTAIE_SCHEMA_TEST_PORT') ?: 3398);
if ($port < 1024 || $port > 65535) throw new RuntimeException('Invalid local fixture port.');
$pdo = new PDO("mysql:host=127.0.0.1;port=$port;charset=utf8mb4", 'root', '', [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$pointer = json_decode(file_get_contents($root.'/deployment/CURRENT-BASELINE.json'), true, 512, JSON_THROW_ON_ERROR);
$manifest = json_decode(file_get_contents($root.'/'.$pointer['directory'].'/manifest.json'), true, 512, JSON_THROW_ON_ERROR);
$catalog = ['format'=>1, 'databases'=>[], 'sources'=>[]];
$seedTables = ['seo_settings','seo_keywords','core_modules','core_module_versions','core_departments','core_roles','core_permissions','core_role_permissions','core_branches'];
foreach ($manifest['freshDatabases'] as $source) {
    $role = $source['database'];
    $name = 'attaie_v2_schema_build_'.bin2hex(random_bytes(6));
    $pdo->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    try {
        $pdo->exec("USE `$name`");
        foreach ($source['sources'] as $file) {
            $sql = file_get_contents($root.'/'.$file);
            $catalog['sources'][$file] = hash('sha256', str_replace("\r\n", "\n", $sql));
            // PDO mysql permits the trusted, checked-in build-time SQL compositions.
            $pdo->exec($sql);
        }
        $database = ['tables'=>[], 'seeds'=>[]];
        foreach ($pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $table) {
            $create = $pdo->query("SHOW CREATE TABLE `$table`")->fetch()['Create Table'];
            $lines = explode("\n", $create);
            $columns = []; $indexes = []; $foreign = []; $body = [];
            $info = [];
            foreach ($pdo->query("SHOW FULL COLUMNS FROM `$table`") as $column) $info[$column['Field']] = $column;
            foreach (array_slice($lines, 1, -1) as $line) {
                $line = rtrim(trim($line), ',');
                if (preg_match('/^`([^`]+)` /', $line, $match)) {
                    $meta = $info[$match[1]];
                    $columns[$match[1]] = ['sql'=>$line, 'type'=>$meta['Type'], 'nullable'=>$meta['Null']==='YES', 'default'=>$meta['Default'], 'extra'=>$meta['Extra'], 'collation'=>$meta['Collation']];
                } elseif (str_starts_with($line, 'CONSTRAINT ')) { $foreign[] = $line; continue; }
                $body[] = $line;
            }
            foreach ($pdo->query("SHOW INDEX FROM `$table`") as $index) {
                $key = $index['Key_name'];
                $indexes[$key]['unique'] = (int)$index['Non_unique']===0;
                $indexes[$key]['type'] = $index['Index_type'];
                $indexes[$key]['columns'][] = [$index['Column_name'], $index['Sub_part']===null ? null : (int)$index['Sub_part']];
            }
            foreach (array_slice($lines,1,-1) as $line) {
                $line = rtrim(trim($line), ',');
                if (preg_match('/^(?:UNIQUE |FULLTEXT |SPATIAL )?KEY `([^`]+)`/', $line, $match)) $indexes[$match[1]]['sql'] = $line;
                elseif (str_starts_with($line, 'PRIMARY KEY')) $indexes['PRIMARY']['sql'] = $line;
            }
            $tail = preg_replace('/ AUTO_INCREMENT=\d+/', '', end($lines));
            if (!preg_match('/COLLATE=(utf8mb4_[a-z0-9_]+)/', $tail, $tableCollation)) throw new RuntimeException('Unsupported source table collation: '.$table);
            $database['tables'][$table] = ['create'=>"CREATE TABLE `$table` (\n  ".implode(",\n  ", $body)."\n".$tail, 'columns'=>$columns, 'indexes'=>$indexes, 'foreign_keys'=>$foreign, 'collation'=>$tableCollation[1]];
            if (in_array($table, $seedTables, true)) {
                $order = implode(',', array_map(static fn(array $part): string=>'`'.$part[0].'`', $indexes['PRIMARY']['columns']));
                $rows = $pdo->query("SELECT * FROM `$table` ORDER BY $order")->fetchAll();
                foreach ($rows as &$row) {
                    foreach ($row as $key=>&$value) {
                        if (in_array($key,['created_at','updated_at','applied_at','installed_at'],true)) $value = '@UTC_NOW@';
                    }
                    unset($value);
                }
                unset($row);
                $database['seeds'][$table] = $rows;
            }
        }
        $catalog['databases'][$role] = $database;
    } finally {
        $pdo->exec("DROP DATABASE `$name`");
    }
}
ksort($catalog['sources']);
$target = $root.'/shared/schema/catalog.json';
if (!is_dir(dirname($target))) mkdir(dirname($target), 0777, true);
file_put_contents($target, json_encode($catalog, JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)."\n");
echo 'Generated schema catalog for '.implode(', ', array_keys($catalog['databases']))."; only disposable local databases used.\n";
