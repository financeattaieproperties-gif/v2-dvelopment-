import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {before,after,test} from 'node:test';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import {chromium} from 'playwright';
import {staffReactResolve} from '../../../scripts/staff-react-resolve.mjs';
let server,browser,origin;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
before(async()=>{
 const result=await build({configFile:false,envDir:false,publicDir:false,plugins:[react()],resolve:staffReactResolve,logLevel:'error',define:{__STAFF_ROLE__:JSON.stringify('callcenter'),__STAFF_PREVIEW_ALLOWED__:'false','process.env.NODE_ENV':JSON.stringify('production')},build:{write:false,rollupOptions:{output:{codeSplitting:false}},lib:{entry:resolve('tests/staff/browser/editor-project.fixture.tsx'),name:'EditorProjectFixture',formats:['es']}}});
 const bundle=result[0].output.find(asset=>asset.type==='chunk').code;
 const css=result[0].output.filter(asset=>asset.type==='asset'&&asset.fileName.endsWith('.css')).map(asset=>asset.source).join('');
 server=createServer((req,res)=>{if(req.url==='/fixture.js'){res.writeHead(200,{'Content-Type':'application/javascript'}).end(bundle);return;}if(req.url.startsWith('/staff-api/')||req.url==='/fixture-photo.png'){res.writeHead(200,{'Content-Type':'image/png'}).end(png);return;}res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;--ap-border:#E2E8F0;--ap-primary:#0072BC;--ap-canvas:#F8FAFC;--ap-ink:#1E293B;--ap-muted:#64748B}.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px}.field{display:flex;flex-direction:column;gap:5px}.field input,.field select,.field textarea{max-width:100%;min-width:0}.button{padding:8px 12px;min-height:44px}.table-scroll{overflow-x:auto}.modal-actions{display:flex;gap:8px;flex-wrap:wrap}.inventory-wizard{background:white}'+css+'</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
});
after(async()=>{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));});
async function pageFor(query=''){const page=await browser.newPage();page.setDefaultTimeout(10000);await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());await page.goto(origin+'/?'+query);return page;}
async function fillDirect(page){await page.getByTestId('open-direct-submission-btn').click();const form=page.getByTestId('direct-website-submission-form');await form.locator('[name=customerName]').fill('Fictional Owner');await form.locator('[name=address]').fill('Fictional Kabul address');await form.locator('[name=serialNumber]').fill('AP - 9001');await form.locator('[name=propertyInfoNote]').fill('Fictional finished property post');await form.getByRole('button',{name:'Instagram',exact:true}).click();await form.locator('input[type=file]').setInputFiles(Array.from({length:5},(_,i)=>({name:`fixture-${i}.png`,mimeType:'image/png',buffer:png})));await page.waitForFunction(()=>window.calls.filter(call=>call.kind==='upload').length===5);await page.getByTestId('submit-direct-post-btn').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('[data-testid="submit-direct-post-btn"]').disabled);return form;}
test('Editor sends finished post directly to review with five uploaded files and explicit channel',async()=>{const page=await pageFor();try{const form=await fillDirect(page);await page.getByTestId('submit-direct-post-btn').click();await form.getByRole('status').filter({hasText:'Post sent to Website Admin for review.'}).waitFor();const call=await page.evaluate(()=>window.calls.find(call=>call.kind==='direct'));assert.equal(call.payload.photos.length,5);assert.equal(call.payload.platform,'Instagram');assert.equal(call.payload.serialNumber,'AP - 9001');assert.equal(await form.locator('[name=serialNumber]').inputValue(),'');assert.equal(await page.getByTestId('marketing-submit-property-form').count(),1);}finally{await page.close();}});
test('rejected review queue preserves draft and retry uses the original idempotency key',async()=>{const page=await pageFor('fail=1');try{const form=await fillDirect(page);await page.getByTestId('submit-direct-post-btn').click();await form.getByRole('alert').filter({hasText:'Fixture queue unavailable'}).waitFor();assert.equal(await form.locator('[name=serialNumber]').inputValue(),'AP - 9001');await page.getByTestId('submit-direct-post-btn').click();await form.getByRole('status').filter({hasText:'Post sent to Website Admin for review.'}).waitFor();const calls=await page.evaluate(()=>window.calls.filter(call=>call.kind==='direct'));assert.equal(calls.length,2);assert.equal(calls[0].key,calls[1].key);}finally{await page.close();}});
test('non-Editor roles cannot see direct submission action',async()=>{const page=await pageFor('role=ceo');try{assert.equal(await page.getByTestId('open-direct-submission-btn').count(),0);assert.equal(await page.getByTestId('direct-website-submission-form').count(),0);}finally{await page.close();}});
test('Dari direct form keeps translated labels and RTL on narrow viewport',async()=>{const page=await pageFor('lang=fa');try{await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'ارسال مستقیم به وب‌سایت',exact:true}).click();const form=page.getByTestId('direct-website-submission-form');await form.getByText('کانال نشر',{exact:true}).waitFor();assert.equal(await page.locator('html').getAttribute('dir'),'rtl');assert.equal(await form.getByRole('button',{name:'ارسال به مدیر وب‌سایت',exact:true}).count(),1);assert.equal(await form.evaluate(element=>element.scrollWidth<=element.clientWidth),true);}finally{await page.close();}});
test('CEO creates a draft without sales assignments then assigns team later',async()=>{const page=await pageFor('mode=project');try{await page.getByTestId('open-project-wizard-btn').click();await page.getByLabel('Project name',{exact:true}).fill('Fictional New Project');await page.getByLabel('Project code',{exact:true}).fill('FIXTURE-NEW');await page.getByLabel('Project address',{exact:true}).fill('Fictional address');await page.getByLabel('Total building area (m²)',{exact:true}).fill('100');await page.getByLabel('Total floors',{exact:true}).fill('1');await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByRole('group',{name:/Residential floors/}).getByRole('checkbox').check();await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByText('Sales assignments (Optional)',{exact:true}).waitFor();await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.waitForFunction(()=>window.calls.some(call=>call.kind==='project'));let saved=await page.evaluate(()=>window.calls.find(call=>call.kind==='project').payload);assert.deepEqual(saved.assignedSalesAgentIds,[]);assert.equal(saved.assignedTeamLeaderId,null);await page.getByRole('button',{name:'Edit / assign sales team',exact:true}).click();for(let step=0;step<3;step++)await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByLabel('Sales team leader (Optional)').selectOption('5');await page.getByLabel('Fictional Sales Agent',{exact:true}).check();await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.waitForFunction(()=>window.calls.filter(call=>call.kind==='project').length===2);saved=await page.evaluate(()=>window.calls.filter(call=>call.kind==='project')[1].payload);assert.deepEqual(saved.assignedSalesAgentIds,[4]);assert.equal(saved.assignedTeamLeaderId,5);assert.equal(saved.id,101);}finally{await page.close();}});
test('editing later sales assignments preserves inventory unit identifiers',async()=>{const page=await pageFor('mode=project&seed=1');try{await page.getByRole('button',{name:'Edit / assign sales team',exact:true}).click();for(let step=0;step<3;step++)await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByLabel('Fictional Sales Agent',{exact:true}).check();await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.waitForFunction(()=>window.calls.some(call=>call.kind==='project'));const saved=await page.evaluate(()=>window.calls.find(call=>call.kind==='project').payload);assert.equal(saved.id,77);assert.equal(saved.apartments[0].id,11);assert.equal(saved.apartments[0].unitNumber,'A-101');}finally{await page.close();}});


