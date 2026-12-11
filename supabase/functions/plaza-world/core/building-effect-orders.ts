import type {MarketPricing} from './market-pricing.ts';
import {BUILDING_EFFECTS,FAST_REPAIR_RATE,FEVER_SECONDS,FEVER_VISIT_LIMIT,FEVER_VISITS_PER_SHOP,MALL_EVENTS,effectDuration,effectStock,isBuildingEffect,isMallEvent,serviceGroup,type BuildingEffectId} from './building-effect-shop.ts';
import {roomType} from './catalog.ts';
import type {Result} from './building.ts';
import type {Game} from './construction.ts';
import {hasMallEntrance,type Economy} from './economy.ts';
import {buildingHoursAt,openingWindows,opensAt} from './building-hours.ts';
import {externalVisits,roomKey,type Management,type simulate} from './management.ts';
import {roomProfile} from './room-profile.ts';
import {repairOf} from './resources.ts';
import type {BuildingPermit} from './building-permits.ts';

type Snapshot=ReturnType<typeof simulate>;
type EffectTarget={id:string;label:string;floor?:number;x?:number;saving?:number};
export const BUILDING_EFFECT_ACTIONS=['buyBuildingEffect','activateBuildingEffect'];
export function effectTargets(g:Game,m:Management,s:Snapshot,id:BuildingEffectId,now:number):EffectTarget[]{
 const rooms=g.building.rooms;
 if(isMallEvent(id))return rooms.flatMap(room=>{
  if(!s.rooms.get(roomKey(room))?.active||!s.publicAccess.has(`${room.x}:${room.f}`)||
   !(/ruang_event|ruang_serbaguna/.test(room.type)||id==='concert'&&room.type==='relax1_ruang_musik'))return [];
  return [{id:roomKey(room),label:roomType(room.type)!.name,floor:room.f,x:room.x}];
 });
 if(id==='repair')return rooms.flatMap(room=>{
  const job=m.resources&&repairOf(m.resources,room);
  return job&&!job.quickened&&Math.floor((job.ends-now)*FAST_REPAIR_RATE)>0
   ?[{id:roomKey(room),label:roomType(room.type)!.name,floor:room.f,x:room.x,saving:Math.floor((job.ends-now)*FAST_REPAIR_RATE)}]:[];
 });
 if(id!=='discount'&&id!=='service'&&id!=='floor')return [];
 const shops=rooms.flatMap(room=>{
  const type=roomType(room.type);
  return type?.kind==='business'&&!roomProfile(type).office&&s.rooms.get(roomKey(room))?.active?[{room,type}]:[];
 });
 if(id==='discount')return shops.map(({room,type})=>({id:roomKey(room),label:type.name,floor:room.f,x:room.x}));
 if(id==='floor')return [...new Set(shops.map(({room})=>room.f))].sort((a,b)=>a-b).map(f=>({id:String(f),label:'',floor:f}));
 const groups=new Map<string,string>();
 for(const {type} of shops){
  const group=serviceGroup(type);
  if(group)groups.set(group.id,group.name);
 }
 return [...groups].sort((a,b)=>a[1].localeCompare(b[1],'id-ID')).map(([id,label])=>({id,label}));
}

export function effectVisitEstimate(g:Game,s:Snapshot,e:Economy){
 const open=new Set(g.building.rooms.filter(room=>{
  const type=roomType(room.type);
  return type?.kind==='business'&&!roomProfile(type).office&&s.rooms.get(roomKey(room))?.active;
 }).map(roomKey));
 if(!e.report)return {known:false,arrivals:0,spare:0};
 const rooms=Object.entries(e.report.rooms).filter(([key])=>open.has(key)).map(([,room])=>room);
 const capacity=rooms.reduce((sum,room)=>sum+room.capacity,0);
 return {known:true,arrivals:externalVisits(g.building,s,capacity),spare:rooms.reduce((sum,room)=>sum+Math.max(0,room.capacity-room.sold),0)};
}

