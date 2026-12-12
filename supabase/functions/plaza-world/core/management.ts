import {canLinkWaitingRoom,waitingRoomChoices} from './waiting-rooms.ts';
import {readBuildingHours,type BuildingHoursSchedule} from './building-hours.ts';
import {readMallPolicySchedule,type MallPolicySchedule} from './mall-policy.ts';
import {readHousingPolicy,type HousingPolicySchedule} from './housing-policy.ts';
import {readFacadePackage,type FacadePackage} from './facade-finish.ts';
import {facadeLayoutOnBuilding} from './facade-layout.ts';
import {readExterior,type ExteriorSettings} from './exterior-catalog.ts';
import {readBuildingEffects,type BuildingEffectState} from './building-effect-shop.ts';
import {brandCanOperate,type BrandLicensePeriods} from './brand-licenses.ts';
import {licensedStore} from './specialty-stores.ts';
import {managerMultiplier,type ManagerRoster} from './manager-catalog.ts';
import {facilityTheme} from './facility-category.ts';
import {publicTransport,transportRole,validTransportRole,type TransportRole} from './transport-role.ts';
import {readTutorial,type TutorialProgress} from './tutorial.ts';
import {ELECTRICAL,DEPOT,WASTE_FACILITIES,operatorPosts,conditionOf,canRepair,isPlant,patrolFloorRange,patrolOf,repairOf,maintenanceAccess,pruneResources,resourceKey,type Resources} from './resources.ts';
import {routeFinder} from './tower-routes.ts';
import {BUS_TERMINAL,LARGE_TERMINAL,externalCapacity,externalRate,facility,facilityEffects,facilityUnits,goodsFamily,transitWingRoom,transitWingSlot,utilityScale} from './facilities.ts';
import {transportPenalties} from './transport-comfort.ts';
import {housingComfortBonus,utilityLoad,roomProfile} from './room-profile.ts';
import {accessCells,accessNetwork,key,landings,isFrontTransport,type Building,type Room,type Result} from './building.ts';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,roomType,type RoomType} from './catalog.ts';
import {liftShaft,type Game} from './construction.ts';
import {FLOOR_SERVICES,FLOOR_COMFORT_BONUS,floorCoverage,type FloorService,type FloorServiceKind} from './floor-services.ts';
export const UTILITIES=['power','water','clean','security'] as const;
export type Utility=typeof UTILITIES[number];
export const PRIORITIES=['housing','business','relaxation','utility'] as const;
export type Priority=typeof PRIORITIES[number];
export type Vector=Record<Utility,number>;
export type Setting={level:1|2|3;off:boolean;waitingRoom?:string};
export interface Management {buildingHours?:BuildingHoursSchedule;mallPolicy?:MallPolicySchedule;housingPolicy?:HousingPolicySchedule;agencyOptOut?:boolean;facade?:FacadePackage;exterior?:ExteriorSettings;effects?:BuildingEffectState;brandLicenses?:BrandLicensePeriods;managers?:ManagerRoster;tutorial?:TutorialProgress;resources?:Resources;version:1;settings:Record<string,Setting>;priority:Priority[];activity:number;floorNames:Record<string,string>}
export const BALANCE={capacityPerBlock:{power:40,water:35,clean:30,security:30},capacityMultiplier:[1,1.5,2],tariff:{power:3,water:2,clean:2,security:2},upgradePerBlock:1200,relaxPerBlock:5,radius:[2,4,6],relaxCap:30,synergyThreshold:[.5,.75,1],synergyBonus:[5,10,15],relaxCostPerBlock:8};
export const newManagement=():Management=>({version:1,settings:{},priority:[...PRIORITIES],activity:50,floorNames:{}});
export const roomKey=resourceKey;
export const setting=(m:Management,r:Room):Setting=>m.settings[roomKey(r)]??{level:1,off:false};
export const canUpgrade=(r:Room)=>['housing','business','utility','relaxation'].includes(roomType(r.type)?.kind??'');
export const canToggle=(r:Room)=>roomType(r.type)?.kind!=='entry';
export function source(t:RoomType,central=false):Utility|undefined {
 if(t.id==='power')return 'power';
 if(t.id==='water')return 'water';
 if(t.id==='security')return 'security';
 if(t.id==='clean'||(!central&&WASTE_FACILITIES.includes(t.id)))return 'clean';
}
export const theme=facilityTheme;
export function floorThemes(b:Building){const counts=new Map<number,Map<string,number>>();for(const r of b.rooms){const t=roomType(r.type)!;const name=theme(t);if(!name)continue;const c=counts.get(r.f)??new Map<string,number>();c.set(name,(c.get(name)??0)+t.width);counts.set(r.f,c);}const out=new Map<number,{theme:string;share:number;bonus:number}>();for(const [f,c] of counts){const ranked=[...c].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));const total=ranked.reduce((s,p)=>s+p[1],0);const share=ranked[0][1]/total;const tie=ranked.length>1&&ranked[0][1]===ranked[1][1];const bonus=tie?0:share>=1?15:share>=.75?10:share>=.5?5:0;out.set(f,{theme:bonus?ranked[0][0]:'Campuran',share,bonus});}return out;}
export function upgradeCost(m:Management,r:Room){return setting(m,r).level*roomType(r.type)!.width*BALANCE.upgradePerBlock;}
export const terminalExpansion=(m:Management,r:Room)=>r.type===BUS_TERMINAL&&setting(m,r).level===3;
export const hasUpgrade=(m:Management,r:Room)=>canUpgrade(r)&&r.type!==LARGE_TERMINAL&&(setting(m,r).level<3||terminalExpansion(m,r));
export function upgrade(g:Game,m:Management,r:Room):Result{
 const s=setting(m,r);
 if(!g.building.rooms.includes(r)||!hasUpgrade(m,r))return {ok:false,reason:'Ruangan tidak dapat ditingkatkan.'};
 const cost=upgradeCost(m,r);
 if(g.local<cost)return {ok:false,reason:'Saldo tidak cukup.'};
 if(terminalExpansion(m,r)){
  delete m.settings[roomKey(r)];
  r.type=LARGE_TERMINAL;
  m.settings[roomKey(r)]={...s,level:3};
 }else m.settings[roomKey(r)]={...s,level:(s.level+1) as Setting['level']};
 g.local-=cost;
 return {ok:true};
}
export function toggle(m:Management,r:Room){if(canToggle(r)){const s=setting(m,r);m.settings[roomKey(r)]={...s,off:!s.off};}}
export function setWaitingRoom(b:Building,m:Management,service:Room,value:unknown):Result{
 if(!canLinkWaitingRoom(service.type))return {ok:false,reason:'Pilih unit layanan yang menerima antrean.'};
 if(value!==null&&(typeof value!=='string'||!waitingRoomChoices(b,service).some(r=>roomKey(r)===value)))
  return {ok:false,reason:'Pilih ruang tunggu yang terjangkau di lantai yang sama.'};
 const next={...setting(m,service)};
 if(value===null)delete next.waitingRoom;
 else next.waitingRoom=value as string;
 m.settings[roomKey(service)]=next;
 return {ok:true};
}
export function prune(m:Management,b:Building){const valid=new Set(b.rooms.map(roomKey));for(const [id,setting] of Object.entries(m.settings)){if(!valid.has(id))delete m.settings[id];else if(setting.waitingRoom&&!valid.has(setting.waitingRoom))delete setting.waitingRoom;}if(m.resources)pruneResources(m.resources,b);if(m.mallPolicy)for(const policy of [m.mallPolicy.current,m.mallPolicy.pending?.policy])if(policy)for(const key of Object.keys(policy.units))if(!valid.has(key))delete policy.units[key];
 if(m.facade?.layout){
  const layout=facadeLayoutOnBuilding(b,m.facade.layout);
  if(layout.length)m.facade.layout=layout;
  else delete m.facade.layout;
 }
}
const vec=():Vector=>({power:0,water:0,clean:0,security:0});
const reachable=(r:Room,a:Set<string>)=>transitWingRoom(r)?a.size>0:isFrontTransport(r.type)?landings(r).some(c=>a.has(key(c.x,c.f))):a.has(key(r.x,r.f));
export function externalVisits(b:Building,s:{rooms:Map<string,{active:boolean;level:number}>},serviceCapacity:number){
 const byStop=new Map<number,number>();
 for(const r of b.rooms){
  const status=s.rooms.get(roomKey(r));
  const slot=transitWingSlot(r.type);
  if(slot!==undefined&&status?.active){
   const limit=externalCapacity(r.type,status.level);
   const visitors=Math.min(limit,Math.ceil(serviceCapacity*externalRate(r.type,status.level)/100));
   byStop.set(slot,Math.max(byStop.get(slot)??0,visitors));
  }
 }
 return [...byStop.values()].reduce((total,n)=>total+n,0);
}
export interface RoomStatus {shortages?:Utility[];condition?:number;repairing?:boolean;operatorPost?:string;patrolFloors?:number[];patrolDepot?:string;provider?:Utility;generatorBoost?:number;transportPenalty?:number;serviceBonus?:Record<FloorServiceKind,number>;active:boolean;reason:string;need:Vector;used:Vector;comfort:number;relax:number;synergy:number;level:number;capacityFactor:number;qualityFactor:number;priceFactor:number;operatingFactor:number}
export function providerCapacity(t:RoomType,k:Utility,level:number){return Math.round(t.width*BALANCE.capacityPerBlock[k]*BALANCE.capacityMultiplier[level-1]*utilityScale(t.id));}
export const electricalGeneratorBoost=(level:number)=>15+2*(level-1);
export function providerOutput(t:RoomType,k:Utility,level:number,condition:number,generatorBoost=0){
 const boost=t.id==='power'?generatorBoost:0;
 return Math.ceil(providerCapacity(t,k,level)*condition*(100+boost)/10000);
}
export function roomUtilityDemand(t:RoomType,central:boolean,activity:number,level:number):Vector{
 const need=vec();
 if(t.id===OPERATIONS_OFFICE||t.id===TECHNICIAN_WORKSHOP||t.id===ELECTRICAL)return need;
 if(central&&t.id==='water')need.power=t.width*2;
 else if(t.kind==='lift'||t.kind==='escalator')need.power=t.width*(t.kind==='lift'?3:2);
 else if(!source(t,central)&&PRIORITIES.includes(t.kind as Priority)&&(!central||!WASTE_FACILITIES.includes(t.id))){
  return utilityLoad(t,activity,1+(level-1)*.25,level);
 }
 return need;
}
export function displayRoomDemand(t:RoomType,central:boolean,status:RoomStatus,activity:number){
 const fallback=roomUtilityDemand(t,central,activity,status.level);
 return Object.fromEntries(UTILITIES.map(k=>[k,status.need[k]||fallback[k]])) as Vector;
}
export function simulate(b:Building,m:Management,activity?:Record<string,number>,at=Date.now()){const potential=maintenanceAccess(b,m);const capacity=vec(),requested=vec(),used=vec(),rooms=new Map<string,RoomStatus>();const ordered=b.rooms.slice().sort((a,c)=>a.f-c.f||a.x-c.x);const floors=floorThemes(b);
 const resources=m.resources;
 const physicallyOpen=(r:Room)=>!setting(m,r).off&&reachable(r,potential);
 const operators=resources?operatorPosts(b,m,physicallyOpen):new Map<string,Room>();
 const providerStatus=new Map<string,{active:boolean;reason:string;draw?:number}>();
 const serviceByFloor={clean:new Map<number,number>(),security:new Map<number,number>()};
 const automaticPatrols:{service:FloorServiceKind;floors:number[];output:number}[]=[];
 const addService=(k:FloorServiceKind,f:number,units:number)=>{
  const supply=serviceByFloor[k];
  supply.set(f,(supply.get(f)??0)+units);
 };
 const splitPatrol=(k:FloorServiceKind,floors:readonly number[],units:number)=>{
  floors.forEach((f,i)=>addService(k,f,Math.floor(units/floors.length)+Number(i<units%floors.length)));
 };
 let generatorBoost=0;
 for(const r of ordered)if(r.type===OPERATIONS_OFFICE||r.type===TECHNICIAN_WORKSHOP||r.type===ELECTRICAL){
  const active=physicallyOpen(r);
  const electrical=r.type===ELECTRICAL;
  if(active&&electrical)generatorBoost=Math.max(generatorBoost,electricalGeneratorBoost(setting(m,r).level));
  const role=electrical?'Penguat daya genset':'Pos petugas aktif';
  providerStatus.set(roomKey(r),{active,reason:setting(m,r).off?'Dinonaktifkan':active?role:'Tidak ada akses pemeliharaan'});
 }
 // Power generation is resolved before pumps and powered transportation.
 const infrastructure=resources?ordered.filter(r=>['power','water','clean','security',...WASTE_FACILITIES].includes(r.type)).sort((a,c)=>Number(c.type==='power')-Number(a.type==='power')):[];
 for(const r of infrastructure){
  const id=roomKey(r), t=roomType(r.type)!;
  const k=source(t,true);
  if(repairOf(resources!,r)){providerStatus.set(id,{active:false,reason:'Sedang diperbaiki'});continue;}
  if(!physicallyOpen(r)){providerStatus.set(id,{active:false,reason:setting(m,r).off?'Dinonaktifkan':'Tidak ada akses pemeliharaan'});continue;}
  const condition=conditionOf(resources!,r);
  if(!condition){providerStatus.set(id,{active:false,reason:'Peralatan rusak'});continue;}
  if(isPlant(r)&&!operators.has(id)){providerStatus.set(id,{active:false,reason:'Butuh operator'});continue;}
  const draw=k==='water'?roomUtilityDemand(t,true,0,setting(m,r).level).power:0;
  if(draw){
   requested.power+=draw;
   if(capacity.power-used.power<draw){providerStatus.set(id,{active:false,reason:'Butuh listrik untuk pompa',draw});continue;}
   used.power+=draw;
  }
  if(!k){providerStatus.set(id,{active:true,reason:r.type===DEPOT?'Penampungan sampah':'Pengolahan sampah'});continue;}
  const patrol=k==='clean'||k==='security';
  if(!patrol)capacity[k]+=providerOutput(t,k,setting(m,r).level,condition,generatorBoost);
  providerStatus.set(id,{active:true,reason:patrol?'Pos petugas aktif':'Penyedia utilitas',draw});
 }
 for(const r of ordered){
  const t=roomType(r.type)!,s=setting(m,r),k=source(t,!!resources);
  if(!resources&&(k==='power'||k==='water')&&physicallyOpen(r))capacity[k]+=providerOutput(t,k,s.level,100,generatorBoost);
  const upgradeSteps=t.kind==='housing'?0:s.level-1;
  rooms.set(roomKey(r),{
   condition:resources&&canRepair(r)?conditionOf(resources,r):undefined,repairing:resources&&!!repairOf(resources,r),
   provider:k,generatorBoost:r.type==='power'?generatorBoost:undefined,active:false,reason:s.off?'Dinonaktifkan':'Belum mendapat akses',
   need:vec(),used:vec(),comfort:100,relax:0,synergy:0,level:s.level,capacityFactor:1+upgradeSteps*.25,
   qualityFactor:1+upgradeSteps*.1,priceFactor:1+upgradeSteps*.15,operatingFactor:1+upgradeSteps*.2,
  });
 }
 // Infrastructure power is reserved before category allocations; providers use physical maintenance access to avoid circular dependencies.
 const transport=ordered.filter(r=>{
  const st=rooms.get(roomKey(r))!;
  return !setting(m,r).off&&reachable(r,potential)&&!st.repairing&&st.condition!==0&&['lift','escalator'].includes(roomType(r.type)!.kind);
 });
 for(const r of transport){const t=roomType(r.type)!;const st=rooms.get(roomKey(r))!;st.need.power=roomUtilityDemand(t,!!resources,0,st.level).power;requested.power+=st.need.power;st.reason='Listrik atau akses transportasi tidak cukup';}
 const powered=new Set<string>();const poweredLifts=new Set<string>();const network=accessNetwork(b,r=>!setting(m,r).off&&!['lift','escalator'].includes(roomType(r.type)!.kind));const access=network.access;
 // Expand only from reachable landings; a disconnected upper segment cannot consume the entire supply first.
 for(let pass=0;pass<transport.length;pass++){let changed=false;for(const r of transport){const t=roomType(r.type)!;const st=rooms.get(roomKey(r))!;if(powered.has(roomKey(r))||st.need.power>capacity.power-used.power)continue;const atLanding=reachable(r,access)||(t.kind==='lift'&&[r.f-1,r.f+1].some(f=>access.has(key(r.x,f))&&poweredLifts.has(key(r.x,f))));if(!atLanding)continue;powered.add(roomKey(r));st.used.power=st.need.power;used.power+=st.need.power;if(t.kind==='lift')poweredLifts.add(key(r.x,r.f));network.activate(r);changed=true;}if(!changed)break;}
 for(const r of ordered){
  const t=roomType(r.type)!, st=rooms.get(roomKey(r))!, provider=providerStatus.get(roomKey(r));
  const operator=operators.get(roomKey(r));
  if(operator)st.operatorPost=roomKey(operator);
  if(setting(m,r).off&&!st.repairing)continue;
  if(provider){
   st.active=provider.active;
   st.reason=provider.reason;
   st.need.power=provider.draw??0;
   if(provider.reason==='Butuh listrik untuk pompa')st.shortages=['power'];
   if(st.active)st.used.power=st.need.power;
  }else if(st.provider){
   st.active=reachable(r,potential);
   st.reason=st.active?'Penyedia utilitas':'Tidak ada akses pemeliharaan';
  }else if(st.repairing||st.condition===0){
   st.reason=st.repairing?'Sedang diperbaiki':'Peralatan rusak';
  }else if(['entry','stairs','lift','escalator'].includes(t.kind)){
   st.active=reachable(r,access)&&(!['lift','escalator'].includes(t.kind)||powered.has(roomKey(r)));
   if(!st.active&&st.need.power>0&&(reachable(r,access)||t.kind==='lift'&&[r.f-1,r.f+1].some(f=>access.has(key(r.x,f))&&poweredLifts.has(key(r.x,f))))&&st.need.power>capacity.power-used.power)st.shortages=['power'];
   if(!st.active&&st.used.power){used.power-=st.used.power;st.used.power=0;}
   if(st.active)st.reason='Akses aktif';
  }
 }
 if(resources){
  const posts=ordered.filter(r=>(r.type==='clean'||r.type==='security')&&rooms.get(roomKey(r))?.active);
  if(posts.length){
   const route=routeFinder(b,r=>rooms.get(roomKey(r))?.active===true);
   const floorCells=new Map<number,typeof b.cells>();
   for(const cell of b.cells){
    const cells=floorCells.get(cell.f)??[];
    cells.push(cell);floorCells.set(cell.f,cells);
   }
   const planned=[...floorCells.keys()].sort((a,c)=>a-c);
   const depots=ordered.filter(r=>r.type===DEPOT&&rooms.get(roomKey(r))?.active);
   for(const post of posts){
    const service=post.type==='clean'?'clean':'security';
    const status=rooms.get(roomKey(post))!;
    const floors=patrolFloorRange(resources,post,planned).filter(f=>floorCells.get(f)!.some(cell=>route(post,cell).length));
    status.patrolFloors=floors;
    if(service==='clean'){
     const depot=depots.find(room=>route(post,room).length);
     if(depot)status.patrolDepot=roomKey(depot);
    }
    if(!floors.length)continue;
    const type=roomType(post.type)!;
    const output=Math.ceil(providerCapacity(type,service,status.level)*managerMultiplier(m.managers,service,type));
    capacity[service]+=output;
    if(patrolOf(resources,post))splitPatrol(service,floors,output);
    else automaticPatrols.push({service,floors,output});
   }
  }
 }else for(const r of ordered){
  const status=rooms.get(roomKey(r))!;
  const service=status.provider;
  if(!status.active||service!=='clean'&&service!=='security')continue;
  const type=roomType(r.type)!;
  const output=Math.ceil(providerCapacity(type,service,status.level)*managerMultiplier(m.managers,service,type));
  capacity[service]+=output;
  serviceByFloor[service].set(r.f,(serviceByFloor[service].get(r.f)??0)+output);
 }
 const normal=ordered.filter(r=>PRIORITIES.includes(roomType(r.type)!.kind as Priority)&&!rooms.get(roomKey(r))!.provider&&!providerStatus.has(roomKey(r)));
 const publicAccess=b.rooms.some(r=>!publicTransport(r))
  ?accessCells(b,r=>publicTransport(r)&&rooms.get(roomKey(r))?.active===true)
  :access;
 normal.sort((a,c)=>m.priority.indexOf(roomType(a.type)!.kind as Priority)-m.priority.indexOf(roomType(c.type)!.kind as Priority)||a.f-c.f||a.x-c.x);
 const occupied=new Map<number,{rooms:RoomStatus[];crowd:number;demand:Record<FloorServiceKind,number>}>();
 for(const r of normal){const t=roomType(r.type)!;const st=rooms.get(roomKey(r))!;if(licensedStore(r.type)&&!brandCanOperate(m.brandLicenses,r,at)){st.reason='Kontrak jenama tidak aktif';continue;}if(st.repairing){st.reason='Sedang diperbaiki';continue;}if(setting(m,r).off||!reachable(r,access))continue;if(st.condition===0){st.reason='Peralatan rusak';continue;}if(usesPublicAccess(r)&&!reachable(r,publicAccess)){st.reason='Tidak ada akses umum';continue;}if(facility(t)?.groundOnly&&r.f!==0){st.reason='Fasilitas ini hanya beroperasi di lantai 1';continue;}const a=activity?Math.max(0,Math.min(1,activity[roomKey(r)]??0)):m.activity/100;st.need=roomUtilityDemand(t,!!resources,a,st.level);requested.power+=st.need.power;requested.water+=st.need.water;if(st.need.power>capacity.power-used.power||st.need.water>capacity.water-used.water){st.shortages=(['power','water'] as const).filter(k=>st.need[k]>capacity[k]-used[k]);st.reason='Listrik atau air tidak cukup';continue;}st.active=true;st.reason='Beroperasi';
  st.used.power=st.need.power;st.used.water=st.need.water;
  used.power+=st.used.power;used.water+=st.used.water;
  const floor=occupied.get(r.f)??{rooms:[],crowd:0,demand:{clean:0,security:0}};
  floor.rooms.push(st);
  for(const k of FLOOR_SERVICES)floor.demand[k]+=st.need[k];
  if(activity&&t.kind==='business')floor.crowd+=t.width*a*st.capacityFactor*2;
  else if(activity&&t.kind==='housing')floor.crowd+=t.width*a*.5;
  occupied.set(r.f,floor);
 }
 for(const {service,floors,output} of automaticPatrols){
  const unmet=(f:number)=>Math.max(0,(occupied.get(f)?.demand[service]??0)-(serviceByFloor[service].get(f)??0));
  const pressure=(f:number)=>service==='clean'?(resources?.floorWaste[f]??0):(occupied.get(f)?.crowd??0);
  const priority=floors.filter(f=>unmet(f)>0).sort((a,z)=>pressure(z)-pressure(a)||unmet(z)-unmet(a)||a-z);
  // Spread basic coverage across occupied floors before using the rest where it has the most impact.
  const first=priority.slice(0,output);
  for(const f of first)addService(service,f,1);
  let remaining=output-first.length;
  for(const f of priority){
   if(!remaining)break;
   const amount=Math.min(remaining,unmet(f));
   addService(service,f,amount);remaining-=amount;
  }
  if(remaining)splitPatrol(service,floors,remaining);
 }
 const floorServices=new Map<number,FloorService>();
 for(const f of new Set([...occupied.keys(),...serviceByFloor.clean.keys(),...serviceByFloor.security.keys()])){
  const floor=occupied.get(f);
  const rooms=floor?.rooms??[];
  const clean=floorCoverage(serviceByFloor.clean.get(f)??0,floor?.demand.clean??0);
  const security=floorCoverage(serviceByFloor.security.get(f)??0,floor?.demand.security??0);
  const service={clean,security,waste:resources?.floorWaste[f]??0,crowd:floor?.crowd??0};
  floorServices.set(f,service);
  for(const k of FLOOR_SERVICES){
   const {coverage,demand,capacity}=service[k];
   requested[k]+=demand;
   const shares=rooms.map(room=>{const share=room.need[k]*coverage;return {room,share,whole:Math.floor(share)};});
   let remaining=Math.min(demand,capacity)-shares.reduce((sum,share)=>sum+share.whole,0);
   shares.sort((a,b)=>(b.share-b.whole)-(a.share-a.whole));
   for(const {room,whole} of shares){
    const extra=remaining>0?1:0;
    room.used[k]=whole+extra;remaining-=extra;
    used[k]+=room.used[k];
   }
  }
 }
 const penalties=transportPenalties(b,r=>publicTransport(r)&&!!rooms.get(roomKey(r))?.active);
 for(const r of normal){const st=rooms.get(roomKey(r))!;const t=roomType(r.type)!;if(!st.active||!['business','housing'].includes(t.kind))continue;st.transportPenalty=penalties.get(key(r.x,r.f))??0;st.comfort=Math.max(0,st.comfort-st.transportPenalty);}
 const relax=ordered.filter(r=>roomType(r.type)!.kind==='relaxation'&&rooms.get(roomKey(r))!.active);
 for(const r of ordered){const t=roomType(r.type)!;const st=rooms.get(roomKey(r))!;if(!st.active||!['business','housing'].includes(t.kind))continue;for(const facility of relax){const ft=roomType(facility.type)!;const center=facility.x+(ft.width-1)/2;const nearest=Math.max(r.x,Math.min(r.x+t.width-1,Math.round(center)));const distance=Math.hypot(nearest-center,r.f-facility.f);const radius=BALANCE.radius[setting(m,facility).level-1];if(distance<=radius){const strength=distance<=radius/3?1:distance<=radius*2/3?.75:.5;st.relax+=ft.width*BALANCE.relaxPerBlock*strength*managerMultiplier(m.managers,'relaxation',ft);}}st.relax=Math.min(BALANCE.relaxCap,st.relax);const f=floors.get(r.f);if(f?.theme===theme(t))st.synergy=f.bonus;}
 let storage=0,loading=0,transit=0,goodsBlocks=0;for(const r of ordered){const t=roomType(r.type)!,st=rooms.get(roomKey(r))!;if(!st.active)continue;const p=facility(t);if(p){const units=facilityUnits(p,st.level);if(p.kind==='storage')storage+=units;else if(p.kind==='loading')loading+=units;else transit+=units;}if(t.kind==='business'&&goodsFamily(roomProfile(t).key))goodsBlocks+=t.width;}
 const facilities=facilityEffects(storage,loading,transit,goodsBlocks);
 for(const r of ordered){const st=rooms.get(roomKey(r))!,t=roomType(r.type)!;if(st.active&&['business','housing'].includes(t.kind)){
  const service=floorServices.get(r.f);
  st.serviceBonus={clean:Math.round(FLOOR_COMFORT_BONUS.clean*(service?.clean.coverage??0)),security:Math.round(FLOOR_COMFORT_BONUS.security*(service?.security.coverage??0))};
  st.comfort=Math.min(100,st.comfort+facilities.accessBonus)+st.serviceBonus.clean+st.serviceBonus.security+(t.kind==='housing'?housingComfortBonus(st.level):0);
 }}
 const dailyFacility=ordered.reduce((sum,r)=>sum+(rooms.get(roomKey(r))!.active?(facility(roomType(r.type)!)?.daily??0):0),0);
 const dailyUtility=UTILITIES.reduce((s,k)=>s+used[k]*BALANCE.tariff[k],0);const dailyRelax=relax.reduce((s,r)=>s+roomType(r.type)!.width*BALANCE.relaxCostPerBlock,0);return {rooms,capacity,requested,used,access,publicAccess,floors,floorServices,dailyUtility,dailyRelax,facilities,dailyFacility};}
