<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'||getenv('STAFF_LOCAL_TEST')!=='1')throw new RuntimeException('Local fictional rehearsal only.');
$root=dirname(__DIR__,3);
$baseline=$root.'/releases/manual-production-dashboard-completion-20261202-release';
$manifest=['freshDatabases'=>[['database'=>'website','file'=>'01-website.sql'],['database'=>'internal-crm','file'=>'02-internal-crm.sql'],['database'=>'submissions','file'=>'03-submissions.sql'],['database'=>'customer','file'=>'04-customer.sql']]];
$db=new PDO('mysql:host=127.0.0.1;port=3397;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$results=[];
foreach($manifest['freshDatabases']as$input){
 $name='attaie_release_fresh_'.bin2hex(random_bytes(6));
 if(!preg_match('/^attaie_release_fresh_[a-f0-9]{12}$/D',$name))throw new RuntimeException('Invalid disposable database.');
 $db->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4");
 try{
  $db->exec("USE `$name`");
  $sql=file_get_contents($baseline.'/database/fresh/'.$input['file']);
  $clean=preg_replace(['/\/\*[\s\S]*?\*\//','/^\s*--.*$/m'],'',$sql);
  if(preg_match('/\b(?:CREATE\s+DATABASE|DROP\s+DATABASE|USE\s+)[\s\S]/i',$clean))throw new RuntimeException('Fresh SQL must not select another database.');
  $db->exec($sql);
  $count=(int)$db->query("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()")->fetchColumn();
  if($input['database']==='internal-crm'){
   if((int)$db->query('SELECT COUNT(*) FROM inv_projects')->fetchColumn()!==0)throw new RuntimeException('Fresh project catalog must be empty.');
   if((int)$db->query('SELECT COUNT(*) FROM core_users')->fetchColumn()!==0)throw new RuntimeException('Fresh staff accounts must be empty.');
   $db->query('SELECT progress_percent,progress_updated_at,progress_updated_by FROM core_management_tasks LIMIT 0');
   $db->query('SELECT secondary_floor FROM inv_apartments LIMIT 0');
   $db->query('SELECT task_id,file_id FROM core_task_attachments LIMIT 0');
  }
  if($input['database']==='website'){
   $seo=$db->query('SELECT canonical_base_url,robots_index FROM seo_settings WHERE id=1')->fetch();
   if($seo['canonical_base_url']!=='https://attaieproperties.com'||(int)$seo['robots_index']!==1)throw new RuntimeException('Production SEO mismatch');
   if((int)$db->query('SELECT COUNT(*) FROM projects')->fetchColumn()!==0)throw new RuntimeException('Fresh website catalog must be empty');
  }
  $results[]=['database'=>$input['database'],'tables'=>$count,'status'=>'PASS'];
 }finally{
  if($db->inTransaction())$db->rollBack();
  $db->exec("DROP DATABASE `$name`");
 }
}
echo json_encode(['engine'=>$db->query('SELECT VERSION()')->fetchColumn(),'freshSchemas'=>$results],JSON_PRETTY_PRINT).PHP_EOL;
