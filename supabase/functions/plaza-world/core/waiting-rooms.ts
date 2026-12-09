import type {Building,Room} from './building.ts';
import {roomType} from './catalog.ts';
import {roomProfile} from './room-profile.ts';
import {facilityCatalogPlacement} from './facility-catalog-category.ts';
import {resourceKey} from './resources.ts';

export const WAITING_ROOM_RANGE=4;
export const isWaitingRoom=(type:string)=>/(?:^|_)ruang_tunggu(?:_|$)/.test(type);
export const waitingSeats=(r:Room,level:number)=>(roomType(r.type)?.width??0)*level*2;

export function canLinkWaitingRoom(type:string){
 const definition=roomType(type);
 if(!definition)return false;
 if(facilityCatalogPlacement(definition).section?.id==='toilet')return true;
 if(definition.kind!=='business')return false;
 const profile=roomProfile(definition);
 return !profile.office&&profile.capacity>0;
}

export function waitingRoomChoices(b:Building,service:Room){
 if(!canLinkWaitingRoom(service.type))return [];
 const serviceEnd=service.x+roomType(service.type)!.width;
 const candidates=b.rooms.filter(room=>room.f===service.f&&isWaitingRoom(room.type));
 if(!candidates.length)return [];
 const floor=new Set(b.cells.filter(c=>c.f===service.f).map(c=>c.x));
 return candidates.flatMap(room=>{
  const end=room.x+roomType(room.type)!.width;
  const low=Math.min(end,serviceEnd)-1,high=Math.max(room.x,service.x);
  const gap=high-low-1;
  if(gap<0||gap>WAITING_ROOM_RANGE)return [];
  for(let x=low;x<=high;x++)if(!floor.has(x))return [];
  return [{room,gap}];
 }).sort((a,b)=>a.gap-b.gap||a.room.x-b.room.x).map(x=>x.room);
}

export function linkedWaitingRoom(choices:readonly Room[],preferred:string|undefined,active:(r:Room)=>boolean){
 return choices.find(r=>resourceKey(r)===preferred&&active(r))??choices.find(active);
}

export type WaitingSeat={room:string;slot:number};
export type QueueSeating={
 room:string;capacity:number;
 available:(second:number)=>number;
 reserve:(second:number)=>WaitingSeat|undefined;
 valid:(seat:WaitingSeat)=>boolean;
};
