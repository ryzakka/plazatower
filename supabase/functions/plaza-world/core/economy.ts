import {DAY,LEGACY_DAY,nextDay} from './day-clock.ts';
import {dailyStock,stockCommodity,planSupply,warehouseCapacity,normalizeInventory,type Inventory,type SupplyReport,stockTotal as stockTotalForRoom} from './supply-chain.ts';
import {mobilityRecorder} from './district-mobility.ts';
import {DEFAULT_POLICY,type EconomicPolicy} from './economic-policy.ts';
import {facility,goodsFamily,facilityUnits} from './facilities.ts';
import {roomProfile,utilityLoad,housingMix} from './room-profile.ts';
import {type Building,type Room,type Result} from './building.ts';
import {roomType,type RoomType} from './catalog.ts';
import {type Game,settle} from './construction.ts';
import {type Management,simulate,roomKey,setting,prune,BALANCE,UTILITIES,source,theme} from './management.ts';
export {DAY};
export const INSOLVENCY=86_400_000, MAX_OFFLINE=7*INSOLVENCY;
export const GROUPS=['food','daily','health','services','leisure','shopping','luxury'] as const;
export type Group=typeof GROUPS[number];
export const LABELS:Record<Group,string>={food:'Makanan & minuman',daily:'Kebutuhan sehari-hari',health:'Kesehatan',services:'Layanan',leisure:'Hiburan & pendidikan',shopping:'Belanja & gaya hidup',luxury:'Kemewahan'};
const TIER:Record<Group,0|1|2>={food:0,daily:0,health:0,services:1,leisure:1,shopping:1,luxury:2};
const FREQUENCY:Record<Group,number>={food:1.4,daily:.65,health:.12,services:.23,leisure:.3,shopping:.26,luxury:.12};
export type Classes=[number,number,number];
export interface MarketLine {demand:number;capacity:number;sold:number;spent:number}
export interface RoomDay {occupants:number;classes:Classes;staff:number;jobs:number;capacity:number;sold:number;revenue:number;expense:number;activity:number;productivity:number}
export interface MarketParticipation {outlets:number;capacity:number;sold:number;priceWeight:number;classSales:Classes}
export type MarketParticipationMap=Record<Group,MarketParticipation>;
export const emptyParticipation=():MarketParticipationMap=>Object.fromEntries(GROUPS.map(k=>[k,{outlets:0,capacity:0,sold:0,priceWeight:0,classSales:[0,0,0]}])) as MarketParticipationMap;
export interface Report {supply?:SupplyReport;taxRate?:number;participation?:MarketParticipationMap;day:number;at:number;population:number;classes:Classes;jobs:number;employed:number;housingCapacity:number;satisfaction:number;income:number;expenses:number;utility:number;relaxation:number;tax:number;net:number;market:Record<Group,MarketLine>;rooms:Record<string,RoomDay>;rate:number;districtConsumption?:{classes:Classes;spent:Classes;remaining:Classes;primaryFulfillment:Classes}}
export type RoomLedger={day:number;revenue:number;expense:number;sold:number;occupants:number};
export interface Economy {dayLengthMs?:number;inventory?:Inventory;roomHistory?:Record<string,RoomLedger[]>;version:1;global:number;day:number;nextAt:number;lastAt:number;negativeSince:number|null;bankrupt:boolean;residents:Record<string,Classes>;prices:Record<string,number>;activity:Record<string,number>;report:Report|null;history:{day:number;net:number;tax:number;balance:number}[];totalTax:number;taxGlobal?:number;rate:number;skippedMs:number}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const sum=(a:number[])=>a.reduce((s,n)=>s+n,0);
const emptyClasses=():Classes=>[0,0,0];
const marketEmpty=()=>Object.fromEntries(GROUPS.map(k=>[k,{demand:0,capacity:0,sold:0,spent:0}])) as Record<Group,MarketLine>;
const newRoom=():RoomDay=>({occupants:0,classes:emptyClasses(),staff:0,jobs:0,capacity:0,sold:0,revenue:0,expense:0,activity:0,productivity:0});
export function newEconomy(now:number):Economy{return {version:1,global:0,day:0,dayLengthMs:DAY,nextAt:now+DAY,lastAt:now,negativeSince:null,bankrupt:false,residents:{},prices:{},activity:{},report:null,history:[],totalTax:0,taxGlobal:0,rate:100,skippedMs:0};}
export const profile=roomProfile;
export function priceBounds(t:RoomType,level:number){const p=profile(t);const base=p.price;return {min:Math.max(1,Math.round(base*.5)),base,max:Math.round(base*2*(1+(level-1)*.15))};}
export function price(e:Economy,m:Management,r:Room){const t=roomType(r.type)!;const q=priceBounds(t,setting(m,r).level);return clamp(e.prices[roomKey(r)]??q.base,q.min,q.max);}
export function setPrice(e:Economy,m:Management,r:Room,n:number):Result{const t=roomType(r.type)!;if(e.bankrupt||!['housing','business'].includes(t.kind))return {ok:false,reason:'Harga tidak dapat diubah.'};const q=priceBounds(t,setting(m,r).level);if(!Number.isSafeInteger(n)||n<q.min||n>q.max)return {ok:false,reason:`Harga harus ${q.min}–${q.max} L.`};e.prices[roomKey(r)]=n;return {ok:true};}
export function pruneEconomy(e:Economy,b:Building){const valid=new Set(b.rooms.map(roomKey));for(const dict of [e.residents,e.prices,e.activity,e.roomHistory??{},e.inventory??{},e.report?.supply?.stores??{},e.report?.supply?.warehouses??{}])for(const k of Object.keys(dict))if(!valid.has(k))delete dict[k];}
export function recordRoomHistory(e:Economy,rooms:Record<string,RoomDay>){const history=e.roomHistory??={};for(const [k,d] of Object.entries(rooms)){const a=history[k]??=[];a.push({day:e.day,revenue:d.revenue,expense:d.expense,sold:d.sold,occupants:d.occupants});if(a.length>7)a.shift();}}
function addPeople(c:Classes,n:number,t:RoomType,level:number){const weights=housingMix(t).map(v=>v/100);const middle=clamp(weights[1]+(level-1)*.04,0,1);const high=clamp(weights[2]+(level-1)*.025,0,1-middle);for(let i=0;i<n;i++){const target=[1-middle-high,middle,high];let k=0;for(let j=1;j<3;j++)if(target[j]*(sum(c)+1)-c[j]>target[k]*(sum(c)+1)-c[k])k=j;c[k]++;}}
function removePeople(c:Classes,n:number){for(let i=0;i<n&&sum(c)>0;i++){const k=c.indexOf(Math.max(...c));c[k]--;}}
function allocate<T>(items:T[],count:number,cap:(v:T)=>number,weight:(v:T)=>number,apply:(v:T,n:number)=>void){let remaining=Math.max(0,Math.floor(count));const left=items.map(v=>({v,c:Math.max(0,Math.floor(cap(v))),w:Math.max(0,weight(v))}));while(remaining>0){const active=left.filter(x=>x.c>0&&x.w>0);const total=sum(active.map(x=>x.w));if(!total)break;const start=remaining;for(const x of active){const n=Math.min(x.c,remaining,Math.floor(start*x.w/total));if(n){apply(x.v,n);x.c-=n;remaining-=n;}}if(remaining===start){active.sort((a,b)=>b.w-a.w);const x=active[0];apply(x.v,1);x.c--;remaining--;}}return count-remaining;}
// Local test mode and online mode use the same economic engine.
export function settleDay(g:Game,m:Management,e:Economy,at:number){settleDistrict([{game:g,management:m,economy:e}],at);return e.report!;}

