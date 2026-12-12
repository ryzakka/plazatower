import {key,type Building} from './building';
import type {Economy} from './economy';
import type {Resources} from './resources';

const RECENT_MS=45_000;
type EventState={
 cells:Set<string>;
 residents:Set<string>;
 unload?:Resources['lastUnload'];
 repairs:Map<string,number>;
 feverAt?:number;
};
export type TowerEvent=
 |{kind:'structure';floor:number;x:number;count:number}
 |{kind:'room'|'repair'|'fever';room:string}
 |{kind:'delivery'|'moveIn';room:string;count:number};

export function towerEventChanges(previous:EventState|undefined,building:Building,
 economy:Pick<Economy,'people'|'liveDay'>,resources:Resources|undefined,newRooms:readonly string[],now:number){
 const residents=economy.people?.residents??[];
 const fever=economy.liveDay?.fever;
 const unload=resources?.lastUnload;
 const state:EventState={
  cells:new Set(building.cells.map(cell=>key(cell.x,cell.f))),
  residents:new Set(residents.map(person=>person.id)),
  unload:unload&&{...unload},
  repairs:new Map(),
  feverAt:fever?.startsAt,
 };
 for(const repair of resources?.completedRepairs??[])
  state.repairs.set(repair.key,Math.max(repair.at,state.repairs.get(repair.key)??0));
 const events:TowerEvent[]=[];
 if(!previous)return {state,events};
 const recent=(at:number)=>now>=at&&now-at<RECENT_MS;

 if(unload&&recent(unload.at)){
  const prior=previous.unload;
  if(!prior||unload.at>=prior.at){
   const count=unload.quantity-(unload.at===prior?.at&&unload.dock===prior.dock?prior.quantity:0);
   if(count>0)events.push({kind:'delivery',room:unload.dock,count});
  }
 }
 const arrivals=new Map<string,number>();
 for(const person of residents){
  const started=person.life?.tenancyStartedAt;
  if(!previous.residents.has(person.id)&&(started===undefined||recent(started)))
   arrivals.set(person.home,(arrivals.get(person.home)??0)+1);
 }
 for(const [room,count] of arrivals)events.push({kind:'moveIn',room,count});

 for(const room of newRooms)events.push({kind:'room',room});
 const built=building.cells.filter(cell=>!previous.cells.has(key(cell.x,cell.f)))
  .sort((first,second)=>first.f-second.f||first.x-second.x);
 for(let i=0;i<built.length;){
  const first=built[i++];
  let last=first;
  while(built[i]?.f===first.f&&built[i].x===last.x+1)last=built[i++];
  events.push({kind:'structure',floor:first.f,x:(first.x+last.x+1)/2,count:last.x-first.x+1});
 }

 for(const [room,at] of state.repairs)
  if(recent(at)&&at>(previous.repairs.get(room)??0))events.push({kind:'repair',room});
 if(fever&&fever.startsAt!==previous.feverAt&&recent(fever.startsAt)&&now<fever.endsAt){
  for(const [room,visits] of Object.entries(fever.visits))
   if(visits>0)events.push({kind:'fever',room});
 }
 return {state,events};
}
