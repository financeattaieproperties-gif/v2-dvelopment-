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
const fixture=path.resolve('staff-service/tests/project-deletion-http-fixture.php');
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'attaie-project-delete-http-'));await fs.mkdir(path.join(directory,'public'));
const port=await new Promise((resolve,reject)=>{const server=net.createServer();server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port));});server.on('error',reject);});
const origin=`http://127.0.0.1:${port}`;
const env={...process.env,STAFF_LOCAL_TEST:'1',STAFF_PROJECT_DELETE_TEST_DATABASE:`attaie_project_delete_http_${crypto.randomBytes(10).toString('hex')}`,STAFF_PROJECT_DELETE_TEST_DIR:directory,STAFF_PROJECT_DELETE_TEST_ORIGIN:origin};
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
 const projectBody={code:'HTTP-DELETE',name:'Fictional delete project',location:'Fixture street',floors:1,totalAreaSqm:1000,status:'draft',corridorCount:1,commercialFloors:[],residentialFloors:[1],apartments:[{unitNumber:'A-101',floor:1,areaSqm:100,pricePerSqm:10,kind:'apartment'}]};
 const project=await data(await request('inventory/projects',{actor:1,method:'POST',body:projectBody}));
 const route='inventory/projects/'+project.id;const body={version:project.version,confirmationCode:project.code};
 await data(await request(route,{method:'DELETE',body}),401);
 await data(await request(route,{actor:1}),405);await data(await request(route,{actor:1,method:'POST',body}),405);await data(await request(route,{actor:1,method:'PATCH',body}),405);
 await data(await request('inventory/projects',{actor:1,method:'DELETE',body}),405);
 await data(await request(route,{actor:1,method:'DELETE',csrf:'bad',body}),403);
 await data(await request(route,{actor:1,method:'DELETE',requestOrigin:'https://untrusted.example.test',body}),403);
 await data(await request(route,{actor:2,method:'DELETE',body}),403);await data(await request(route,{actor:3,method:'DELETE',body}),403);await data(await request(route,{actor:4,method:'DELETE',body}),403);
 await data(await request(route,{actor:1,method:'DELETE',body:{...body,version:0}}),422);await data(await request(route,{actor:1,method:'DELETE',body:{...body,version:99}}),409);await data(await request(route,{actor:1,method:'DELETE',body:{...body,confirmationCode:'wrong'}}),422);
 provision('reserve-unit');await data(await request(route,{actor:1,method:'DELETE',body}),409);provision('release-unit');
 const dashboard=await data(await request('dashboard?view=projects',{actor:1}));check(dashboard.projects.length,1,'Denied deletes leave existing project visible');check(dashboard.projects[0].apartments[0].id,project.apartments[0].id,'Denied deletes preserve unit ID');
 const preflight=await request(route,{method:'OPTIONS'});check(preflight.status,204,'DELETE preflight');
 const key=crypto.randomUUID();const result=await data(await request(route,{actor:1,method:'DELETE',body,key}));check(result,{id:project.id,deleted:true},'CEO deletes unused project');
 check(await data(await request(route,{actor:1,method:'DELETE',body,key})),result,'Same-key retry is safe after deletion');
 check((await data(await request('dashboard?view=projects',{actor:1}))).projects.length,0,'Deleted project removed from project list');
 provision('remove-ceo-permission');await data(await request(route,{actor:1,method:'DELETE',body,key}),403);provision('restore-ceo-permission');
 provision('demote-ceo');await data(await request(route,{actor:1,method:'DELETE',body,key}),403);provision('restore-ceo');
 await data(await request(route,{actor:1,method:'DELETE',body}),404);
 console.log(assertions+' project deletion HTTP assertions passed (methods, authentication, CSRF, origin, role, permission, version, confirmation, references, idempotency)');
}finally{
 if(server){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited;}
 try{provision('drop');}finally{if(path.dirname(directory)!==path.resolve(os.tmpdir())||!path.basename(directory).startsWith('attaie-project-delete-http-'))throw new Error('Refusing cleanup outside fixture temporary directory');await fs.rm(directory,{recursive:true,force:true});}
}
