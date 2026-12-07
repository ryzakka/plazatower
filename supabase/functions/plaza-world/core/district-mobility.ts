import {DAY} from './day-clock.ts';
/** Aggregate, representative origin attribution. Never charges money or creates residents. */
export type MobilityGroup='work'|'food'|'daily'|'health'|'services'|'leisure'|'shopping'|'luxury';
export type MobilityPolicy={enabled:boolean;density:number;historyDays:number};
export const DEFAULT_MOBILITY:Readonly<MobilityPolicy>={enabled:true,density:1,historyDays:7};
export function readMobilityPolicy(get:(key:string)=>string|undefined):MobilityPolicy{
 const number=(key:string,min:number,max:number,fallback:number,integer=false)=>{const raw=get(key)?.trim();if(!raw||!/^\d+(?:\.\d+)?$/.test(raw))return fallback;const n=Number(raw);return Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n))?n:fallback;};
 return {enabled:get('PLAZA_MOBILITY_ENABLED')?.trim().toLowerCase()!=='false',density:number('PLAZA_NPC_DENSITY',0,2,1),historyDays:number('PLAZA_MOBILITY_HISTORY_DAYS',1,7,7,true)};
}
export type MobilityRoom={type:string;f:number;x:number};
export type MobilityRoute={from:string;to:string;group:MobilityGroup;count:number;value:number;sample:MobilityRoom};
export type MobilityDay={at:number;routes:MobilityRoute[]};
export type MobilitySource={id:string;population:number;budgets:number[]};
/** Systematic integer apportionment: exact sum, zero weight never receives visits. */
export function splitVisits(count:number,weights:number[],offset:number){
 const total=weights.reduce((s,n)=>s+Math.max(0,n),0);if(!total||count<=0)return weights.map(()=>0);
 let cumulative=0,previous=0;const last=weights.reduce((j,n,i)=>n>0?i:j,-1);return weights.map((w,i)=>{if(w<=0)return 0;cumulative+=w;const next=i===last?count:Math.min(count,Math.floor(cumulative*count/total+offset));const n=next-previous;previous=next;return n;});
}
export function mobilityRecorder(sources:MobilitySource[],at:number){
 const routes=new Map<string,MobilityRoute>();const workers=sources.map(s=>s.population);let serial=0;
 const offset=()=>{const n=(Math.imul(++serial,2654435761)^(Math.floor(at/DAY)))>>>0;return n/4294967296;};
 const record=(index:number,to:string,group:MobilityGroup,room:MobilityRoom,count:number,unit:number)=>{
  const from=sources[index].id,key=JSON.stringify([from,to,group]);
  let route=routes.get(key);
  if(!route){route={from,to,group,count:0,value:0,sample:{type:room.type,f:room.f,x:room.x}};routes.set(key,route);}
  route.count+=count;route.value+=count*unit;
 };
 const add=(to:string,group:MobilityGroup,room:MobilityRoom,count:number,unit:number,weights:number[],worker=false)=>{
  if(!count)return;
  splitVisits(count,weights,offset()).forEach((n,i)=>{
   if(!n)return;
   if(worker)workers[i]-=n;
   record(i,to,group,room,n,unit);
  });
 };
 const sourceIndex=new Map(sources.map((source,i)=>[source.id,i]));
 return {work:(to:string,room:MobilityRoom,count:number,origins:readonly string[]=[])=>{
  let observed=0;
  for(const from of origins){
   const index=sourceIndex.get(from);
   if(index===undefined||observed>=count)continue;
   record(index,to,'work',room,1,0);workers[index]--;observed++;
  }
  add(to,'work',room,count-observed,0,workers,true);
 },sale:(to:string,group:Exclude<MobilityGroup,'work'>,room:MobilityRoom,count:number,unit:number,ci:number)=>
  add(to,group,room,count,unit,sources.map(s=>s.budgets[ci]??0)),finish:():MobilityDay=>({at,routes:[...routes.values()]})};
}
export function keepMobility(history:MobilityDay[]|undefined,day:MobilityDay,days:number){return [...(history??[]).filter(d=>d.at<day.at&&d.at>day.at-days*DAY),day].slice(-days);}
export function visibleMobility(history:MobilityDay[]|undefined,ids:ReadonlySet<string>,now:number,days:number,joinedAt?:ReadonlyMap<string,number>):MobilityDay[]{return (history??[]).filter(d=>d.at>now-(days+1)*DAY&&d.at<=now).slice(-days).map(d=>({at:d.at,routes:d.routes.filter(r=>ids.has(r.from)&&ids.has(r.to)&&(joinedAt?.get(r.from)??0)<=d.at&&(joinedAt?.get(r.to)??0)<=d.at)}));}
