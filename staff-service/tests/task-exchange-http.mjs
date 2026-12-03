import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';

const php = process.env.STAFF_TEST_PHP || 'C:/Users/RoheenAhmadi/AppData/Local/Microsoft/WinGet/Packages/PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe/php.exe';
const ext = process.env.STAFF_TEST_PHP_EXT || path.join(path.dirname(php), 'ext');
const args = ['-d', `extension_dir=${ext}`, '-d', 'extension=pdo_mysql', '-d', 'extension=fileinfo'];
const fixture = path.resolve('staff-service/tests/task-exchange-http-fixture.php');
const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'attaie-task-http-'));
await fs.mkdir(path.join(directory, 'public'));
const port = await new Promise((resolve, reject) => { const server=net.createServer(); server.listen(0,'127.0.0.1',()=>{ const port=server.address().port;server.close(()=>resolve(port)); });server.on('error',reject); });
const origin = `http://127.0.0.1:${port}`;
const env = {...process.env,STAFF_LOCAL_TEST:'1',STAFF_TASK_TEST_DATABASE:`attaie_task_http_fixture_${crypto.randomBytes(10).toString('hex')}`,STAFF_TASK_TEST_DIR:directory,STAFF_TASK_TEST_ORIGIN:origin};
function provision(action) { const result=spawnSync(php,[...args,fixture,action],{env,encoding:'utf8',windowsHide:true});if(result.status!==0)throw new Error(result.stderr||result.stdout||`PHP fixture ${action} failed`);return result.stdout?JSON.parse(result.stdout):null; }
let server;
let assertions=0;
function check(value,expected,label){assert.deepEqual(value,expected,label);assertions++;}
try {
 const {sessions}=provision('setup');
 server=spawn(php,[...args,'-S',`127.0.0.1:${port}`,'-t',path.join(directory,'public'),path.join(directory,'router.php')],{env,stdio:['ignore','ignore','pipe'],windowsHide:true});
 let serverErrors='';server.stderr.on('data',chunk=>{serverErrors+=chunk.toString();});
 let ready=false;
 for(let n=0;n<60;n++){try{await fetch(`${origin}/staff-api/v1/session`);ready=true;break;}catch{}await new Promise(resolve=>setTimeout(resolve,100));}
 if(!ready)throw new Error(`PHP server not ready: ${serverErrors}`);
 async function request(route,{actor,method='GET',body,key,csrf,requestOrigin=origin}={}){
  const session=actor?sessions[actor]:undefined;
  return fetch(`${origin}/staff-api/v1/${route}`,{method,headers:{...(session?{Cookie:session.cookie}:{}),...(method==='GET'?{}:{Origin:requestOrigin,'Content-Type':'application/json','X-CSRF-Token':csrf??session?.csrf??'', 'Idempotency-Key':key??crypto.randomUUID()})},...(body?{body:JSON.stringify(body)}:{})});
 }
 async function data(response,status=200){check(response.status,status,`HTTP ${status}`);const result=await response.json();return result.data;}
 await data(await request('tasks/1/enhancement'),401);
 const initial=await data(await request('tasks/1/enhancement',{actor:3}));check(initial.progressPercent,0,'Initial progress');check(initial.version,1,'Initial version');
 await data(await request('tasks/1/progress',{actor:3,method:'POST',csrf:'invalid',body:{version:1,progressPercent:40}}),403);
 await data(await request('tasks/1/progress',{actor:3,method:'POST',requestOrigin:'https://untrusted.example.test',body:{version:1,progressPercent:40}}),403);
 const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGkQAAAAASUVORK5CYII=';
 const attachmentBody={dataUrl:image,fileName:'fictional-brief.png',direction:'assignment'};const attachmentKey=crypto.randomUUID();
 const assignment=await data(await request('tasks/1/attachments',{actor:2,method:'POST',body:attachmentBody,key:attachmentKey}));
 check(assignment.attachments.length,1,'Assignment persisted');
 const repeated=await data(await request('tasks/1/attachments',{actor:2,method:'POST',body:attachmentBody,key:attachmentKey}));check(repeated.attachments.length,1,'Duplicate request replay');
 const assignee=await data(await request('tasks/1/enhancement',{actor:3}));check(assignee.attachments[0].fileName,'fictional-brief.png','Different user sees assignment');
 const fileRoute=assignee.attachments[0].url.replace('/staff-api/v1/','');
 const download=await request(fileRoute,{actor:3});check(download.status,200,'Assignee file download');check(download.headers.get('x-content-type-options'),'nosniff','No MIME sniffing');check(download.headers.get('cache-control'),'private, no-store','No private file cache');check(Buffer.from(await download.arrayBuffer()).equals(Buffer.from(image.split(',')[1],'base64')),true,'Exact file bytes');
 await data(await request(fileRoute,{actor:4}),404);await data(await request(fileRoute,{actor:5}),404);await data(await request('tasks/1/enhancement',{actor:4}),404);
 const progressKey=crypto.randomUUID();const progressBody={version:1,progressPercent:65};
 const progress=await data(await request('tasks/1/progress',{actor:3,method:'POST',body:progressBody,key:progressKey}));check(progress.progressPercent,65,'Progress save');check(progress.version,2,'Progress version updated');
 const manager=await data(await request('tasks/1/enhancement',{actor:2}));check(manager.progressPercent,65,'Different user sees progress');
 await data(await request('tasks/1/progress',{actor:3,method:'POST',body:{version:1,progressPercent:70}}),409);
 await data(await request('tasks/1/progress',{actor:2,method:'POST',body:{version:2,progressPercent:70}}),403);
 await data(await request('tasks/1/progress',{actor:5,method:'POST',body:{version:2,progressPercent:70}}),404);
 await data(await request('tasks/1/attachments',{actor:3,method:'POST',body:{...attachmentBody,direction:'review'}}),403);
 await data(await request('tasks/1/attachments',{actor:3,method:'POST',body:{dataUrl:'data:text/html;base64,'+Buffer.from('<script>fixture</script>').toString('base64'),fileName:'fixture.html',direction:'submission'}}),422);
 const submissionKey=crypto.randomUUID();const submissionBody={...attachmentBody,fileName:'work.png',direction:'submission'};
 const submitted=await data(await request('tasks/1/attachments',{actor:3,method:'POST',body:submissionBody,key:submissionKey}));check(submitted.attachments.length,2,'Submission saved');check(provision('counts'),{files:2,attachments:2},'Rejected requests leave no private file rows');
 const statusKey=crypto.randomUUID();const statusBody={version:2,status:'completed'};
 await data(await request('tasks/1',{actor:3,method:'PATCH',body:statusBody,key:statusKey}));
 const complete=await data(await request('tasks/1/enhancement',{actor:2}));check(complete.progressPercent,100,'Confirmed completion only');
 await data(await request('tasks/1/progress',{actor:3,method:'POST',body:{version:3,progressPercent:50}}),409);
 const retries=[['tasks/1/progress','POST',progressBody,progressKey],['tasks/1','PATCH',statusBody,statusKey],['tasks/1/attachments','POST',submissionBody,submissionKey]];
 async function replayAll(expectedStatus){for(const [route,method,body,key]of retries)await data(await request(route,{actor:3,method,body,key}),expectedStatus);}
 await replayAll(200); // Completion and stale version must not invalidate an authorized successful retry.
 provision('remove-task-permission');await replayAll(403);provision('restore-task-permission');
 provision('deactivate-branch');await replayAll(403);
 await data(await request('tasks/1/enhancement',{actor:3}),403);await data(await request(fileRoute,{actor:3}),404);
 check((await data(await request('dashboard?view=tasks',{actor:3}))).tasks,[],'Inactive branch session has no task metadata');
 await data(await request('tasks/1/enhancement',{actor:1}));
 provision('activate-branch');provision('reassign-task');await replayAll(404);provision('restore-assignee');
 const ceoKey=crypto.randomUUID();const ceoBody={...attachmentBody,fileName:'ceo-review.png',direction:'review'};
 await data(await request('tasks/1/attachments',{actor:1,method:'POST',body:ceoBody,key:ceoKey}));
 provision('demote-ceo');await data(await request('tasks/1/attachments',{actor:1,method:'POST',body:ceoBody,key:ceoKey}),404);provision('restore-ceo');
 provision('move-assignee');
 await replayAll(404);
 const moved=await data(await request('dashboard?view=tasks',{actor:3}));check(moved.tasks,[],'Transferred assignee dashboard hides old task metadata');
 await data(await request('tasks/1/enhancement',{actor:3}),404);await data(await request(fileRoute,{actor:3}),404);
 await data(await request('tasks/1',{actor:3,method:'PATCH',body:{version:3,status:'completed'}}),404);
 provision('move-assigner');
 await data(await request('tasks/1/attachments',{actor:2,method:'POST',body:attachmentBody,key:attachmentKey}),404);
 const movedAssigner=await data(await request('dashboard?view=team',{actor:2}));check(movedAssigner.tasks,[],'Transferred assigner dashboard hides old task metadata');
 await data(await request('tasks/1/enhancement',{actor:2}),404);
 console.log(`${assertions} task HTTP assertions passed (sessions, CSRF, origin, sharing, dispatcher, private download, concurrency, rollback)`);
} finally {
 if(server){const done=new Promise(resolve=>server.once('exit',resolve));server.kill();await done;}
 try{provision('drop');}finally{if(path.dirname(directory)!==path.resolve(os.tmpdir())||!path.basename(directory).startsWith('attaie-task-http-'))throw new Error('Refusing fixture cleanup outside named temporary directory');await fs.rm(directory,{recursive:true,force:true});}
}
