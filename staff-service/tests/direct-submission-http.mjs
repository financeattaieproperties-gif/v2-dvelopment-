import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn,spawnSync} from 'node:child_process';
const php=process.env.STAFF_TEST_PHP||'C:/Users/RoheenAhmadi/AppData/Local/Microsoft/WinGet/Packages/PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe/php.exe';
const ext=process.env.STAFF_TEST_PHP_EXT||path.join(path.dirname(php),'ext');
const args=['-d',`extension_dir=${ext}`,'-d','extension=pdo_mysql','-d','extension=fileinfo'];
const fixture=path.resolve('staff-service/tests/direct-submission-http-fixture.php');
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'attaie-direct-http-'));await fs.mkdir(path.join(directory,'public'));
const port=await new Promise((resolve,reject)=>{const server=net.createServer();server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port));});server.on('error',reject);});
const origin=`http://127.0.0.1:${port}`;
const env={...process.env,STAFF_LOCAL_TEST:'1',STAFF_DIRECT_TEST_DATABASE:`attaie_direct_http_fixture_${crypto.randomBytes(10).toString('hex')}`,STAFF_DIRECT_TEST_DIR:directory,STAFF_DIRECT_TEST_ORIGIN:origin};
function provision(action){const result=spawnSync(php,[...args,fixture,action],{env,encoding:'utf8',windowsHide:true});if(result.error)throw new Error(`PHP fixture ${action}: ${result.error.message}`);if(result.status!==0)throw new Error(result.stderr||result.stdout||`Fixture ${action} failed`);return result.stdout?JSON.parse(result.stdout):null;}
let server;let assertions=0;
function check(value,expected,label){assert.deepEqual(value,expected,label);assertions++;}
try{
 const {sessions}=provision('setup');
 server=spawn(php,[...args,'-S',`127.0.0.1:${port}`,'-t',path.join(directory,'public'),path.join(directory,'router.php')],{env,stdio:['ignore','ignore','pipe'],windowsHide:true});
 let errors='';server.stderr.on('data',chunk=>errors+=chunk.toString());let ready=false;
 for(let n=0;n<60;n++){try{await fetch(`${origin}/staff-api/v1/session`);ready=true;break;}catch{}await new Promise(resolve=>setTimeout(resolve,100));}if(!ready)throw new Error(`PHP server not ready: ${errors}`);
 async function request(route,{actor,method='GET',body,key,csrf,requestOrigin=origin}={}){const session=actor?sessions[actor]:undefined;return fetch(`${origin}/staff-api/v1/${route}`,{method,headers:{...(session?{Cookie:session.cookie}:{}),...(method==='GET'?{}:{Origin:requestOrigin,'Content-Type':'application/json','X-CSRF-Token':csrf??session?.csrf??'','Idempotency-Key':key??crypto.randomUUID()})},...(body?{body:JSON.stringify(body)}:{})});}
 async function data(response,status=200){check(response.status,status,`HTTP${status}`);const result=await response.json();return result.data;}
 const route='marketing/direct-submissions';
 await data(await request(route,{method:'POST',body:{}}),401);
 await data(await request(route,{actor:2,method:'PATCH',body:{}}),405);await data(await request(route,{actor:2}),405);
 await data(await request(route,{actor:2,method:'POST',csrf:'invalid',body:{}}),403);
 await data(await request(route,{actor:2,method:'POST',requestOrigin:'https://untrusted.example.test',body:{}}),403);
 const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGkQAAAAASUVORK5CYII=';const photos=[];
 for(let n=0;n<5;n++){const file=await data(await request('files',{actor:2,method:'POST',body:{dataUrl:image,fileName:`fictional-${n}.png`,purpose:'marketing_photo'}}));photos.push(file.url);}
 const body={customerName:'Fictional owner',address:'Fictional address',propertyType:'Apartment',serialNumber:'DIRECT-HTTP-1',propertyInfoNote:'Finished fictional listing',photos,platform:'Instagram',branchId:2};
 await data(await request(route,{actor:3,method:'POST',body}),403);await data(await request(route,{actor:1,method:'POST',body}),403);await data(await request(route,{actor:4,method:'POST',body}),404);
 await data(await request(route,{actor:2,method:'POST',body:{...body,photos:photos.slice(0,4)}}),422);await data(await request(route,{actor:2,method:'POST',body:{...body,photos:Array(5).fill(photos[0])}}),422);
 const key=crypto.randomUUID();const entry=await data(await request(route,{actor:2,method:'POST',body,key}));check(entry.stage,'posted','Direct submission saved');check(entry.branchId,1,'Client cannot choose other branch');check(entry.filmingDate,null,'Direct path requires no filming record');
 check(provision('counts'),{entries:1,outbox:1,pending:0,posts:1,assets:5,published:0},'One review queue entry and no website publication');
 const queue=await data(await request('dashboard?view=submissions',{actor:2}));check(queue.submissions.length,1,'Existing submissions screen receives direct post');check(queue.submissions[0].publishStatus,'Submitted','Website Admin review still required');check(queue.submissions[0].websitePropertyId,null,'No website property created');
 await data(await request(route,{actor:2,method:'POST',body,key}));check(provision('counts').posts,1,'Idempotent direct submission');
 await data(await request(route,{actor:2,method:'POST',body}),409);
 provision('deactivate-branch');await data(await request(route,{actor:2,method:'POST',body,key}),403);provision('activate-branch');
 provision('move-editor');await data(await request(route,{actor:2,method:'POST',body,key}),404);provision('restore-editor-branch');
 provision('remove-permission');await data(await request(route,{actor:2,method:'POST',body,key}),403);provision('restore-permission');
 provision('demote-editor');await data(await request(route,{actor:2,method:'POST',body,key}),403);provision('restore-editor-role');
 provision('disable-bridge');const pendingBody={...body,serialNumber:'DIRECT-HTTP-PENDING'};const pendingKey=crypto.randomUUID();await data(await request(route,{actor:2,method:'POST',body:pendingBody,key:pendingKey}));check(provision('counts').pending,1,'Unavailable bridge retains durable pending delivery');
 provision('enable-bridge');await data(await request(route,{actor:2,method:'POST',body:pendingBody,key:pendingKey}));check(provision('counts'),{entries:2,outbox:2,pending:0,posts:2,assets:10,published:0},'Retry delivers pending post once without publication');
 console.log(`${assertions} Editor direct submission HTTP assertions passed (session, methods, CSRF, origin, ownership, queue, idempotency, authorization changes, pending delivery)`);
}finally{
 if(server){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited;}
 try{provision('drop');}finally{if(path.dirname(directory)!==path.resolve(os.tmpdir())||!path.basename(directory).startsWith('attaie-direct-http-'))throw new Error('Refusing cleanup outside fixture temporary directory');await fs.rm(directory,{recursive:true,force:true});}
}
