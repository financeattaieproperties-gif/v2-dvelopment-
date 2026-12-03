<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'||getenv('STAFF_LOCAL_TEST')!=='1')throw new RuntimeException('Local fictional fixture only.');
$name=getenv('STAFF_TASK_TEST_DATABASE');
if(!is_string($name)||!preg_match('/^attaie_task_http_fixture_[a-f0-9]{20}$/D',$name))throw new RuntimeException('Refusing nonfixture target.');
$db=new PDO('mysql:host=127.0.0.1;port=3397;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$action=$argv[1]??'setup';
if($action==='drop'){$db->exec("DROP DATABASE IF EXISTS `$name`");exit;}
if($action==='setup')$db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4");
$db->exec("USE `$name`");
if($action==='move-assignee'){$db->exec('UPDATE core_users SET branch_id=2 WHERE id=3');exit;}
if($action==='move-assigner'){$db->exec('UPDATE core_users SET branch_id=2 WHERE id=2');exit;}
$actions=[
 'remove-task-permission'=>"DELETE FROM core_role_permissions WHERE role_code='architect' AND permission_code='core.tasks.read_own'",
 'restore-task-permission'=>"INSERT INTO core_role_permissions(role_code,permission_code) VALUES ('architect','core.tasks.read_own')",
 'deactivate-branch'=>'UPDATE core_branches SET active=0 WHERE id=1',
 'activate-branch'=>'UPDATE core_branches SET active=1 WHERE id=1',
 'reassign-task'=>'UPDATE core_management_tasks SET assignee_id=4 WHERE id=1',
 'restore-assignee'=>'UPDATE core_management_tasks SET assignee_id=3 WHERE id=1',
 'demote-ceo'=>"UPDATE core_users SET role='graphic_designer',branch_id=1 WHERE id=1",
 'restore-ceo'=>"UPDATE core_users SET role='ceo',branch_id=NULL WHERE id=1",
];
if(isset($actions[$action])){$db->exec($actions[$action]);exit;}
if($action==='counts'){echo json_encode(['files'=>(int)$db->query('SELECT COUNT(*) FROM core_private_files')->fetchColumn(),'attachments'=>(int)$db->query('SELECT COUNT(*) FROM core_task_attachments')->fetchColumn()]);exit;}
if($action!=='setup')throw new RuntimeException('Unknown fixture action.');
foreach(['001-core.sql','010-callcenter.sql','020-inventory.sql','030-sales-crm.sql','040-hr-finance.sql','050-marketing-production.sql','060-engineering.sql','090-role-migration.sql','095-retire-finance-assistant.sql','100-dashboard-completion.sql','103-customer-property-leads.sql','110-ceo-manager-branch-model.sql','120-task-exchange-duplex.sql']as $file)$db->exec(file_get_contents(__DIR__.'/../database/'.$file));
$db->exec("INSERT INTO core_branches(id,code,name) VALUES (2,'FX2','Other fictional branch')");
$users=[[1,'ceo',null],[2,'manager',1],[3,'architect',1],[4,'graphic_designer',1],[5,'manager',2]];
$q=$db->prepare('INSERT INTO core_users(id,firebase_uid,name,username,role,branch_id) VALUES (?,?,?,?,?,?)');
foreach($users as [$id,$role,$branch])$q->execute([$id,'http-fictional-'.$id,'Fictional '.$role.$id,'fixture-'.$id.'@example.test',$role,$branch]);
$db->exec("INSERT INTO core_management_tasks(id,branch_id,title,instructions,priority,assignee_id,assigned_by,deadline_at) VALUES (1,1,'Fictional HTTP task','Fictional brief','normal',3,2,'2099-01-01')");
$dir=getenv('STAFF_TASK_TEST_DIR');
if(!is_dir($dir)||!is_dir($dir.'/public'))throw new RuntimeException('Expected fresh fixture directory.');
mkdir($dir.'/sessions',0700,true);$sessions=[];
foreach($users as [$id,$role,$branch]){
 $sid=bin2hex(random_bytes(16));$csrf=bin2hex(random_bytes(32));$session=['user_id'=>$id,'auth_version'=>1,'last_seen'=>time(),'csrf'=>$csrf];$encoded='';foreach($session as $key=>$value)$encoded.=$key.'|'.serialize($value);file_put_contents($dir.'/sessions/sess_'.$sid,$encoded);$sessions[(string)$id]=['cookie'=>'attaie_staff_session='.$sid,'csrf'=>$csrf];
}
$config=['dsn'=>"mysql:host=127.0.0.1;port=3397;dbname=$name;charset=utf8mb4",'database_user'=>'root','database_password'=>'','origin'=>getenv('STAFF_TASK_TEST_ORIGIN'),'session_directory'=>$dir.'/sessions','allow_local_http'=>true];
file_put_contents($dir.'/config.php','<?php return '.var_export($config,true).';');
file_put_contents($dir.'/router.php','<?php header("Content-Type: application/json"); require '.var_export(realpath(__DIR__.'/../src/App.php'),true).'; Staff\\App::run(__DIR__, __DIR__."/config.php");');
echo json_encode(['sessions'=>$sessions]);
