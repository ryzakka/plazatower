import {floorName,type Building,type Room} from './building';
import {roomType} from './catalog';
import type {Management,simulate} from './management';
import {DEPOT,patrolFloorRange,patrolOf,resourceKey,roomActive,type ResourceSnapshot} from './resources';

export type PatrolKind='clean'|'security';
export type PatrolAlert={kind:PatrolKind|'waste';detail:string;target?:Room};
export const isPatrolPost=(room:Room)=>room.type==='clean'||room.type==='security';

export function patrolStatus(b:Building,m:Management,s:ResourceSnapshot,post:Room,wasteCapacity:number){
 const state=m.resources!;
 const settings=patrolOf(state,post);
 const planned=patrolFloorRange(state,post,[...new Set(b.cells.map(cell=>cell.f))].sort((a,b)=>a-b));
 const roomStatus=s.rooms.get(resourceKey(post));
 const floors=roomStatus?.patrolFloors??[];
 const unreachable=planned.filter(f=>!floors.includes(f));
 const backlog=floors.reduce((total,f)=>total+(state.floorWaste[f]??0),0);
 const depotReachable=!!roomStatus?.patrolDepot;
 const destination=b.rooms.find(room=>resourceKey(room)===roomStatus?.patrolDepot)
  ??b.rooms.find(room=>room.type===DEPOT&&roomActive(s,room))??b.rooms.find(room=>room.type===DEPOT);
 const status=!roomActive(s,post)?roomStatus?.reason??'Pos nonaktif'
  :!floors.length?'Jangkauan terputus':post.type==='security'?'Patroli terjadwal'
  :!wasteCapacity?'Menunggu depo aktif':!depotReachable?'Jalur ke depo terputus':state.waste>=wasteCapacity?'Depo penuh'
  :backlog?'Pengumpulan terjadwal':'Siaga';
 return {settings,floors,unreachable,backlog,destination,depotReachable,status};
}

export function patrolAlerts(b:Building,m:Management,s:ReturnType<typeof simulate>,wasteCapacity:number){
 const results=new Map<string,PatrolAlert[]>(),state=m.resources;
 if(!state)return results;
 const posts=b.rooms.filter(isPatrolPost);
 const status=new Map(posts.map(post=>[post,patrolStatus(b,m,s,post,wasteCapacity)]));
 const add=(room:Room,alert:PatrolAlert)=>{
  const key=resourceKey(room),list=results.get(key)??[];
  list.push(alert);results.set(key,list);
 };
 for(const [post,duty] of status){
  if(roomActive(s,post)&&duty.unreachable.length){
   add(post,{kind:post.type as PatrolKind,target:post,detail:`Jalur dari pos ke ${duty.unreachable.map(floorName).join(', ')} terputus.`});
  }
 }
 const floors=new Map<number,Room[]>();
 for(const room of b.rooms){
  const kind=roomType(room.type)?.kind;
  if(kind!=='business'&&kind!=='housing')continue;
  const list=floors.get(room.f)??[];
  list.push(room);floors.set(room.f,list);
 }
 const nearby=(kind:PatrolKind,floor:number)=>posts.filter(post=>post.type===kind).sort((a,b)=>{
  const rank=(post:Room)=>{
   const duty=status.get(post)!;
   return duty.floors.includes(floor)?0:floor>=duty.settings.from&&floor<=duty.settings.to?1:roomActive(s,post)?2:3;
  };
  return rank(a)-rank(b)||Math.abs(a.f-floor)-Math.abs(b.f-floor)||a.x-b.x;
 })[0];
 for(const [floor,units] of floors){
  const affected=(kind:PatrolKind)=>units.find(room=>{
   const status=s.rooms.get(resourceKey(room));
   return status?.active&&status.need[kind]>status.used[kind];
  });
  const security=affected('security'),clean=affected('clean');
  if(security){
   const post=nearby('security',floor);
   const covered=post&&status.get(post)!.floors.includes(floor);
   add(security,{kind:'security',target:post,detail:covered?`Layanan satpam di ${floorName(floor)} belum memenuhi kebutuhan.`:`${floorName(floor)} belum terjangkau patroli satpam.`});
  }
  const rubbish=state.floorWaste[floor]??0;
  if(!clean&&rubbish<8)continue;
  const post=nearby('clean',floor);
  const duty=post&&status.get(post)!;
  if(!duty?.floors.includes(floor)){
   add(clean??units[0],{kind:'clean',target:post,detail:`${floorName(floor)} belum terjangkau petugas kebersihan.`});
  }else if(rubbish>=8&&(!wasteCapacity||!duty.depotReachable||state.waste>=wasteCapacity)){
   // The full depot already has its own marker, but the floor icon leads to the same destination.
   add(clean??units[0],{kind:'waste',target:duty.destination,detail:`${rubbish} unit sampah di ${floorName(floor)} · ${duty.status.toLowerCase()}.`});
  }else if(clean){
   add(clean,{kind:'clean',target:post,detail:`Layanan kebersihan di ${floorName(floor)} belum memenuhi kebutuhan.`});
  }
 }
 return results;
}
