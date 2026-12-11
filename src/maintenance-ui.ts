import {floorName,type Building,type Room} from './building';
import {gameIcon,iconControl,type GameIcon} from './building-ui';
import {roomType} from './catalog';
import {ownCurrency,setMoneyText} from './currency-ui';
import {roomKey,setting,type Management,type simulate} from './management';
import {maintenanceCategory,maintenanceIssues,maintenanceMatches,type MaintenanceIssue,type MaintenanceCategory} from './maintenance';
import {automaticRepairQueue,autoRepairOn,canRepair,crewCapacity,maintenanceAccess,repairOf,repairQuote,repairReachable,techniciansBusy} from './resources';
import {repairProgress,staffButton} from './staff-rooms-ui';
import type {HousingPolicy} from './housing-policy';
import './maintenance-ui.css';

type Filter='all'|MaintenanceCategory;
type Controls={
 building:Building;management:Management;snapshot:ReturnType<typeof simulate>;balance:number;
 activity:Record<string,number>;editable?:boolean;
 maintenance?:HousingPolicy['maintenance'];openPolicy?:()=>void;
 workshop?:Room;openWorkshop:(room?:Room)=>void;openOffice:()=>void;
 openRepair:(room:Room)=>void;
 locate:(room:Room)=>void;
 openUtility:(key:'power'|'water',room?:Room)=>void;
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
};
const filters=[
 ['all','Semua','overview'],['transport','Transportasi','transport'],
 ['utility','Utilitas','power'],['facility','Fasilitas','build'],
] as const satisfies readonly [Filter,string,GameIcon][];

let filter:Filter='all';
let target:string|undefined;
let building:Building|undefined;
const number=(n:number)=>n.toLocaleString('id-ID');

export function focusMaintenance(b:Building,room?:Room){
 building=b;
 target=room&&roomKey(room);
 filter='all';
}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,className?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(className)element.className=className;
 return element;
}
function button(icon:GameIcon,label:string,activate:()=>void,primary=false){
 const control=node('button',undefined,primary?'maintenance-primary':'maintenance-button');
 control.type='button';
 control.append(gameIcon(icon),node('span',label));
 control.onclick=activate;
 return control;
}
function stat(icon:GameIcon,value:string,label:string){
 const group=node('div',undefined,'maintenance-stat');
 const text=node('span');
 text.append(node('strong',value),node('small',label));
 group.append(gameIcon(icon),text);
 return group;
}

