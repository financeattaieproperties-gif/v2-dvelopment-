import test from 'node:test';
import assert from 'node:assert/strict';
import * as inventory from '../../../packages/staff-contracts/inventory.mjs';
import {componentHarness,elementText} from './component-handler-harness.mjs';
const baseUnit={id:11,projectId:77,unitNumber:'A-101',serialNumber:'P-A-101',kind:'apartment',corridor:'A',floor:1,rooms:2,areaSqm:90,pricePerSqm:500,totalPrice:45000,currency:'USD',direction:'front',isVip:false,roofAreaSqm:0,status:'available',version:1};
const source=[baseUnit,{...baseUnit,id:12,unitNumber:'B-101',corridor:'B',rooms:4}];
const summary=(units,sourceFloor,targets,existing=units)=>{assert.equal(typeof inventory.typicalFloorCopyQuantity,'function','A live quantity calculation is required');return inventory.typicalFloorCopyQuantity(units,sourceFloor,targets,existing);};
test('typical quantities count apartments across corridors, match generated units and preserve originals',()=>{
 const before=structuredClone(source);
 const result=summary(source,1,[2,3]);
 assert.deepEqual(result,{unitsPerFloor:2,targetFloorCount:2,additionalUnits:4,totalUnits:6,error:''});
 assert.equal(result.additionalUnits,inventory.copyTypicalFloor(source,1,[2,3],source).length);
 assert.deepEqual(source,before);
 assert.equal(summary(source,1,[2]).totalUnits,4);
 assert.equal(summary(source,1,[]).additionalUnits,0);
 assert.equal(summary(source,1,[]).totalUnits,2);
});
test('invalid copy selections do not advertise extra units or modify occupied units',()=>{
 const duplicate=[...source,{...baseUnit,id:20,floor:2,unitNumber:'A-201',status:'sold'}];
 for(const [units,targets] of [[duplicate,[2]],[source,[2,2]],[source,[1]],[source.map(u=>({...u,isVip:true})),[2]],[source.map(u=>({...u,roofAreaSqm:4})),[2]],[source.map(u=>({...u,kind:'duplex'})),[2]]]){
  const before=structuredClone(units);const result=summary(units,1,targets);
  assert.equal(result.additionalUnits,0);assert.equal(result.totalUnits,units.length);assert.ok(result.error);assert.deepEqual(units,before);
 }
});
test('live summary updates selected target quantity without saving or generating stored records',()=>{
 const saved=[];const h=componentHarness({},'apps/staff/src/components/ProjectInventoryWizard.tsx');
 const project={id:77,branchId:1,code:'P',name:'Fictional project',location:'Fictional address',description:'',totalAreaSqm:900,floors:4,corridorCount:2,commercialFloors:[],residentialFloors:[1,2,3,4],coverPhotoUrl:'',assignedTeamLeaderId:null,assignedSalesAgentIds:[],apartments:source,status:'draft',version:1};
 const props={projects:[project],staffUsers:[],branches:[{id:1,active:true,name:'Fictional branch'}],actorRole:'ceo',onSaveProject:async p=>saved.push(p),onNotice(){},onError(){}};
 const render=()=>h.render('ProjectInventoryWizard',props);
 render();h.find(n=>n.type==='button'&&elementText(n).includes('Edit / assign sales team')).props.onClick();render();
 h.find(n=>n.type==='button'&&n.key==='Units').props.onClick();render();
 const live=()=>h.find(n=>n.props?.['data-testid']==='typical-copy-quantity');
 const summaryText=node=>typeof node==='number'?String(node):typeof node==='string'?node:Array.isArray(node)?node.map(summaryText).join(''):summaryText(node?.props?.children||'');
 assert.match(summaryText(live()),/Units per typical floor2/);
 const targets=()=>h.find(n=>n.type==='fieldset'&&elementText(n).startsWith('Target floors'));
 const box=floor=>{const group=targets();const labels=group.props.children[1].props.children;return labels.find(n=>n.props.children[1]===floor).props.children[0];};
 box(2).props.onChange();render();assert.match(summaryText(live()),/Units to add2/);assert.match(summaryText(live()),/Project total after copy4/);
 box(3).props.onChange();render();assert.match(summaryText(live()),/Units to add4/);assert.match(summaryText(live()),/Project total after copy6/);
 assert.equal(saved.length,0);assert.equal(project.apartments.length,2);
 h.find(n=>n.type==='button'&&elementText(n)==='Review copy').props.onClick();render();
 assert.notEqual(h.find(n=>n.type==='button'&&elementText(n)==='Confirm copy').props.disabled,true);
 box(3).props.onChange();render();
 assert.match(summaryText(live()),/Units to add2/);
 assert.throws(()=>h.find(n=>n.type==='button'&&elementText(n)==='Confirm copy'));
});
