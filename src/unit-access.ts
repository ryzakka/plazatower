import {hasCell,key,landings,type Building,type Cell,type Room} from './building';
import {roomType} from './catalog';
import {roomKey,type RoomStatus,type simulate} from './management';
import {routeFinder} from './tower-routes';
import {publicTransport} from './transport-role';

type AccessSnapshot=Pick<ReturnType<typeof simulate>,'access'|'publicAccess'|'rooms'>;
type AccessProblem=
 |{kind:'gap'|'floor';cell:Cell}
 |{kind:'lobby';cell:Cell;route?:Room}
 |{kind:'staff'|'transport';route:Room};

export function hasAccessIssue(state:RoomStatus|undefined){
 if(!state||state.active||state.repairing||state.shortages?.length)return false;
 return ['Belum mendapat akses','Tidak ada akses umum','Tidak ada akses pemeliharaan',
  'Listrik atau akses transportasi tidak cukup'].includes(state.reason);
}

function findRoutePart(building:Building,points:Cell[],matches:(room:Room)=>boolean){
 for(const [index,a] of points.entries()){
  const z=points[index+1];
  if(!z||a.f===z.f)continue;
  const [lower,upper]=a.f<z.f?[a,z]:[z,a];
  const transit=building.rooms.find(room=>{
   if(!matches(room))return false;
   const type=roomType(room.type);
   if(type?.kind==='lift')return lower.x===upper.x&&room.x===lower.x&&(room.f===lower.f||room.f===upper.f);
   if(type?.kind!=='stairs'&&type?.kind!=='escalator')return false;
   const [from,to]=landings(room);
   return from.x===lower.x&&from.f===lower.f&&to.x===upper.x&&to.f===upper.f;
  });
  if(transit)return transit;
 }
}

export function diagnoseUnitAccess(building:Building,snapshot:AccessSnapshot,unit:Room):AccessProblem{
 const lobby=building.rooms.filter(room=>roomType(room.type)?.kind==='entry');
 // A lobby can seed the access network even when a different unit blocks service.
 const entry=lobby.filter(room=>snapshot.access.has(key(room.x,room.f)));
 if(!entry.length)return {kind:'lobby',cell:building.cells.find(cell=>cell.f===0)??{x:0,f:0},route:lobby[0]};
 const active=(room:Room)=>snapshot.rooms.get(roomKey(room))?.active===true;
 const path=(enabled:(room:Room)=>boolean)=>{
  const find=routeFinder(building,enabled);
  return entry.map(room=>find(room,unit)).filter(points=>points.length).sort((a,b)=>a.length-b.length)[0]??[];
 };
 const needsPublic=snapshot.rooms.get(roomKey(unit))?.reason==='Tidak ada akses umum';
 if(needsPublic){
  const route=findRoutePart(building,path(active),room=>active(room)&&!publicTransport(room));
  if(route)return {kind:'staff',route};
 }
 const access=needsPublic?snapshot.publicAccess:snapshot.access;
 const reachable=building.cells.filter(cell=>cell.f===unit.f&&access.has(key(cell.x,cell.f)))
  .sort((a,b)=>Math.abs(unit.x-a.x)-Math.abs(unit.x-b.x))[0];
 if(reachable&&reachable.x!==unit.x){
  const step=Math.sign(unit.x-reachable.x);
  for(let x=reachable.x+step;x!==unit.x;x+=step){
   if(!hasCell(building,x,unit.f))return {kind:'gap',cell:{x,f:unit.f}};
  }
 }
 const route=findRoutePart(building,path(room=>!needsPublic||publicTransport(room)),room=>!active(room));
 if(route)return {kind:'transport',route};
 return {kind:'floor',cell:{x:unit.x,f:unit.f}};
}