function card(issue:MaintenanceIssue,c:Controls,queue:readonly Room[],free:number,access:ReadonlySet<string>,now:number){
 const {room,affected}=issue,state=c.management.resources;
 const icon:GameIcon=issue.category==='transport'?'transport':issue.service??(room?.type==='water'?'water':room?.type==='power'?'power':'technician');
 const label=issue.running?'Diperbaiki':issue.kind==='healthy'?'Normal':issue.kind==='operator'?'Butuh operator':
  issue.condition===0?'Rusak':issue.kind==='repair'?'Aus':issue.kind==='shortage'?'Pasokan kurang':'Akses terputus';
 const article=node('article',undefined,'maintenance-card');
 article.dataset.maintenanceId=issue.id;
 article.dataset.tone=issue.running?'running':issue.urgent?'urgent':issue.kind==='healthy'?'healthy':'warning';
 if(target&&(issue.id===target||affected.some(r=>roomKey(r)===target)))article.dataset.target='true';
 const head=node('header',undefined,'maintenance-head');
 const title=node('div',undefined,'maintenance-unit');
 title.append(node('h4',issue.title));
 if(room)title.append(node('small',`${floorName(room.f)} · Blok ${room.x+1}`));
 const badge=node('span',label,'maintenance-status');
 const job=room&&state&&repairOf(state,room);
 const queueIndex=room?queue.indexOf(room):-1;
 if(job){
  badge.dataset.repairEnds=String(job.ends);
  badge.textContent=`Diperbaiki · ${Math.max(0,Math.ceil((job.ends-now)/1000))} dtk`;
 }
 head.append(gameIcon(icon),title,badge);
 article.append(head);
 if(job?.started!==undefined){
  const progress=repairProgress(job.started,job.ends);
  progress.className='maintenance-repair-progress';
  article.append(progress);
 }
 if(queueIndex>=0){
  const waiting=node('small',`Antrean teknisi #${queueIndex+1}`,'maintenance-note panel-icon-text');
  waiting.prepend(gameIcon('repairQueue'));
  article.append(waiting);
 }

 if(issue.condition!==undefined){
  const condition=node('div',undefined,'maintenance-condition');
  const meter=node('progress');
  meter.max=100;meter.value=issue.condition;meter.setAttribute('aria-label',`Kondisi ${issue.title}`);
  condition.append(meter,node('span',`${issue.condition}%`));
  article.append(condition);
 }
 if(affected.length){
  const details=node('details',undefined,'maintenance-impact');
  details.dataset.disclosure='maintenance:'+issue.id;
  const floors=[...new Set(affected.map(r=>r.f))];
  const summary=node('summary');
  summary.append(gameIcon('access'),node('span',`${number(affected.length)} unit · ${number(floors.length)} lantai terdampak`));
  const list=node('ul');
  for(const r of affected){
   const link=button('access',`${roomType(r.type)!.name} · ${floorName(r.f)} / Blok ${r.x+1}`,()=>c.locate(r));
   link.dataset.focusKey='maintenance:affected:'+roomKey(r);
   const item=node('li');
   item.append(link);list.append(item);
  }
  details.append(summary,list);article.append(details);
 }

 const controls=node('div',undefined,'maintenance-actions');
 if(job?.posts?.length){
  const post=c.building.rooms.find(candidate=>roomKey(candidate)===job.posts![0]);
  if(post)controls.append(staffButton('technician',`Dari ${roomType(post.type)!.name}`,()=>c.openWorkshop(post)));
 }
 if(c.workshop&&queueIndex>0&&room&&c.editable!==false&&c.snapshot.rooms.get(roomKey(c.workshop))?.active){
  const priority=staffButton('repairQueue','Dahulukan',async()=>{
   priority.disabled=true;
   try{await c.dispatch({action:'repairPriority',key:roomKey(room)});}
   finally{priority.disabled=false;}
  });
  controls.append(priority);
 }
 const quote=room&&repairQuote(c.building,c.management,c.snapshot,room);
 if(room&&quote){
  const reason=!repairReachable(c.building,c.management,room,access)?'Akses teknisi terputus':
   free<quote.technicians?'Teknisi belum cukup':c.balance<quote.cost?'Saldo kurang':'';
  const repair=button('technician',`Perbaiki · ${ownCurrency().code} ${number(quote.cost)}`,()=>c.openRepair(room),true);
  repair.setAttribute('aria-label',`${repair.textContent} · ${issue.title}`);
  repair.dataset.focusKey='maintenance:repair:'+issue.id;
  repair.disabled=c.editable===false||!!reason;
  if(reason)article.append(node('small',reason,'maintenance-note'));
  controls.append(repair);
 }
 if(room&&state&&canRepair(room)&&c.maintenance&&c.maintenance.mode!=='perUnit'&&c.openPolicy){
  controls.append(button('policy',c.maintenance.mode==='auto'?'Otomatis gedung':'Manual gedung',c.openPolicy));
 }else if(room&&state&&canRepair(room)){
  const enabled=autoRepairOn(state,room);
  const auto=button('repairQueue','Otomatis',()=>{
   auto.disabled=true;
   void c.dispatch({action:'setAutoRepair',key:roomKey(room),enabled:!enabled}).finally(()=>{auto.disabled=c.editable===false;});
  });
  auto.setAttribute('aria-label',`Perbaikan otomatis · ${issue.title}`);
  auto.setAttribute('aria-pressed',String(enabled));
  auto.dataset.focusKey='maintenance:auto:'+issue.id;
  auto.disabled=c.editable===false;
  controls.append(auto);
 }
 if(issue.service&&(issue.kind==='operator'||issue.kind==='shortage')){
  const service=issue.service;
  const action=button(service,issue.kind==='operator'?'Kelola operator':service==='power'?'Buka listrik':'Buka perairan',
   ()=>c.openUtility(service,room),true);
  action.dataset.focusKey='maintenance:utility:'+issue.id;
  controls.append(action);
  controls.append(staffButton('operator','Kantor Operasional',c.openOffice));
 }else if(room||affected.length){
  const location=room??affected[0];
  const action=issue.kind==='access'?button('access','Tinjau akses',()=>c.locate(location)):
   iconControl(button('locate','',()=>c.locate(location)),'locate',`Sorot ${roomType(location.type)?.name??'unit'} di gedung`);
  action.dataset.focusKey='maintenance:locate:'+issue.id;
  controls.append(action);
 }
 article.append(controls);
 return article;
}

