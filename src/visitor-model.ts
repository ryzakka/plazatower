import type {PublicTower} from './competition';
import type {Building,Room} from './building';
import {newManagement,roomKey} from './management';
import type {RoomDay} from './economy';
import type {PublicServiceHours} from './building-hours';
// Pure, detached renderer input. Never use this data for owner actions or saves.
export function visitorModel(t:PublicTower){
 const b:Building={version:1,land:t.land,cells:t.cells.map(c=>({...c})),rooms:t.rooms.map(({x,f,type,role})=>({x,f,type,role}))};
 const management=newManagement(),rooms=new Map<string,{active:boolean;level:number;serviceHours?:PublicServiceHours}>();
 const activity:Record<string,Pick<RoomDay,'sold'|'staff'|'occupants'|'revenue'>>={};
 for(const r of t.rooms){const k=roomKey(r);management.settings[k]={level:r.level===2?2:r.level===3?3:1,off:!r.active};rooms.set(k,{active:r.active,level:r.level,serviceHours:r.serviceHours});activity[k]={sold:r.activity,staff:r.staff??0,occupants:r.occupants,revenue:0};}
 return {b,management,snapshot:{rooms},game:{jobs:(t.jobs??[]).map(j=>({...j,target:{...j.target}}))},report:{day:t.reportDay??0,population:t.population,rooms:activity}};
}
export function visitRoom(t:PublicTower,r:Room){return t.rooms.find(x=>x.x===r.x&&x.f===r.f&&x.type===r.type);}
