import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { before, after, test } from 'node:test';
import react from '@vitejs/plugin-react';
import { chromium } from 'playwright';
import { build } from 'vite';

let browser, server, origin;
before(async () => {
  const result = await build({configFile:false, envDir:false, publicDir:false, plugins:[react()],logLevel:'error',
    resolve:{alias:{react:resolve('admin-panel/node_modules/react'),'react-dom':resolve('admin-panel/node_modules/react-dom'),'react-router-dom':resolve('admin-panel/node_modules/react-router-dom')},dedupe:['react','react-dom']},
    define:{'process.env.NODE_ENV':JSON.stringify('production')},
    build:{write:false,lib:{entry:resolve('tests/admin/project-batch.fixture.tsx'),name:'ProjectBatchFixture',formats:['iife']}}});
  const bundle=result[0].output.find(item=>item.type==='chunk').code;
  await mkdir('test-results/project-batch',{recursive:true});
  const css=result[0].output.filter(item=>item.type==='asset' && item.fileName.endsWith('.css')).map(item=>item.source).join('\n');
  server=createServer((request,response)=> {
    if(request.url==='/fixture.css'){response.writeHead(200,{'Content-Type':'text/css'}).end(css);return;}
    response.writeHead(200,{'Content-Type':request.url==='/fixture.js'?'application/javascript':'text/html; charset=utf-8'});
    response.end(request.url==='/fixture.js'?bundle:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script src="/fixture.js"></script>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); origin=`http://127.0.0.1:${server.address().port}`;
  browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{});
});
after(async()=>{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));});
const project={id:42,name:'Fixture project',location:'Fictional district',status:'Coming Soon',available_units:0,total_units:1,image_url:null,gallery_images:[],video_url:null,masterplan_image:null,description:null,delivery_date:null,created_at:'2026-12-04'};
async function open({edit=false,fail=false,rtl=false,mobile=false,delay=0}={}) {
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900}});
  page.setDefaultTimeout(2500);const writes=[];const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/api/**',async route=>{
    const request=route.request();const path=new URL(request.url()).pathname;
    if(request.method()==='GET')return route.fulfill({json:path.includes('csrf')?{csrf_token:'fixture-token'}:path.endsWith('projects.php')?[project]:edit?[{id:1,project_id:42,unit_number:'A-001',title:'Existing fictional unit',floor:0,beds:1,baths:1,area:50,price:100,currency:'USD',status:'available',image_url:null,description:null}]:[]});
    writes.push({path,method:request.method(),body:request.postDataJSON()});
    if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
    return route.fulfill({status:fail?422:201,json:fail?{error:'Fixture validation rejected this batch'}:{id:42,updated:1,unit_ids:[101,102]}});
  });
  await page.route('**/visual-config/**',route=>route.fulfill({json:{projects:{}}}));
  await page.goto(`${origin}/projects/${edit?'42/edit':'new'}${rtl?'?lang=fa':''}`);
  try { await page.getByRole('heading',{name:edit?'Edit Project':'New Project',exact:true}).waitFor(); } catch(error) { throw new Error(error.message+'; page errors: '+errors.join('; ')); }
  if(!edit){await page.locator('input[placeholder="e.g. Aria Residences"]').fill('Fixture project');await page.locator('input[placeholder="e.g. Macroyan, Kabul"]').fill('Fictional district');}
  return {page,writes,errors};
}
async function twoRows(page){
  await page.getByRole('button',{name:'Add property row',exact:true}).click();
  await page.getByLabel('Unit number, row 1', {exact:true}).fill('A-101');
  await page.getByRole('button',{name:'Duplicate row 1',exact:true}).click();
  await page.getByLabel('Unit number, row 2',{exact:true}).fill('A-102');
}
test('creates multiple properties with one project request and blocks double submission',async()=>{
  const {page,writes,errors}=await open({delay:300});try{
    await twoRows(page);await page.getByLabel('Price, row 1',{exact:true}).fill('150000.50');
    await page.locator('[data-project-batch] [role="region"]').evaluate(element=>element.scrollLeft=0);
    await page.locator('[data-project-batch]').screenshot({path:'test-results/project-batch/desktop.png'});
    await page.getByRole('button',{name:/Create Project/}).click();
    await page.getByRole('button',{name:'Saving project and properties…'}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Add property row',exact:true}).isDisabled(),true);
    await page.locator('#project-form').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
    await page.waitForURL('**/projects/42/edit');
    assert.equal(writes.length,1);assert.equal(writes[0].path,'/api/admin/projects.php');
    assert.deepEqual(writes[0].body.units.map(unit=>unit.unit_number),['A-101','A-102']);assert.equal(writes[0].body.units[0].price,150000.5);assert.deepEqual(errors,[]);
  }finally{await page.close();}
});
test('retains project and every row after failure and permits correction',async()=>{
  const {page,writes}=await open({fail:true});try{
    await twoRows(page);await page.getByRole('button',{name:/Create Project/}).click();
    await page.getByRole('alert').filter({hasText:'Fixture validation'}).waitFor();
    assert.equal(await page.getByLabel('Unit number, row 1',{exact:true}).inputValue(),'A-101');
    assert.equal(await page.getByLabel('Unit number, row 2',{exact:true}).inputValue(),'A-102');
    assert.equal(await page.locator('input[placeholder="e.g. Aria Residences"]').inputValue(),'Fixture project');
    assert.equal(writes.length,1);await page.getByRole('button',{name:'Remove row 2',exact:true}).click();
    assert.equal(await page.getByLabel('Unit number, row 2',{exact:true}).count(),0);
  }finally{await page.close();}
});
test('rejects duplicate numbers before request and appends rows on existing project',async()=>{
  const {page,writes}=await open({edit:true,fail:true});try{
    await twoRows(page);await page.getByLabel('Unit number, row 2',{exact:true}).fill('a-101');
    await page.getByRole('button',{name:/Save Changes/}).click();await page.getByRole('alert').filter({hasText:/Duplicate/}).waitFor();assert.equal(writes.length,0);
    await page.getByLabel('Unit number, row 2',{exact:true}).fill('A-102');await page.getByRole('button',{name:/Save Changes/}).click();
    await page.getByRole('alert').filter({hasText:'Fixture validation'}).waitFor();assert.equal(writes.length,1);assert.equal(writes[0].method,'PUT');assert.equal(writes[0].body.id,42);assert.equal(writes[0].body.units.length,2);
  }finally{await page.close();}
});
test('Dari batch controls keep mobile overflow within the table',async()=>{
  const {page}=await open({rtl:true,mobile:true});try{
    await page.getByRole('button',{name:'افزودن ردیف ملک',exact:true}).click();
    await page.getByLabel('شماره واحد، ردیف 1',{exact:true}).fill('A-101');
    assert.equal(await page.locator('[data-project-batch]').getAttribute('dir'),'rtl');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await page.locator('[data-project-batch] [role="region"]').evaluate(element=>element.scrollWidth>element.clientWidth),true);
    await page.locator('[data-project-batch]').screenshot({path:'test-results/project-batch/dari-mobile.png'});
  }finally{await page.close();}
});
test('pending detail edits survive table changes and save with the batch',async()=>{
  const {page,writes}=await open({fail:true});try{
    await twoRows(page);await page.getByRole('button',{name:'Media and details 1',exact:true}).click();
    await page.locator('#project-unit-editor input[placeholder="e.g. 3-Bedroom Corner Suite"]').fill('Fictional corner suite');
    await page.locator('#project-unit-editor textarea').fill('Private fictional unit notes');
    await page.locator('#project-unit-editor input[type="url"]').fill('https://example.test/tour.mp4');
    await page.getByLabel('Unit number, row 1',{exact:true}).fill('A-103');
    await page.getByRole('button',{name:'Media and details 2',exact:true}).click();
    await page.getByRole('button',{name:/Create Project/}).click();
    await page.getByRole('alert').filter({hasText:'Fixture validation'}).waitFor();
    assert.equal(writes.length,1);assert.equal(writes[0].body.units[0].unit_number,'A-103');
    assert.equal(writes[0].body.units[0].title,'Fictional corner suite');assert.equal(writes[0].body.units[0].description,'Private fictional unit notes');
    assert.equal(writes[0].body.units[0].video_url,'https://example.test/tour.mp4');
  }finally{await page.close();}
});
test('successful edit clears only pending rows and keeps existing inventory visible',async()=>{
  const {page,writes}=await open({edit:true});try{
    await twoRows(page);await page.getByRole('button',{name:/Save Changes/}).click();
    await page.getByRole('status').filter({hasText:'Project and properties saved'}).waitFor();
    assert.equal(await page.getByLabel('Unit number, row 1',{exact:true}).count(),0);
    assert.equal(await page.getByText('Existing fictional unit',{exact:true}).count(),1);
    assert.equal(writes.length,1);assert.deepEqual(writes[0].body.units.map(row=>row.unit_number),['A-101','A-102']);
  }finally{await page.close();}
});