test('CEO branch selector does not display Main Branch while retaining an unavailable branch ID',async()=>{const page=await pageFor('mode=project&seed=1&branchRefresh=1');try{
 await page.getByRole('button',{name:'Edit / assign sales team',exact:true}).click();
 assert.equal(await page.getByText('Branch',{exact:true}).locator('..').locator('select').inputValue(),'1');
 await page.getByRole('button',{name:'Refresh active branches',exact:true}).click();
 const displayed=await page.getByText('Branch',{exact:true}).locator('..').locator('select').inputValue();
 for(let step=0;step<3;step++)await page.getByRole('button',{name:'Next',exact:true}).click();
 await page.getByRole('button',{name:'Save draft',exact:true}).click();
 const attempts=await page.evaluate(()=>window.calls.filter(call=>call.kind==='project'));
 assert.equal(attempts.length,0,'Do not send a stale branch ID to PHP; displayed='+displayed+' submitted='+JSON.stringify(attempts)+' error='+await page.getByRole('alert').first().textContent());
 assert.equal(await page.getByText('Branch',{exact:true}).locator('..').locator('select').inputValue(),'');
 await page.getByText('Branch',{exact:true}).locator('..').locator('select').selectOption('7');
 for(let step=0;step<3;step++)await page.getByRole('button',{name:'Next',exact:true}).click();
 await page.getByRole('button',{name:'Save draft',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Project saved.'}).waitFor();
 const saved=await page.evaluate(()=>window.calls.find(call=>call.kind==='project').payload);
 assert.equal(saved.branchId,7);assert.equal(saved.apartments[0].id,11);
}finally{await page.close();}});

async function completeDraftDetails(page){await page.getByTestId('open-project-wizard-btn').click();await page.getByLabel('Project name',{exact:true}).fill('Fictional Main Branch Project');await page.getByLabel('Project code',{exact:true}).fill('MAIN-NEW');await page.getByLabel('Project address',{exact:true}).fill('Fictional address');await page.getByLabel('Total building area (m²)',{exact:true}).fill('100');await page.getByLabel('Total floors',{exact:true}).fill('1');}
async function advanceDraftToReview(page){await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByRole('group',{name:/Residential floors/}).getByRole('checkbox').check();await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByRole('button',{name:'Next',exact:true}).click();}
test('CEO new project saves selected Main Branch with numeric-string IDs and excludes inactive branches',async()=>{const page=await pageFor('mode=project&branchRaw=1');try{
 await completeDraftDetails(page);const branch=page.getByLabel('Branch',{exact:true});assert.equal(await branch.inputValue(),'7');assert.equal(await branch.locator('option').filter({hasText:'Inactive Branch'}).count(),0);await branch.selectOption('7');
 await advanceDraftToReview(page);await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByRole('status').filter({hasText:'Project saved.'}).waitFor();
 const saved=await page.evaluate(()=>window.calls.find(call=>call.kind==='project').payload);assert.equal(saved.branchId,7);assert.equal(typeof saved.branchId,'number');
}finally{await page.close();}});
test('CEO cannot save without an active branch and the entered draft remains intact',async()=>{const page=await pageFor('mode=project&noActiveBranch=1');try{
 await completeDraftDetails(page);assert.equal(await page.getByLabel('Branch',{exact:true}).isDisabled(),true);await advanceDraftToReview(page);await page.getByRole('button',{name:'Save draft',exact:true}).click();
 await page.getByRole('alert').first().filter({hasText:'No active branches are available.'}).waitFor();assert.equal(await page.evaluate(()=>window.calls.filter(call=>call.kind==='project').length),0);assert.equal(await page.getByLabel('Project name',{exact:true}).inputValue(),'Fictional Main Branch Project');
}finally{await page.close();}});

test('CEO deletion requires exact project code and removes the card only after confirmed success',async()=>{const page=await pageFor('mode=project&seed=1&pauseDelete=1');try{
 await page.getByRole('button',{name:'Delete project',exact:true}).click();
 const confirmation=page.getByTestId('project-delete-confirmation');const confirm=confirmation.locator('button[type=submit]');assert.equal(await confirm.isDisabled(),true);
 await confirmation.getByLabel('Project code to confirm',{exact:true}).fill('WRONG');assert.equal(await confirm.isDisabled(),true);assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.kind==='delete').length),0);
 await confirmation.getByLabel('Project code to confirm',{exact:true}).fill('FIXTURE-77');await confirm.click();assert.equal(await confirm.isDisabled(),true);assert.equal(await page.getByTestId('project-card-FIXTURE-77').count(),1);await page.evaluate(()=>window.resumeDelete());
 await page.getByTestId('project-card-FIXTURE-77').waitFor({state:'detached'});await page.getByRole('status').filter({hasText:'Project deleted.'}).waitFor();
 const deleted=await page.evaluate(()=>window.calls.filter(c=>c.kind==='delete'));assert.equal(deleted.length,1);assert.equal(deleted[0].payload.id,77);assert.equal(deleted[0].payload.version,1);assert.equal(deleted[0].payload.confirmationCode,'FIXTURE-77');
}finally{await page.close();}});
test('blocked project deletion preserves project, typed confirmation and stable retry key',async()=>{const page=await pageFor('mode=project&seed=1&deleteBlocked=1');try{
 await page.getByRole('button',{name:'Delete project',exact:true}).click();const confirmation=page.getByTestId('project-delete-confirmation');await confirmation.getByLabel('Project code to confirm',{exact:true}).fill('FIXTURE-77');await confirmation.getByRole('button',{name:'Confirm deletion',exact:true}).click();
 await confirmation.getByRole('alert').filter({hasText:'linked business records'}).waitFor();assert.equal(await page.getByTestId('project-card-FIXTURE-77').count(),1);assert.equal(await confirmation.getByLabel('Project code to confirm',{exact:true}).inputValue(),'FIXTURE-77');
 await page.evaluate(()=>{window.allowDelete=true;});await confirmation.getByRole('button',{name:'Confirm deletion',exact:true}).click();await page.getByTestId('project-card-FIXTURE-77').waitFor({state:'detached'});
 const attempts=await page.evaluate(()=>window.calls.filter(c=>c.kind==='delete'));assert.equal(attempts.length,2);assert.equal(attempts[0].key,attempts[1].key);
}finally{await page.close();}});
test('Manager cannot see project deletion controls',async()=>{const page=await pageFor('mode=project&seed=1&projectRole=manager');try{assert.equal(await page.getByRole('button',{name:'Delete project',exact:true}).count(),0);assert.equal(await page.getByTestId('project-delete-confirmation').count(),0);}finally{await page.close();}});

