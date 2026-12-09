import {LEGACY_DAY} from './day-clock.ts';
import {GROUPS,type Group,type MarketLine,type MarketParticipationMap,type Report} from './economy.ts';
import type {Identity,World} from './world.ts';
import {playerIdentity,type PlayerIdentity} from './player-identity.ts';
import type {ResidentProfile} from './tower-operations.ts';
export type MarketSeller={id:string;identity:Identity;playerProfile:PlayerIdentity;population:number;jobs:number;employed:number;groups:MarketParticipationMap};
type DistrictLife={profiles:Partial<Record<ResidentProfile,number>>;complaints:number;departures:number;interest:number;jobs:number;agency:number};
export type DistrictMarket={at:number;market:Partial<Record<Group,MarketLine>>;sellers:MarketSeller[];population:number;complete:boolean;life?:DistrictLife};

function districtLife(reports:Report[]):DistrictLife|undefined{
 if(!reports.some(r=>r.residentProfiles))return;
 const totals:DistrictLife={profiles:{},complaints:0,departures:0,interest:0,jobs:0,agency:0};
 for(const r of reports){
  for(const [profile,count] of Object.entries(r.residentProfiles??{}) as [ResidentProfile,number][])
   totals.profiles[profile]=(totals.profiles[profile]??0)+count;
  for(const d of Object.values(r.rooms)){
   if(d.housing){
    totals.complaints+=d.housing.complaints;totals.departures+=d.housing.departures;
    totals.interest=Math.max(totals.interest,d.housing.interest);
   }
   totals.jobs+=Math.max(0,d.jobs-d.staff-(d.mall?.staffAgency??0));
   totals.agency+=d.mall?.staffAgency??0;
  }
 }
 return totals;
}
// Publish only the previous settled day's public metrics for active members of the caller's district.
export function publicDistrictMarket(w:World,id:string):DistrictMarket|null{
 const viewer=w.members.find(p=>p.id===id&&p.status==='active');if(!viewer)return null;
 const district=w.districts[viewer.district];const at=district.lastSettledAt??district.nextAt-(district.dayLengthMs??LEGACY_DAY);if(!GROUPS.every(k=>district.market[k]))return null;
 const members=w.members.filter(p=>p.district===viewer.district&&p.status==='active');const sellers:MarketSeller[]=[];
 for(const p of members){const r=p.economy.report;if(r?.at!==at||!r.participation)continue;sellers.push({id:p.id,identity:{...p.identity},playerProfile:playerIdentity(w.playerProfiles?.[p.id]),population:r.population,jobs:r.jobs,employed:r.employed,groups:r.participation});}
 // A member may have left since the settlement, or a saved report may predate this patch.
 // Never silently normalize the remaining members' shares to 100%.
 const complete=sellers.length===members.filter(p=>p.economy.report?.at===at).length&&GROUPS.every(k=>sellers.reduce((n,p)=>n+p.groups[k].sold,0)===district.market[k].sold&&sellers.reduce((n,p)=>n+p.groups[k].capacity,0)===district.market[k].capacity);
 return {at,market:district.market,sellers,population:sellers.reduce((n,p)=>n+p.population,0),complete,
  life:districtLife(members.flatMap(p=>p.economy.report?.at===at?[p.economy.report]:[]))};
}
export function marketShare(sold:number,total:number){return total>0?100*sold/total:null;}
export function marketOpportunity(line:MarketLine){const unmet=Math.max(0,line.demand-line.sold),shortage=Math.max(0,line.demand-line.capacity),idle=Math.max(0,line.capacity-line.sold);return {unmet,shortage,idle,coverage:line.demand?100*line.sold/line.demand:null,utilization:line.capacity?100*line.sold/line.capacity:null,kind:line.demand===0?'no-demand':shortage>0?'shortage':unmet>0?'unmet':'covered'};}
export function localDistrictMarket(report:Report|null,id:string,identity:Identity,profile:PlayerIdentity):DistrictMarket|null{if(!report)return null;return {at:report.at,market:report.market,sellers:report.participation?[{id,identity,playerProfile:profile,population:report.population,jobs:report.jobs,employed:report.employed,groups:report.participation}]:[],population:report.population,complete:!!report.participation};}