export interface DistrictMember {id?:string;game:Game; management:Management; economy:Economy; economyLevel?:number; projectBonus?:number; satisfactionBonus?:number}
export function settleDistrict(members:DistrictMember[],at:number,policy:Readonly<EconomicPolicy>=DEFAULT_POLICY,recordMobility=false,supplyEnabled=true){
 const market=marketEmpty(), totalClasses=emptyClasses();const priorPopulation=sum(members.map(x=>x.economy.report?.population??0));const priorDistrictEmployment=priorPopulation?sum(members.map(x=>x.economy.report?.employed??0))/priorPopulation:0;
 const contexts=members.map(({id,game:g,management:m,economy:e,economyLevel=0,projectBonus=0,satisfactionBonus=0})=>{
 const b=g.building;prune(m,b);pruneEconomy(e,b);const ordered=b.rooms.slice().sort((a,c)=>a.f-c.f||a.x-c.x);const st=simulate(b,m,e.activity);const rooms:Record<string,RoomDay>={};const classes=emptyClasses();let housingCapacity=0;
 const prior=e.report?.satisfaction??65;
 // Housing occupancy evolves slowly, even after loss of access. Closed homes lose occupants; they do not generate rent.
 for(const r of ordered){const t=roomType(r.type)!;const k=roomKey(r);const s=st.rooms.get(k)!;const d=rooms[k]=newRoom();if(t.kind!=='housing')continue;const c=e.residents[k]??emptyClasses();const cap=Math.floor(profile(t).housing*s.capacityFactor);d.capacity=cap;const q=priceBounds(t,s.level);if(s.active){housingCapacity+=cap;const attraction=clamp((s.comfort+s.relax+s.synergy)/100*(q.base/price(e,m,r))*(.4+.6*prior/100),0,1.5);const target=Math.min(cap,Math.round(cap*clamp(attraction,.12,1)));if(sum(c)<target)addPeople(c,Math.min(target-sum(c),Math.max(1,Math.ceil(cap*policy.populationGrowth))),t,s.level);else if(sum(c)>target)removePeople(c,Math.min(sum(c)-target,Math.max(1,Math.ceil(cap*.06))));}else removePeople(c,Math.max(1,Math.ceil(cap*.15)));if(sum(c)>cap)removePeople(c,sum(c)-cap);if(sum(c)>0&&e.day%7===6){const priorEmployment=priorDistrictEmployment;const move=prior>=78&&priorEmployment>=.35?1:prior<45||priorEmployment<.1&&prior<60?-1:0;if(move===1){if(c[0]){c[0]--;c[1]++;}else if(c[1]){c[1]--;c[2]++;}}else if(move===-1){if(c[2]){c[2]--;c[1]++;}else if(c[1]){c[1]--;c[0]++;}}}e.residents[k]=c;d.occupants=sum(c);d.classes=[...c];for(let i=0;i<3;i++)classes[i]+=c[i];d.activity=clamp(d.occupants/Math.max(1,cap),0,1);if(s.active){d.revenue=d.occupants*price(e,m,r);d.expense=Math.round(t.width*6*s.operatingFactor);d.productivity=Math.round(d.activity*100);}}
 const population=sum(classes);for(let i=0;i<3;i++)totalClasses[i]+=classes[i];
 return {id,g,m,e,b,ordered,st,rooms,classes,population,housingCapacity,economyLevel,projectBonus,satisfactionBonus,participation:emptyParticipation()};});
 for(const c of contexts)for(const s of c.st.rooms.values())s.qualityFactor*=1+c.projectBonus/100;
 const businesses=contexts.flatMap(c=>c.ordered.filter(r=>roomType(r.type)!.kind==='business'&&c.st.rooms.get(roomKey(r))!.active).map(r=>({c,r,t:roomType(r.type)!,s:c.st.rooms.get(roomKey(r))!,d:c.rooms[roomKey(r)],p:profile(roomType(r.type)!),cost:price(c.e,c.m,r)})));
 for(const a of businesses)a.d.jobs=Math.round(a.t.width*a.p.staff*a.s.capacityFactor);
 const population=sum(totalClasses), jobs=sum(businesses.map(a=>a.d.jobs));
 const employed=allocate(businesses,Math.min(Math.floor(population*.65),jobs),a=>a.d.jobs,a=>a.d.jobs*a.s.qualityFactor*(a.s.comfort+a.s.relax)/100,(a,n)=>a.d.staff+=n);
 const employment=population?employed/population:0, baseBudget=[68,116,210].map(n=>n*policy.purchasingPower);
 // Aggregate rent by class; each resident's purchasing power appears only once.
 const rentByClass=[0,0,0];for(const c of contexts)for(const r of c.ordered){const d=c.rooms[roomKey(r)];if(d.occupants&&d.revenue)for(let i=0;i<3;i++)rentByClass[i]+=d.classes[i]*price(c.e,c.m,r);}
 const budgets=totalClasses.map((n,i)=>Math.max(0,Math.floor(n*baseBudget[i]*(1+employment*.55)-rentByClass[i])));
 // Attribution is observational only. The collective budget and actual sales stay unchanged.
 const mobility=recordMobility&&contexts.every(c=>!!c.id)?mobilityRecorder(contexts.map(c=>({id:c.id!,population:c.population,budgets:c.classes.map((n,i)=>Math.max(0,n*baseBudget[i]*(1+employment*.55)-c.ordered.reduce((rent,r)=>{const d=c.rooms[roomKey(r)];return rent+(d.occupants&&d.revenue?d.classes[i]*price(c.e,c.m,r):0);},0)))})),at):undefined;
 if(mobility)for(const a of businesses)mobility.work(a.c.id!,a.r,a.d.staff);
 for(const {t,p,s,d,cost,c} of businesses){const labor=d.jobs===0?1:.35+.65*d.staff/d.jobs;const efficiency=clamp(labor*(s.comfort+s.relax+s.synergy)/100*s.qualityFactor,0,1.35);d.productivity=Math.round(efficiency*100);d.capacity=p.office?d.jobs:Math.floor(t.width*p.capacity*s.capacityFactor*efficiency*p.hours/16*policy.serviceCapacity);if(p.office){d.sold=d.staff;d.revenue=d.sold*cost;d.activity=d.jobs?d.staff/d.jobs:0;}}
 // Daily opening inventory limits sales. Compatible warehouse stock refills the store only as needed.
 const supplyPlans=new Map<typeof contexts[number],ReturnType<typeof planSupply>>();
 if(supplyEnabled)for(const c of contexts){const own=businesses.filter(a=>a.c===c&&!a.p.office&&!!stockCommodity(a.t.id,a.p.key,a.p.group));const warehouses=c.ordered.flatMap(r=>{const f=facility(roomType(r.type)!);const s=c.st.rooms.get(roomKey(r))!;return f?.kind==='storage'&&s.active?[{key:roomKey(r),capacity:warehouseCapacity(facilityUnits(f,s.level))}]:[];});const plan=planSupply(c.e.inventory,warehouses,own.map(a=>({key:roomKey(a.r),commodity:stockCommodity(a.t.id,a.p.key,a.p.group)!,direct:dailyStock(a.d.capacity),capacity:a.d.capacity})), c.st.facilities.loading,Math.floor(at/DAY));supplyPlans.set(c,plan);for(const a of own){const s=plan.stores[roomKey(a.r)];a.d.capacity=s.direct+s.reserved;}}
 for(const {t,p,s,d,cost,c} of businesses)if(!p.office){market[p.group].capacity+=d.capacity;const line=c.participation[p.group];line.outlets++;line.capacity+=d.capacity;line.priceWeight+=d.capacity*cost/priceBounds(t,s.level).base;}
 // Each class has one finite spending wallet. Reserve budget across groups within a tier,
 // then redistribute unused allowance. Primary groups are always serviced before secondary/tertiary.
 const weights=[[.76,.22,.02],[.55,.34,.11],[.37,.37,.26]];
 const primaryRequested=[0,0,0],primarySold=[0,0,0];
 const spentByClass:Classes=[0,0,0];
 for(let tier=0;tier<3;tier++)for(let ci=0;ci<3;ci++){
  const fulfilled=tier===0?1:primaryRequested[ci]?primarySold[ci]/primaryRequested[ci]:1;
  const disposable=budgets[ci];
  const allowance=tier===0?disposable:Math.min(disposable,Math.floor(totalClasses[ci]*baseBudget[ci]*(1+employment*.55)*weights[ci][tier]*(tier===1?.35+.65*fulfilled:.15+.85*fulfilled)+(tier===1?disposable*.12*fulfilled:0)));
  let left=allowance;
  const groups=GROUPS.filter(k=>TIER[k]===tier).map(group=>{
   const requested=Math.round(totalClasses[ci]*FREQUENCY[group]*(tier===2?[.2,.7,2.2][ci]:tier===1?[.65,1,1.6][ci]:1));
   market[group].demand+=requested;
   if(tier===0)primaryRequested[ci]+=requested;
   const candidates=businesses.filter(a=>!a.p.office&&a.p.group===group);
   const baseline=candidates.length?sum(candidates.map(a=>priceBounds(a.t,a.s.level).base))/candidates.length:1;
   return {group,requested,remaining:requested,candidates,weight:requested*baseline};
  });
  const purchase=(entry:typeof groups[number],budget:number)=>{
   let spent=0;
   while(entry.remaining>0&&budget>spent){
    const weighted=entry.candidates.filter(a=>a.d.sold<a.d.capacity&&a.cost<=budget-spent).map(a=>({a,w:(a.d.capacity-a.d.sold)*a.s.qualityFactor*(a.s.comfort+a.s.relax+a.s.synergy)/100/(1+Math.abs(ci-a.p.segment)*.65)*priceBounds(a.t,a.s.level).base/a.cost}));
    const total=sum(weighted.map(x=>x.w));if(!total)break;const start=entry.remaining;
    // Allocate whole proportional quotas first. For fractional remainders, rotate equal
    // priorities by settlement day instead of giving every scarce sale to the first outlet.
    const offset=(Math.floor(at/DAY)+ci+GROUPS.indexOf(entry.group))%weighted.length;
    const ordered=weighted.map(({a,w},i)=>({a,quota:start*w/total,tie:(i-offset+weighted.length)%weighted.length}));
    const buy=(a:typeof businesses[number],requested:number)=>{const n=Math.min(entry.remaining,a.d.capacity-a.d.sold,Math.floor((budget-spent)/a.cost),requested);if(n<=0)return;mobility?.sale(a.c.id!,entry.group,a.r,n,a.cost,ci);a.d.sold+=n;a.d.revenue+=n*a.cost;market[entry.group].sold+=n;market[entry.group].spent+=n*a.cost;const line=a.c.participation[entry.group];line.sold+=n;line.classSales[ci]+=n;spent+=n*a.cost;entry.remaining-=n;if(tier===0)primarySold[ci]+=n;};
    ordered.sort((x,y)=>y.quota-x.quota||x.tie-y.tie);for(const x of ordered)buy(x.a,Math.floor(x.quota));
    ordered.sort((x,y)=>(y.quota%1)-(x.quota%1)||y.quota-x.quota||x.tie-y.tie);for(const x of ordered){if(!entry.remaining)break;buy(x.a,1);}
    if(entry.remaining===start)break;
   }
   return spent;
  };
  const totalWeight=sum(groups.map(g=>g.weight));
  for(const entry of groups){const allocation=totalWeight?Math.floor(allowance*entry.weight/totalWeight):0;left-=purchase(entry,Math.min(left,allocation));}
  // Spend leftover where demand and capacity remain; no money is created by the second pass.
  for(const entry of groups)left-=purchase(entry,left);
  const spent=allowance-left;budgets[ci]-=spent;spentByClass[ci]+=spent;
 }

 for(const {t,s,d,c} of businesses){d.expense=Math.round((t.width*profile(t).fixed*s.operatingFactor+d.revenue*profile(t).variable*(1-(goodsFamily(profile(t).key)?c.st.facilities.discount:0)))*(1-.03*c.economyLevel));d.activity=clamp(d.sold/Math.max(1,d.capacity),0,1);}
 const primary=GROUPS.filter(k=>TIER[k]===0),needs=sum(primary.map(k=>market[k].demand)),fulfilled=needs?sum(primary.map(k=>market[k].sold))/needs:0;
 for(const c of contexts){const {g,m,e,b,ordered,st,rooms,classes,population,housingCapacity,satisfactionBonus}=c;const own=businesses.filter(a=>a.c===c);const jobs=sum(own.map(a=>a.d.jobs)),employed=sum(own.map(a=>a.d.staff));const comfort=population?ordered.reduce((n,r)=>{const d=rooms[roomKey(r)],s=st.rooms.get(roomKey(r))!;return n+d.occupants*(s.active?clamp(s.comfort+s.relax+s.synergy,0,130):20);},0)/population/100:0;const satisfaction=population?Math.round(clamp(35+fulfilled*35+comfort*20+employment*15+satisfactionBonus,0,100)):0;
 const supply=supplyPlans.get(c)?.finish(Object.fromEntries(Object.entries(rooms).map(([k,d])=>[k,d.sold])));if(supply)e.inventory=supply.inventory;
 // Reserve utility capacity from previous actual load; bill active rooms' actual load, capped by reserved usage. Newly rising demand is reflected on the next day.
 let utility=0;for(const r of ordered){const t=roomType(r.type)!;const k=roomKey(r);const s=st.rooms.get(k)!;const d=rooms[k];if(t.kind==='relaxation')d.activity=s.active?clamp(population/(t.width*20),0,1):0;if(t.kind==='utility'&&!source(t))d.activity=s.active?clamp(population/(t.width*25),0,1):0;if(!s.active)continue;const support=facility(t);if(support)d.expense=support.daily;if(supply&&support?.kind==='storage'){const w=supply.report.warehouses[k];d.activity=w?.capacity?stockTotalForRoom(w.stock)/w.capacity:0;}else if(supply&&support?.kind==='loading')d.activity=supply.report.loadingBonus?Math.min(1,supply.report.loadingUsed/Math.max(1,supply.report.loadingBonus)):0;const a=d.activity;const actual=utilityLoad(t,a,s.capacityFactor);const isTransport=['lift','escalator'].includes(t.kind);for(const u of UTILITIES)utility+=Math.min(s.used[u],isTransport?s.used[u]:actual[u])*BALANCE.tariff[u]*(t.kind==='business'?profile(t).hours/24:1);}
 for(const d of Object.values(rooms))d.expense=Math.round(d.expense*policy.operatingCost);utility=Math.round(Math.round(utility)*policy.operatingCost);const relaxation=Math.round(st.dailyRelax*policy.operatingCost);const income=sum(Object.values(rooms).map(d=>d.revenue));const expenses=sum(Object.values(rooms).map(d=>d.expense))+utility+relaxation;const tax=Math.floor(Math.max(0,income-expenses)*policy.taxRate);const net=income-expenses-tax;g.local+=net;e.taxGlobal=(e.taxGlobal??e.totalTax/(e.rate||100))+tax/(e.rate||100);e.totalTax+=tax;e.day++;e.activity=Object.fromEntries(Object.entries(rooms).map(([k,d])=>[k,d.activity]));
 e.report={supply:supply?.report,taxRate:policy.taxRate,participation:c.participation,day:e.day,at,population,classes,jobs,employed,housingCapacity,satisfaction,income,expenses,utility,relaxation,tax,net,market,rooms,rate:e.rate,districtConsumption:{classes:[...totalClasses],spent:[...spentByClass],remaining:[...budgets] as Classes,primaryFulfillment:primaryRequested.map((n,i)=>n?Math.round(100*primarySold[i]/n):0) as Classes}};recordRoomHistory(e,rooms);e.history.push({day:e.day,net,tax,balance:g.local});if(e.history.length>30)e.history.shift();updateDebt(g,e,at);}
 const productivity=businesses.length?sum(businesses.map(a=>a.d.productivity))/businesses.length/100:0;
 const count=sum(contexts.map(c=>c.ordered.length));const stability=contexts.length?contexts.filter(c=>c.e.report!.net>=0).length/contexts.length:0;
 const strength=clamp(.35*productivity+.25*fulfilled+.20*Math.min(1,count/100)+.15*stability+.05*Math.min(1,population/500),0,1);
 const rate=Math.round(clamp(120-70*strength,50,120));for(const c of contexts){c.e.rate=rate;c.e.report!.rate=rate;}return {market,rate,population,mobility:mobility?.finish()};
}
export function updateDebt(g:Game,e:Economy,now:number){if(e.bankrupt)return;if(g.local>=0)e.negativeSince=null;else if(e.negativeSince===null)e.negativeSince=now;if(e.negativeSince!==null&&now-e.negativeSince>=INSOLVENCY){e.bankrupt=true;g.jobs=[];}}
export function advance(g:Game,m:Management,e:Economy,now:number){e.dayLengthMs??=LEGACY_DAY;let finished=0,failed=0,days=0;now=Math.max(e.lastAt,Math.floor(now));const end=Math.min(now,e.lastAt+MAX_OFFLINE);while(!e.bankrupt){const debt=e.negativeSince===null?Infinity:e.negativeSince+INSOLVENCY;const job=Math.min(Infinity,...g.jobs.map(j=>j.ends));const at=Math.min(e.nextAt,job,debt);if(at>end)break;updateDebt(g,e,at);if(e.bankrupt)break;const r=settle(g,at);finished+=r.finished;failed+=r.failed;if(e.nextAt<=at){settleDay(g,m,e,at);Object.assign(e,nextDay(at,end,e.dayLengthMs));days++;}}if(now>end){e.skippedMs+=now-end;e.nextAt+=now-end;if(e.negativeSince!==null&&!e.bankrupt)e.negativeSince+=now-end;for(const j of g.jobs){j.started+=now-end;j.ends+=now-end;}}e.lastAt=now;return {finished,failed,days};}
export type Direction='LG'|'GL';
export function exchangeQuote(e:Economy,d:Direction,n:number){if(!Number.isSafeInteger(n)||n<=0)return 0;return Math.floor(d==='LG'?n*93/(100*e.rate):n*e.rate*93/100);}
export function exchange(g:Game,e:Economy,d:Direction,n:number,now:number):Result{if(e.bankrupt)return {ok:false,reason:'Gedung bangkrut.'};const output=exchangeQuote(e,d,n);if(!output||!Number.isSafeInteger(output))return {ok:false,reason:'Nominal terlalu kecil atau tidak valid.'};if(d==='LG'){if(g.local<n||!Number.isSafeInteger(e.global+output))return {ok:false,reason:'Saldo tidak cukup atau melebihi batas.'};g.local-=n;e.global+=output;}else{if(e.global<n||!Number.isSafeInteger(g.local+output))return {ok:false,reason:'Saldo tidak cukup atau melebihi batas.'};e.global-=n;g.local+=output;}updateDebt(g,e,now);return {ok:true};}
export function decodeEconomy(v:unknown):Economy{if(!v||typeof v!=='object')throw Error('Ekonomi tidak valid');const e=v as Economy;const ints=[e.global,e.day,e.nextAt,e.lastAt,e.totalTax,e.rate,e.skippedMs];if(e.version!==1||ints.some(n=>!Number.isSafeInteger(n)||n<0)||e.rate<50||e.rate>120||e.nextAt<=e.lastAt&&!e.bankrupt||typeof e.bankrupt!=='boolean'||(e.negativeSince!==null&&(!Number.isSafeInteger(e.negativeSince)||e.negativeSince>e.lastAt))||!e.residents||!e.prices||!e.activity||!Array.isArray(e.history)||e.history.length>30)throw Error('Format ekonomi tidak valid');for(const c of Object.values(e.residents))if(!Array.isArray(c)||c.length!==3||c.some(n=>!Number.isSafeInteger(n)||n<0||n>1000))throw Error('Populasi tidak valid');for(const n of Object.values(e.prices))if(!Number.isSafeInteger(n)||n<=0)throw Error('Harga tidak valid');for(const n of Object.values(e.activity))if(!Number.isFinite(n)||n<0||n>1)throw Error('Aktivitas tidak valid');if(e.report&&(!e.report.market||!e.report.rooms||!Array.isArray(e.report.classes)||e.report.classes.length!==3||GROUPS.some(k=>!e.report!.market[k])))throw Error('Laporan tidak valid');if(e.inventory!==undefined)e.inventory=normalizeInventory(e.inventory);return e;}
