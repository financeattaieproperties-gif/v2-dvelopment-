<?php
declare(strict_types=1);
if (getenv('ATTAIE_SCHEMA_FIXTURE') !== '1') throw new RuntimeException('Fixture opt-in required.');
require __DIR__.'/../../shared/schema/SchemaManager.php';
$port = (int)(getenv('ATTAIE_SCHEMA_TEST_PORT') ?: 3398);
if ($port < 1024 || $port > 65535) throw new RuntimeException('Invalid local fixture port.');
$db = new PDO("mysql:host=127.0.0.1;port=$port;charset=utf8mb4",'root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$catalog = json_decode(file_get_contents(__DIR__.'/../../shared/schema/catalog.json'),true,512,JSON_THROW_ON_ERROR);
$checks=0;
function check(bool $pass,string $message): void { global $checks; if (!$pass) throw new RuntimeException($message); $checks++; }
function rejects(callable $run,string $message): void { try {$run();} catch (\Attaie\Schema\SchemaError $e) { check(true,$message);return; } throw new RuntimeException($message); }
foreach (getenv('ATTAIE_SCHEMA_TEST_FOCUSED')==='1' ? [] : $catalog['databases'] as $role=>$definition) {
    $name='attaie_v2_schema_test_'.bin2hex(random_bytes(6));
    $db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    try {
        $db->exec("USE `$name`");
        $options=['enabled'=>true,'database'=>$name,'v2_confirmed'=>true];
        $run=fn(?array $data=null)=>\Attaie\Schema\SchemaManager::run($db,$role,$options,$data??$catalog);
        rejects(fn()=>\Attaie\Schema\SchemaManager::run($db,$role,[...$options,'database'=>'wrong_target'],$catalog),'Wrong target must reject');
        check(count($db->query('SHOW TABLES')->fetchAll())===0,'Wrong target must not mutate');
        $run();
        $mysqli=new mysqli('127.0.0.1','root','',$name,$port);
        try { \Attaie\Schema\SchemaManager::run($mysqli,$role,$options,$catalog); }
        finally { $mysqli->close(); }
        check(true,'mysqli accepts completed '.$role.' schema');
        foreach ($definition['tables'] as $table=>$shape) check((bool)$db->query("SHOW TABLES LIKE '$table'")->fetch(),'Expected table '.$table);
        $count=(int)$db->query('SELECT COUNT(*) FROM attaie_schema_migrations')->fetchColumn();
        $run();
        check((int)$db->query('SELECT COUNT(*) FROM attaie_schema_migrations')->fetchColumn()===$count,'Repeated startup changes no ledger rows');
        $empty=match($role){'website'=>['projects','project_units','properties','admin_users'],'internal-crm'=>['core_users','inv_projects','inv_apartments'],'submissions'=>['sub_posts'],'customer'=>['customer_accounts','customer_listings']};
        foreach ($empty as $table) if(isset($definition['tables'][$table])) check((int)$db->query("SELECT COUNT(*) FROM `$table`")->fetchColumn()===0,'No business/user seeds');
        $other=$role==='website'?'customer':'website';
        rejects(fn()=>\Attaie\Schema\SchemaManager::run($db,$other,$options,$catalog),'Role cannot change');
        if ($role==='website') {
            $db->exec("UPDATE seo_settings SET canonical_base_url='https://owner.example.test' WHERE id=1");
            $next=$catalog;
            $next['databases']['website']['tables']['projects']['columns']['fixture_note']=['sql'=>'`fixture_note` varchar(90) DEFAULT NULL','type'=>'varchar(90)','nullable'=>true,'default'=>null,'extra'=>''];
            $db->exec("INSERT INTO projects(name,location,status) VALUES('Fictional preserved project','Fictional district','Ready')");
            $run($next);
            check((int)$db->query('SELECT COUNT(*) FROM projects')->fetchColumn()===1,'Existing business row preserved');
            check($db->query('SELECT canonical_base_url FROM seo_settings WHERE id=1')->fetchColumn()==='https://owner.example.test','Owner setting preserved');
            check((bool)$db->query("SHOW COLUMNS FROM projects LIKE 'fixture_note'")->fetch(),'New nullable column added');
            $bad=$next;
            $bad['databases']['website']['tables']['projects']['columns']['unsafe']=['sql'=>'`unsafe` varchar(90) NOT NULL','type'=>'varchar(90)','nullable'=>false,'default'=>null,'extra'=>''];
            rejects(fn()=>$run($bad),'Cannot invent values for existing records');
            check(!(bool)$db->query("SHOW COLUMNS FROM projects LIKE 'unsafe'")->fetch(),'Unsafe column absent');
            check($db->query("SELECT status FROM attaie_schema_migrations WHERE migration_key='column:projects:unsafe'")->fetchColumn()==='failed','Failed step recorded durably');
            check((int)$db->query("SELECT COUNT(*) FROM attaie_schema_migrations WHERE status='failed'")->fetchColumn()===1,'Failure remains visible instead of completed release');
            $resume=$next;
            $resume['databases']['website']['tables']['projects']['columns']['after_failure']=['sql'=>'`after_failure` int DEFAULT NULL','type'=>'int(11)','nullable'=>true,'default'=>null,'extra'=>''];
            $run($resume);
            check((bool)$db->query("SHOW COLUMNS FROM projects LIKE 'after_failure'")->fetch(),'Safe retry succeeds');
            $changed=$resume;
            $changed['databases']['website']['tables']['projects']['columns']['fixture_note']['sql']='`fixture_note` varchar(100) DEFAULT NULL';
            rejects(fn()=>$run($changed),'Changed applied migration checksum must reject');
        }
    } finally { $db->exec("DROP DATABASE `$name`"); }
}

// Small definitions exercise interrupted DDL and lock behavior without replaying
// the full catalog. Every database remains random, fictional and loopback-only.
$mini=['format'=>1,'databases'=>['website'=>['tables'=>['fixture_items'=>[
    'columns'=>['id'=>['sql'=>'`id` int NOT NULL','type'=>'int','nullable'=>false,'default'=>null,'extra'=>''],
        'label'=>['sql'=>'`label` varchar(30) DEFAULT NULL','type'=>'varchar(30)','nullable'=>true,'default'=>null,'extra'=>'']],
    'indexes'=>['PRIMARY'=>['unique'=>true,'type'=>'BTREE','columns'=>[['id',null]],'sql'=>'PRIMARY KEY (`id`)']],
    'foreign_keys'=>[]]],'seeds'=>[]]]];
$name='attaie_v2_schema_test_'.bin2hex(random_bytes(6));
$db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
try {
    $db->exec("USE `$name`"); $options=['enabled'=>true,'database'=>$name,'v2_confirmed'=>true];
    $mysqli=new mysqli('127.0.0.1','root','',$name,$port);
    try {
        \Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$mini);
        check((bool)$db->query("SHOW TABLES LIKE 'fixture_items'")->fetch(),'mysqli creates and inspects a new schema');
        $mysqli->begin_transaction();
        $mysqli->query("INSERT INTO fixture_items VALUES(2,'Fictional uncommitted row')");
        rejects(fn()=>\Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$mini),'mysqli startup inside transaction must reject');
        $mysqli->rollback();
        check((int)$db->query('SELECT COUNT(*) FROM fixture_items WHERE id=2')->fetchColumn()===0,'mysqli guard never commits caller writes');
        $db->beginTransaction();
        $db->exec("INSERT INTO fixture_items VALUES(2,'Fictional uncommitted row')");
        rejects(fn()=>\Attaie\Schema\SchemaManager::run($db,'website',$options,$mini),'PDO startup inside transaction must reject');
        $db->rollBack();
        check((int)$db->query('SELECT COUNT(*) FROM fixture_items WHERE id=2')->fetchColumn()===0,'PDO guard never commits caller writes');
        $db->exec("INSERT INTO fixture_items VALUES (1,'Fictional preserved row')");
        $db->exec("DELETE FROM attaie_schema_migrations WHERE migration_key LIKE '@release:%'");
        $db->exec("UPDATE attaie_schema_migrations SET status='started' WHERE migration_key='column:fixture_items:label'");
        \Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$mini);
        check($db->query("SELECT status FROM attaie_schema_migrations WHERE migration_key='column:fixture_items:label'")->fetchColumn()==='applied','Interrupted applied DDL resumes by inspection');
        check($db->query('SELECT label FROM fixture_items WHERE id=1')->fetchColumn()==='Fictional preserved row','Interrupted retry preserves row');
        $lock='attaie-schema:'.substr(hash('sha256',$name),0,40);
        $statement=$db->prepare('SELECT GET_LOCK(?, 0)'); $statement->execute([$lock]);
        check((int)$statement->fetchColumn()===1,'Independent connection holds database lock');
        rejects(fn()=>\Attaie\Schema\SchemaManager::run($mysqli,'website',[...$options,'lock_timeout'=>0],$mini),'Concurrent startup cannot bypass held lock');
        $statement=$db->prepare('SELECT RELEASE_LOCK(?)');$statement->execute([$lock]);
        \Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$mini);
        check(true,'Startup proceeds once concurrent lock is released');
        // Simulate a crash immediately after ledger CREATE committed.
        $db->exec('DELETE FROM attaie_schema_migrations');
        \Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$mini);
        check($db->query("SELECT status FROM attaie_schema_migrations WHERE migration_key='@binding'")->fetchColumn()==='applied','Empty ledger creation crash is recoverable');
        $retryCatalog=$mini;
        $retryCatalog['databases']['website']['tables']['fixture_items']['indexes']['uq_fixture_label']=['unique'=>true,'type'=>'BTREE','columns'=>[['label',null]],'sql'=>'UNIQUE KEY `uq_fixture_label` (`label`)'];
        $db->exec("INSERT INTO fixture_items VALUES(3,'Fictional preserved row')");
        rejects(fn()=>\Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$retryCatalog),'Failed unique-index DDL must be reported');
        check($db->query("SELECT status FROM attaie_schema_migrations WHERE migration_key='index:fixture_items:uq_fixture_label'")->fetchColumn()==='failed','Failed DDL remains retryable in ledger');
        $db->exec('DELETE FROM fixture_items WHERE id=3');
        \Attaie\Schema\SchemaManager::run($mysqli,'website',$options,$retryCatalog);
        check($db->query("SELECT status FROM attaie_schema_migrations WHERE migration_key='index:fixture_items:uq_fixture_label'")->fetchColumn()==='applied','Same-checksum failed DDL succeeds after fixture data repair');
        check((int)$db->query("SELECT attempts FROM attaie_schema_migrations WHERE migration_key='index:fixture_items:uq_fixture_label'")->fetchColumn()===2,'Retry attempt counted without a false completed marker');
    } finally { $mysqli->close(); }
} finally { $db->exec("DROP DATABASE `$name`"); }

