<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'||getenv('STAFF_LOCAL_TEST')!=='1')throw new RuntimeException('Local race fixture only.');
[$script,$name,$action,$id,$code,$marker]=$argv;
if(!preg_match('/^attaie_project_delete_[a-f0-9]{12}$/D',$name)||!in_array($action,['delete','claim-project','claim-unit'],true)||!ctype_digit($id)||!str_starts_with(basename($marker),'attaie-delete-race-')||realpath(dirname($marker))!==realpath(sys_get_temp_dir()))throw new RuntimeException('Refusing nonfixture race.');
require __DIR__.'/../src/App.php';
$db=new PDO("mysql:host=127.0.0.1;port=3397;dbname=$name;charset=utf8mb4",'root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec('SET innodb_lock_wait_timeout=15');
$app=new Staff\App();$rc=new ReflectionClass($app);
foreach(['db'=>$db,'now'=>gmdate('Y-m-d H:i:s'),'config'=>['origin'=>'https://fixture.example.test'],'user'=>$db->query('SELECT * FROM core_users WHERE id=1')->fetch()] as $key=>$value)$rc->getProperty($key)->setValue($app,$value);
$call=fn($method,...$args)=>$rc->getMethod($method)->invokeArgs($app,$args);
file_put_contents($marker,(string)$db->query('SELECT CONNECTION_ID()')->fetchColumn());
try{
    if($action==='delete'){
        $_SERVER['HTTP_IDEMPOTENCY_KEY']=bin2hex(random_bytes(16));$body=['version'=>1,'confirmationCode'=>$code];
        $data=$call('mutate','inventory/projects/'.$id,$body,fn()=>$call('deleteInventoryProject',(int)$id,$body));
    }else{
        $db->beginTransaction();$data=$call('resolveLeadProperty',['property'=>['kind'=>$action==='claim-unit'?'unit':'project','id'=>(int)$id]]);$db->commit();
    }
    echo json_encode(['status'=>200,'data'=>$data]);
}catch(Staff\HttpError $e){if($db->inTransaction())$db->rollBack();echo json_encode(['status'=>$e->status]);}