test('typical unit quantities update automatically and confirmed copies preserve original unit IDs',async()=>{const page=await pageFor('mode=project&seed=1&typical=1');try{
 await page.getByRole('button',{name:'Edit / assign sales team',exact:true}).click();for(let step=0;step<2;step++)await page.getByRole('button',{name:'Next',exact:true}).click();
 const summary=page.getByTestId('typical-copy-quantity');assert.match(await summary.textContent(),/Units per typical floor\s*2/);assert.match(await summary.textContent(),/Project total after copy\s*2/);
 const targets=page.getByRole('group',{name:/^Target floors/});await targets.getByRole('checkbox',{name:'2',exact:true}).check();assert.match(await summary.textContent(),/Units to add\s*2/);assert.match(await summary.textContent(),/Project total after copy\s*4/);
 await targets.getByRole('checkbox',{name:'3',exact:true}).check();assert.match(await summary.textContent(),/Units to add\s*4/);assert.match(await summary.textContent(),/Project total after copy\s*6/);
 assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.kind==='project').length),0);await page.getByRole('button',{name:'Review copy',exact:true}).click();await page.getByRole('button',{name:'Confirm copy',exact:true}).waitFor();
 await targets.getByRole('checkbox',{name:'3',exact:true}).uncheck();assert.equal(await page.getByRole('button',{name:'Confirm copy',exact:true}).count(),0);assert.match(await summary.textContent(),/Units to add\s*2/);
 await targets.getByRole('checkbox',{name:'3',exact:true}).check();await page.getByRole('button',{name:'Review copy',exact:true}).click();await page.getByRole('button',{name:'Confirm copy',exact:true}).click();assert.match(await summary.textContent(),/Project total after copy\s*6/);
 await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByRole('status').filter({hasText:'Project saved.'}).waitFor();
 const saved=await page.evaluate(()=>window.calls.find(c=>c.kind==='project').payload);assert.equal(saved.apartments.length,6);assert.equal(saved.apartments[0].id,11);assert.equal(saved.apartments[1].id,12);assert.deepEqual(saved.apartments.map(u=>u.unitNumber),['A-101','B-101','A-201','B-201','A-301','B-301']);
}finally{await page.close();}});

