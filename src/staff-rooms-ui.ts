import {floorName,type Building,type Room} from './building';
import {gameIcon,type GameIcon} from './building-ui';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,roomType} from './catalog';
import type {HousingPolicy} from './housing-policy';
import {roomKey,setting,type Management,type simulate} from './management';
import {automaticRepairQueue,canRepair,isPlant,repairOf,roomActive} from './resources';
import {operatorAction} from './resources-ui';
import './staff-rooms.css';

export type StaffRoom=typeof OPERATIONS_OFFICE|typeof TECHNICIAN_WORKSHOP;
export const staffRoomTypes=[OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP] as const;
export const staffRoomIcons:Record<StaffRoom,GameIcon>={
 [OPERATIONS_OFFICE]:'operator',[TECHNICIAN_WORKSHOP]:'technician',
};

type Controls={
 building:Building;management:Management;snapshot:ReturnType<typeof simulate>;editable:boolean;
 policy?:HousingPolicy['maintenance'];
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
 openRoom:(room:Room)=>void;
 openIssue:(room:Room)=>void;
 openMaintenance:()=>void;
};

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,className?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(className)element.className=className;
 return element;
}
export function staffButton(icon:GameIcon,label:string,run:()=>void){
 const button=node('button',undefined,'staff-button secondary');
 button.type='button';
 button.append(gameIcon(icon),node('span',label));
 button.onclick=run;
 return button;
}
function roomLabel(room:Room){
 return `${roomType(room.type)!.name} · ${floorName(room.f)} / Blok ${room.x+1}`;
}
function record(room:Room,status:string){
 const item=node('li',undefined,'staff-task');
 const copy=node('div');
 copy.append(node('strong',roomLabel(room)),node('small',status));
 const controls=node('div',undefined,'staff-controls');
 item.append(copy,controls);
 return {item,controls,copy};
}
export function repairTimer(ends:number){
 const time=node('small',`Diperbaiki · ${Math.max(0,Math.ceil((ends-Date.now())/1000))} dtk`);
 time.dataset.repairEnds=String(ends);
 return time;
}
export function repairProgress(started:number,ends:number){
 const meter=node('progress');
 meter.max=1;
 meter.value=Math.max(0,Math.min(1,(Date.now()-started)/Math.max(1,ends-started)));
 meter.setAttribute('aria-label','Progres perbaikan');
 meter.dataset.repairStarted=String(started);
 meter.dataset.repairDeadline=String(ends);
 return meter;
}

export function renderStaffRoom(root:HTMLElement,room:Room,c:Controls){
 const state=c.management.resources;
 if(!state)return;
 const office=room.type===OPERATIONS_OFFICE;
 const key=roomKey(room),level=setting(c.management,room).level,active=roomActive(c.snapshot,room);
 const panel=node('section',undefined,'staff-roster');
 const heading=node('h3');
 heading.append(gameIcon(staffRoomIcons[room.type as StaffRoom]),node('span',office?'Tim operator':'Tim teknisi'));
 panel.append(heading);
 if(!active){
  panel.append(node('p',c.snapshot.rooms.get(key)?.reason??'Pos belum aktif.','manage-note'));
 }else if(office){
  const assigned=[...c.snapshot.rooms.values()].filter(status=>status.operatorPost===key).length;
  panel.append(node('p',`${Math.max(0,level*2-assigned)} siap · ${assigned} ditugaskan`,'manage-note'));
  const priority=node('label',undefined,'staff-priority');
  const select=node('select');
  for(const [value,label] of [['','Urutan biasa'],['power','Genset'],['water','Pompa air']])select.add(new Option(label,value));
  select.value=state.operatorPriority??'';
  select.disabled=!c.editable;
  select.onchange=async()=>{
   const value=select.value||null;
   select.disabled=true;
   try{if(!await c.dispatch({action:'operatorPriority',value}))select.value=state.operatorPriority??'';}
   finally{select.disabled=!c.editable;}
  };
  priority.append(node('span','Dahulukan saat slot operator terbatas'),select);
  panel.append(priority);
  const systems=c.building.rooms.filter(canRepair);
  if(!systems.length)panel.append(node('p','Genset, pompa, lift, dan eskalator akan muncul di sini.','manage-note'));
  const list=node('ul',undefined,'staff-task-list');
  for(const unit of systems){
   const status=c.snapshot.rooms.get(roomKey(unit));
   const post=c.building.rooms.find(candidate=>roomKey(candidate)===status?.operatorPost);
   const info=status?.active&&isPlant(unit)?'Beroperasi':status?.reason??'Belum aktif';
   const {item,controls}=record(unit,post?`${info} · ${roomType(post.type)!.name}`:info);
   if(isPlant(unit)&&c.editable)controls.append(operatorAction(unit,{management:c.management,dispatch:c.dispatch}));
   controls.append(staffButton('access','Lihat unit',()=>c.openRoom(unit)));
   list.append(item);
  }
  if(systems.length)panel.append(list);
 }else{
  const jobs=c.building.rooms.flatMap(unit=>{
   const job=repairOf(state,unit);
   return job?.posts?.includes(key)?[{unit,job}]:[];
  });
  const busy=jobs.reduce((n,{job})=>n+job.posts!.filter(post=>post===key).length,0);
  panel.append(node('p',`${Math.max(0,level-busy)} siap di pos · ${busy} ditugaskan`,'manage-note'));
  const list=node('ul',undefined,'staff-task-list');
  for(const {unit,job} of jobs){
   const {item,copy,controls}=record(unit,'Sedang dikerjakan');
   copy.append(repairTimer(job.ends));
   if(job.started!==undefined)copy.append(repairProgress(job.started,job.ends));
   controls.append(staffButton('technician','Pantau',()=>c.openIssue(unit)));
   list.append(item);
  }
  if(jobs.length)panel.append(list);
  const queue=automaticRepairQueue(c.building,c.management,c.snapshot,c.policy);
  const queued=node('ul',undefined,'staff-task-list');
  panel.append(node('h4','Antrean otomatis'));
  for(const [index,unit] of queue.entries()){
   const id=roomKey(unit),priority=state.repairPriority===id;
   const {item,controls}=record(unit,`Antrean ke-${index+1}${priority?' · Prioritas':''}`);
   controls.append(staffButton('technician','Lihat unit',()=>c.openIssue(unit)));
   if(c.editable&&(index>0||priority)){
    const button=staffButton('clock',priority?'Lepas prioritas':'Dahulukan',async()=>{
     button.disabled=true;
     try{await c.dispatch({action:'repairPriority',key:priority?null:id});}
     finally{button.disabled=false;}
    });
    controls.append(button);
   }
   queued.append(item);
  }
  if(queue.length)panel.append(queued);
  else panel.append(node('p','Belum ada unit dalam antrean otomatis.','manage-note'));
  panel.append(staffButton('technician','Buka Perawatan',c.openMaintenance));
 }
 root.append(panel);
}