export function renderMaintenance(root:HTMLElement,c:Controls){
 if(building!==c.building&&!c.building.rooms.some(r=>roomKey(r)===target))target=undefined;
 building=c.building;
 const panel=node('section',undefined,'maintenance-panel');
 const now=Date.now(),state=c.management.resources;
 const issues=maintenanceIssues(c.building,c.management,c.snapshot,c.activity,now);
 const queue=automaticRepairQueue(c.building,c.management,c.snapshot,c.maintenance);
 const free=Math.max(0,crewCapacity(c.building,c.management,r=>c.snapshot.rooms.get(roomKey(r))?.active===true).technician-
  (state?techniciansBusy(state):0));
 const summary=node('div',undefined,'maintenance-stats');
 summary.append(stat('technician',number(free),'Teknisi siap'),stat('remainingTime',number(issues.filter(item=>item.running).length),'Dikerjakan'),
  stat('access',number(issues.filter(item=>item.urgent&&!item.running).length),'Perlu tindakan'));
 const tabs=node('nav',undefined,'maintenance-filters');
 tabs.setAttribute('aria-label','Filter perbaikan');
 const list=node('div',undefined,'maintenance-list');
 const access=maintenanceAccess(c.building,c.management);
 const render=()=>{
  for(const item of tabs.querySelectorAll('button'))item.setAttribute('aria-pressed',String(filter===item.dataset.filter));
  const visible=issues.filter(issue=>filter==='all'||maintenanceMatches(issue,filter));
  const selected=target&&c.building.rooms.find(room=>roomKey(room)===target);
  list.replaceChildren();
  if(selected&&!visible.some(issue=>issue.id===target||issue.affected.includes(selected))){
   if(filter==='all'||maintenanceCategory(selected)===filter)list.append(card({
    id:roomKey(selected),title:roomType(selected.type)!.name,category:maintenanceCategory(selected),room:selected,affected:[],
    kind:'healthy',condition:c.snapshot.rooms.get(roomKey(selected))?.condition,running:false,urgent:false,
   },c,queue,free,access,now));
  }
  for(const issue of visible)list.append(card(issue,c,queue,free,access,now));
  if(!list.childElementCount){
   const empty=node('div',undefined,'maintenance-empty');
   empty.append(gameIcon('technician'),node('p',filter==='all'?'Belum ada perbaikan':'Tidak ada masalah di kategori ini'));
   list.append(empty);
  }
 };
 for(const [key,label,icon] of filters){
  const item=button(icon,label,()=>{filter=key;target=undefined;render();});
  item.dataset.filter=key;
  item.dataset.focusKey='maintenance:filter:'+key;
  tabs.append(item);
 }
 panel.append(summary);
 if(c.workshop||c.editable!==false){
  panel.append(staffButton('technician',c.workshop?'Lihat Bengkel Teknisi':'Bangun Bengkel Teknisi',()=>c.openWorkshop(c.workshop)));
 }
 if(c.openPolicy){
  const policy=button('policy','Aturan perawatan',c.openPolicy);
  policy.dataset.focusKey='maintenance:policy';
  panel.append(policy);
 }
 panel.append(tabs,list);
 root.append(panel);
 render();
 if(target)requestAnimationFrame(()=>{
  if(root.isConnected)root.querySelector('[data-target=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 });
}
