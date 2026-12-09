import {DAY} from './day-clock.ts';
/** Work placements and shopping transactions from the district economy. */
export type MobilityGroup='work'|'food'|'daily'|'health'|'services'|'leisure'|'shopping'|'luxury';
export type MobilityPolicy={enabled:boolean;density:number;historyDays:number};
export const DEFAULT_MOBILITY:Readonly<MobilityPolicy>={enabled:true,density:1,historyDays:7};
export function readMobilityPolicy(get:(key:string)=>string|undefined):MobilityPolicy{
 const number=(key:string,min:number,max:number,fallback:number,integer=false)=>{const raw=get(key)?.trim();if(!raw||!/^\d+(?:\.\d+)?$/.test(raw))return fallback;const n=Number(raw);return Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n))?n:fallback;};
 return {enabled:get('PLAZA_MOBILITY_ENABLED')?.trim().toLowerCase()!=='false',density:number('PLAZA_NPC_DENSITY',0,2,1),historyDays:number('PLAZA_MOBILITY_HISTORY_DAYS',1,7,7,true)};
}
export type MobilityRoom={type:string;f:number;x:number};
export type MobilityDestination={room:MobilityRoom;count:number;value:number};
export type MobilityHours=Partial<Record<number,number>>;
export type ObservedMobility={count:number;hours?:MobilityHours};
export type MobilityRoute={from:string;to:string;group:MobilityGroup;count:number;value:number;sample:MobilityRoom;destinations?:MobilityDestination[];estimatedWork?:number;observed?:ObservedMobility};
export type MobilityDirection='all'|'cross'|'incoming'|'outgoing'|'internal';
export type MobilityFilter={tower:string|null;direction:MobilityDirection;activity:'work'|'shopping';category?:Exclude<MobilityGroup,'work'>};
export function filterMobilityRoutes(routes:MobilityRoute[],f:MobilityFilter){
 return routes.filter(r=>{
  if((r.group==='work')!==(f.activity==='work')||f.category&&r.group!==f.category)return false;
  if(f.tower&&r.from!==f.tower&&r.to!==f.tower)return false;
  const internal=r.from===r.to;
  if(f.direction==='all')return true;
  if(f.direction==='internal')return internal;
  if(internal)return false;
  return f.direction==='cross'||(f.direction==='incoming'?r.to===f.tower:r.from===f.tower);
 });
}
export type MobilityDay={at:number;routes:MobilityRoute[];recordsOrigins?:true};
export type MobilitySource={id:string;population:number;budgets:number[]};
/** Systematic integer apportionment: exact sum, zero weight never receives visits. */
export function splitVisits(count:number,weights:number[],offset:number){
 const total=weights.reduce((s,n)=>s+Math.max(0,n),0);if(!total||count<=0)return weights.map(()=>0);
 let cumulative=0,previous=0;const last=weights.reduce((j,n,i)=>n>0?i:j,-1);return weights.map((w,i)=>{if(w<=0)return 0;cumulative+=w;const next=i===last?count:Math.min(count,Math.floor(cumulative*count/total+offset));const n=next-previous;previous=next;return n;});
}
export function mobilityRecorder(sources:MobilitySource[],at:number){
 const routes=new Map<string,{route:MobilityRoute;destinations:Map<string,MobilityDestination>}>();const workers=sources.map(s=>s.population);let serial=0;
 const offset=()=>{const n=(Math.imul(++serial,2654435761)^(Math.floor(at/DAY)))>>>0;return n/4294967296;};
 const record=(index:number,to:string,group:MobilityGroup,room:MobilityRoom,count:number,unit:number,estimated=false,observed?:ObservedMobility)=>{
  const from=sources[index].id,key=JSON.stringify([from,to,group]);
  let entry=routes.get(key);
  const place={type:room.type,f:room.f,x:room.x};
  if(!entry){
   entry={route:{from,to,group,count:0,value:0,sample:place},destinations:new Map()};
   routes.set(key,entry);
  }
  const {route,destinations}=entry;
  route.count+=count;route.value+=count*unit;
  if(estimated)route.estimatedWork=(route.estimatedWork??0)+count;
  if(observed){
   const actual=route.observed??={count:0};
   actual.count+=observed.count;
   if(observed.hours){
    const hours=actual.hours??={};
    for(const [hour,n] of Object.entries(observed.hours)){
     const h=Number(hour);hours[h]=(hours[h]??0)+(n??0);
    }
   }
  }
  const roomKey=JSON.stringify([room.f,room.x,room.type]);
  const dest=destinations.get(roomKey)??{room:place,count:0,value:0};
  dest.count+=count;dest.value+=count*unit;destinations.set(roomKey,dest);
 };
 const add=(to:string,group:MobilityGroup,room:MobilityRoom,count:number,unit:number,weights:number[],worker=false)=>{
  if(!count)return;
  splitVisits(count,weights,offset()).forEach((n,i)=>{
   if(!n)return;
   if(worker)workers[i]-=n;
   record(i,to,group,room,n,unit,worker);
  });
 };
 const sourceIndex=new Map(sources.map((source,i)=>[source.id,i]));
 return {work:(to:string,room:MobilityRoom,count:number,origins:readonly string[]=[])=>{
  let observed=0;
  for(const from of origins){
   const index=sourceIndex.get(from);
   if(index===undefined||observed>=count)continue;
   record(index,to,'work',room,1,0,false,{count:1});workers[index]--;observed++;
  }
  add(to,'work',room,count-observed,0,workers,true);
 },sale:(to:string,group:Exclude<MobilityGroup,'work'>,room:MobilityRoom,count:number,unit:number,ci:number)=>
  add(to,group,room,count,unit,sources.map(s=>s.budgets[ci]??0)),
 confirmedSale(from:string,to:string,group:Exclude<MobilityGroup,'work'>,room:MobilityRoom,unit:number,observed:ObservedMobility){
  const index=sourceIndex.get(from);
  if(index===undefined||!observed.count)return false;
  record(index,to,group,room,observed.count,unit,false,observed);
  return true;
 },
 finish:():MobilityDay=>({at,recordsOrigins:true,routes:[...routes.values()].map(({route,destinations})=>{
  const ranked=[...destinations.values()].sort((a,b)=>b.count-a.count||a.room.f-b.room.f||a.room.x-b.room.x);
  return {...route,sample:ranked[0].room,destinations:ranked};
 })})};
}
export function keepMobility(history:MobilityDay[]|undefined,day:MobilityDay,days:number){return [...(history??[]).filter(d=>d.at<day.at&&d.at>day.at-days*DAY),day].slice(-days);}
export function visibleMobility(history:MobilityDay[]|undefined,ids:ReadonlySet<string>,now:number,days:number,joinedAt?:ReadonlyMap<string,number>):MobilityDay[]{return (history??[]).filter(d=>d.at>now-(days+1)*DAY&&d.at<=now).slice(-days).map(d=>({...d,routes:d.routes.filter(r=>ids.has(r.from)&&ids.has(r.to)&&(joinedAt?.get(r.from)??0)<=d.at&&(joinedAt?.get(r.to)??0)<=d.at)}));}

