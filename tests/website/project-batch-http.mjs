import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';

const php = process.env.WEBSITE_TEST_PHP || 'C:/Users/RoheenAhmadi/AppData/Local/Microsoft/WinGet/Packages/PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe/php.exe';
const args = ['-d', `extension_dir=${path.join(path.dirname(php), 'ext')}`, '-d', 'extension=mysqli', '-d', 'extension=mbstring'];
const database = `attaie_v2_test_${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}`;
const env = {...process.env, STAFF_LOCAL_TEST:'1', WEBSITE_TEST_DATABASE:database, WEBSITE_TEST_DB_PORT:process.env.WEBSITE_TEST_DB_PORT || '3398'};
const fixture = action => {
  const result = spawnSync(php, [...args, 'tests/website/project-batch-fixture.php', action], {env,encoding:'utf8'});
  assert.equal(result.status, 0, result.error?.message || `${result.stdout ?? ''}${result.stderr ?? ''}`);
  return result.stdout;
};
const snapshot = () => JSON.parse(fixture('snapshot'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'attaie-project-batch-'));
const docroot = path.join(dir, 'public');
fs.mkdirSync(path.join(docroot, 'api/admin'), {recursive:true});
for (const file of ['bootstrap.php','schema-updates.php','sitemap-helper.php','project-batch.php','admin/projects.php','admin/project-units.php','admin-login.php','admin/csrf.php']) {
  if (fs.existsSync(`public/api/${file}`)) fs.copyFileSync(`public/api/${file}`, path.join(docroot, 'api', file));
}
let config = fs.readFileSync('public/api/db.example.php','utf8');
config = config.replace(/function db\(\): mysqli \{[\s\S]*?\n\}/, `function db(): mysqli {
 static $conn;
 if (!$conn) { $conn = new mysqli('127.0.0.1','root','','${database}',${env.WEBSITE_TEST_DB_PORT}); $conn->set_charset('utf8mb4'); }
 return $conn;
}`);
config = config.replace('<?php', '<?php\ndefine("ATTAIE_MANUAL_SCHEMA", true);');
fs.writeFileSync(path.join(docroot, 'api/db.php'), config);
let server;
let checks = 0;
const equal = (a,b) => { assert.deepEqual(a,b); checks++; };
const verify = (a,message) => { assert.ok(a,message); checks++; };
try {
  fixture('setup');
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0,'127.0.0.1',resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  server = spawn(php,[...args,'-S',`127.0.0.1:${port}`,'-t',docroot],{env,stdio:['ignore','ignore','pipe']});
  let logs=''; server.stderr.on('data',chunk => logs+=chunk);
  for (let i=0;i<100;i++) {
    try { await fetch(origin); break; } catch { await new Promise(resolve=>setTimeout(resolve,50)); }
    if (i===99) throw new Error(logs || 'PHP fixture failed to start');
  }
  const request = async (method, payload, headers={}) => {
    const result = await fetch(origin+'/api/admin/projects.php',{method,headers:{'Content-Type':'application/json',...headers},...(payload?{body:JSON.stringify(payload)}:{})});
    const text=await result.text();
    let data; try { data=JSON.parse(text); } catch { throw new Error(`Expected JSON; HTTP ${result.status}: ${text}`); }
    return {status:result.status,data};
  };
  const project = {name:'Fictional Batch Tower',location:'Fictional Kabul district',status:'Coming Soon',total_units:20,available_units:20};
  const unit = (number,extra={}) => ({project_id:999999,unit_number:number,status:'available',currency:'USD',beds:2,baths:1,area:95.5,floor:2,price:12345.67,...extra});
  equal((await request('POST',project)).status,401);
  const login=await fetch(origin+'/api/admin-login.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'admin',password:'choose_a_strong_password'})});
  equal(login.status,200);
  const cookie=login.headers.get('set-cookie')?.split(';')[0];
  const loginBody=await login.json();
  verify(cookie && loginBody.csrf_token,'Fixture login establishes website session and CSRF');
  equal((await request('POST',project,{Cookie:cookie})).status,403);
  const headers={Cookie:cookie,'X-CSRF-Token':loginBody.csrf_token};
  const admin=(method,payload) => request(method,payload,headers);
  const media={title:'Fictional apartment',image_url:'/uploads/fixture-cover.jpg',gallery_images:['/uploads/fixture-gallery.jpg'],technical_plan_url:'/uploads/fixture-plan.png',video_url:'https://example.test/tour.mp4',description:'Fictional fixture description'};
  const created=await admin('POST',{...project,units:[unit('A-101',media),unit('A-102',{status:'sold'})]});
  equal(created.status,201);
  let saved=snapshot();
  equal(saved.projects.length,1);
  equal(saved.units.length,2); // Fails on the previous endpoint: units were silently ignored.
  equal(created.data.unit_ids.length,2);
  verify(saved.units.every(row=>Number(row.project_id)===created.data.id),'Batch units use server project ID, never payload project_id');
  equal(Number(saved.units[0].price),12345.67);
  equal(JSON.parse(saved.units[0].gallery_images),media.gallery_images);
  equal(saved.units[0].technical_plan_url,media.technical_plan_url);
  const immutable=snapshot();
  for (const malformed of [[], 'invalid root', {...project,units:[[]]}, {...project,gallery_images:{}}]) {
    equal((await admin('POST',malformed)).status,422);
    equal(snapshot(),immutable);
  }
  for (const units of [null,{},[unit('')],[unit('X'),unit(' x ')],[unit('X',{beds:-1})],[unit('X',{floor:128})],[unit('X',{area:1000000})],[unit('X',{price:10000000000})],[unit('X',{currency:'USDD'})],[unit('X',{status:'pending'})],[unit('X',{title:[]})],[unit('X',{gallery_images:[{}]})],Array.from({length:501},(_,i)=>unit('N'+i))]) {
    const invalid=await admin('POST',{...project,units});
    verify([409,422].includes(invalid.status),`Invalid batch ${JSON.stringify(units).slice(0,120)} must reject, got ${invalid.status}`);
    equal(snapshot(),immutable);
  }
  const updated=await admin('PUT',{...project,id:created.data.id,name:'Fictional updated tower',units:[unit('A-103')]});
  equal(updated.status,200);
  equal(snapshot().units.length,3);
  equal(snapshot().projects[0].name,'Fictional updated tower');
  const beforeDuplicate=snapshot();
  equal((await admin('PUT',{...project,id:created.data.id,name:'Must not persist',units:[unit('A-104'),unit('a-101')]})).status,409);
  equal(snapshot(),beforeDuplicate);
  equal((await admin('PUT',{...project,id:999999,units:[unit('Z-1')]})).status,404);
  equal(snapshot(),beforeDuplicate);
  fixture('fail-late');
  equal((await admin('POST',{...project,units:[unit('OK-FIRST'),unit('FAIL-LATE')]})).status,500);
  equal(snapshot(),beforeDuplicate);
  equal((await admin('PUT',{...project,id:created.data.id,name:'Rollback this edit',units:[unit('OK-FIRST'),unit('FAIL-LATE')]})).status,500);
  equal(snapshot(),beforeDuplicate);
  const legacy=await admin('POST',project);
  equal(legacy.status,201);
  equal(snapshot().projects.length,2);
  equal((await admin('PUT',{...project,id:legacy.data.id})).status,200);
  fixture('legacy-media');
  const fallback=await admin('POST',{...project,units:[unit('LEGACY-1',media)]});
  equal(fallback.status,201);
  const row=snapshot().units.at(-1);
  verify(row.description.includes(`[TECHNICAL_PLAN: ${media.technical_plan_url}]`),'Legacy columns retain technical plan metadata');
  verify(row.description.includes('[GALLERY:'),'Legacy columns retain gallery metadata');
  verify(row.description.includes(`[VIDEO: ${media.video_url}]`),'Legacy columns retain video metadata');
  const beforeNontransactional=snapshot();
  fixture('nontransactional');
  equal((await admin('POST',{...project,units:[unit('NO-PARTIAL-WRITE')]})).status,503);
  equal(snapshot(),beforeNontransactional);
  console.log(`PASS: ${checks} project batch PHP+MariaDB assertions (${database}), auth/CSRF, multi-row create/append, validation, rollback, legacy callers/media.`);
} finally {
  if(server && server.exitCode===null) {const stopped=new Promise(resolve=>server.once('exit',resolve));server.kill();await stopped;}
  fixture('drop');
  const resolved=path.resolve(dir), tempRoot=path.resolve(os.tmpdir())+path.sep;
  assert.ok(resolved.startsWith(tempRoot) && path.basename(resolved).startsWith('attaie-project-batch-'));
  fs.rmSync(resolved,{recursive:true,force:true});
}
