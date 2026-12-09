import {LEGACY_DAY} from './day-clock.ts';
import {GROUPS,profile,type Classes,type Group,type MarketLine,type MarketParticipationMap,type Report} from './economy.ts';
import {roomType} from './catalog.ts';
import type {Identity,World} from './world.ts';
import {playerIdentity,type PlayerIdentity} from './player-identity.ts';
import type {ResidentProfile} from './tower-operations.ts';
export type MarketSeller={id:string;identity:Identity;playerProfile:PlayerIdentity;population:number;jobs:number;employed:number;groups:MarketParticipationMap};
type DistrictLife={profiles:Partial<Record<ResidentProfile,number>>;complaints:number;departures:number;interest:number;jobs:number;agency:number};
export type DistrictTrade={
 buyers:Classes;external:number;hourly?:number[];
 queue?:{arrived:number;served:number;left:number;redirected:number;started:number;wait:number};
 stock?:{tracked:number;empty:number};
};
export type DistrictMarket={at:number;market:Partial<Record<Group,MarketLine>>;sellers:MarketSeller[];population:number;complete:boolean;
 life?:DistrictLife;trade?:Partial<Record<Group,DistrictTrade>>;ownTrade?:Partial<Record<Group,DistrictTrade>>};

export function aggregateTrade(reports:readonly Report[]){
 const trade:NonNullable<DistrictMarket['trade']>={};
 const group=(key:Group)=>trade[key]??={buyers:[0,0,0],external:0};
 const prepared=new Map<string,Group>();
 for(const report of reports){
  for(const key of GROUPS){
   const line=report.participation?.[key],sales=report.salesByHour?.[key];
   if(line?.sold)line.classSales.forEach((count,i)=>group(key).buyers[i]+=count);
   if(sales?.length===24){
    const hours=group(key).hourly??=Array<number>(24).fill(0);
    sales.forEach((count,i)=>hours[i]+=count);
   }
  }
  for(const [id,room] of Object.entries(report.rooms)){
   const stock=report.supply?.stores[id];
   if(!room.externalSales&&!room.customerQueue&&!stock?.target)continue;
   let key=prepared.get(id);
   if(!key){
    const type=roomType(id.split(':')[2]);
    if(type?.kind!=='business'||profile(type).office)continue;
    key=profile(type).group;prepared.set(id,key);
   }
   const data=group(key);
   data.external+=room.externalSales??0;
   if(room.customerQueue){
    const q=data.queue??={arrived:0,served:0,left:0,redirected:0,started:0,wait:0};
    q.arrived+=room.customerQueue.arrived;q.served+=room.customerQueue.served;
    q.left+=room.customerQueue.left;q.redirected+=room.customerQueue.redirected;
    q.started+=room.customerQueue.started;q.wait+=room.customerQueue.waitTotal;
   }
   if(stock?.target){
    const summary=data.stock??={tracked:0,empty:0};
    summary.tracked++;if(stock.outOfStock)summary.empty++;
   }
  }
 }
 return trade;
}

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
// Publish the last settlement. Seller rows and the viewer's detail are available in their own district.
export function publicDistrictMarket(w:World,id:string,districtId?:number):DistrictMarket|null{
 const viewer=w.members.find(p=>p.id===id&&p.status==='active');if(!viewer)return null;
 const d=districtId??viewer.district,district=w.districts[d];if(!district)return null;
 const at=district.lastSettledAt??district.nextAt-(district.dayLengthMs??LEGACY_DAY);if(!GROUPS.every(k=>district.market[k]))return null;
 const members=w.members.filter(p=>p.district===d&&p.status==='active');const sellers:MarketSeller[]=[];
 for(const p of members){const r=p.economy.report;if(r?.at!==at||!r.participation)continue;sellers.push({id:p.id,identity:{...p.identity},playerProfile:playerIdentity(w.playerProfiles?.[p.id]),population:r.population,jobs:r.jobs,employed:r.employed,groups:r.participation});}
 // A member may have left since the settlement, or a saved report may predate this patch.
 // Never silently normalize the remaining members' shares to 100%.
 const complete=sellers.length===members.filter(p=>p.economy.report?.at===at).length&&GROUPS.every(k=>sellers.reduce((n,p)=>n+p.groups[k].sold,0)===district.market[k].sold&&sellers.reduce((n,p)=>n+p.groups[k].capacity,0)===district.market[k].capacity);
 const reports=members.flatMap(p=>p.economy.report?.at===at?[p.economy.report]:[]);
 const own=d===viewer.district;
 return {at,market:district.market,sellers:own?sellers:[],population:reports.reduce((n,r)=>n+r.population,0),complete,
  life:districtLife(reports),trade:aggregateTrade(reports),ownTrade:own&&viewer.economy.report?.at===at?aggregateTrade([viewer.economy.report]):undefined};
}
export function marketShare(sold:number,total:number){return total>0?100*sold/total:null;}
export function marketOpportunity(line:MarketLine){const unmet=Math.max(0,line.demand-line.sold),shortage=Math.max(0,line.demand-line.capacity),idle=Math.max(0,line.capacity-line.sold);return {unmet,shortage,idle,coverage:line.demand?100*line.sold/line.demand:null,utilization:line.capacity?100*line.sold/line.capacity:null,kind:line.demand===0?'no-demand':shortage>0?'shortage':unmet>0?'unmet':'covered'};}
export function localDistrictMarket(report:Report|null,id:string,identity:Identity,profile:PlayerIdentity):DistrictMarket|null{
 if(!report)return null;
 const trade=aggregateTrade([report]);
 return {at:report.at,market:report.market,sellers:report.participation?[{id,identity,playerProfile:profile,population:report.population,jobs:report.jobs,employed:report.employed,groups:report.participation}]:[],population:report.population,complete:!!report.participation,life:districtLife([report]),trade,ownTrade:trade};
}