export function decodeManagement(v:unknown):Management{const m=newManagement();if(!v||typeof v!=='object')throw Error('Data manajemen tidak valid');const p=v as Partial<Management>;if(p.version!==1||!p.settings||!p.floorNames||!Array.isArray(p.priority)||p.priority.length!==4||new Set(p.priority).size!==4||p.priority.some(x=>!PRIORITIES.includes(x))||typeof p.activity!=='number'||!Number.isInteger(p.activity)||p.activity<0||p.activity>100)throw Error('Data manajemen tidak valid');m.resources=p.resources;m.buildingHours=readBuildingHours(p.buildingHours);m.mallPolicy=readMallPolicySchedule(p.mallPolicy);m.housingPolicy=readHousingPolicy(p.housingPolicy);if(p.agencyOptOut===true)m.agencyOptOut=true;m.exterior=readExterior(p.exterior);m.facade=readFacadePackage(p.facade);m.effects=readBuildingEffects(p.effects);if(p.tutorial)m.tutorial=readTutorial(p.tutorial);m.priority=p.priority;m.activity=p.activity;for(const [id,s] of Object.entries(p.settings)){if(!s||![1,2,3].includes(s.level)||typeof s.off!=='boolean')throw Error('Level tidak valid');m.settings[id]={...s,waitingRoom:typeof s.waitingRoom==='string'&&/^-?\d+:-?\d+:[\w-]+$/.test(s.waitingRoom)?s.waitingRoom:undefined};}for(const [f,n] of Object.entries(p.floorNames)){if(typeof n==='string'&&n.length<=40&&/^-?\d+$/.test(f))m.floorNames[f]=n;}return m;}