foreach (['type','collation','engine','identity'] as $case) {
    $name='attaie_v2_schema_test_'.bin2hex(random_bytes(6));
    $db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    try {
        $db->exec("USE `$name`");$options=['enabled'=>true,'database'=>$name,'v2_confirmed'=>true];
        if ($case==='identity') {
            $data=['format'=>1,'databases'=>['internal-crm'=>['tables'=>['core_branches'=>$catalog['databases']['internal-crm']['tables']['core_branches']],'seeds'=>[]]]];
            \Attaie\Schema\SchemaManager::run($db,'internal-crm',$options,$data);
            $db->exec("INSERT INTO core_branches(id,code,name) VALUES(1,'FICTIONAL','Fictional existing branch')");
            $data['databases']['internal-crm']['seeds']['core_branches']=$catalog['databases']['internal-crm']['seeds']['core_branches'];
            rejects(fn()=>\Attaie\Schema\SchemaManager::run($db,'internal-crm',$options,$data),'System dictionary collision must not bind defaults to another identity');
            check($db->query('SELECT code FROM core_branches WHERE id=1')->fetchColumn()==='FICTIONAL','Conflicting branch preserved');
        } else {
            $type=$case==='type'?'bigint':'int';$engine=$case==='engine'?'MyISAM':'InnoDB';$collation=$case==='collation'?'utf8mb4_general_ci':'utf8mb4_unicode_ci';
            $db->exec("CREATE TABLE fixture_items(id $type NOT NULL PRIMARY KEY,label varchar(30) DEFAULT NULL) ENGINE=$engine DEFAULT CHARSET=utf8mb4 COLLATE=$collation");
            rejects(fn()=>\Attaie\Schema\SchemaManager::run($db,'website',$options,$mini),'Incompatible existing '.$case.' must fail');
            check((int)$db->query("SELECT COUNT(*) FROM attaie_schema_migrations WHERE migration_key LIKE '@release:%'")->fetchColumn()===0,'Incompatible '.$case.' does not complete release');
        }
    } finally { $db->exec("DROP DATABASE `$name`"); }
}
echo "$checks automatic schema integration assertions passed; random local disposable databases only.\n";
