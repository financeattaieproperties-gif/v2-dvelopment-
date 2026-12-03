import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MarketingWorkspace} from '../../../apps/staff/src/components/MarketingWorkspace';
import {ProjectInventoryWizard} from '../../../apps/staff/src/components/ProjectInventoryWizard';
import type {Branch, InventoryProject, Role, StaffUser} from '../../../packages/staff-contracts/types';
import fa from '../../../apps/staff/src/i18n/fa.json';
const query = new URLSearchParams(location.search);
const language = query.get('lang') === 'fa' ? 'fa' : 'en';
document.documentElement.lang = language;
document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
const t = (value: string) => language === 'fa' ? (fa as Record<string, string>)[value] || value : value;
const calls: Array<{kind: string; payload?: unknown; key?: string}> = [];
Object.assign(window, {calls});
const staff: StaffUser[] = [{id:4,name:'Fictional Sales Agent',role:'sales',branchId:1},{id:5,name:'Fictional Sales Leader',role:'sales_leader',branchId:1}];
const seed = {id:77,name:'Fictional Existing Project',code:'FIXTURE-77',location:'Fictional Kabul address',description:'',branchId:1,totalAreaSqm:100,floors:1,corridorCount:1,commercialFloors:[],residentialFloors:[1],coverPhotoUrl:'/fixture-photo.png',assignedTeamLeaderId:null,assignedSalesAgentIds:[],status:'draft',version:1,createdAt:'2026-12-02T00:00:00Z',apartments:[{id:11,projectId:77,unitNumber:'A-101',serialNumber:'FIXTURE-77-A-101',kind:'apartment',corridor:'A',floor:1,rooms:1,areaSqm:100,pricePerSqm:500,totalPrice:50000,currency:'USD',direction:'front',isVip:false,roofAreaSqm:0,status:'available',version:1}]} as InventoryProject;
const typicalSeed={...seed,floors:4,corridorCount:2,totalAreaSqm:900,residentialFloors:[1,2,3,4],apartments:[seed.apartments[0],{...seed.apartments[0],id:12,unitNumber:'B-101',serialNumber:'FIXTURE-77-B-101',corridor:'B'}]} as InventoryProject;
function Fixture() {
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [projects,setProjects]=useState<InventoryProject[]>(query.get('seed')==='1'?[query.has('typical')?typicalSeed:seed]:[]);
 const [attempts,setAttempts]=useState(0);
 const role = (query.get('role') || 'editor') as Role;
 const inactiveBranch={id:99,code:'OLD',name:'Inactive Branch',address:'',phone:'',email:'',active:false,version:1};
 const initialBranches=query.has('branchRaw')?[{...inactiveBranch,active:'0'},{...inactiveBranch,id:'7',code:'MAIN',name:'Main Branch',active:'1'}]:query.has('noActiveBranch')?[inactiveBranch]:[{id:1,code:'FIXTURE',name:query.has('branchRefresh')?'Main Branch':'Fictional Branch',address:'',phone:'',email:'',active:true,version:1}];
 const [projectBranches,setProjectBranches]=useState<Branch[]>(initialBranches as unknown as Branch[]);
 if(query.get('mode')==='project') return <><ProjectInventoryWizard projects={projects} staffUsers={staff} actorRole={(query.get('projectRole')||'ceo') as Role} language={language} branches={projectBranches} onNotice={setNotice} onError={setError} onSaveProject={async payload=>{
   calls.push({kind:'project',payload:structuredClone(payload)});
   if(!projectBranches.some(branch=>Number(branch.id)===Number(payload.branchId)&&Number(branch.active)===1))throw new Error('Select an active branch.');
   await new Promise(resolve=>setTimeout(resolve,30));
   const saved={...payload,id:payload.id||101,version:(payload.version||0)+1,createdAt:'2026-12-02T00:00:00Z'} as InventoryProject;
   setProjects(current=>[...current.filter(project=>project.id!==saved.id),saved]);
 }} onDeleteProject={async(project,confirmationCode,key)=>{
   calls.push({kind:'delete',payload:{id:project.id,version:project.version,confirmationCode},key});
   if(query.has('pauseDelete'))await new Promise<void>(resolve=>Object.assign(window,{resumeDelete:resolve}));
   await new Promise(resolve=>setTimeout(resolve,60));
   if(query.has('deleteBlocked')&&!(window as unknown as {allowDelete?:boolean}).allowDelete)throw new Error('Project cannot be deleted because it has linked business records.');
   setProjects(current=>current.filter(item=>item.id!==project.id));
 }}/>{query.has('branchRefresh')&&<button type="button" onClick={()=>setProjectBranches([{id:7,code:'MAIN',name:'Main Branch',address:'',phone:'',email:'',active:true,version:1}])}>Refresh active branches</button>}<p role="status">{notice}</p>{error&&<p role="alert">{error}</p>}</>;
 return <><MarketingWorkspace entries={[]} submissions={[]} staffUsers={[]} actorRole={role} t={t} onNotice={setNotice} onError={setError} onCreateEntry={async payload=>{calls.push({kind:'production',payload});}} onAdvanceEntry={async()=>{}} onUpload={async(_data,_file,purpose)=>{
   calls.push({kind:'upload',payload:{purpose}}); await new Promise(resolve=>setTimeout(resolve,15));
   return {url:'/staff-api/v1/files/'+String(calls.length).padStart(32,'a')};
 }} onDirectSubmit={async(payload,key)=>{
   calls.push({kind:'direct',payload:structuredClone(payload),key});
   setAttempts(value=>value+1);
   await new Promise(resolve=>setTimeout(resolve,40));
   if(query.get('fail')==='1' && attempts===0) throw new Error('Fixture queue unavailable');
 }}/><p data-testid="fixture-notice" role="status">{notice}</p>{error&&<p data-testid="fixture-error" role="alert">{error}</p>}</>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