export function usesPublicAccess(r:Room){
 const kind=roomType(r.type)?.kind;
 return kind==='business'||kind==='housing'||kind==='relaxation';
}
export function transportRolePlan(game:Game,m:Management,activity:Record<string,number>,room:Room,role:TransportRole){
 const units=room.type==='lift'?liftShaft(game,room):[room];
 const before=simulate(game.building,m,activity);
 const building={...game.building,rooms:game.building.rooms.map(r=>units.includes(r)?{...r,role}:r)};
 const after=simulate(building,m,activity);
 const lost=building.rooms.filter(r=>usesPublicAccess(r)&&reachable(r,before.publicAccess)&&!reachable(r,after.publicAccess));
 const stamp=JSON.stringify([units.map(r=>[roomKey(r),transportRole(r)]),lost.map(roomKey)]);
 return {units,lost,stamp};
}
export function setTransportRole(game:Game,m:Management,activity:Record<string,number>,room:Room,value:unknown,expected:unknown):Result{
 if(!game.building.rooms.includes(room)||!validTransportRole(room.type,value))return {ok:false,reason:'Fungsi transportasi tidak tersedia.'};
 const plan=transportRolePlan(game,m,activity,room,value);
 if(plan.stamp!==expected)return {ok:false,reason:'Kondisi akses berubah. Periksa kembali dampak perubahan.'};
 for(const unit of plan.units){
  if(value==='public')delete unit.role;
  else unit.role=value;
 }
 return {ok:true};
}