export type NeighborActivity={workers:number;transactions:number;timed:number;peak?:[number,number];tiedPeaks?:number};
type NeighborPair={incoming?:NeighborActivity;outgoing?:NeighborActivity};

export function summarizeNeighborRoutes(day:MobilityDay|undefined,own:string){
 if(!day?.recordsOrigins)return null;
 type Totals={workers:number;transactions:number;hours:number[]};
 const totals=new Map<string,{incoming?:Totals;outgoing?:Totals}>();
 for(const route of day.routes){
  if(!route.observed||route.from===route.to||route.from!==own&&route.to!==own)continue;
  const direction=route.from===own?'outgoing':'incoming';
  const neighbor=direction==='outgoing'?route.to:route.from;
  const pair=totals.get(neighbor)??{};
  const sum=pair[direction]??={workers:0,transactions:0,hours:Array<number>(24).fill(0)};
  totals.set(neighbor,pair);
  if(route.group==='work'){sum.workers+=route.observed.count;continue;}
  sum.transactions+=route.observed.count;
  for(const [h,n] of Object.entries(route.observed.hours??{}))sum.hours[Number(h)]+=n??0;
 }
 const finish=(sum?:Totals):NeighborActivity|undefined=>{
  if(!sum)return;
  const timed=sum.hours.reduce((a,b)=>a+b,0);
  let peak:NeighborActivity['peak'],highest=0,tiedPeaks=0;
  // Fixed three-hour windows preserve the game's clock and keep neighboring cards compact.
  for(let from=0;from<24;from+=3){
   const n=sum.hours[from]+sum.hours[from+1]+sum.hours[from+2];
   if(n>highest){peak=[from,from+3];highest=n;tiedPeaks=0;}
   else if(n>0&&n===highest)tiedPeaks++;
  }
  return {workers:sum.workers,transactions:sum.transactions,timed,peak,tiedPeaks:tiedPeaks||undefined};
 };
 const neighbors:Record<string,NeighborPair>=Object.fromEntries([...totals].map(([id,pair])=>
  [id,{incoming:finish(pair.incoming),outgoing:finish(pair.outgoing)}]));
 return {at:day.at,neighbors};
}
