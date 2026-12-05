<?php
declare(strict_types=1);
// Only fictional, randomly named loopback databases. No private configuration is read.
if (getenv('ATTAIE_SCHEMA_FIXTURE') !== '1') throw new RuntimeException('Fixture opt-in required.');
$root = dirname(__DIR__, 2);
$port = (int)(getenv('ATTAIE_SCHEMA_TEST_PORT') ?: 3398);
$server = new PDO("mysql:host=127.0.0.1;port=$port;charset=utf8mb4", 'root', '', [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$names=[]; $checks=0;
$check = function(bool $pass, string $label) use (&$checks): void { if (!$pass) throw new RuntimeException($label); $checks++; };
// Keep fixture credentials explicit; never use application config or environment DSNs.
$newDb = function() use ($server,&$names,$port): array {
    $name='attaie_v2_boot_test_'.bin2hex(random_bytes(6)); $names[]=$name;
    $server->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $dsn="mysql:host=127.0.0.1;port=$port;dbname=$name;charset=utf8mb4";
    return [$name,$dsn,new PDO($dsn,'root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION])];
};
$_SERVER['DOCUMENT_ROOT']=$root.'/public';
$_SERVER['SERVER_NAME']='127.0.0.1'; $_SERVER['HTTP_HOST']='127.0.0.1';
$options=fn(string $name): array=>['enabled'=>true,'v2_confirmed'=>true,'database'=>$name,'bootstrap'=>$root.'/shared/schema/bootstrap.php'];
$temp=tempnam(sys_get_temp_dir(),'attaie-v2-schema-config-');
try {
    [$website,$websiteDsn,$websiteDb]=$newDb();
    require_once $root.'/public/api/schema-updates.php';
    attaie_configured_schema_update($websiteDb,'website',['enabled'=>false,'bootstrap'=>'/missing']);
    $check($websiteDb->query('SHOW TABLES')->fetchAll()===[],'Disabled updates leave empty schema alone');
    attaie_configured_schema_update($websiteDb,'website',$options($website));
    $check((bool)$websiteDb->query("SHOW TABLES LIKE 'project_units'")->fetch(),'Website adapter installs catalog');
    // Exercise the actual public bootstrap in a separate PHP process, with a
    // fictional config and document root. No repository db.php is loaded.
    [$entryName,,$entryDb]=$newDb();
    $fixtureRoot=sys_get_temp_dir().'/attaie-v2-entry-'.bin2hex(random_bytes(6));
    mkdir($fixtureRoot.'/api',0700,true);
    foreach(['bootstrap.php','schema-updates.php'] as $file) copy($root.'/public/api/'.$file,$fixtureRoot.'/api/'.$file);
    $config="<?php\ndefine('ATTAIE_SCHEMA_ENABLED',true);\ndefine('ATTAIE_SCHEMA_DATABASE',".var_export($entryName,true).");\ndefine('ATTAIE_SCHEMA_V2_CONFIRMED',true);\ndefine('ATTAIE_SCHEMA_BOOTSTRAP',".var_export($root.'/shared/schema/bootstrap.php',true).");\nfunction db(): mysqli { return new mysqli('127.0.0.1','root','',".var_export($entryName,true).",$port); }\n";
    file_put_contents($fixtureRoot.'/api/db.php',$config);
    $entry="<?php\n\$_SERVER['DOCUMENT_ROOT']=".var_export($fixtureRoot,true)."; require __DIR__.'/api/bootstrap.php'; echo 'STARTUP_OK';";
    file_put_contents($fixtureRoot.'/entry.php',$entry);
    try {
        $command=[PHP_BINARY];
        $extensionDir=ini_get('extension_dir');
        foreach(['mysqli','pdo_mysql'] as $extension) { $command[]='-d'; $command[]='extension='.$extension; }
        $command[]='-d'; $command[]='extension_dir='.$extensionDir;
        $command[]=$fixtureRoot.'/entry.php';
        $entryRun=static function() use ($command): array {
            $process=proc_open($command,[1=>['pipe','w'],2=>['pipe','w']],$pipes);
            $output=stream_get_contents($pipes[1]); $errors=stream_get_contents($pipes[2]);
            fclose($pipes[1]); fclose($pipes[2]); $status=proc_close($process);
            return [$status,$output,$errors];
        };
        file_put_contents($fixtureRoot.'/api/db.php',"<?php\nfunction db(): mysqli { throw new RuntimeException('Manual bootstrap must not open a database'); }\n");
        [$status,$output,$errors]=$entryRun();
        $check($status===0 && $output==='STARTUP_OK','Unconfigured manual website entry never queries the database: '.$errors);
        $check($entryDb->query('SHOW TABLES')->fetchAll()===[],'Disabled actual entry does not create tables');
        file_put_contents($fixtureRoot.'/api/db.php',$config);
        [$status,$output,$errors]=$entryRun();
        $check($status===0 && $output==='STARTUP_OK','Actual website entry runs successfully: '.$errors);
        $check((bool)$entryDb->query("SHOW TABLES LIKE 'project_units'")->fetch(),'Actual website entry installs before endpoint reads');
    } finally {
        foreach(['api/bootstrap.php','api/schema-updates.php','api/db.php','entry.php'] as $file) unlink($fixtureRoot.'/'.$file);
        rmdir($fixtureRoot.'/api'); rmdir($fixtureRoot);
    }
    $failed=false;
    try { attaie_configured_schema_update($websiteDb,'website',[...$options($website),'database'=>'wrong_target']); }
    catch(Throwable) { $failed=true; }
    $check($failed,'Wrong configured target blocks dependent calls');

    [$customer,$customerDsn,$customerDb]=$newDb();
    require_once $root.'/customer-service/src/Bootstrap.php';
    $customerConfig=['database'=>['dsn'=>$customerDsn,'user'=>'root','password'=>''],'schema_updates'=>$options($customer)];
    Customer\Bootstrap::connect($customerConfig);
    $check((bool)$customerDb->query("SHOW TABLES LIKE 'customer_accounts'")->fetch(),'Customer connect updates before service reads');

    [$staff,$staffDsn,$staffDb]=$newDb(); [$submission,$subDsn,$subDb]=$newDb();
    require_once $root.'/staff-service/src/App.php';
    $staffConfig=['dsn'=>$staffDsn,'database_user'=>'root','database_password'=>'','schema_updates'=>$options($staff),
        'session_directory'=>sys_get_temp_dir(),'origin'=>'http://127.0.0.1','allow_local_http'=>true,
        'submission_dsn'=>$subDsn,'submission_user'=>'root','submission_password'=>'','submission_schema_updates'=>$options($submission)];
    file_put_contents($temp,"<?php\nreturn ".var_export($staffConfig,true).";\n");
    $app=new Staff\App();
    (new ReflectionMethod($app,'boot'))->invoke($app,$root.'/staff-service',$temp);
    $check((bool)$staffDb->query("SHOW TABLES LIKE 'core_users'")->fetch(),'Staff startup runs before version query');
    (new ReflectionMethod($app,'submissionDb'))->invoke($app);
    $check((bool)$subDb->query("SHOW TABLES LIKE 'sub_post_assets'")->fetch(),'Staff submission connection installs asset table');
    $check((int)$staffDb->query('SELECT COUNT(*) FROM core_users')->fetchColumn()===0,'Staff bootstrap never provisions users');
    $check((int)$websiteDb->query('SELECT COUNT(*) FROM projects')->fetchColumn()===0,'Website bootstrap never provisions listings');
    // A path into any known document root must fail before executing it.
    $failed=false;
    try { attaie_configured_schema_update($websiteDb,'website',[...$options($website),'bootstrap'=>$root.'/public/api/schema-updates.php']); }
    catch(Throwable) { $failed=true; }
    $check($failed,'Public bootstrap path rejected');
    $failed=false;
    try { attaie_configured_schema_update($websiteDb,'website',[...$options($website),'other_document_roots'=>[$root.'/shared']]); }
    catch(Throwable) { $failed=true; }
    $check($failed,'Additional configured document root rejects a runtime inside it');
} finally {
    if(session_status()===PHP_SESSION_ACTIVE) session_write_close();
    if(is_file($temp)) unlink($temp);
    foreach($names as $name) $server->exec("DROP DATABASE `$name`");
}
echo "$checks schema bootstrap integration assertions passed; five local disposable databases only.\n";