test('Dari project quantity and deletion confirmation remain RTL on a narrow screen',async()=>{const page=await pageFor('mode=project&seed=1&typical=1&lang=fa');try{
 await page.setViewportSize({width:390,height:844});assert.equal(await page.locator('html').getAttribute('dir'),'rtl');await page.getByRole('button',{name:'ویرایش / تعیین تیم فروش',exact:true}).click();for(let step=0;step<2;step++)await page.getByRole('button',{name:'بعدی',exact:true}).click();
 assert.match(await page.getByTestId('typical-copy-quantity').textContent(),/واحدها در هر طبقه مشابه/);await page.getByRole('button',{name:'حذف پروژه',exact:true}).click();const confirmation=page.getByTestId('project-delete-confirmation');await confirmation.getByLabel('کد پروژه برای تایید',{exact:true}).fill('WRONG');assert.equal(await confirmation.locator('button[type=submit]').isDisabled(),true);await confirmation.getByRole('button',{name:'انصراف',exact:true}).click();assert.equal(await page.getByTestId('project-delete-confirmation').count(),0);assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.kind==='delete').length),0);
}finally{await page.close();}});

test('pending deletion cannot allow another draft to start and then be cleared by the previous completion',async()=>{const page=await pageFor('mode=project&seed=1');try{
 await page.getByRole('button',{name:'Edit / assign sales team',exact:true}).click();
 await page.evaluate(()=>{const timer=window.setTimeout.bind(window);window.setTimeout=(callback,delay,...args)=>timer(callback,delay===60?1800:delay,...args);});
 await page.getByRole('button',{name:'Delete project',exact:true}).click();const form=page.getByTestId('project-delete-confirmation');
 await form.getByLabel('Project code to confirm',{exact:true}).fill('FIXTURE-77');await form.getByRole('button',{name:'Confirm deletion',exact:true}).click();
 assert.equal(await page.getByTestId('open-project-wizard-btn').isDisabled(),true,'Editor entry must be frozen while old project deletion completion can clear the editor');
}finally{await page.close();}});

test('pending deletion can clear a newly started draft through stale editor state',async()=>{const page=await pageFor('mode=project&seed=1');try{
 await page.getByRole('button',{name:'Edit / assign sales team',exact:true}).click();
 await page.evaluate(()=>{const timer=window.setTimeout.bind(window);window.setTimeout=(callback,delay,...args)=>timer(callback,delay===60?2200:delay,...args);});
 await page.getByRole('button',{name:'Delete project',exact:true}).click();const form=page.getByTestId('project-delete-confirmation');
 await form.getByLabel('Project code to confirm',{exact:true}).fill('FIXTURE-77');await form.getByRole('button',{name:'Confirm deletion',exact:true}).click();
 await page.getByTestId('open-project-wizard-btn').click();await page.getByTestId('open-project-wizard-btn').click();
 await page.getByLabel('Project name',{exact:true}).fill('Fictional NEW draft to preserve');
 await page.getByTestId('project-card-FIXTURE-77').waitFor({state:'detached'});
 assert.equal(await page.getByLabel('Project name',{exact:true}).count(),1,'Deletion of previous project must not erase a newly started draft');
 assert.equal(await page.getByLabel('Project name',{exact:true}).inputValue(),'Fictional NEW draft to preserve');
}finally{await page.close();}});
