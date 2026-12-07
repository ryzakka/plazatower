import {rankings} from './competition.ts';
import type {World} from './world.ts';
export const HISTORY_INTERVAL=3600000;
export const HISTORY_RETENTION=14*24*HISTORY_INTERVAL;
export const HISTORY_LIMIT=337;
export type DistrictObservation={district:number;overall:number;seasonal:number;rate:number;rank:number;members:number;population?:number;economy?:number;development?:number};
export type Observation={at:number;season:number;districts:DistrictObservation[]};
/** Only authoritative, fully caught-up server states. No synthetic backfill. */
export function recordCompetition(w:World,now:number,pending=false):boolean{
 if(pending||!w.competition||!Number.isFinite(now))return false;
 const base=w.competition.base,history=w.competitiveHistory??[],last=history.at(-1);
 if(last&&(now<=last.at||(last.season===base.season&&now-last.at<HISTORY_INTERVAL)))return false;
 const rows=rankings(w,base).districts;
 const districts=rows.map(r=>({district:r.district,overall:r.overall,seasonal:r.seasonal,population:r.values.population,economy:r.values.economy,development:r.values.development,rate:w.districts[r.district].rate,rank:1+rows.filter(x=>x.overall>r.overall).length,members:w.members.filter(p=>p.status==='active'&&p.district===r.district).length}));
 w.competitiveHistory=[...history.filter(s=>s.at>=now-HISTORY_RETENTION),{at:now,season:base.season,districts}].slice(-HISTORY_LIMIT);return true;
}
export function publicHistory(w:World,now:number):Observation[]{return (w.competitiveHistory??[]).filter(s=>s.at>=now-HISTORY_RETENTION&&s.at<=now).slice(-HISTORY_LIMIT);}
type RankingPeriod='overall'|'seasonal';
export function rankMovement(history:readonly Observation[],district:number,period:RankingPeriod='overall'){
 const a=history.at(-2),b=history.at(-1);
 const prev=a?.districts.find(x=>x.district===district),last=b?.districts.find(x=>x.district===district);
 if(!a||!b||!prev?.members||!last?.members||period==='seasonal'&&a.season!==b.season)return null;
 const rank=(sample:Observation,row:DistrictObservation)=>period==='overall'?row.rank:1+sample.districts.filter(d=>d.seasonal>row.seasonal).length;
 return {delta:rank(a,prev)-rank(b,last),from:a.at,to:b.at,rank:rank(b,last)};
}
export type RivalEvent={from:number;at:number;winner:number;loser:number;gap:number};
/** A tie alone does not count as an overtake. */
export function rivalryEvents(history:readonly Observation[],limit=12,period:RankingPeriod='overall'):RivalEvent[]{
 const events:RivalEvent[]=[];
 for(let i=history.length-1;i>0;i--){
  const a=history[i-1],b=history[i];
  if(period==='seasonal'&&a.season!==b.season)continue;
  for(const winner of b.districts){
   const prev=a.districts.find(x=>x.district===winner.district);
   if(!prev?.members||!winner.members)continue;
   for(const loser of b.districts){
    const old=a.districts.find(x=>x.district===loser.district);
    if(!old?.members||!loser.members||winner.district===loser.district)continue;
    if(prev[period]<old[period]&&winner[period]>loser[period])
     events.push({from:a.at,at:b.at,winner:winner.district,loser:loser.district,gap:winner[period]-loser[period]});
   }
  }
  if(events.length>=limit)break;
 }
 return events.slice(0,limit);
}
export type HistoryMetric='overall'|'seasonal'|'local'|'rank'|'population'|'economy'|'development';
export function historyValue(row:DistrictObservation,metric:HistoryMetric){return metric==='local'?(row.rate>0?100/row.rate:null):metric==='rank'?row.rank:row[metric]??null;}
/** Plot gaps instead of interpolating unobserved intervals; season scores reset. */
export function historySegments(history:readonly Observation[],district:number,metric:HistoryMetric){const result:{at:number;value:number}[][]=[];let previous:Observation|undefined;for(const s of history){const row=s.districts.find(x=>x.district===district),value=row?historyValue(row,metric):null;if(value===null||!Number.isFinite(value)){previous=undefined;continue;}if(!previous||s.at-previous.at>2*HISTORY_INTERVAL||(metric==='seasonal'&&s.season!==previous.season))result.push([]);result.at(-1)!.push({at:s.at,value});previous=s;}return result;}

/** Merge only an explicitly accepted cursor; otherwise the response is a full replacement. */
export function mergeHistory(previous:readonly Observation[],incoming:readonly Observation[],accepted:number|null|undefined,now:number):Observation[]{const last=previous.at(-1);const combined=accepted!=null&&last?.at===accepted?[...previous,...incoming]:[...incoming];return combined.filter(s=>s.at>=now-HISTORY_RETENTION&&s.at<=now).slice(-HISTORY_LIMIT);}
