<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli'||getenv('STAFF_LOCAL_TEST')!=='1') throw new RuntimeException('Local disposable fixture only.');
require __DIR__.'/../src/App.php';
$db=new PDO('mysql:host=127.0.0.1;port=3397;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$name='attaie_project_delete_'.bin2hex(random_bytes(6));
if (!preg_match('/^attaie_project_delete_[a-f0-9]{12}$/D',$name)) throw new RuntimeException('Refusing nonfixture database.');
$db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4");
try {
    $db->exec("USE `$name`");
    foreach (['001-core.sql','010-callcenter.sql','020-inventory.sql','030-sales-crm.sql','040-hr-finance.sql','050-marketing-production.sql','060-engineering.sql','090-role-migration.sql','095-retire-finance-assistant.sql','100-dashboard-completion.sql','103-customer-property-leads.sql','110-ceo-manager-branch-model.sql','120-task-exchange-duplex.sql'] as $file) $db->exec(file_get_contents(__DIR__.'/../database/'.$file));
    $db->exec("INSERT INTO core_users(id,firebase_uid,name,username,role,branch_id) VALUES (1,'fixture-delete-ceo','Fictional CEO','delete-ceo@example.test','ceo',NULL),(2,'fixture-delete-manager','Fictional Manager','delete-manager@example.test','manager',1),(3,'fixture-delete-sales','Fictional Sales','delete-sales@example.test','sales',1)");
    $db->exec("INSERT INTO cc_customers(id,branch_id,name,phone,created_at) VALUES(1,1,'Fictional customer','93700000001',UTC_TIMESTAMP())");
    $app=new Staff\App();$rc=new ReflectionClass($app);
    foreach (['db'=>$db,'now'=>gmdate('Y-m-d H:i:s'),'config'=>['origin'=>'https://fixture.example.test','dsn'=>"mysql:host=127.0.0.1;port=3397;dbname=$name"]] as $key=>$value) $rc->getProperty($key)->setValue($app,$value);
    $call=fn($method,...$args)=>$rc->getMethod($method)->invokeArgs($app,$args);
    $user=function(int $id) use($app,$rc,$db):void {$q=$db->prepare('SELECT * FROM core_users WHERE id=?');$q->execute([$id]);$rc->getProperty('user')->setValue($app,$q->fetch());};
    $write=function(string $route,array $body,?string $key=null) use($call) {$_SERVER['HTTP_IDEMPOTENCY_KEY']=$key??bin2hex(random_bytes(16));return $call('mutate',$route,$body,fn()=>preg_match('#^inventory/projects/(\d+)$#D',$route,$m)?$call('deleteInventoryProject',(int)$m[1],$body):$call('moduleWrite',$route,$body));};
    $n=0;$check=function(bool $condition,string $label)use(&$n):void {$n++;if(!$condition)throw new RuntimeException("Assertion $n: $label");};
    $reject=function(callable $operation,int $status)use($check):void {try{$operation();}catch(Staff\HttpError $e){$check($e->status===$status,"Expected$status got$e->status: ".$e->getMessage());return;}catch(InvalidArgumentException $e){$check($status===422,'Expected validation rejection');return;}$check(false,'Expected rejection');};
    $user(1);$serial=0;
    $project=function(bool $unit=false)use(&$serial,$write):array {$serial++;return $write('inventory/projects',['code'=>'DELETE-'.$serial,'name'=>'Fictional delete '.$serial,'location'=>'Fixture address','floors'=>1,'totalAreaSqm'=>1000,'status'=>'draft','corridorCount'=>1,'commercialFloors'=>[],'residentialFloors'=>[1],'apartments'=>$unit?[['unitNumber'=>'A-101','floor'=>1,'areaSqm'=>100,'pricePerSqm'=>10,'kind'=>'apartment']]:[]]);};
    $remove=fn(array $p,?string $key=null)=>$write('inventory/projects/'.$p['id'],['version'=>$p['version'],'confirmationCode'=>$p['code']],$key);
    $snapshot=fn(int $id)=>['project'=>$db->query("SELECT * FROM inv_projects WHERE id=$id")->fetch(),'units'=>$db->query("SELECT * FROM inv_apartments WHERE project_id=$id ORDER BY id")->fetchAll(),'assignments'=>$db->query("SELECT * FROM inv_project_sales_agents WHERE project_id=$id ORDER BY sales_agent_id")->fetchAll()];
    $p=$project();$key=bin2hex(random_bytes(16));$result=$remove($p,$key);
    $check($result===['id'=>$p['id'],'deleted'=>true],'CEO deletes an empty draft');
    $check($snapshot($p['id'])['project']===false,'Project removed');
    $check($remove($p,$key)===$result,'Idempotent delete retry');
    $check((int)$db->query("SELECT COUNT(*) FROM core_audit_events WHERE action='inventory.deleted' AND target_id=".$p['id'])->fetchColumn()===1,'One durable deletion audit');
    $db->exec("UPDATE core_users SET role='manager',branch_id=1 WHERE id=1");
    $reject(fn()=>$remove($p,$key),403);
    $db->exec("UPDATE core_users SET role='ceo',branch_id=NULL WHERE id=1");$user(1);
    $db->exec("DELETE FROM core_role_permissions WHERE role_code='ceo' AND permission_code='inventory.manage'");$reject(fn()=>$remove($p,$key),403);
    $db->exec("INSERT INTO core_role_permissions VALUES ('ceo','inventory.manage')");
    $p=$project(true);$id=$p['id'];$unitId=$p['apartments'][0]['id'];
    $db->exec("INSERT INTO inv_project_sales_agents(project_id,sales_agent_id,assigned_by) VALUES($id,3,1)");
    $fileId=str_repeat('a',32);$q=$db->prepare("INSERT INTO core_private_files(id,owner_id,purpose,file_name,mime,byte_size,content) VALUES (?,1,'cover','fixture.png','image/png',1,'x')");$q->execute([$fileId]);
    $db->exec("UPDATE inv_projects SET cover_photo_url='/staff-api/v1/files/$fileId',status='presale' WHERE id=$id");
    $remove($p);$check($snapshot($id)===['project'=>false,'units'=>[],'assignments'=>[]],'Available units and assignment links removed atomically');
    $check((int)$db->query("SELECT COUNT(*) FROM core_private_files WHERE id='$fileId'")->fetchColumn()===1,'Cover asset preserved');
    $p=$project(true);$before=$snapshot($p['id']);$user(2);$reject(fn()=>$remove($p),403);$user(3);$reject(fn()=>$remove($p),403);$user(1);
    $reject(fn()=>$write('inventory/projects/'.$p['id'],['version'=>0,'confirmationCode'=>$p['code']]),422);
    $reject(fn()=>$write('inventory/projects/'.$p['id'],['version'=>99,'confirmationCode'=>$p['code']]),409);
    $reject(fn()=>$write('inventory/projects/'.$p['id'],['version'=>1,'confirmationCode'=>'WRONG']),422);
    $check($snapshot($p['id'])===$before,'All denied attempts preserve project, units and identifiers');
    foreach (['active','completed'] as $status) {$q=$project(true);$db->exec("UPDATE inv_projects SET status='$status' WHERE id=".$q['id']);$before=$snapshot($q['id']);$reject(fn()=>$remove($q),409);$check($snapshot($q['id'])===$before,'Active/completed project preserved');}
    foreach (['reserved','deal_closed','sold'] as $status) {$q=$project(true);$db->exec("UPDATE inv_apartments SET status='$status' WHERE id=".$q['apartments'][0]['id']);$before=$snapshot($q['id']);$reject(fn()=>$remove($q),409);$check($snapshot($q['id'])===$before,'Committed inventory preserved');}
    $lead=function(array $columns=[])use($db):int {$values=array_merge(['serial'=>'FIXTURE-'.bin2hex(random_bytes(5)),'branch_id'=>1,'customer_id'=>1,'phone'=>'93700000001','requirements'=>'Fixture','origin_agent_id'=>1,'assignee_id'=>3,'call_at'=>gmdate('Y-m-d H:i:s'),'source'=>'manual'],$columns);$q=$db->prepare('INSERT INTO cc_leads('.implode(',',array_keys($values)).') VALUES('.implode(',',array_fill(0,count($values),'?')).')');$q->execute(array_values($values));return (int)$db->lastInsertId();};
    foreach (['project_id','apartment_id','property-project','property-unit'] as $path) {$q=$project(true);$uid=$q['apartments'][0]['id'];$cols=match($path){'project_id'=>['project_id'=>$q['id']],'apartment_id'=>['apartment_id'=>$uid],'property-project'=>['property_kind'=>'project','property_id'=>$q['id']],default=>['property_kind'=>'unit','property_id'=>$uid]};$lid=$lead($cols);$before=$snapshot($q['id']);$reject(fn()=>$remove($q),409);$check($snapshot($q['id'])===$before&&(int)$db->query("SELECT COUNT(*) FROM cc_leads WHERE id=$lid")->fetchColumn()===1,'Legacy/current lead preserved:'.$path);}
    foreach (['project','unit'] as $kind) {$q=$project(true);$lid=$lead();$prop=$kind==='project'?$q['id']:$q['apartments'][0]['id'];$db->exec("INSERT INTO crm_customer_property_leads VALUES(1,'$kind',$prop,$lid)");$before=$snapshot($q['id']);$reject(fn()=>$remove($q),409);$check($snapshot($q['id'])===$before,'Property claim preserved:'.$kind);}
    foreach (['project_id','apartment_id'] as $column) {$q=$project(true);$lid=$lead();$target=$column==='project_id'?$q['id']:$q['apartments'][0]['id'];$db->exec("INSERT INTO crm_lead_referrals(lead_id,shared_agent_id,referred_by_id,$column) VALUES($lid,3,1,$target)");$before=$snapshot($q['id']);$reject(fn()=>$remove($q),409);$check($snapshot($q['id'])===$before,'Legacy referral preserved:'.$column);}
    foreach (['seller','company','engineering','preparation-audit'] as $relation) {$q=$project(true);$id=$q['id'];$uid=$q['apartments'][0]['id'];match($relation){'seller'=>$db->exec("INSERT INTO inv_project_sellers(project_id,name,tazkira_number) VALUES($id,'Fictional seller','fixture')"),'company'=>$db->exec("INSERT INTO inv_construction_companies(project_id,company_name,representative_name) VALUES($id,'Fictional company','Fictional representative')"),'engineering'=>$db->exec("INSERT INTO eng_deliverables(project_id,apartment_id,title,assigned_role,assignee_id,assigned_by_id,deadline_at) VALUES($id,$uid,'Fictional work','architect',1,1,UTC_TIMESTAMP())"),default=>$db->exec("INSERT INTO core_audit_events(actor_id,action,target_id,details,created_at) VALUES(1,'hr.preparation_saved',$id,'{}',UTC_TIMESTAMP())")};$before=$snapshot($id);$reject(fn()=>$remove($q),409);$check($snapshot($id)===$before,'Business dependency preserved:'.$relation);}
    $q=$project(true);$id=$q['id'];$uid=$q['apartments'][0]['id'];
    $db->exec("INSERT INTO hr_contracts(contract_serial,project_id,apartment_id,sellers_snapshot_json,construction_snapshot_json,apartment_snapshot_json,price_per_sqm,total_price,gregorian_date,jalali_date,clauses_json,notes,issued_by) VALUES('FIXTURE-CONTRACT',$id,$uid,'{}','{}','{}',10,1000,CURRENT_DATE(),'fixture','[]','fixture',1)");$contract=(int)$db->lastInsertId();
    $db->exec("INSERT INTO hr_contract_installments(contract_id,installment_number,description,percentage,scheduled_amount) VALUES($contract,1,'Fixture',100,1000)");$inst=(int)$db->lastInsertId();
    $db->exec("INSERT INTO fin_deposits(contract_id,installment_id,amount,receipt_number,notes,entered_by) VALUES($contract,$inst,100,'FIXTURE-RECEIPT','fixture',1)");
    $financial=$db->query('SELECT * FROM fin_deposits')->fetchAll();$before=$snapshot($id);$reject(fn()=>$remove($q),409);$check($snapshot($id)===$before&&$financial===$db->query('SELECT * FROM fin_deposits')->fetchAll(),'Contracts and payments unchanged');
    // An unknown future cascading FK must fail closed instead of deleting its records.
    $db->exec('CREATE TABLE fixture_future_history(id INT PRIMARY KEY, project_ref INT UNSIGNED, FOREIGN KEY(project_ref) REFERENCES inv_projects(id) ON DELETE CASCADE) ENGINE=InnoDB');
    $q=$project();$id=$q['id'];$db->exec("INSERT INTO fixture_future_history VALUES(1,$id)");$reject(fn()=>$remove($q),409);$check((int)$db->query('SELECT COUNT(*) FROM fixture_future_history')->fetchColumn()===1,'Unknown cascading history preserved');
    $q=$project();$id=$q['id'];$db->exec("CREATE TRIGGER fixture_fail_project_delete BEFORE DELETE ON inv_projects FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Fixture abort'");$before=$snapshot($id);try{$remove($q);$check(false,'Trigger must abort');}catch(PDOException $e){}$check($snapshot($id)===$before,'Database failure rolls back all deletion writes');$db->exec('DROP TRIGGER fixture_fail_project_delete');
    $db->exec('DROP TABLE fixture_future_history');
    $startRace=function(string $action,int $id,string $code='')use($name):array {
        $marker=sys_get_temp_dir().DIRECTORY_SEPARATOR.'attaie-delete-race-'.bin2hex(random_bytes(8));fclose(fopen($marker,'x'));
        $command=[PHP_BINARY,'-d','extension_dir='.ini_get('extension_dir'),'-d','extension=pdo_mysql',__DIR__.'/project-deletion-race-worker.php',$name,$action,(string)$id,$code,$marker];
        $process=proc_open($command,[0=>['pipe','r'],1=>['pipe','w'],2=>['pipe','w']],$pipes,null,null,['bypass_shell'=>true]);
        if(!is_resource($process))throw new RuntimeException('Could not start local race worker');fclose($pipes[0]);
        return [$process,$pipes,$marker];
    };
    $waitBlocked=function(array $race)use($db,$check):void {
        [$process,$pipes,$marker]=$race;$blocked=false;
        for($attempt=0;$attempt<500;$attempt++){
            $connection=(int)file_get_contents($marker);
            if($connection){$q=$db->prepare('SELECT 1 FROM information_schema.INNODB_LOCK_WAITS w JOIN information_schema.INNODB_TRX t ON t.trx_id=w.requesting_trx_id WHERE t.trx_mysql_thread_id=?');$q->execute([$connection]);if($q->fetchColumn()){$blocked=true;break;}}
            if(!proc_get_status($process)['running'])break;usleep(20000);
        }
        $check($blocked,'Concurrent operation waits on the held inventory lock');
    };
    $finishRace=function(array $race):array {[$process,$pipes,$marker]=$race;$output=stream_get_contents($pipes[1]);$errors=stream_get_contents($pipes[2]);fclose($pipes[1]);fclose($pipes[2]);proc_close($process);unlink($marker);$data=json_decode($output,true);if(!is_array($data))throw new RuntimeException('Race fixture failed: '.$errors.$output);return $data;};
    // A concurrent lead that selected the project first commits before deletion checks.
    $q=$project(true);$id=$q['id'];$db->beginTransaction();$call('resolveLeadProperty',['property'=>['kind'=>'project','id'=>$id]]);
    $race=$startRace('delete',$id,$q['code']);
    try{$waitBlocked($race);$lid=$lead(['project_id'=>$id,'origin_agent_id'=>3]);$db->commit();}catch(Throwable $e){if($db->inTransaction())$db->rollBack();$finishRace($race);throw $e;}
    $check($finishRace($race)['status']===409,'Committed concurrent lead blocks project deletion');
    $check($snapshot($id)['project']!==false&&(int)$db->query("SELECT COUNT(*) FROM cc_leads WHERE id=$lid")->fetchColumn()===1,'Concurrent project and lead retained');
    // A project/unit selected after deletion began must recheck after the commit.
    foreach(['project','unit']as$kind){
        $q=$project(true);$id=$q['id'];$prop=$kind==='unit'?$q['apartments'][0]['id']:$id;
        $db->beginTransaction();$call('deleteInventoryProject',$id,['version'=>1,'confirmationCode'=>$q['code']]);$race=$startRace('claim-'.$kind,$prop);
        try{$waitBlocked($race);$db->commit();}catch(Throwable $e){if($db->inTransaction())$db->rollBack();$finishRace($race);throw $e;}
        $check($finishRace($race)['status']===404,'Concurrent '.$kind.' selection fails after deletion instead of retaining a stale reference');
    }
    $external=$name.'_external';$db->exec("CREATE DATABASE `$external` CHARACTER SET utf8mb4");
    foreach(['project','unit']as$kind){
        $q=$project(true);$id=$q['id'];$prop=$kind==='unit'?$q['apartments'][0]['id']:$id;$parent=$kind==='unit'?'inv_apartments':'inv_projects';
        $db->exec("CREATE TABLE `$external`.fixture_history(id INT PRIMARY KEY, target_id INT UNSIGNED, FOREIGN KEY(target_id) REFERENCES `$name`.`$parent`(id) ON DELETE CASCADE) ENGINE=InnoDB");
        $db->exec("INSERT INTO `$external`.fixture_history VALUES(1,$prop)");$before=$snapshot($id);$reject(fn()=>$remove($q),409);
        $check($snapshot($id)===$before&&(int)$db->query("SELECT COUNT(*) FROM `$external`.fixture_history")->fetchColumn()===1,'External '.$kind.' history is preserved');
        $db->exec("DROP TABLE `$external`.fixture_history");
    }
    $db->exec("DROP DATABASE `$external`");
    foreach(['project','unit']as$kind){
        $q=$project(true);$id=$q['id'];$parent=$kind==='unit'?'inv_apartments':'inv_projects';$column=$kind==='unit'?'serial_number':'code';$value=$kind==='unit'?$q['apartments'][0]['serialNumber']:$q['code'];$length=$kind==='unit'?80:40;
        $db->exec("CREATE TABLE fixture_alternate_key_history(id INT PRIMARY KEY, target_code VARCHAR($length), FOREIGN KEY(target_code) REFERENCES `$parent`(`$column`) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $insert=$db->prepare('INSERT INTO fixture_alternate_key_history VALUES(1,?)');$insert->execute([$value]);$before=$snapshot($id);$reject(fn()=>$remove($q),409);
        $check($snapshot($id)===$before&&(int)$db->query('SELECT COUNT(*) FROM fixture_alternate_key_history')->fetchColumn()===1,'Alternate-key '.$kind.' history is preserved');
        $db->exec('DROP TABLE fixture_alternate_key_history');
    }
    echo "PASS project deletion database assertions: $n\n";
} finally {if($db->inTransaction())$db->rollBack();$db->exec("DROP DATABASE IF EXISTS `{$name}_external`");$db->exec("DROP DATABASE `$name`");}