test('delayed blueprint upload preserves newer edits to the same pending row',async()=>{
  const {page,writes}=await open({fail:true});try{
    await twoRows(page);await page.getByRole('button',{name:'Media and details 1',exact:true}).click();
    let uploadRoute;
    const requested=new Promise(resolve=>page.route('**/api/admin/upload.php*',route=>{uploadRoute=route;resolve();}));
    await page.locator('#project-unit-editor input[type="file"]').last().setInputFiles({
      name:'fixture-blueprint.png',mimeType:'image/png',
      buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWf8AAAAASUVORK5CYII=','base64'),
    });
    await requested;
    assert.equal(await page.getByRole('button',{name:/Create Project/}).isDisabled(),true);
    assert.equal(await page.getByRole('button',{name:'Add property row',exact:true}).isDisabled(),true);
    await page.locator('#project-form').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
    assert.equal(writes.length,0);
    await page.getByLabel('Unit number, row 1',{exact:true}).fill('A-NEW');
    await page.locator('#project-unit-editor textarea').fill('New notes while upload is pending');
    await uploadRoute.fulfill({json:{url:'/uploads/fixture-blueprint.png'}});
    await page.locator('#project-unit-editor img[src="/uploads/fixture-blueprint.png"]').waitFor();
    assert.equal(await page.getByLabel('Unit number, row 1',{exact:true}).inputValue(),'A-NEW');
    await page.getByRole('button',{name:/Create Project/}).click();
    await page.getByRole('alert').filter({hasText:'Fixture validation'}).waitFor();
    assert.equal(writes[0].body.units[0].description,'New notes while upload is pending');
    assert.equal(writes[0].body.units[0].technical_plan_url,'/uploads/fixture-blueprint.png');
  }finally{await page.close();}
});
