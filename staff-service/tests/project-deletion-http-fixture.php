<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'||getenv('STAFF_LOCAL_TEST')!=='1')throw new RuntimeException('Fictional local fixture only.');
$name=getenv('STAFF_PROJECT_DELETE_TEST_DATABASE');
if(!is_string($name)||!preg_match('/^attaie_project_delete_http_[a-f0-9]{20}$/D',$name))throw new RuntimeException('Refusing nonfixture target.');
$subName=$name.'_sub';
$db=new PDO('mysql:host=127.0.0.1;port=3397;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$action=$argv[1]??'setup';$dir=getenv('STAFF_PROJECT_DELETE_TEST_DIR');
if($action==='drop'){$db->exec("DROP DATABASE IF EXISTS `$subName`");$db->exec("DROP DATABASE IF EXISTS `$name`");exit;}
if($action==='setup'){$db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4");$db->exec("CREATE DATABASE `$subName` CHARACTER SET utf8mb4");}
$db->exec("USE `$name`");
if($action==='counts'){
 $sub=new PDO("mysql:host=127.0.0.1;port=3397;dbname=$subName",'root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 echo json_encode(['entries'=>(int)$db->query('SELECT COUNT(*) FROM mkt_production_entries')->fetchColumn(),'outbox'=>(int)$db->query('SELECT COUNT(*) FROM mkt_submission_outbox')->fetchColumn(),'pending'=>(int)$db->query("SELECT COUNT(*) FROM mkt_submission_outbox WHERE status='pending'")->fetchColumn(),'posts'=>(int)$sub->query('SELECT COUNT(*) FROM sub_posts')->fetchColumn(),'assets'=>(int)$sub->query('SELECT COUNT(*) FROM sub_post_assets')->fetchColumn(),'published'=>(int)$sub->query("SELECT COUNT(*) FROM sub_posts WHERE publish_status='Published' OR website_property_id IS NOT NULL OR published_at IS NOT NULL")->fetchColumn()]);exit;
}
$actions=[
 'demote-ceo'=>"UPDATE core_users SET role='manager',branch_id=1 WHERE id=1",
 'restore-ceo'=>"UPDATE core_users SET role='ceo',branch_id=NULL WHERE id=1",
 'remove-ceo-permission'=>"DELETE FROM core_role_permissions WHERE role_code='ceo' AND permission_code='inventory.manage'",
 'restore-ceo-permission'=>"INSERT INTO core_role_permissions VALUES ('ceo','inventory.manage')",
 'reserve-unit'=>"UPDATE inv_apartments SET status='reserved'",
 'release-unit'=>"UPDATE inv_apartments SET status='available'",
 'move-editor'=>'UPDATE core_users SET branch_id=2 WHERE id=2',
 'restore-editor-branch'=>'UPDATE core_users SET branch_id=1 WHERE id=2',
 'demote-editor'=>"UPDATE core_users SET role='sales' WHERE id=2",
 'restore-editor-role'=>"UPDATE core_users SET role='editor' WHERE id=2",
 'deactivate-branch'=>'UPDATE core_branches SET active=0 WHERE id=1',
 'activate-branch'=>'UPDATE core_branches SET active=1 WHERE id=1',
 'remove-permission'=>"DELETE FROM core_role_permissions WHERE role_code='editor' AND permission_code='marketing.edit_and_post'",
 'restore-permission'=>"INSERT INTO core_role_permissions VALUES ('editor','marketing.edit_and_post')",
];
if(isset($actions[$action])){$db->exec($actions[$action]);exit;}
if(in_array($action,['disable-bridge','enable-bridge'],true)){
 $config=require $dir.'/config.php';
 if($action==='disable-bridge')unset($config['submission_dsn']);else$config['submission_dsn']="mysql:host=127.0.0.1;port=3397;dbname=$subName";
 file_put_contents($dir.'/config.php','<?php return '.var_export($config,true).';');exit;
}
if($action!=='setup')throw new RuntimeException('Unknown fixture action.');
foreach(['001-core.sql','010-callcenter.sql','020-inventory.sql','030-sales-crm.sql','040-hr-finance.sql','050-marketing-production.sql','060-engineering.sql','090-role-migration.sql','095-retire-finance-assistant.sql','100-dashboard-completion.sql','103-customer-property-leads.sql','110-ceo-manager-branch-model.sql','120-task-exchange-duplex.sql']as$file)$db->exec(file_get_contents(__DIR__.'/../database/'.$file));
$sub=new PDO("mysql:host=127.0.0.1;port=3397;dbname=$subName",'root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);$sub->exec(file_get_contents(__DIR__.'/../database/055-submissions-db.sql'));
$db->exec("INSERT INTO core_branches(id,code,name) VALUES (2,'FX2','Other fictional branch')");
$users=[[1,'ceo',null],[2,'manager',1],[3,'sales',1],[4,'editor',1],[5,'editor',2]];
$q=$db->prepare('INSERT INTO core_users(id,firebase_uid,name,username,role,branch_id) VALUES (?,?,?,?,?,?)');foreach($users as[$id,$role,$branch])$q->execute([$id,'http-direct-fictional-'.$id,'Fictional '.$role.$id,'fixture-'.$id.'@example.test',$role,$branch]);
if(!is_dir($dir)||!is_dir($dir.'/public'))throw new RuntimeException('Expected fresh fixture directory.');
mkdir($dir.'/sessions',0700,true);$sessions=[];
foreach($users as[$id,$role,$branch]){$sid=bin2hex(random_bytes(16));$csrf=bin2hex(random_bytes(32));$session=['user_id'=>$id,'auth_version'=>1,'last_seen'=>time(),'csrf'=>$csrf];$encoded='';foreach($session as$key=>$value)$encoded.=$key.'|'.serialize($value);file_put_contents($dir.'/sessions/sess_'.$sid,$encoded);$sessions[(string)$id]=['cookie'=>'attaie_staff_session='.$sid,'csrf'=>$csrf];}
$config=['dsn'=>"mysql:host=127.0.0.1;port=3397;dbname=$name;charset=utf8mb4",'database_user'=>'root','database_password'=>'','origin'=>getenv('STAFF_PROJECT_DELETE_TEST_ORIGIN'),'session_directory'=>$dir.'/sessions','allow_local_http'=>true,'submission_dsn'=>"mysql:host=127.0.0.1;port=3397;dbname=$subName",'submission_user'=>'root','submission_password'=>''];
file_put_contents($dir.'/config.php','<?php return '.var_export($config,true).';');
file_put_contents($dir.'/router.php','<?php header("Content-Type: application/json"); require '.var_export(realpath(__DIR__.'/../src/App.php'),true).'; Staff\\App::run(__DIR__,__DIR__."/config.php");');
echo json_encode(['sessions'=>$sessions]);