export function feverReadiness(g:Game,m:Management,e:Economy,s:Snapshot,now:number){
 const day=e.liveDay;
 if(!day||now<day.start||now>=day.at)return {reason:'Tunggu hari operasional berikutnya.'};
 if(day.fever)return now<day.fever.endsAt?{active:true}:{reason:'Fever sudah dipakai hari ini.'};
 const endsAt=now+FEVER_SECONDS*1000;
 if(endsAt>day.at)return {reason:`Perlu sisa ${FEVER_SECONDS} detik sebelum hari berakhir.`};
 const hour=(now-day.start)*24/(day.at-day.start);
 const publicHours=buildingHoursAt(m.buildingHours,e.day+1);
 if(!hasMallEntrance(g.building,s.rooms)||!opensAt(openingWindows(publicHours),hour))
  return {reason:'Perlu lobi aktif dan jam buka Mal.'};
 const shops=g.building.rooms.flatMap(room=>{
  const key=roomKey(room),sale=day.sales[key];
  return sale?.queue&&!sale.cancelled&&s.rooms.get(key)?.active&&s.publicAccess.has(`${room.x}:${room.f}`)
   &&opensAt(sale.windows??openingWindows(sale),hour)?[key]:[];
 }).sort();
 if(!shops.length)return {reason:'Perlu gerai buka yang bisa dijangkau pembeli.'};
 const limit=Math.min(FEVER_VISIT_LIMIT,FEVER_VISITS_PER_SHOP*shops.length);
 const visits=Object.fromEntries(shops.slice(0,limit).map((key,i)=>
  [key,Math.floor(limit/shops.length)+(i<limit%shops.length?1:0)]));
 return {window:{startsAt:now,endsAt,visits}};
}

const invalid=(reason:string):Result=>({ok:false,reason});
export function buildingEffectCommand(g:Game,m:Management,e:Economy,s:Snapshot,op:Record<string,unknown>,now:number,prices?:MarketPricing['effects'],permit?:BuildingPermit):Result{
 const {action,id,target}=op;
 if(e.bankrupt||!isBuildingEffect(id))return invalid('Item efek tidak tersedia.');
 if(id==='fever'&&permit!==undefined&&permit!=='mall')return invalid('Fever memerlukan izin Menara Mall.');
 if(isMallEvent(id)&&permit==='housing')return invalid('Acara ini memerlukan izin Menara Mall.');
 if(action==='buyBuildingEffect'){
  const price=prices?.[id]??BUILDING_EFFECTS[id].price,count=effectStock(m.effects,id);
  if(op.expectedCost!==price)return invalid('Harga item berubah. Periksa kembali.');
  if(g.local<price)return invalid('Saldo Lokal belum cukup.');
  if(!Number.isSafeInteger(count+1))return invalid('Inventaris item sudah penuh.');
  const state=m.effects??={items:{},campaigns:{}};
  g.local-=price;state.items[id]=count+1;
  return {ok:true};
 }
 if(action!=='activateBuildingEffect'||id==='truck')return invalid('Pasokan Ekstra dipakai melalui keranjang pemasok.');
 const state=m.effects,count=effectStock(state,id);
 if(!state||!count)return invalid('Item ini belum tersedia di inventaris.');
 if(id==='repair'){
  const kit=effectTargets(g,m,s,id,now).find(option=>option.id===target);
  const job=kit&&m.resources?.repairs?.[kit.id];
  if(!kit||!job||kit.saving===undefined)return invalid('Pilih perbaikan aktif yang belum dipercepat.');
  job.ends-=kit.saving;job.quickened=true;
 }else if(id==='fever'){
  const ready=feverReadiness(g,m,e,s,now);
  if(!ready.window||!e.liveDay)return invalid(ready.reason??'Fever Mal sedang aktif.');
  e.liveDay.fever=ready.window;
 }else{
  const previous=state.campaigns[id];
  if(previous&&previous.fromDay+effectDuration(id)>e.day)return invalid('Efek ini sudah aktif atau terjadwal.');
  if(isMallEvent(id)&&MALL_EVENTS.some(kind=>{
   const event=state.campaigns[kind];
   return !!event&&event.fromDay+effectDuration(kind)>e.day+1;
  }))return invalid('Sudah ada acara yang bertabrakan dengan jadwal berikutnya.');
  if(id==='sale'&&!effectTargets(g,m,s,'discount',now).length)return invalid('Aktifkan setidaknya satu toko untuk mengadakan obral.');
  if(id!=='double'&&id!=='sale'&&!effectTargets(g,m,s,id,now).some(option=>option.id===target))return invalid('Pilih sasaran kampanye yang aktif.');
  if((id==='discount'||id==='double'||id==='floor')&&!externalVisits(g.building,s,1))
   return invalid('Aktifkan halte atau terminal untuk menjangkau pengunjung dari luar.');
  state.campaigns[id]={fromDay:e.day+1,target:typeof target==='string'&&id!=='double'&&id!=='sale'?target:undefined};
 }
 state.items[id]=count-1;
 return {ok:true};
}
