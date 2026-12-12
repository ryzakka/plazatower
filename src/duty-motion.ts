import {type Building,type Cell,type Room} from './building';
import {routeFinder,routeLegKind} from './life';
import {patrolFloorRange,patrolOf,DEPOT,type Resources} from './resources';
import {journey,sampleJourney,type Journey} from './tower-motion';

type StopAction='stand'|'check'|'sweep'|'pickup'|'drop';
type Stop={end:number;at:Cell;action:StopAction};
type Trip={end:number;journey:Journey;carrying:boolean};
export type DutyRound={post:Room;steps:(Stop|Trip)[];duration:number;repeat:boolean};

export const isDutyPost=(room:Room)=>room.type==='security'||room.type==='clean';

export function planDutyRounds(building:Building,resources:Resources,active:(room:Room)=>boolean,canCollect:boolean,busyFloors:readonly number[]=[]){
 const find=routeFinder(building,active,true),legKind=routeLegKind(building,active);
 const cellsByFloor=new Map<number,Cell[]>();
 for(const cell of building.cells){
  const floor=cellsByFloor.get(cell.f)??[];
  if(!cellsByFloor.has(cell.f))cellsByFloor.set(cell.f,floor);
  floor.push(cell);
 }
 const depots=canCollect?building.rooms.filter(room=>room.type===DEPOT&&active(room)):[];
 const builtFloors=[...cellsByFloor.keys()];
 const crowdRank=new Map(busyFloors.map((floor,rank)=>[floor,rank]));
 return building.rooms.filter(room=>isDutyPost(room)&&active(room)).map(post=>{
  const automatic=!patrolOf(resources,post);
  const priority=(f:number)=>post.type==='clean'?-(resources.floorWaste[f]??0):crowdRank.get(f)??busyFloors.length;
  const floors=[...patrolFloorRange(resources,post,builtFloors)]
   .sort((a,b)=>(automatic?priority(a)-priority(b):0)||Math.abs(a-post.f)-Math.abs(b-post.f)||a-b);
  const dirty=floors.filter(f=>resources.floorWaste[f]>0);
  const round:DutyRound={post,steps:[],duration:0,repeat:automatic||post.type==='security'||dirty.length>0};
  let at:Cell=post;
  const pause=(action:StopAction,ms:number)=>{
   round.steps.push({at,action,end:round.duration+=ms});
  };
  const walk=(path:Cell[],carrying=false)=>{
   if(path.length<2)return;
   const route=journey(path,legKind);
   round.steps.push({journey:route,carrying,end:round.duration+=route.travel});
   at=path[path.length-1];
  };
  const pathOnFloor=(f:number)=>{
   // Check near the far end so the worker is visible along the assigned corridor.
   const cells=[...cellsByFloor.get(f)!].sort((a,b)=>Math.abs(b.x-at.x)-Math.abs(a.x-at.x)||a.x-b.x);
   for(const cell of cells){
    const path=find(at,cell);
    if(path.length)return path;
   }
   return [];
  };
  pause('stand',1400);
  if(post.type==='security'){
   for(const f of floors){
    const path=pathOnFloor(f);
    if(!path.length)continue;
    walk(path);
    pause('check',1450);
   }
  }else if(automatic||depots.length){
   const pickups=new Set(automatic||dirty.length?dirty:floors.filter(f=>(resources.lastCollected?.[f]??0)>0));
   for(const f of automatic?floors:pickups){
    const path=pathOnFloor(f);
    if(!path.length)continue;
    const pickup=path[path.length-1];
    const drop=pickups.has(f)?depots.map(depot=>find(pickup,depot)).filter(route=>route.length)
     .sort((a,b)=>a.length-b.length)[0]:undefined;
    if(!drop){
     if(automatic){walk(path);pause('sweep',1200);}
     continue;
    }
    walk(path);
    pause('sweep',1200);
    pause('pickup',1200);
    walk(drop,true);
    pause('drop',900);
   }
  }
  if(round.steps.length>1){
   walk(find(at,post));
   pause('stand',900);
  }
  return round;
 });
}

export function sampleDuty(round:DutyRound,elapsed:number){
 const time=!round.repeat&&elapsed>=round.duration?0:Math.max(0,elapsed)%round.duration;
 const index=round.steps.findIndex(step=>time<step.end),step=round.steps[index];
 const start=index>0?round.steps[index-1].end:0;
 const progress=(time-start)/(step.end-start);
 const next=round.steps[index+1];
 if('journey' in step){
  const pickup=next&&'action' in next&&next.action==='sweep'?round.steps[index+2]:next;
  const litterAt=pickup&&'action' in pickup&&pickup.action==='pickup'?pickup.at:undefined;
  return {...sampleJourney(step.journey,time-start),action:'walk' as const,carrying:step.carrying,progress,litterAt,
   destination:step.journey.route.at(-1)};
 }
 const litterAt=step.action==='sweep'&&next&&'action' in next&&next.action==='pickup'?next.at:undefined;
 return {...step.at,kind:'walk' as const,leg:undefined,p:0,action:step.action,carrying:false,progress,litterAt,destination:undefined};
}
