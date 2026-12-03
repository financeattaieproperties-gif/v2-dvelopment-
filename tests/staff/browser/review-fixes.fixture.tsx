import React from 'react';
import {createRoot} from 'react-dom/client';
import {EntryForm,TaskDetail} from '../../../apps/staff/src/components/StaffLeadModals';
import {client} from '../../../apps/staff/src/staffConfig';
const w=window as any;
w.calls=[]; w.progressFails=true; w.statusFails=true; w.attachmentFails=false;
const state={progressPercent:35,attachments:[],version:2};
Object.assign(client,{
 taskEnhancement:async()=>({...state}),
 taskProgress:async(id:number,percent:number,version:number)=>{w.calls.push({kind:'progress',id,percent,version});if(w.progressFails)throw new Error('Fixture progress rejected');Object.assign(state,{progressPercent:percent,version:version+1});return {...state};},
 taskStatus:async()=>{throw new Error('Fixture completion rejected');},
 taskAttachment:async(id:number,body:any)=>{w.calls.push({kind:'attachment',id,body});await new Promise(resolve=>setTimeout(resolve,50));if(w.attachmentFails)throw new Error('Fixture upload rejected');return {...state,attachments:[{id:'fixture-file',taskId:id,fileName:body.fileName,url:'/staff-api/v1/files/'+'a'.repeat(32),direction:body.direction,uploadedByName:'Fictional engineer',uploadedByRole:'architect',uploadedAt:'2026-12-02T10:00:00Z'}]};},
 entry:async(id:number,body:any)=>{w.calls.push({kind:'entry',id,body});return {id,version:2};},
});
const engineer={id:3,name:'Fictional engineer',role:'architect',branchId:1};
const cc={id:8,name:'Fictional call center',role:'callcenter',branchId:1};
const sales={id:7,name:'Fictional sales',role:'sales',branchId:1};
const task={id:123,title:'Fictional task',instructions:'Fictional instructions',priority:'normal',assigneeId:3,assignedById:1,assignedBy:'Fictional CEO',deadlineAt:'2099-01-01T10:00:00Z',status:'in_progress',version:2,enhancement:state};
const draft={id:91,serial:'FIXTURE',phone:'+93700000001',projectId:10,property:{kind:'unit',id:12},apartmentId:12,customerName:'',requirements:'',status:'draft',callAt:'2026-12-02T10:00:00Z',version:1,originAgentId:8,customerId:null,source:'manual'};
const done=async()=>{w.calls.push({kind:'done'});};
const mode=new URLSearchParams(location.search).get('mode');
createRoot(document.getElementById('root')!).render(mode==='entry'?<EntryForm t={s=>s} item={draft as any} users={[sales] as any} projects={[{id:10,code:'FX',name:'Fictional project'}] as any} self={cc as any} done={done}/>:<TaskDetail t={s=>s} task={task as any} self={engineer as any} done={done} format={s=>s}/>);
