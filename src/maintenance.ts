import type {Building,Room} from './building';
import {floorName} from './building';
import {roomType} from './catalog';
import {roomKey,setting,simulate,type Management,type RoomStatus} from './management';
import {canRepair,isMotorizedTransport,REPAIR_WARNING} from './resources';
import {housingCapacity} from './room-profile';

export type MaintenanceCategory='transport'|'utility'|'facility';
type Snapshot=ReturnType<typeof simulate>;
type Service='power'|'water';
export type MaintenanceIssue={
 id:string;title:string;category:MaintenanceCategory;room?:Room;affected:Room[];
 kind:'repair'|'shortage'|'access'|'operator'|'healthy';service?:Service;level?:number;
 condition?:number;running:boolean;urgent:boolean;
};

export function maintenanceCategory(room:Room):MaintenanceCategory{
 const kind=roomType(room.type)?.kind;
 if(isMotorizedTransport(room.type)||kind==='stairs')return 'transport';
 return kind==='utility'?'utility':'facility';
}

const utilities={power:'Pasokan listrik kurang',water:'Pasokan air kurang'};

export function maintenanceIssues(b:Building,m:Management,current:Snapshot,activity:Record<string,number>,now:number){
 const state=m.resources;
 const issues:MaintenanceIssue[]=[];
 const affectedKeys=new Set<string>(),repairKeys=new Set<string>();
 const observations=b.rooms.flatMap(room=>{
  const key=roomKey(room),status=current.rooms.get(key);
  return status&&!setting(m,room).off?[{room,key,status}]:[];
 });
 const roomsWithIssues=observations.filter(({status})=>!status.active);
 for(const {room,key,status} of observations){
  const condition=status.condition;
  if(!canRepair(room)||condition===undefined||condition>REPAIR_WARNING&&!status.repairing)continue;
  issues.push({id:key,title:roomType(room.type)!.name,category:maintenanceCategory(room),room,affected:[],
   kind:'repair',condition,running:!!status.repairing,urgent:condition===0||!!status.repairing});
  repairKeys.add(key);
 }
 // Check which inactive rooms would recover if the degraded equipment were restored.
 // This follows the actual supply allocation and alternate routes used by the simulation.
 const dependents=roomsWithIssues.filter(({key,status})=>!repairKeys.has(key)&&
  (status.shortages?.length||/akses/i.test(status.reason)));
 if(state&&dependents.length)for(const issue of issues){
  if(!issue.urgent&&issue.category!=='utility')continue;
  const repairs={...state.repairs};
  delete repairs[issue.id];
  const restored=simulate(b,{...m,resources:{...state,repairs,condition:{...state.condition,[issue.id]:100}}},activity,now);
  for(const {room,key,status} of dependents){
   if(!clearsIssue(status,restored.rooms.get(key)))continue;
   issue.affected.push(room);affectedKeys.add(key);
  }
  if(issue.affected.length)issue.urgent=true;
 }

 const groups=new Map<string,MaintenanceIssue>();
 for(const {room,key,status} of roomsWithIssues){
  if(repairKeys.has(key)||affectedKeys.has(key))continue;
  const service=status.shortages?.find(k=>k==='power'||k==='water');
  if(service){
   const id='supply:'+service;
   const item=groups.get(id)??{id,title:utilities[service],category:'utility',kind:'shortage',
    service,affected:[],running:false,urgent:true};
   item.affected.push(room);groups.set(id,item);
   continue;
  }
  if(status.reason==='Butuh operator'){
   issues.push({id:key,title:roomType(room.type)!.name,category:'utility',room,affected:[],
    kind:'operator',service:room.type==='power'?'power':'water',running:false,urgent:true});
   continue;
  }
  if(!/akses/i.test(status.reason))continue;
  const id='access:'+room.f;
  const item=groups.get(id)??{id,title:'Akses terputus · '+floorName(room.f),category:'transport',kind:'access',
   level:room.f,affected:[],running:false,urgent:true};
  item.affected.push(room);groups.set(id,item);
 }
 issues.push(...groups.values());
 const impact=(issue:MaintenanceIssue)=>issue.affected.reduce((value,r)=>{
  const t=roomType(r.type)!;
  return value+(t.kind==='housing'?housingCapacity(t,setting(m,r).level):t.kind==='business'?t.width:1);
 },0);
 return issues.sort((a,c)=>Number(c.urgent)-Number(a.urgent)||impact(c)-impact(a)||Number(c.running)-Number(a.running)||
  (a.condition??100)-(c.condition??100)||a.id.localeCompare(c.id));
}

function clearsIssue(before:RoomStatus,after:RoomStatus|undefined){
 if(!after)return false;
 if(after.active)return true;
 return !!before.shortages?.length&&!!after.shortages?.length&&
  before.shortages.some(kind=>!after.shortages?.includes(kind));
}

export function maintenanceMatches(issue:MaintenanceIssue,category:MaintenanceCategory){
 return issue.category===category||issue.affected.some(room=>maintenanceCategory(room)===category);
}
