import type {RetentionSample} from './building-reputation.ts';
import type {QueueSeating} from './waiting-rooms.ts';
import {buildingHoursAt,openingWindows,overlappingHours,hoursIn,opensAt,type OpeningWindow} from './building-hours.ts';
import {LEAD_BONUS} from './resident-career.ts';
import {householdComfort,districtDemand,rememberBuyer,teamSkill,type NeighborhoodEffects} from './neighborhood.ts';
import {mallOpening,mallPolicyAt,mallUnitPolicy,ownerCounter,trackStockout,type StockoutShift} from './mall-policy.ts';
import {campaignOn,FAST_SERVICE_RATE,FEVER_SECONDS,FEVER_VISIT_LIMIT,FEVER_VISITS_PER_SHOP,FLOOR_VISIT_SHARE,MALL_EVENTS,feverArrivals,serviceGroup,VISITOR_DISCOUNT,VISITOR_PROMO_RATE,type FeverWindow} from './building-effect-shop.ts';
import {BRAND_AD_SHARE,operatingPartnership,recordBrandSales} from './brand-licenses.ts';
import {managerMultiplier} from './manager-catalog.ts';
import {recordDailyFinance,type DayLedger} from './finance.ts';
import {BASE_EXCHANGE_RATE,LOCAL_CURRENCY,formatCurrency,indexedExchangeRate,isLegacyRate,normalizeExchangeRate,validExchangeRate,type Currency} from './currency.ts';
import {initializePeople,readPeople,settlePeople,shopJobs,type People,type Resident} from './people.ts';
import {supportHousehold,openResidentPeriod,payResidentPurchase,releaseResidentPurchase,reserveResidentPurchase,residentAccounts,residentAvailable,residentWage,settleRenewalArrears,withdrawResidentPurchase,type ResidentAccounts,type ResidentPurchase} from './resident-finances.ts';
import {advanceResources,enableResources,finishRepairs,reserveLeft,inventoryCount,merchandise,resourceLayout,restockDailyShops,sellFromStock,settleResources,startAutomaticRepairs,starterLeft,takeHaulExpense} from './resources.ts';
import {newQueue,advanceQueue,queueStats,queueCorridor,regularQueueHasSpace,receiveRedirect,finishQueue,type CustomerQueue,type QueueStats,type CustomerClass} from './customer-queue.ts';
import {recordVisitorCue,trimVisitorMoves,visitorFacility,visitorId,visitorNeeds,type VisitorMovement} from './visitor-needs.ts';
import {DAY,LEGACY_DAY,nextDay} from './day-clock.ts';
import {enterMall,markMallBuyer,newMallAttendance,outsideTripBatch,virtualVisitHour,
 type HousingTurnover,type MallAttendance,type OutsideStops,type OutsideVisitPlan,type TrackedTrip,type VisitOrigin} from './tower-attendance.ts';
import {dailyStock,stockCommodity,planSupply,warehouseCapacity,normalizeInventory,type Inventory,type StoreSupply,type SupplyReport,stockTotal as stockTotalForRoom} from './supply-chain.ts';
import {mobilityRecorder,splitVisits,type MobilityHours} from './district-mobility.ts';
import {DEFAULT_POLICY,type EconomicPolicy} from './economic-policy.ts';
import {facility,goodsFamily,facilityUnits} from './facilities.ts';
import {roomProfile,utilityLoad,housingCapacity} from './room-profile.ts';
import {type Building,type Room,type Result} from './building.ts';
import {roomType,type RoomType} from './catalog.ts';
import {type Game,settle} from './construction.ts';
import {externalVisits,type Management,type RoomStatus,type Utility,simulate,roomKey,setting,prune,BALANCE,UTILITIES,source,theme} from './management.ts';
import type {BuildingPermit} from './building-permits.ts';
import {assessResident,leaseRenewalDue,commercialCoverage,housingServices,mallLayout,residentAmenityComfort,RESIDENT_PROFILES,type HousingDay,type HousingDepartureReason,type MallDay,type HousingIssue,type ResidentProfile} from './tower-operations.ts';
import {jobProfession,professionOf} from './resident-career.ts';
import {allocateHousingFees,housingPolicyAt,housingShare,leaseOffer,queueHousingPolicy,readPolicySection,wifiLevel,WIFI_COST,type HousingLease,type HousingMeter} from './housing-policy.ts';
import {housingClass,readHousingApplications,settleHousingApplications,type HousingApplications} from './housing-applications.ts';
import type {JobStaffPlan} from './district-jobs.ts';
import {WASTE_ALERT_LOAD} from './floor-services.ts';
export {DAY};
export const INSOLVENCY=86_400_000, MAX_OFFLINE=7*INSOLVENCY;
export const GROUPS=['food','daily','health','services','leisure','shopping','luxury'] as const;
export type Group=typeof GROUPS[number];
export const LABELS:Record<Group,string>={food:'Makanan & minuman',daily:'Kebutuhan sehari-hari',health:'Kesehatan',services:'Layanan',leisure:'Hiburan & pendidikan',shopping:'Belanja & gaya hidup',luxury:'Kemewahan'};
const TIER:Record<Group,0|1|2>={food:0,daily:0,health:0,services:1,leisure:1,shopping:1,luxury:2};
const FREQUENCY:Record<Group,number>={food:1.4,daily:.65,health:.12,services:.23,leisure:.3,shopping:.26,luxury:.12};
export type Classes=[number,number,number];
export interface MarketLine {demand:number;capacity:number;sold:number;spent:number}
export interface RoomDay {customers?:number[];occupants:number;classes:Classes;staff:number;jobs:number;capacity:number;sold:number;revenue:number;expense:number;fixedExpense?:number;payroll?:number;utilityExpense?:number;activity:number;productivity:number;externalSales?:number;eventSales?:number;adSales?:number;externalUnit?:number;saleClasses?:Classes;customerQueue?:QueueStats;housing?:HousingDay;mall?:MallDay}
export interface MarketParticipation {outlets:number;capacity:number;sold:number;priceWeight:number;classSales:Classes}
export type MarketParticipationMap=Record<Group,MarketParticipation>;
export const emptyParticipation=():MarketParticipationMap=>Object.fromEntries(GROUPS.map(k=>[k,{outlets:0,capacity:0,sold:0,priceWeight:0,classSales:[0,0,0]}])) as MarketParticipationMap;
export type HourlySales=Partial<Record<Group,number[]>>;
export interface Report {mallAttendance?:MallAttendance;housingTurnover?:HousingTurnover;salesByHour?:HourlySales;residentProfiles?:Partial<Record<ResidentProfile,number>>;supply?:SupplyReport;taxRate?:number;participation?:MarketParticipationMap;day:number;at:number;population:number;classes:Classes;jobs:number;employed:number;housingCapacity:number;satisfaction:number;income:number;expenses:number;utility:number;utilityCosts?:Record<Utility,number>;relaxation:number;haulExpense?:number;tax:number;net:number;market:Record<Group,MarketLine>;rooms:Record<string,RoomDay>;rate:number;districtConsumption?:{classes:Classes;spent:Classes;remaining:Classes;primaryFulfillment:Classes;primaryRequested?:Classes}}
export type RoomLedger={day:number;revenue:number;expense:number;sold:number;occupants:number};
export interface Economy {removedResidents?:number;housingRents?:Record<string,number>;housingApplications?:HousingApplications;housingWelcomeOfferIssued?:true;people?:People;liveDay?:LiveDay;dayLengthMs?:number;inventory?:Inventory;roomHistory?:Record<string,RoomLedger[]>;version:1;global:number;day:number;nextAt:number;lastAt:number;negativeSince:number|null;bankrupt:boolean;residents:Record<string,Classes>;prices:Record<string,number>;activity:Record<string,number>;report:Report|null;history:DayLedger[];totalTax:number;taxGlobal?:number;rate:number;skippedMs:number}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const sum=(a:number[])=>a.reduce((s,n)=>s+n,0);
const emptyClasses=():Classes=>[0,0,0];
const marketEmpty=()=>Object.fromEntries(GROUPS.map(k=>[k,{demand:0,capacity:0,sold:0,spent:0}])) as Record<Group,MarketLine>;
const newRoom=():RoomDay=>({occupants:0,classes:emptyClasses(),staff:0,jobs:0,capacity:0,sold:0,revenue:0,expense:0,activity:0,productivity:0});
export function newEconomy(now:number):Economy{return {version:1,global:0,day:0,dayLengthMs:DAY,nextAt:now+DAY,lastAt:now,negativeSince:null,bankrupt:false,residents:{},prices:{},activity:{},report:null,history:[],totalTax:0,taxGlobal:0,rate:BASE_EXCHANGE_RATE,skippedMs:0};}
export const profile=roomProfile;
export function priceBounds(t:RoomType,level:number){const base=profile(t).price;
 const increase=t.kind==='housing'?0:(level-1)*.15;
 return {min:Math.max(1,Math.round(base*.5)),base,max:Math.round(base*2*(1+increase))};}
export function price(e:Economy,m:Management,r:Room){const t=roomType(r.type)!,level=setting(m,r).level,q=priceBounds(t,level);
 // Saved housing tariffs can retain a value set under the earlier upgrade rules.
 const existingMax=t.kind==='housing'?Math.round(q.base*2*(1+(level-1)*.15)):q.max;
 return clamp(e.prices[roomKey(r)]??(t.kind==='housing'?e.housingRents?.[r.type]:undefined)??q.base,q.min,existingMax);}
export function setPrice(e:Economy,m:Management,r:Room,n:number,currency:Currency=LOCAL_CURRENCY):Result{const t=roomType(r.type)!;if(e.bankrupt||!['housing','business'].includes(t.kind))return {ok:false,reason:'Harga tidak dapat diubah.'};const q=priceBounds(t,setting(m,r).level);if(!Number.isSafeInteger(n)||n<q.min||n>q.max)return {ok:false,reason:`Harga harus ${formatCurrency(q.min,currency)}–${formatCurrency(q.max,currency)}.`};e.prices[roomKey(r)]=n;return {ok:true};}
function preserveHousingLeases(p:DistrictMember,operatingCost:number){
 initializePeople(p);
 const {game,management:m,economy:e}=p;
 const terms=housingPolicyAt(m.housingPolicy,e.day+1),wifi=wifiLevel(terms,p.research?.housingWifi??0);
 const rooms=new Map(game.building.rooms.filter(r=>roomType(r.type)?.kind==='housing').map(r=>[roomKey(r),r]));
 for(const person of e.people?.residents??[]){
  const room=rooms.get(person.home);
  if(room&&person.lease?.home!==person.home)person.lease=leaseOffer(person.home,price(e,m,room),terms,wifi,operatingCost);
 }
}
export function changeHousingPolicy(p:DistrictMember,room:Room|undefined,op:Record<string,unknown>,operatingCost=1,currency:Currency=LOCAL_CURRENCY):Result{
 const no=(reason:string):Result=>({ok:false,reason});
 const e=p.economy,m=p.management;
 if(e.bankrupt||p.buildingPermit!=='housing'&&p.buildingPermit!=='mall')return no('Kebijakan ini tersedia untuk menara aktif.');
 if(p.buildingPermit==='mall'&&(op.action!=='housingPolicy'||op.section!=='maintenance'&&op.section!=='waste'))
  return no('Pengaturan ini memerlukan izin Menara Hunian.');
 if(op.action==='housingPolicy'){
  const key=op.section;
  if(key!=='utilities'&&key!=='wifi'&&key!=='waste'&&key!=='maintenance'&&key!=='arrears')return no('Pilih kebijakan hunian.');
  const terms=readPolicySection(key,op.value);
  if(!terms)return no('Rincian kebijakan tidak valid.');
  const wifi=key==='wifi'?readPolicySection('wifi',op.value):undefined;
  if(wifi?.level!==null&&wifi?.level!==undefined&&wifi.level>(p.research?.housingWifi??0))return no('Selesaikan riset Wi-Fi untuk tingkat ini.');
  const waste=key==='waste'?readPolicySection('waste',op.value):undefined;
  if(waste?.floor!==undefined&&waste.floor!==null&&!p.game.building.cells.some(c=>c.f===waste.floor))return no('Pilih lantai yang sudah dibangun.');
  if(p.buildingPermit==='housing')preserveHousingLeases(p,operatingCost);
  m.housingPolicy=queueHousingPolicy(m.housingPolicy,e.day+1,e.day+2,key,terms);
  return {ok:true};
 }
 if(op.action!=='housingRentType'&&op.action!=='housingRentUnit')return no('Tindakan tarif tidak tersedia.');
 const inherited=op.value===null;
 const type=op.action==='housingRentType'&&typeof op.type==='string'?roomType(op.type):room&&roomType(room.type);
 if(type?.kind!=='housing')return no('Pilih jenis atau unit hunian.');
 if(!inherited){
  const {min,max}=priceBounds(type,1);
  if(typeof op.value!=='number'||!Number.isSafeInteger(op.value)||op.value<min||op.value>max)
   return no(`Harga harus ${formatCurrency(min,currency)}–${formatCurrency(max,currency)}.`);
 }
 preserveHousingLeases(p,operatingCost);
 if(op.action==='housingRentType'){
  const defaults=e.housingRents??={};
  if(inherited)delete defaults[type.id];
  else defaults[type.id]=Number(op.value);
 }else if(room){
  if(inherited)delete e.prices[roomKey(room)];
  else e.prices[roomKey(room)]=Number(op.value);
 }
 return {ok:true};
}
export function pruneEconomy(e:Economy,b:Building){
 const valid=new Set(b.rooms.map(roomKey));
 if(e.liveDay){
  for(const [k,s] of Object.entries(e.liveDay.sales))if(!valid.has(k))s.cancelled=true;
  const supply=e.liveDay.supply;
  if(supply){
   for(const [k,w] of Object.entries(supply.warehouses))if(!valid.has(k)){
    const n=stockTotalForRoom(e.inventory?.[k]);
    w.returned+=n;
    supply.returned+=n;
    w.stock={};
   }
   supply.stock=Object.entries(e.inventory??{}).filter(([k])=>valid.has(k))
    .reduce((n,[,v])=>n+stockTotalForRoom(v),0);
  }
 }
 for(const [k,counts] of Object.entries(e.residents))if(!valid.has(k)){
  const removed=sum(counts);
  if(removed)e.removedResidents=(e.removedResidents??0)+removed;
 }
 const keyed=[e.residents,e.prices,e.activity,e.housingApplications??{},e.roomHistory??{},e.inventory??{},e.report?.supply?.stores??{},e.report?.supply?.warehouses??{}];
 for(const dict of keyed)for(const k of Object.keys(dict))if(!valid.has(k))delete dict[k];
}
export function recordRoomHistory(e:Economy,rooms:Record<string,RoomDay>){const history=e.roomHistory??={};for(const [k,d] of Object.entries(rooms)){const a=history[k]??=[];a.push({day:e.day,revenue:d.revenue,expense:d.expense,sold:d.sold,occupants:d.occupants});if(a.length>7)a.shift();}}
function addPeople(counts:Classes,arrivals:number,t:RoomType,seed:string){
 for(let i=0;i<arrivals;i++)counts[housingClass(t,`${seed}/${i}`)]++;
}
function removePeople(c:Classes,n:number){for(let i=0;i<n&&sum(c)>0;i++){const k=c.indexOf(Math.max(...c));c[k]--;}}
function allocate<T>(items:T[],count:number,cap:(v:T)=>number,weight:(v:T)=>number,apply:(v:T,n:number)=>void){let remaining=Math.max(0,Math.floor(count));const left=items.map(v=>({v,c:Math.max(0,Math.floor(cap(v))),w:Math.max(0,weight(v))}));while(remaining>0){const active=left.filter(x=>x.c>0&&x.w>0);const total=sum(active.map(x=>x.w));if(!total)break;const start=remaining;for(const x of active){const n=Math.min(x.c,remaining,Math.floor(start*x.w/total));if(n){apply(x.v,n);x.c-=n;remaining-=n;}}if(remaining===start){active.sort((a,b)=>b.w-a.w);const x=active[0];apply(x.v,1);x.c--;remaining--;}}return count-remaining;}
// Local test mode and online mode use the same economic engine.
export function settleDay(g:Game,m:Management,e:Economy,at:number,finances=false){
 settleDistrict([{game:g,management:m,economy:e}],at,DEFAULT_POLICY,false,true,false,at-1,finances);
 return e.report!;
}

export interface DistrictMember {neighborhood?:NeighborhoodEffects;id?:string;joinedAt?:number;buildingPermit?:BuildingPermit;research?:Readonly<Record<string,number>>;game:Game; management:Management; economy:Economy; economyLevel?:number; projectBonus?:number; satisfactionBonus?:number; jobStaff?:JobStaffPlan}
type SettlementPolicy=Readonly<EconomicPolicy>&{baseExchangeRate?:number};
function serviceSpeed(m:Management,room:RoomType,day:number){
 const effect=campaignOn(m.effects,'service',day);
 return effect&&effect.target===serviceGroup(room)?.id?1+FAST_SERVICE_RATE:1;
}
function housingMeter(t:RoomType,s:RoomStatus,
 occupants:number,cap:number,wifi:0|1|2,monitoring:boolean,operatingCost:number):HousingMeter{
 if(!s.active||!occupants)return {power:0,water:0,wifi:0};
 const demand=utilityLoad(t,clamp(occupants/Math.max(1,cap),0,1),s.capacityFactor,s.level);
 const efficiency=(monitoring ? .92 : 1)*operatingCost;
 return {power:Math.floor(Math.min(s.used.power,demand.power)*BALANCE.tariff.power*efficiency),
  water:Math.floor(Math.min(s.used.water,demand.water)*BALANCE.tariff.water*efficiency),wifi:Math.round(WIFI_COST[wifi]*operatingCost)};
}
export function settleDistrict(members:DistrictMember[],at:number,policy:SettlementPolicy=DEFAULT_POLICY,recordMobility=false,supplyEnabled=true,capture=false,operatingAt=at-1,finances=false){
 members.forEach(initializePeople);
 const market=marketEmpty(), totalClasses=emptyClasses();const priorPopulation=sum(members.map(x=>x.economy.report?.population??0));const priorDistrictEmployment=priorPopulation?sum(members.map(x=>x.economy.report?.employed??0))/priorPopulation:0;
 const mallReports=members.flatMap(m=>m.buildingPermit==='mall'&&m.economy.report?[m.economy.report]:[]);
 const serviceCoverage=Object.fromEntries(GROUPS.map(group=>[group,sum(mallReports.map(r=>{
  const line=r.participation?.[group];
  return line?Math.min(line.capacity,line.sold*2):0;
 }))]));
 const housingInterest=commercialCoverage(serviceCoverage,sum(mallReports.map(r=>r.employed)),priorPopulation);
 const contexts=members.map(({id,buildingPermit,neighborhood, research={},game:g,management:m,economy:e,economyLevel=0,projectBonus=0,satisfactionBonus=0},index)=>{
 const b=g.building;prune(m,b);pruneEconomy(e,b);const ordered=b.rooms.slice().sort((a,c)=>a.f-c.f||a.x-c.x);if(!capture)finishRepairs(b,m,at);const st=simulate(b,m,e.activity,operatingAt);if(!capture)advanceResources(g,m,st,at);const rooms:Record<string,RoomDay>={};const classes=emptyClasses();let activeHousingCapacity=0;
 const prior=e.report?.satisfaction??65;
 const terms=buildingPermit==='housing'?housingPolicyAt(m.housingPolicy,e.day+1):undefined;
 const publicHours=buildingHoursAt(m.buildingHours,e.day+1);
 const mallPolicy=buildingPermit==='mall'?mallPolicyAt(m.mallPolicy,e.day+1,m.agencyOptOut):undefined;
 const turnover:HousingTurnover|undefined=terms?{arrivals:0,departures:e.removedResidents??0,renewed:0,due:0}:undefined;
 delete e.removedResidents;
 const outside:OutsideVisitPlan|undefined=capture&&mallPolicy?{stops:{},unassigned:{ordinary:0,event:0}}:undefined;
 const wifi=terms?wifiLevel(terms,research.housingWifi??0):0;
 const monitoring=!!terms&&!!research.housingMonitoring;
 const assessHome=terms?housingServices(b,m,st,{...research,housingWifi:wifi}):undefined;
 const amenities=assessHome?residentAmenityComfort(b,st):undefined;
 const departing=new Set<string>(),households=new Map<string,Resident[]>();
 const renewalPayments=new Map<string,number>(),departurePayments=new Map<string,number>();
 if(assessHome)for(const person of e.people?.residents??[]){
  const group=households.get(person.home)??[];
  group.push(person);households.set(person.home,group);
 }
 for(const r of ordered){
  const t=roomType(r.type)!,k=roomKey(r),s=st.rooms.get(k)!,d=rooms[k]=newRoom();
  if(t.kind!=='housing')continue;
  const c=e.residents[k]??emptyClasses(),cap=housingCapacity(t,s.level),base=priceBounds(t,s.level).base,rent=price(e,m,r);
  const before=sum(c);
  let arrivals=0;
  let offer:HousingLease|undefined;
  const comfort=s.comfort+s.relax+s.synergy+(neighborhood?.comfort??0);
  d.capacity=cap;
  let offerCost=rent;
  if(assessHome&&terms){
   const meter=housingMeter(t,s,Math.max(1,sum(c)),cap,wifi,monitoring,policy.operatingCost);
   offer=leaseOffer(k,rent,terms,wifi,policy.operatingCost);
   offerCost+=housingShare(meter,offer,sum(c));
   const issues=assessHome(r,s,offerCost/base);
   let total=0,count=0,complaints=0,departures=0;
   const retention:RetentionSample={due:0,renewed:0,assessed:0,recurring:0};
   const departuresByReason:Partial<Record<HousingDepartureReason,number>>={};
   for(const person of households.get(k)??[]){
    if(!person.life)continue;
    const renewal=leaseRenewalDue(person.life,e.day+1,operatingAt);
    const existing=person.lease?.home===k?person.lease:offer;
    const payment=renewal?settleRenewalArrears(person,at,existing):undefined;
    const contract=renewal?offer:existing;
    const totalCost=contract.rent+housingShare(meter,contract,sum(c));
    const household=neighborhood?.households[person.id];
    const extra=household?householdComfort(household.family):0;
    const assessment=assessResident(person.life,assessHome(r,s,totalCost/base),comfort+extra+(amenities?.[person.life.profile]??0),housingInterest,e.day+1,monitoring,operatingAt);
    retention.assessed++;
    if(assessment.life.complaints>=2)retention.recurring++;
    if(renewal)retention.due++;
    const oldCost=existing.rent+housingShare(meter,existing,sum(c));
    const unaffordableRenewal=renewal&&totalCost>oldCost*1.18&&assessment.life.satisfaction<58;
    const reason=unaffordableRenewal?'rentIncrease':payment?.blocksRenewal?'arrears':assessment.leaving?'conditions':undefined;
    if(reason&&c[person.life.class]>0){
     c[person.life.class]--;
     departing.add(person.id);
     departures++;
     departuresByReason[reason]=(departuresByReason[reason]??0)+1;
     if(payment?.paid)departurePayments.set(k,(departurePayments.get(k)??0)+payment.paid);
     continue;
    }
    if(renewal)retention.renewed++;
    if(payment)renewalPayments.set(person.id,payment.paid);
    person.lease=contract;
    person.life=assessment.life;
    count++;total+=person.life.satisfaction;complaints+=Number(person.life.complaints>0);
   }
   d.housing={issues:(Object.keys(issues) as HousingIssue[]).filter(k=>!!issues[k]),
    satisfaction:count?Math.round(total/count):0,complaints,departures,interest:housingInterest,retention,
    ...(departures?{departuresByReason}:undefined)};
  }
  let interested=0;
  if(s.active){
   activeHousingCapacity+=cap;
   const attraction=comfort/100*base/offerCost*(.4+.6*prior/100)*(1+(d.housing?.interest??0)/100);
   const target=Math.min(cap,Math.round(cap*clamp(attraction,.12,1)));
   if(sum(c)<target&&!d.housing?.departures){
    interested=Math.min(target-sum(c),Math.max(1,Math.ceil(cap*policy.populationGrowth*managerMultiplier(m.managers,'arrivals',t))));
    if(!offer)addPeople(c,interested,t,`${id??index}/${k}/${at}`);
   }else if(!assessHome&&sum(c)>target)removePeople(c,Math.min(sum(c)-target,Math.max(1,Math.ceil(cap*.06))));
  }else if(!assessHome)removePeople(c,Math.max(1,Math.ceil(cap*.15)));
  if(sum(c)>cap)removePeople(c,sum(c)-cap);
  if(sum(c)>0&&e.day%7===6){
   const move=prior>=78&&priorDistrictEmployment>=.35?1:prior<45||priorDistrictEmployment<.1&&prior<60?-1:0;
   if(move===1){if(c[0]){c[0]--;c[1]++;}else if(c[1]){c[1]--;c[2]++;}}
   else if(move===-1){if(c[2]){c[2]--;c[1]++;}else if(c[1]){c[1]--;c[0]++;}}
  }
  if(offer)arrivals=settleHousingApplications(members[index],t,c,{lease:offer,capacity:cap,active:s.active,interested,comfort,now:capture?operatingAt:at});
  e.residents[k]=c;d.occupants=sum(c);d.classes=[...c];for(let i=0;i<3;i++)classes[i]+=c[i];
  if(turnover){
   turnover.arrivals+=arrivals;
   turnover.departures+=before+arrivals-d.occupants;
   turnover.renewed+=d.housing?.retention?.renewed??0;
   turnover.due+=d.housing?.retention?.due??0;
  }
  d.activity=clamp(d.occupants/Math.max(1,cap),0,1);
  if(s.active){d.revenue=d.occupants*rent;d.expense=Math.round(t.width*6*s.operatingFactor);d.productivity=Math.round(d.activity*100);}
 }
 if(departing.size&&e.people)e.people.residents=e.people.residents.filter(person=>!departing.has(person.id));
 const population=sum(classes);for(let i=0;i<3;i++)totalClasses[i]+=classes[i];
 const layout=buildingPermit==='mall'||!buildingPermit&&MALL_EVENTS.some(id=>!!m.effects?.campaigns[id])?mallLayout(b,m,st,operatingAt):undefined;
 const promo=campaignOn(m.effects,'discount',e.day);
 const sale=layout&&campaignOn(m.effects,'sale',e.day);
 const venue=layout&&MALL_EVENTS.flatMap(id=>{
  const target=campaignOn(m.effects,id,e.day)?.target;
  const status=target?st.rooms.get(target):undefined;
  const room=status?.active?ordered.find(room=>roomKey(room)===target):undefined;
  return room&&status?[{floor:room.f,factor:id==='concert'?1.5:1,level:status.level}]:[];
 })[0];
 return {id,index,neighborhood,g,m,e,b,ordered,st,rooms,classes,population,housingCapacity:activeHousingCapacity,economyLevel,projectBonus,satisfactionBonus,participation:emptyParticipation(),
  profileDemand:!!assessHome,monitoring,terms,wifi,mallPolicy,publicHours,renewalPayments,departurePayments,turnover,outside,
  layout,promo,sale,venue};});
 for(const c of contexts)for(const s of c.st.rooms.values())s.qualityFactor*=1+c.projectBonus/100;
 const businesses=contexts.flatMap(c=>{
  const counter=c.mallPolicy&&ownerCounter(c.b,c.mallPolicy);
  return c.ordered.filter(r=>roomType(r.type)!.kind==='business'&&c.st.rooms.get(roomKey(r))!.active).map(r=>{
   const key=roomKey(r),t=roomType(r.type)!,p=profile(t);
   const rules=c.mallPolicy&&!p.office?mallUnitPolicy(c.mallPolicy,key,p.group):undefined;
   const opening=mallOpening(rules?.shift??'standard',p),hours=hoursIn(overlappingHours(c.publicHours,opening));
   const owner=!!(hours&&counter&&roomKey(counter)===key&&rules?.owner);
   return {c,r,t,s:c.st.rooms.get(key)!,d:c.rooms[key],p,cost:price(c.e,c.m,r),rules,opening,hours,owner};
  });
 });
 for(const a of businesses)a.d.jobs=a.hours>0&&!a.owner?shopJobs(a.r,a.s.capacityFactor):0;
 const population=sum(totalClasses);
 const assignments=settlePeople(members,businesses.map(({c,r,s,d})=>{
  const key=roomKey(r),job=members[c.index].jobStaff?.shops[key];
  return {building:c.id??(c.index?'local-'+c.index:'local'),key,need:d.jobs,
   weight:d.jobs*s.qualityFactor*(s.comfort+s.relax)/100,reserved:job?.reserved,hires:job?.hires.map(h=>h.resident)};
 }), (shops,remaining)=>allocate(shops,remaining,shop=>shop.need-shop.staff.length,shop=>shop.weight,(shop,n)=>{shop.target+=n;}),
 new Set(members.flatMap(member=>member.jobStaff?.held??[])));
 assignments.forEach((shop,i)=>{businesses[i].d.staff=shop.staff.length;});
 const employed=sum(businesses.map(a=>a.d.staff));
 const employment=population?employed/population:0, baseBudget=[68,116,210].map(n=>n*policy.purchasingPower);
 const demandWeights=GROUPS.map(()=>emptyClasses());
 const profileCounts=contexts.map(()=>({} as Partial<Record<ResidentProfile,number>>));
 for(const c of contexts)for(const person of c.e.people?.residents??[]){
  if(!person.life)continue;
  const counts=profileCounts[c.index],profile=person.life.profile;
  counts[profile]=(counts[profile]??0)+1;
  const preference=RESIDENT_PROFILES[profile].demand;
  for(const [i,group] of GROUPS.entries())demandWeights[i][person.life.class]+=c.profileDemand?preference[group]:1;
 }
 const rentByClass=[0,0,0];
 const shoppers:Resident[][]=[[],[],[]];
 const purchases=contexts.map(()=>new Map<string,ResidentPurchase[][]>());
 const wages=new Map<string,number>();
 const payroll=new Map<RoomDay,number>();
 const skill=new Map<RoomDay,number>();
 const supervisors=new Set<RoomDay>();
 const residents=new Map(members.flatMap(member=>(member.economy.people?.residents??[]).map(person=>[person.id,person] as const)));
 if(finances||contexts.some(c=>c.terms))for(const [i,shop] of assignments.entries()){
  const {c,r,t,d}=businesses[i],job=members[c.index].jobStaff?.shops[roomKey(r)];
  const contracted=new Map(job?.hires.map(h=>[h.resident,h.salary]));
  let total=0,qualified=0;
  for(const id of shop.staff){
   const agreed=contracted.get(id),person=residents.get(id);
   wages.set(id,agreed??residentWage(t));total+=agreed??0;
   if(agreed&&person&&professionOf(person)===jobProfession(t))qualified++;
  }
  if(job?.hires.some(h=>h.lead&&shop.staff.includes(h.resident)))supervisors.add(d);
  if(total)payroll.set(d,total);
  if(qualified)skill.set(d,qualified);
 }
 for(const c of contexts){
  const households=new Map<string,Resident[]>();
  if(finances||c.terms)for(const person of c.e.people?.residents??[]){
   const home=households.get(person.home)??[];
   home.push(person);
   households.set(person.home,home);
  }
  for(const r of c.ordered){
   const k=roomKey(r),d=c.rooms[k];
   const paidOnDeparture=c.departurePayments.get(k)??0;
   if(!d.occupants&&!paidOnDeparture)continue;
   const rent=d.revenue?price(c.e,c.m,r):0;
   if(!finances&&!c.terms){
    for(let i=0;i<3;i++)rentByClass[i]+=d.classes[i]*rent;
    continue;
   }
   d.revenue=paidOnDeparture;
   const people=households.get(k)??[];
   const terms=c.terms;
   const meter=terms&&housingMeter(roomType(r.type)!,c.st.rooms.get(k)!,d.occupants,d.capacity,c.wifi,c.monitoring,policy.operatingCost);
   const contracts=terms&&people.map(person=>{
    if(person.lease?.home!==k)person.lease=leaseOffer(k,price(c.e,c.m,r),terms,c.wifi,policy.operatingCost);
    return person.lease;
   });
   const fees=meter&&contracts?allocateHousingFees(meter,contracts):[];
   const billing=meter&&d.housing?(d.housing.billing={...meter,rentPaid:0,feesPaid:0,arrears:0,arrearsPaid:paidOnDeparture}):undefined;
   for(const [index,person] of people.entries()){
    const i=person.life?.class??0;
    const lease=contracts&&contracts[index];
    const invoice=lease?{fees:fees[index],lease,renewalArrearsPaid:c.renewalPayments.get(person.id)}:undefined;
    openResidentPeriod(person,at,wages.get(person.id)??person.career?.outside??0,rent&&lease?lease.rent:rent,baseBudget[i],invoice);
   }
   if(terms&&c.neighborhood)for(const person of people){
    const household=c.neighborhood.households[person.id];
    if(!household?.family)continue;
    const mate=people.find(x=>x.id===household.partner);
    if(person.finance&&mate?.finance)supportHousehold(person.finance,mate.finance);
   }
   for(const [index,person] of people.entries()){
    const i=person.life?.class??0,lease=contracts&&contracts[index],account=person.finance!;
    shoppers[i].push(person);
    const amount=account.rentPaid+(lease?(account.feesPaid??0)+(account.arrearsPaid??0):0);
    d.revenue+=amount;
    rentByClass[i]+=amount;
    if(billing){
     billing.rentPaid+=account.rentPaid;
     billing.feesPaid+=account.feesPaid??0;
     billing.arrears+=account.arrears??0;
     billing.arrearsPaid+=account.arrearsPaid??0;
    }
   }
  }
 }
 const balances=finances?residentAccounts(members):undefined;
 const shopperCursors=[0,0,0];
 const budgets=totalClasses.map((n,i)=>{
  const demand=Math.max(0,Math.floor(n*baseBudget[i]*(1+employment*.55)-rentByClass[i]));
  return finances?Math.min(demand,shoppers[i].reduce((sum,p)=>sum+residentAvailable(p.finance!),0)):demand;
 });
 // Attribution is observational only. The collective budget and actual sales stay unchanged.
 const mobility=recordMobility&&contexts.every(c=>!!c.id)?mobilityRecorder(contexts.map(c=>({id:c.id!,population:c.population,budgets:c.classes.map((n,i)=>Math.max(0,n*baseBudget[i]*(1+employment*.55)-c.ordered.reduce((rent,r)=>{const d=c.rooms[roomKey(r)];return rent+(d.occupants&&d.revenue?d.classes[i]*price(c.e,c.m,r):0);},0)))})),at):undefined;
 const origins=mobility?residentOrigins(members):undefined;
 if(mobility&&origins)
  for(const {c,r,d} of businesses)mobility.work(c.id!,r,d.staff,staffOrigins(origins,c.e.people?.staff[roomKey(r)]));
 for(const {r,t,p,s,d,cost,c,rules,opening,hours,owner} of businesses){
  if(c.layout&&!p.office){
   const unfilled=d.jobs-d.staff;
   const staffAgency=!(rules?.agency??!c.m.agencyOptOut)?0:Math.min(unfilled,Math.ceil(d.jobs*.25));
   const service=c.st.floorServices.get(r.f);
   const campaignPressure=c.sale||c.venue?.floor===r.f?5:c.promo?.target===roomKey(r)?3:0;
   const peak=Math.round(campaignPressure*clamp(c.e.activity[roomKey(r)]??0,0,1));
   const crowd=Math.max(0,t.width*(c.e.day%7>=5?4:2)+peak-c.layout.toilets*2-c.layout.seats)+Math.min(6,c.layout.deliveryQueue*2);
   const relief=Math.round(Math.min(8,crowd)*(service?.security.coverage??0));
   const waste=(service?.waste??0)>=WASTE_ALERT_LOAD?4:0;
   d.mall={zoning:c.layout.foodCourt(r,t)?8:0,passing:c.layout.passBy(r,t)?10:0,staffAgency,
    agencyCost:Math.round(staffAgency*Math.ceil(residentWage(t)*1.35)*hours/p.hours),
    ...(owner?{owner:true}:undefined),crowd:crowd-relief+waste,eventVisits:0,deliveryQueue:c.layout.deliveryQueue};
  }
  const staff=d.staff+(d.mall?.staffAgency??0);
  const unattended=c.mallPolicy&&!owner&&!staff&&d.jobs>0&&!p.office&&p.key!=='automatic'&&p.key!=='vending';
  const labor=unattended?0:owner ? .85 : d.jobs===0?1:.35+.65*staff/d.jobs;
  const experience=1+((d.mall?.zoning??0)-Math.min(18,d.mall?.crowd??0))/100;
  const skilled=1+.1*(skill.get(d)??0)/Math.max(1,d.jobs)+teamSkill(c.neighborhood?.staff,c.e.people?.staff[roomKey(r)])/100;
  const leadership=supervisors.has(d)?1+LEAD_BONUS/100:1;
  const efficiency=clamp(leadership*labor*(s.comfort+s.relax+s.synergy)/100*s.qualityFactor*experience*skilled,0,1.35);
  d.productivity=Math.round(efficiency*100);
  d.capacity=p.office?d.jobs:Math.floor(t.width*p.capacity*s.capacityFactor*efficiency*hours/16*policy.serviceCapacity*managerMultiplier(c.m.managers,'sales',t)*serviceSpeed(c.m,t,c.e.day));
  if(p.office){d.sold=Math.round(d.staff*hours/opening.hours);d.revenue=d.sold*cost;d.activity=d.jobs?d.staff/d.jobs:0;}
 }
 const serviceByTower=new Map(contexts.map(c=>[c,businesses.filter(a=>a.c===c&&!a.p.office).reduce((n,a)=>n+a.d.capacity,0)]));
 // Daily opening inventory limits sales. Compatible warehouse stock refills the store only as needed.
 const supplyPlans=new Map<typeof contexts[number],ReturnType<typeof planSupply>>();
 if(supplyEnabled)for(const c of contexts){if(c.m.resources)continue;const own=businesses.filter(a=>a.c===c&&!a.p.office&&!!stockCommodity(a.t.id,a.p.key,a.p.group));const warehouses=c.ordered.flatMap(r=>{const f=facility(roomType(r.type)!);const s=c.st.rooms.get(roomKey(r))!;return f?.kind==='storage'&&s.active?[{key:roomKey(r),capacity:warehouseCapacity(facilityUnits(f,s.level))}]:[];});const plan=planSupply(c.e.inventory,warehouses,own.map(a=>({key:roomKey(a.r),commodity:stockCommodity(a.t.id,a.p.key,a.p.group)!,direct:dailyStock(a.d.capacity),capacity:a.d.capacity})), c.st.facilities.loading,Math.floor(at/DAY));supplyPlans.set(c,plan);for(const a of own){const s=plan.stores[roomKey(a.r)];a.d.capacity=s.direct+s.reserved;}}
 const managed=new Map<typeof contexts[number],SupplyReport>();
 for(const c of contexts){
  if(!c.m.resources)continue;
  const {storage}=resourceLayout(c.b,c.m,c.st);
  const stores:Record<string,StoreSupply>={};
  const report:SupplyReport={manual:true,stores,warehouses:{},capacity:storage.reduce((n,w)=>n+w.capacity,0),stock:inventoryCount(c.m.resources,storage),received:0,issued:0,returned:0,loadingBonus:0,loadingUsed:0,direct:0,reserved:0,uncovered:0};
  managed.set(c,report);
  const forecast={...c.m,resources:structuredClone(c.m.resources)};
  for(const a of businesses.filter(a=>a.c===c)){
   const goods=merchandise(a.r.type);
   if(!goods)continue;
   const direct=starterLeft(c.m,a.r), target=a.d.capacity;
   const reserved=reserveLeft(forecast,storage,a.r);
   if(!capture)a.d.capacity=sellFromStock(forecast,storage,a.r,target).sold;
   stores[roomKey(a.r)]={commodity:goods.commodity,direct,target,reserved,used:0,sold:0,remaining:direct,outOfStock:direct+reserved===0,serviceLimitReached:false};
  }
 }
 for(const {t,p,s,d,cost,c} of businesses)if(!p.office){market[p.group].capacity+=d.capacity;const line=c.participation[p.group];line.outlets++;line.capacity+=d.capacity;line.priceWeight+=d.capacity*cost/priceBounds(t,s.level).base;}
 // Class limits guide demand by group. A named purchase also reserves individual funds.
 // Primary groups get the first opportunity to use each class's daily allowance.
 const weights=[[.76,.22,.02],[.55,.34,.11],[.37,.37,.26]];
 const primaryRequested:Classes=[0,0,0],primarySold:Classes=[0,0,0];
 const spentByClass:Classes=[0,0,0];
 for(let tier=0;tier<3;tier++)for(let ci=0;ci<3;ci++){
  const fulfilled=tier===0?1:primaryRequested[ci]?primarySold[ci]/primaryRequested[ci]:1;
  const disposable=budgets[ci];
  const allowance=tier===0?disposable:Math.min(disposable,Math.floor(totalClasses[ci]*baseBudget[ci]*(1+employment*.55)*weights[ci][tier]*(tier===1?.35+.65*fulfilled:.15+.85*fulfilled)+(tier===1?disposable*.12*fulfilled:0)));
  let left=allowance;
  const groups=GROUPS.filter(k=>TIER[k]===tier).map(group=>{
   const requested=Math.round(demandWeights[GROUPS.indexOf(group)][ci]*FREQUENCY[group]*(tier===2?[.2,.7,2.2][ci]:tier===1?[.65,1,1.6][ci]:1));
   market[group].demand+=requested;
   if(tier===0)primaryRequested[ci]+=requested;
   const candidates=businesses.filter(a=>!a.p.office&&a.p.group===group);
   const baseline=candidates.length?sum(candidates.map(a=>priceBounds(a.t,a.s.level).base))/candidates.length:1;
   return {group,requested,remaining:requested,candidates,weight:requested*baseline};
  });
  const purchase=(entry:typeof groups[number],budget:number)=>{
   let spent=0;
   while(entry.remaining>0&&budget>spent){
    const weighted=entry.candidates.filter(a=>a.d.sold<a.d.capacity&&a.cost<=budget-spent).map(a=>({a,w:(a.d.capacity-a.d.sold)*a.s.qualityFactor*(a.s.comfort+a.s.relax+a.s.synergy)/100/(1+Math.abs(ci-a.p.segment)*.65)*priceBounds(a.t,a.s.level).base/a.cost*(1+(a.d.mall?.passing??0)/100)*districtDemand(a.c.neighborhood,roomKey(a.r),a.p.group)}));
    const total=sum(weighted.map(x=>x.w));if(!total)break;const start=entry.remaining;
    // Allocate whole proportional quotas first. For fractional remainders, rotate equal
    // priorities by settlement day instead of giving every scarce sale to the first outlet.
    const offset=(Math.floor(at/DAY)+ci+GROUPS.indexOf(entry.group))%weighted.length;
    const ordered=weighted.map(({a,w},i)=>({a,quota:start*w/total,tie:(i-offset+weighted.length)%weighted.length}));
    const buy=(a:typeof businesses[number],requested:number)=>{
     let n=Math.min(entry.remaining,a.d.capacity-a.d.sold,Math.floor((budget-spent)/a.cost),requested);
     if(n<=0)return;
     let observed=0;
     if(balances){
      const people=shoppers[ci],funding=purchases[a.c.index],key=roomKey(a.r);
      const orders=funding.get(key)??[[],[],[]];
      const fundsFromBank=capture||a.c.b.rooms.some(r=>visitorFacility(r.type)==='cash'&&a.c.st.rooms.get(roomKey(r))?.active);
      let funded=0;
      for(let i=0;i<n;i++){
       const index=people.findIndex((_,j)=>{
        const wallet=people[(shopperCursors[ci]+j)%people.length].finance!;
        return (fundsFromBank?residentAvailable(wallet):wallet.cash-wallet.cashHeld)>=a.cost;
       });
       if(index<0)break;
       const position=(shopperCursors[ci]+index)%people.length;
       shopperCursors[ci]=(position+1)%people.length;
       const order=reserveResidentPurchase(people[position],ci as CustomerClass,a.cost)!;
       if(capture)orders[ci].push(order);
       else{
        if(order.bank)withdrawResidentPurchase(balances,order);
        if(payResidentPurchase(balances,order,a.cost)){
         rememberBuyer(a.d,order.resident);
         const origin=origins?.get(order.resident);
         if(origin&&mobility?.confirmedSale(origin,a.c.id!,entry.group,a.r,a.cost,{count:1}))observed++;
        }
       }
       funded++;
      }
      funding.set(key,orders);
      n=funded;
      if(!n)return;
     }
     mobility?.sale(a.c.id!,entry.group,a.r,n-observed,a.cost,ci);a.d.sold+=n;a.d.revenue+=n*a.cost;
     if(capture)(a.d.saleClasses??=[0,0,0])[ci]+=n;
     market[entry.group].sold+=n;market[entry.group].spent+=n*a.cost;
     const line=a.c.participation[entry.group];line.sold+=n;line.classSales[ci]+=n;
     spent+=n*a.cost;entry.remaining-=n;if(tier===0)primarySold[ci]+=n;
    };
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

 // Outside visits use a fixed individual budget and share stock and capacity with residents.
 const ownerCounters=new Map(businesses.filter(shop=>shop.owner).map(shop=>[shop.c,shop]));
 for(const c of contexts){
  const service=serviceByTower.get(c)??0;
  const counter=ownerCounters.get(c);
  // The existing stop can concentrate its riders into the owner's shorter shift.
  const transitCapacity=counter?service+counter.d.capacity*Math.max(0,counter.p.hours/counter.hours-1):service;
  const ordinary=externalVisits(c.b,c.st,transitCapacity);
  const {promo,sale,venue}=c;
  const shopOnPromo=promo&&businesses.find(a=>a.c===c&&!a.p.office&&roomKey(a.r)===promo.target);
  const usual=ordinary+(shopOnPromo?Math.round(ordinary*VISITOR_PROMO_RATE):0);
  const invitation=(ordinary?c.neighborhood?.visits??0:0)+(sale?Math.ceil(6+ordinary*.3):venue?Math.ceil((8*venue.level+ordinary*.3)*venue.factor):0);
  const eventArrivals=c.layout?Math.min(invitation,
   Math.floor((serviceByTower.get(c)??0)*.4),10+6*c.layout.toilets+4*c.layout.seats):0;
  const arrivals=usual+eventArrivals;
  if(!arrivals)continue;
  const maximum=Math.floor(baseBudget[0]);
  const shops=businesses.filter(a=>a.c===c&&!a.p.office&&a.d.sold<a.d.capacity).map(a=>({
   a,unit:sale?Math.max(1,Math.round(a.cost*.8)):a===shopOnPromo?Math.max(1,Math.round(a.cost*(1-VISITOR_DISCOUNT))):a.cost,
  })).filter(shop=>shop.unit<=maximum);
  type Shop=typeof shops[number];
  const capacity=(shop:Shop)=>shop.a.d.capacity-shop.a.d.sold;
  const weight=(shop:Shop)=>capacity(shop)*shop.a.s.qualityFactor*priceBounds(shop.a.t,shop.a.s.level).base/shop.unit*(1+(shop.a.d.mall?.passing??0)/100)
   *districtDemand(c.neighborhood,roomKey(shop.a.r),shop.a.p.group);
  const allocations=new Map<Shop,number>(),events=new Map<Shop,number>(),ads=new Map<Shop,number>();
  const assigned=(shop:Shop)=>allocations.get(shop)??0;
  const add=(shop:Shop,n:number)=>allocations.set(shop,assigned(shop)+n);
  allocate(shops,usual,capacity,weight,add);
  const advertised=shops.filter(({a})=>operatingPartnership(c.m.brandLicenses,a.r,operatingAt));
  function steer(wanted:Shop[],share:number,protectedShops:readonly Shop[]=[],onMoved?:(shop:Shop,n:number)=>void){
   if(!wanted.length)return;
   const protectedSet=new Set([...wanted,...protectedShops]);
   const donors=shops.filter(shop=>!protectedSet.has(shop));
   const budget=Math.min(Math.floor(usual*share),sum(donors.map(assigned)));
   const moved=allocate(wanted,budget,shop=>capacity(shop)-assigned(shop),weight,(shop,count)=>{
    add(shop,count);onMoved?.(shop,count);
   });
   allocate(donors,moved,assigned,assigned,(shop,n)=>allocations.set(shop,assigned(shop)-n));
  }
  // The boards share one transit allocation per building, regardless of which screen is visible.
  steer(advertised,BRAND_AD_SHARE,[],(shop,count)=>ads.set(shop,count));
  const floor=campaignOn(c.m.effects,'floor',c.e.day);
  if(floor)steer(shops.filter(({a})=>String(a.r.f)===floor.target),FLOOR_VISIT_SHARE,advertised);
  allocate(shops,eventArrivals,shop=>capacity(shop)-assigned(shop),weight,(shop,count)=>{
   add(shop,count);events.set(shop,count);
   if(shop.a.d.mall)shop.a.d.mall.eventVisits+=count;
  });

  const firstStops=[...allocations].map(([shop,n])=>({shop,n,eventCount:events.get(shop)??0}));
  let nextTrip=0;
  const stopPlan=new Map<Shop,OutsideStops>();
  if(c.outside){
   for(const {shop,n,eventCount} of firstStops){
    const stops={ordinary:Array.from({length:n-eventCount},()=>nextTrip++),event:Array.from({length:eventCount},()=>nextTrip++)};
    stopPlan.set(shop,stops);
    c.outside.stops[roomKey(shop.a.r)]=stops;
   }
   c.outside.unassigned={
    ordinary:usual-sum(firstStops.map(stop=>stop.n-stop.eventCount)),
    event:eventArrivals-sum(firstStops.map(stop=>stop.eventCount)),
   };
  }
  if(campaignOn(c.m.effects,'double',c.e.day)){
   for(const {shop:first,n,eventCount} of firstStops){
    const remaining=maximum-first.unit;
    const otherShops=shops.filter(shop=>shop!==first&&shop.unit<=remaining);
    // Each secondary stop reuses a first-stop trip without changing how sales are allocated.
    const firstTrips=stopPlan.get(first);
    const ordinaryTrips=firstTrips?.ordinary.slice(0,n-eventCount),eventTrips=firstTrips?.event.slice(0,eventCount);
    const addStop=(shop:Shop,count:number,kind:keyof OutsideStops)=>{
     add(shop,count);
     if(!c.outside)return;
     const key=roomKey(shop.a.r);
     const stops=c.outside.stops[key]??={ordinary:[],event:[]};
     const source=kind==='ordinary'?ordinaryTrips!:eventTrips!;
     stops[kind].push(...source.splice(0,count));
    };
    allocate(otherShops,n-eventCount,shop=>capacity(shop)-assigned(shop),weight,(shop,count)=>addStop(shop,count,'ordinary'));
    allocate(otherShops,eventCount,shop=>capacity(shop)-assigned(shop),weight,(shop,count)=>{
     addStop(shop,count,'event');
     events.set(shop,(events.get(shop)??0)+count);
    });
   }
  }
  for(const [shop,n] of allocations){
   if(!n)continue;
   const {a,unit}=shop;
   a.d.eventSales=events.get(shop);a.d.adSales=ads.get(shop);
   a.d.sold+=n;a.d.externalSales=n;a.d.revenue+=n*unit;
   if(unit!==a.cost)a.d.externalUnit=unit;
   const group=market[a.p.group],line=c.participation[a.p.group];
   group.demand+=n;group.sold+=n;group.spent+=n*unit;line.sold+=n;
  }
 }
 for(const {r,t,s,d,c,cost,rules,hours} of businesses){
 const manual=managed.get(c), store=manual?.stores[roomKey(r)];
 if(store&&!capture){
  const {storage}=resourceLayout(c.b,c.m,c.st);
  const result=sellFromStock(c.m,storage,r,d.sold);
  store.used=result.refill;store.sold=result.sold;store.remaining=starterLeft(c.m,r);
  store.availableReserve=reserveLeft(c.m,storage,r);
  store.outOfStock=store.remaining+store.availableReserve===0;
  store.serviceLimitReached=store.target>0&&store.sold>=store.target;
  if(d.mall&&store.outOfStock){
   // A catch-up day has only totals. Estimate how much of the shift had stock.
   const stocked=store.target?Math.min(1,store.sold/store.target):0;
   const activeShare=stocked;
   d.mall.agencyCost=Math.round(d.mall.agencyCost*activeShare);
   d.mall.standby=activeShare<1;
  }
  manual!.issued+=result.refill;
 }
 if(!capture&&d.sold)recordBrandSales(c.m.brandLicenses,r,operatingAt,d.sold,d.adSales??0,d.adSales??0);
 const pr=profile(t),factor=1-.03*c.economyLevel;
 const fixed=t.width*pr.fixed*s.operatingFactor+(d.mall?.agencyCost??0);
 const variable=(d.sold-(store?.used??0))*cost*pr.variable*(1-(goodsFamily(pr.key)?c.st.facilities.discount:0));
 d.fixedExpense=Math.round(fixed*factor);
 d.expense=Math.round((fixed+variable)*factor);d.activity=clamp(d.sold/Math.max(1,d.capacity),0,1);}
 const primary=GROUPS.filter(k=>TIER[k]===0),needs=sum(primary.map(k=>market[k].demand)),fulfilled=needs?sum(primary.map(k=>market[k].sold))/needs:0;
 for(const c of contexts){const {g,m,e,b,ordered,st,rooms,classes,population,housingCapacity,satisfactionBonus}=c;const own=businesses.filter(a=>a.c===c);const jobs=sum(own.map(a=>a.d.jobs)),employed=sum(own.map(a=>a.d.staff));const comfort=population?ordered.reduce((n,r)=>{const d=rooms[roomKey(r)],s=st.rooms.get(roomKey(r))!;return n+d.occupants*(d.housing?.satisfaction??(s.active?clamp(s.comfort+s.relax+s.synergy,0,130):20));},0)/population/100:0;const satisfaction=population?Math.round(clamp(35+fulfilled*35+comfort*20+employment*15+satisfactionBonus,0,100)):0;
 const supply=supplyPlans.get(c)?.finish(Object.fromEntries(Object.entries(rooms).map(([k,d])=>[k,d.sold])));if(supply)e.inventory=supply.inventory;
 const manual=managed.get(c);
 if(manual)manual.stock=inventoryCount(m.resources!,resourceLayout(b,m,st).storage);
 if(!capture)settleResources(b,m,st,rooms,c.terms?.waste??(c.mallPolicy?housingPolicyAt(m.housingPolicy,e.day+1).waste:undefined));
 // Reserve utility capacity from previous actual load; bill active rooms' actual load, capped by reserved usage. Newly rising demand is reflected on the next day.
 const bill=(amount:number)=>Math.round(Math.round(amount)*policy.operatingCost);
 let utility=0;
 const utilityCosts={power:0,water:0,clean:0,security:0};
 for(const r of ordered){
  const t=roomType(r.type)!,k=roomKey(r),s=st.rooms.get(k)!,d=rooms[k];
  if(t.kind==='relaxation')d.activity=s.active?clamp(population/(t.width*20),0,1):0;
  if(t.kind==='utility'&&!source(t))d.activity=s.active?clamp(population/(t.width*25),0,1):0;
  if(!s.active)continue;
  const support=facility(t);
  if(support)d.expense=support.daily;
  if(supply&&support?.kind==='storage'){
   const warehouse=supply.report.warehouses[k];
   d.activity=warehouse?.capacity?stockTotalForRoom(warehouse.stock)/warehouse.capacity:0;
  }else if(supply&&support?.kind==='loading'){
   d.activity=supply.report.loadingBonus?Math.min(1,supply.report.loadingUsed/Math.max(1,supply.report.loadingBonus)):0;
  }
  const actual=utilityLoad(t,d.activity,s.capacityFactor,s.level);
  const isTransport=t.kind==='lift'||t.kind==='escalator';
  const pr=profile(t);
  const rules=c.mallPolicy&&t.kind==='business'&&!pr.office?mallUnitPolicy(c.mallPolicy,k,pr.group):undefined;
  const hours=t.kind==='business'?hoursIn(overlappingHours(c.publicHours,mallOpening(rules?.shift??'standard',pr)))/24:1;
  const before=bill(utility);
  for(const kind of UTILITIES){
   const monitoring=c.monitoring&&t.kind==='housing'&&(kind==='power'||kind==='water') ? .92 : 1;
   const fee=Math.min(s.used[kind],isTransport?s.used[kind]:actual[kind])*BALANCE.tariff[kind]*hours*monitoring;
   utility+=fee;
   utilityCosts[kind]+=fee;
  }
  // Allocate the rounded bill in room order so the unit charges sum to the exact bill.
  d.utilityExpense=bill(utility)-before;
 }
 let subtotal=0,billed=0;
 for(const [i,kind] of UTILITIES.entries()){
  subtotal+=utilityCosts[kind];
  const total=i===UTILITIES.length-1?bill(utility):bill(subtotal);
  utilityCosts[kind]=total-billed;billed=total;
 }
 for(const d of Object.values(rooms)){
  const salaries=payroll.get(d)??0;
  d.expense=Math.round(d.expense*policy.operatingCost)+(d.housing?.billing?.wifi??0)+salaries;
  if(d.fixedExpense!==undefined)d.fixedExpense=Math.round(d.fixedExpense*policy.operatingCost)+salaries;
  if(salaries)d.payroll=salaries;
 }
 utility=bill(utility);
 const haulExpense=takeHaulExpense(m.resources);
 const relaxation=Math.round(st.dailyRelax*policy.operatingCost);
 const income=sum(Object.values(rooms).map(d=>d.revenue));
 const expenses=sum(Object.values(rooms).map(d=>d.expense))+utility+relaxation+haulExpense;
 const tax=Math.floor(Math.max(0,income-expenses)*policy.taxRate);
 const net=income-expenses-tax;
 // The truck debits cash on dispatch. Closing the day records the expense once.
 g.local+=net+haulExpense;
 e.taxGlobal=(e.taxGlobal??e.totalTax/(e.rate||BASE_EXCHANGE_RATE))+tax/(e.rate||BASE_EXCHANGE_RATE);e.totalTax+=tax;e.day++;e.activity=Object.fromEntries(Object.entries(rooms).map(([k,d])=>[k,d.activity]));
 e.report={housingTurnover:c.turnover,residentProfiles:profileCounts[c.index],supply:manual??supply?.report,taxRate:policy.taxRate,participation:c.participation,day:e.day,at,population,classes,jobs,employed,housingCapacity,satisfaction,income,expenses,utility,utilityCosts,relaxation,...(haulExpense?{haulExpense}:undefined),tax,net,market,rooms,rate:e.rate,districtConsumption:{classes:[...totalClasses],spent:[...spentByClass],remaining:[...budgets] as Classes,primaryRequested:[...primaryRequested],primaryFulfillment:primaryRequested.map((n,i)=>n?Math.round(100*primarySold[i]/n):0) as Classes}};recordRoomHistory(e,rooms);recordDailyFinance(e,e.report,g.local);if(!capture)restockDailyShops(b,m);updateDebt(g,e,at);}
 const productivity=businesses.length?sum(businesses.map(a=>a.d.productivity))/businesses.length/100:0;
 const count=sum(contexts.map(c=>c.ordered.length));const stability=contexts.length?contexts.filter(c=>c.e.report!.net>=0).length/contexts.length:0;
 const strength=clamp(.35*productivity+.25*fulfilled+.20*Math.min(1,count/100)+.15*stability+.05*Math.min(1,population/500),0,1);
 const rate=indexedExchangeRate(strength,policy.baseExchangeRate);for(const c of contexts){c.e.rate=rate;c.e.report!.rate=rate;}return {market,rate,population,purchases, mobility:mobility?.finish(),outside:capture?contexts.map(c=>c.outside):undefined,opening:capture?contexts.map(c=>supplyPlans.get(c)?.openingInventory):undefined,terms:capture?contexts.map(c=>Object.fromEntries(businesses.filter(a=>a.c===c).map(a=>[roomKey(a.r),{fixed:a.t.width*a.p.fixed*a.s.operatingFactor+(a.d.mall?.agencyCost??0),variable:a.p.variable*(1-(goodsFamily(a.p.key)?c.st.facilities.discount:0)),factor:1-.03*c.economyLevel,operating:policy.operatingCost,payroll:payroll.get(a.d)}]))):undefined};
}
// The daily allocation is calculated once; only completed, server-timed sales are paid.
// Building changes affect tomorrow's allocation; closed/demolished outlets skip due sales.
type ObservedSale={classes:Classes;hours?:MobilityHours};
export type LiveSale={outsideStops?:OutsideStops;observedSales?:Record<string,ObservedSale>;windows?:OpeningWindow[];stockoutShift?:StockoutShift;queue?:CustomerQueue;purchases?:ResidentPurchase[][];planned:number;externalPlanned?:number;eventPlanned?:number;adPlanned?:number;externalSold?:number;externalUnit?:number;feverArrived?:number;sold:number;attempted:number;unit:number;start:number;hours:number;group:Group;office:boolean;cancelled?:boolean;payroll?:number;fixed:number;variable:number;factor:number;operating:number};
export type LiveDay={fever?:FeverWindow;mallVisits?:{outside:Record<number,TrackedTrip>;walkIns:OutsideVisitPlan['unassigned'];through:number};deliveryThrough?:number;start:number;at:number;report:Report;sales:Record<string,LiveSale>;supply?:SupplyReport;credited:number;visitorMoves?:VisitorMovement[]};
export function prepareLiveDistrict(members:DistrictMember[],start:number,at:number,policy:SettlementPolicy=DEFAULT_POLICY,supplyEnabled=true,customerExperience=false,finances=customerExperience,recordMobility=false){
 if(members.some(p=>p.economy.liveDay?.at===at))return;
 const copies=members.map(p=>{const c=structuredClone(p);delete c.economy.liveDay;return c;});
 const result=settleDistrict(copies,at,policy,false,supplyEnabled,true,start,finances&&customerExperience);
 const origins=recordMobility?residentOrigins(copies):undefined;
 members.forEach((p,i)=>{
  const e=p.economy,c=copies[i].economy,report=c.report!,sales:Record<string,LiveSale>={};
  const publicHours=buildingHoursAt(p.management.buildingHours,e.day+1);
  const outside=customerExperience?result.outside?.[i]:undefined;
  if(outside)report.mallAttendance=newMallAttendance();
  const mall=p.buildingPermit==='mall'?mallPolicyAt(p.management.mallPolicy,e.day+1,p.management.agencyOptOut):undefined;
  for(const r of p.game.building.rooms){
   const k=roomKey(r),d=report.rooms[k],t=roomType(r.type)!;
   if(t.kind!=='business'||!d)continue;
   const terms=result.terms?.[i]?.[k];
   if(!terms)continue;
   const pr=profile(t),rules=mall&&!pr.office?mallUnitPolicy(mall,k,pr.group):undefined;
   const opening=mallOpening(rules?.shift??'standard',pr);
   const sale:LiveSale={planned:d.sold,...(d.externalSales?{externalPlanned:d.externalSales,eventPlanned:d.eventSales,adPlanned:d.adSales,externalUnit:d.externalUnit}:{}),sold:0,attempted:0,
    unit:price(e,p.management,r),...opening,group:pr.group,office:!!pr.office,...terms};
   if(publicHours.hours!==24)sale.windows=overlappingHours(publicHours,opening);
   sales[k]=sale;
   if(outside?.stops[k])sale.outsideStops=outside.stops[k];
   if(report.supply?.manual&&report.supply.stores[k]){
    sale.stockoutShift={mode:'immediate',openSeconds:0,cursor:-1};
   }
   if(customerExperience&&!pr.office){
    const cls=d.saleClasses??[d.sold-(d.externalSales??0),0,0];
    const queue=newQueue(pr.key,t.width,setting(p.management,r).level,d.staff+(d.mall?.staffAgency??0)+(d.mall?.owner?1:0),d.jobs,cls,queueCorridor(p.game.building,r).length);
    queue.seconds=Math.max(1,Math.round(queue.seconds/serviceSpeed(p.management,t,e.day)/(1+teamSkill(p.neighborhood?.staff,c.people?.staff[k])/100)));
    sale.queue=queue;
    const purchases=result.purchases[i].get(k);
    if(purchases?.some(list=>list.length)){
     if(origins)for(const purchase of purchases.flat())purchase.origin=origins.get(purchase.resident);
     sale.purchases=purchases;
    }
   }
  }
 const supply=report.supply?structuredClone(report.supply):undefined;if(supply&&!supply.manual){e.inventory=structuredClone(result.opening?.[i]??{});for(const [k,w] of Object.entries(supply.warehouses)){w.stock=structuredClone(e.inventory[k]??{});w.issued=0;}for(const s of Object.values(supply.stores)){s.sold=0;s.used=0;s.remaining=s.direct;s.outOfStock=false;s.serviceLimitReached=false;s.availableReserve=s.reserved;}supply.issued=0;supply.stock=Object.values(e.inventory).reduce((n,v)=>n+stockTotalForRoom(v),0);}
 e.residents=c.residents;e.people=c.people;e.housingApplications=c.housingApplications;
 if(c.housingWelcomeOfferIssued)e.housingWelcomeOfferIssued=true;
 delete e.removedResidents;
 e.liveDay={start,at,report,sales,supply,credited:0,...(customerExperience?{visitorMoves:[]}:undefined),
  ...(outside?{mallVisits:{outside:{},walkIns:outside.unassigned,through:-1}}:undefined)};
 });
}
function openFraction(windows:readonly OpeningWindow[],hour:number,hours:number){
 if(!hours)return 0;
 return windows.reduce((total,[start,end])=>total+Math.max(0,Math.min(hour,end)-start),0)/hours;
}

export function hasMallEntrance(building:Building,rooms:ReadonlyMap<string,RoomStatus>){
 return building.rooms.some(room=>room.f===0&&roomType(room.type)?.kind==='entry'&&rooms.get(roomKey(room))?.active);
}

export function liveStore(e:Economy,k:string){return e.liveDay?.sales[k]?.cancelled?undefined:e.liveDay?.supply?.stores[k];}
export function advanceLiveSales(p:DistrictMember,now:number,allow=true,accounts=residentAccounts([p])){
 const day=p.economy.liveDay, resources=p.management.resources;
 let changed=false;
 if(allow&&day&&!p.economy.bankrupt){
  // Finish customers already due before making a newly arrived shipment available.
  const arrivals=[...new Set([...(resources?.orders??[]).map(order=>order.arrives),
   ...Object.values(resources?.repairs??{}).map(job=>job.ends),
   ...Object.values(p.management.brandLicenses??{}).flatMap(license=>license?[license.endsAt]:[]),
  ])]
   .filter(at=>at>(day.deliveryThrough??day.start)&&at<=now).sort((a,b)=>a-b);
  for(const at of arrivals){
   changed=advanceLiveSalesThrough(p,at-1,allow,false,accounts)||changed;
   changed=advanceLiveSalesThrough(p,at,allow,true,accounts)||changed;
   day.deliveryThrough=at;
   changed=true;
  }
 }
 return advanceLiveSalesThrough(p,now,allow,true,accounts)||changed;
}
function advanceLiveSalesThrough(p:DistrictMember,now:number,allow:boolean,deliver:boolean,accounts:ResidentAccounts){const e=p.economy,day=e.liveDay;if(!day||e.bankrupt)return false;
 const repaired=allow&&deliver&&finishRepairs(p.game.building,p.management,now);
 const simulation=simulate(p.game.building,p.management,e.activity,now);
 const externalOpen=externalVisits(p.game.building,simulation,1)>0;
 const resources=p.management.resources;
 const {storage}=resources?resourceLayout(p.game.building,p.management,simulation):{storage:[]};
 const managed=!!(day.supply?.manual&&resources);
 let changed=(allow&&deliver&&advanceResources(p.game,p.management,simulation,now))||repaired;const progress=clamp((now-day.start)/Math.max(1,day.at-day.start),0,1);const active=simulation.rooms;const byKey=new Map(p.game.building.rooms.map(r=>[roomKey(r),r]));const keys=new Set(byKey.keys());const available=(commodity:string)=>Object.entries(e.inventory??{}).reduce((n,[k,v])=>n+(keys.has(k)&&active.get(k)?.active?(v[commodity as keyof typeof v]??0):0),0);
 const seconds=Math.ceil((day.at-day.start)/1000),through=Math.min(seconds,Math.floor((now-day.start)/1000));
 const mallVisits=day.mallVisits,attendance=day.report.mallAttendance;
 const publicHours=buildingHoursAt(p.management.buildingHours,e.day+1);
 const entranceOpen=(!!mallVisits||!!day.fever)&&allow&&hasMallEntrance(p.game.building,active);
 const entranceWindows=openingWindows(publicHours);
 const canEnter=(second:number)=>entranceOpen&&second<seconds&&opensAt(entranceWindows,second*24/seconds);
 if(mallVisits&&attendance&&through>mallVisits.through){
  const hours=hoursIn(entranceWindows);
  for(let second=mallVisits.through+1;second<=through&&second<seconds;second++){
   if(!canEnter(second))continue;
   const before=openFraction(entranceWindows,second*24/seconds,hours);
   const after=openFraction(entranceWindows,(second+1)*24/seconds,hours);
   const arrivals=(count:number)=>Math.floor(count*after+1e-9)-Math.floor(count*before+1e-9);
   attendance.entries[virtualVisitHour(second,seconds)]+=arrivals(mallVisits.walkIns.event)+(externalOpen?arrivals(mallVisits.walkIns.ordinary):0);
  }
  mallVisits.through=through;
  changed=true;
 }
 const visitors=day.visitorMoves&&visitorNeeds(p.game.building,active,seconds,day.start,day.visitorMoves,
  Object.values(day.sales).flatMap(s=>s.queue?.trips?.map(entry=>entry.trip)??[]),purchase=>withdrawResidentPurchase(accounts,purchase),
  Object.values(day.sales).flatMap(s=>s.queue?.wait.flatMap(c=>c.seat?[c.seat]:[])??[]),
  room=>setting(p.management,room).waitingRoom);
 const timed:{queue:CustomerQueue;run:(second:number)=>boolean;area?:QueueSeating}[]=[];
 for(const [k,s] of Object.entries(day.sales)){const quota=day.supply?.stores[k];const pace=!managed&&quota&&s.planned===quota.direct+quota.reserved?Math.max(s.planned,quota.target):s.planned;const eligible=allow&&!s.cancelled&&keys.has(k)&&!!active.get(k)?.active;
 const room=byKey.get(k);
 const arrivalSplit=(due:number)=>{
  const outside=s.externalPlanned??0,events=s.eventPlanned??0,ads=s.adPlanned??0;
  const prior=Math.floor(s.attempted*outside/Math.max(1,s.planned));
  s.attempted+=due;
  const arrived=Math.floor(s.attempted*outside/Math.max(1,s.planned));
  const eventBefore=Math.floor(prior*events/Math.max(1,outside));
  const eventAfter=Math.floor(arrived*events/Math.max(1,outside));
  const event=eventAfter-eventBefore;
  const transitTotal=Math.max(1,outside-events);
  const fromAds=externalOpen?Math.floor((arrived-eventAfter)*ads/transitTotal)-Math.floor((prior-eventBefore)*ads/transitTotal):0;
  return {local:due-(arrived-prior),external:externalOpen?arrived-prior:event,advertised:fromAds,
   ...(s.outsideStops&&arrived>prior?{trips:outsideTripBatch(s.outsideStops,prior,arrived,externalOpen)}:undefined)};
 };
 const stockLeft=()=>managed&&quota?(room?starterLeft(p.management,room)+reserveLeft(p.management,storage,room):0):quota?Math.max(0,quota.direct-s.sold)+Math.min(Math.max(0,quota.reserved-quota.used),available(quota.commodity)):Infinity;
 const book=(due:number,external=false,second?:number,purchase?:ResidentPurchase,advertised=false)=>{const count=Math.min(due,stockLeft());if(quota&&managed&&room){const refill=sellFromStock(p.management,storage,room,count).refill;quota.used+=refill;day.supply!.issued+=refill;}
 else if(quota){let refill=Math.max(0,count-Math.max(0,quota.direct-s.sold));for(const [wk,v] of Object.entries(e.inventory??{})){if(!keys.has(wk)||!active.get(wk)?.active)continue;const n=Math.min(refill,v[quota.commodity]??0);if(!n)continue;v[quota.commodity]=(v[quota.commodity]??0)-n;refill-=n;quota.used+=n;const w=day.supply!.warehouses[wk];if(w){w.issued+=n;w.stock=structuredClone(v);}day.supply!.issued+=n;if(!refill)break;}}
 // Only record an hour when the simulation processed that sale at a specific tick.
 if(count&&!s.office&&second!==undefined){
  if(purchase)rememberBuyer(day.report.rooms[k],purchase.resident);
  const hour=Math.max(0,Math.min(23,Math.floor(second*24/seconds)));
  const hours=(day.report.salesByHour??={})[s.group]??=Array<number>(24).fill(0);
  hours[hour]+=count;
  if(purchase?.origin){
   const observed=((s.observedSales??={})[purchase.origin]??={classes:emptyClasses()});
   observed.classes[purchase.cls]+=count;
   if(purchase.origin!==p.id){
    const bins=observed.hours??={};
    bins[hour]=(bins[hour]??0)+count;
   }
  }
 }
 if(count&&room)recordBrandSales(p.management.brandLicenses,room,second===undefined?now:day.start+second*1000,count,0,advertised?count:0);
 s.sold+=count;
 if(external)s.externalSold=(s.externalSold??0)+count;
 const amount=count*(external?s.externalUnit??s.unit:s.unit);p.game.local+=amount;day.credited+=amount;return count;};
 const windows=s.windows??openingWindows(s),hours=hoursIn(windows);
 if(managed&&quota){
  if(s.stockoutShift)s.stockoutShift.mode='immediate';
  else {
   // Keep the elapsed portion of a shift when loading an older in-progress day.
   const cursor=s.queue?.cursor??-1;
   const elapsed=cursor<0?0:(cursor+1)*24/seconds;
   const openSeconds=Math.round(openFraction(windows,elapsed,hours)*hours*seconds/24);
   s.stockoutShift={mode:'immediate',cursor,openSeconds};
  }
 }
 const scheduled=(second:number)=>second<seconds&&opensAt(windows,second/seconds*24);
 const open=(second:number)=>{
  const duringShift=scheduled(second);
  if(!s.stockoutShift)return duringShift;
  return !trackStockout(s.stockoutShift,second,seconds,stockLeft(),duringShift)&&duringShift;
 };
 if(s.queue){const queue=s.queue;
 let arrivals:ReturnType<typeof arrivalSplit>|undefined;
 const area=room&&eligible?visitors?.waitingArea(room):undefined;
 const fever=day.fever,extraVisits=fever?.visits[k]??0;
 const feverAccess=extraVisits>0&&room&&eligible&&simulation.publicAccess.has(`${room.x}:${room.f}`);
 const canServe=()=>stockLeft()>0&&(!extraVisits||s.sold<day.report.rooms[k].capacity);
 // Keep regular demand on its original schedule. Fever supplies its own arrivals.
 const dueAt=(second:number)=>{
  const extra=fever&&feverAccess&&canEnter(second)&&scheduled(second)?feverArrivals(fever,extraVisits,day.start,second):0;
  if(extra)s.feverArrived=(s.feverArrived??0)+extra;
  if(second%4!==0&&second!==seconds)return extra?{local:0,external:0,fever:extra}:0;
  // Center Mall arrivals in their service intervals so the last buyer has time before closing.
  const offset=p.buildingPermit==='mall' ? .5 : 1e-9;
  const due=Math.max(0,Math.min(s.planned,Math.floor(pace*openFraction(windows,second/seconds*24,hours)+offset))-s.attempted);
  const visits=arrivals=arrivalSplit(due);
  if(visits.advertised&&room&&eligible&&open(second))recordBrandSales(p.management.brandLicenses,room,day.start+second*1000,0,visits.advertised);
  return extra?{...visits,fever:extra}:visits;
 };
 const travel=visitors&&(room&&!visitorFacility(room.type)?visitors.forShop(room)
  :queue.trips?.length?{begin:()=>undefined,advance:()=> 'leave' as const,cancel:visitors.cancel}:undefined);
 const run=(second:number)=>{
  const changed=advanceQueue(queue,second,seconds,dueAt,open,eligible,canServe,(_,external,customer,second)=>{
   if(!canServe()||customer.purchase&&!payResidentPurchase(accounts,customer.purchase,s.unit))return false;
   const sold=book(1,external,second,customer.purchase,customer.advertised)===1;
   if(sold&&customer.mallVisit&&attendance&&mallVisits)markMallBuyer(attendance,mallVisits.outside,customer.mallVisit);
   return sold;
  },travel?{queue:travel,price:external=>external?s.externalUnit??s.unit:s.unit}:undefined,
  s.purchases?cls=>s.purchases?.[cls]?.shift():undefined,visitors?{area,release:visitors.releaseSeat}:undefined,
  day.visitorMoves&&room?(customer,second,served)=>{
   const id=customer.visit??(customer.arrival===undefined?undefined:visitorId(k,customer.arrival));
   if(id)recordVisitorCue(day.visitorMoves!,seconds,id,{x:room.x+Math.floor((roomType(room.type)!.width-1)/2),f:room.f},
    second,served?'senang':'kecewa',customer.purchase?.resident);
  }:undefined,mallVisits&&attendance?(second,index)=>{
   if(!canEnter(second))return;
   return enterMall(attendance,mallVisits.outside,virtualVisitHour(second,seconds),index===undefined?undefined:arrivals?.trips?.[index]);
  }:undefined);
  if(queue.refunds){
   for(const purchase of queue.refunds)releaseResidentPurchase(accounts,purchase);
   delete queue.refunds;
  }
  return changed;
 };
 if(travel||area||queue.wait.some(c=>c.seat))timed.push({queue,run,area});
 else {
  if(queue.waitingRoom){delete queue.waitingRoom;changed=true;}
  changed=run(through)||changed;
 }
 continue;}
 if(s.stockoutShift){
  for(let second=s.stockoutShift.cursor+1;second<=through;second++){
   const operating=eligible&&open(second);
   if(!eligible)trackStockout(s.stockoutShift,second,seconds,stockLeft(),false);
   const due=Math.max(0,Math.min(s.planned,Math.floor(pace*openFraction(windows,second/seconds*24,hours)+1e-9))-s.attempted);
   if(due){
    const arrivals=arrivalSplit(due);
    if(operating){book(arrivals.local,false,second);if(room&&arrivals.advertised)recordBrandSales(p.management.brandLicenses,room,day.start+second*1000,0,arrivals.advertised);book(arrivals.advertised,true,second,undefined,true);book(arrivals.external-arrivals.advertised,true,second);}
   }
   changed=true;
  }
  continue;
 }
 const due=Math.max(0,Math.min(s.planned,Math.floor(pace*openFraction(windows,progress*24,hours)+1e-9))-s.attempted);if(!due)continue;const arrivals=arrivalSplit(due);changed=true;if(eligible){book(arrivals.local);if(room&&arrivals.advertised)recordBrandSales(p.management.brandLicenses,room,now,0,arrivals.advertised);book(arrivals.advertised,true,undefined,undefined,true);book(arrivals.external-arrivals.advertised,true);}
 }
 // Process neighboring shops at the same clock tick so they share facility capacity.
 const first=Math.min(...timed.map(({queue})=>queue.cursor+1));
 for(let second=first;second<=through;second++){
  for(const {queue,run} of timed)if(queue.cursor<second)changed=run(second)||changed;
 }
 for(const {queue,area} of timed){
  const available=area?.available(through),previous=queue.waitingRoom;
  if(area&&available!==undefined){
   if(previous?.room!==area.room||previous.capacity!==area.capacity||previous.available!==available){
    queue.waitingRoom={room:area.room,capacity:area.capacity,available};changed=true;
   }
  }else if(previous){delete queue.waitingRoom;changed=true;}
 }
 if(day.visitorMoves){
  const before=day.visitorMoves.length;
  trimVisitorMoves(day.visitorMoves,through);
  changed=changed||before!==day.visitorMoves.length;
 }
 if(managed&&day.supply){
 for(const [k,store] of Object.entries(day.supply.stores)){
  const s=day.sales[k],r=byKey.get(k);
  if(!s||!r)continue;
  const remaining=starterLeft(p.management,r), reserve=reserveLeft(p.management,storage,r);
  if(store.sold!==s.sold||store.remaining!==remaining||store.availableReserve!==reserve)changed=true;
  store.sold=s.sold;store.remaining=remaining;store.availableReserve=reserve;
  store.outOfStock=remaining+reserve===0;store.serviceLimitReached=store.target>0&&s.sold>=store.target;
  if(s.stockoutShift&&s.stockoutShift.standby!==store.outOfStock){
   s.stockoutShift.standby=store.outOfStock;
   changed=true;
  }
 }
 day.supply.stock=inventoryCount(resources!,storage);
 }else if(day.supply){for(const [k,store] of Object.entries(day.supply.stores)){const s=day.sales[k];if(!s)continue;const prev=JSON.stringify(store);store.sold=s.sold;store.remaining=Math.max(0,store.direct-s.sold);store.availableReserve=Math.min(Math.max(0,store.reserved-store.used),available(store.commodity));store.serviceLimitReached=store.target>0&&s.sold>=store.target;store.outOfStock=store.target>0&&store.remaining===0&&store.availableReserve===0;if(prev!==JSON.stringify(store))changed=true;}day.supply.stock=Object.values(e.inventory??{}).reduce((n,v)=>n+stockTotalForRoom(v),0);for(const [k,w] of Object.entries(day.supply.warehouses))w.stock=structuredClone(e.inventory?.[k]??{});}
 if(changed)updateDebt(p.game,e,now);return changed;}
export function liveQueue(e:Economy,k:string){const s=e.liveDay?.sales[k];return s&&!s.cancelled?queueStats(s.queue):undefined;}
// Redistribute only a lost, unspent planned visit, once, to a same-price outlet in the same group.
// Current availability is evaluated at the authoritative snapshot, not an assumed customer path.
export function redirectLiveCustomers(members:DistrictMember[],now:number,accounts=residentAccounts(members)){
 const items=members.flatMap(p=>{
  const day=p.economy.liveDay;
  if(!day||now>=day.at||p.economy.bankrupt)return [];
  const active=simulate(p.game.building,p.management,p.economy.activity,now).rooms;
  const entrance=day.mallVisits&&hasMallEntrance(p.game.building,active);
  return Object.entries(day.sales).flatMap(([k,s])=>s.queue?[{day,k,s,q:s.queue,entrance,active:!s.cancelled&&!!active.get(k)?.active}]:[]);
 });
 for(const a of items){
  const destination=()=>items.filter(b=>{
   if(a===b||!b.active||b.s.stockoutShift?.standby||b.day.at!==a.day.at||b.s.group!==a.s.group||b.s.unit!==a.s.unit||b.q.slots===0)return false;
   const h=(now-b.day.start)/(b.day.at-b.day.start)*24;
   if(!opensAt(b.s.windows??openingWindows(b.s),h)||now+b.q.seconds*1000>=b.day.at)return false;
   const stock=b.day.supply?.stores[b.k];
   const capacity=Math.min(b.day.report.rooms[b.k].capacity,stock&&!b.day.supply?.manual?stock.direct+stock.reserved:Infinity);
   return b.s.planned+b.q.incoming<capacity&&regularQueueHasSpace(b.q)&&(!stock||!stock.outOfStock);
  }).sort((x,y)=>x.q.wait.length+x.q.service.length-y.q.wait.length-y.q.service.length||x.k.localeCompare(y.k))[0];
  const send=(cls:CustomerClass,purchase?:ResidentPurchase,originalHour?:number|null)=>{
   const dest=destination();
   if(!dest)return false;
   const second=Math.floor((now-dest.day.start)/1000);
   const stats=dest.day.report.mallAttendance;
   const sameVisit=dest.day===a.day&&originalHour!=null;
   const hour=sameVisit?originalHour:virtualVisitHour(second,Math.ceil((dest.day.at-dest.day.start)/1000));
   const visit=stats&&(sameVisit||dest.entrance)?{hour}:undefined;
   if(!receiveRedirect(dest.q,cls,second,purchase,visit))return false;
   if(visit&&stats&&!sameVisit)stats.entries[hour]++;
   a.q.redirected++;
   return true;
  };
  for(const purchase of a.q.residentRedirects??[]){
   if(!send(purchase.cls,purchase,purchase.redirectVisitHour))releaseResidentPurchase(accounts,purchase);
   delete purchase.redirectVisitHour;
  }
  delete a.q.residentRedirects;
  for(const cls of [0,1,2] as const){
   const count=a.q.redirectable[cls];
   a.q.redirectable[cls]=0;
   for(let i=0;i<count;i++)if(!send(cls,undefined,a.q.redirectHours?.[cls]?.[i]))break;
  }
  delete a.q.redirectHours;
 }
}
function residentOrigins(members:DistrictMember[]){
 const locations=new Map<string,string>();
 for(const member of members)if(member.id)for(const person of member.economy.people?.residents??[])locations.set(person.id,member.id);
 return locations;
}
function staffOrigins(locations:Map<string,string>,ids?:string[]){
 return (ids??[]).flatMap(id=>{const from=locations.get(id);return from?[from]:[];});
}
function liveShopFixed(sale:LiveSale,mall:MallDay|undefined,duration:number){
 const shift=sale.stockoutShift;
 if(!mall||!shift)return sale.fixed;
 const original=mall.agencyCost;
 const steps=Math.ceil(duration/1000);
 const stepAt=(hour:number)=>Math.ceil(steps*hour/24);
 const scheduledSeconds=(sale.windows??openingWindows(sale)).reduce((total,[start,end])=>total+stepAt(end)-stepAt(start),0);
 mall.agencyCost=Math.round(original*Math.min(1,shift.openSeconds/Math.max(1,scheduledSeconds)));
 mall.standby=shift.standby;
 return sale.fixed-original+mall.agencyCost;
}
export function closeLiveDistrict(members:DistrictMember[],at:number,recordMobility=false){
 const accounts=residentAccounts(members);
 const planned=members.filter(p=>p.economy.liveDay?.at===at);const first=planned[0]?.economy.liveDay;if(!first)return undefined;
 const market=structuredClone(first.report.market);for(const k of GROUPS){market[k].sold=0;market[k].spent=0;}const spent:Classes=[0,0,0];const primaryActual:Classes=[0,0,0];
 const mobility=recordMobility&&planned.every(p=>!!p.id)?mobilityRecorder(planned.map(p=>({id:p.id!,population:p.economy.liveDay!.report.population,budgets:p.economy.liveDay!.report.classes})),at):undefined;
 const origins=mobility?residentOrigins(planned):undefined;
 for(const p of planned){const e=p.economy,day=e.liveDay!,r=day.report;for(const g of GROUPS){const part=r.participation?.[g];if(part){part.sold=0;part.classSales=[0,0,0];}}
 for(const [k,s] of Object.entries(day.sales)){const d=r.rooms[k];const [f,x,...type]=k.split(':');const room={f:Number(f),x:Number(x),type:type.join(':')};if(s.queue){
  finishQueue(s.queue);
  for(const purchase of [...(s.queue.refunds??[]),...(s.queue.residentRedirects??[])])releaseResidentPurchase(accounts,purchase);
 }for(const purchase of s.purchases?.flat()??[])releaseResidentPurchase(accounts,purchase);const classes=s.queue?[...s.queue.classesSold] as Classes:splitVisits(s.sold-(s.externalSold??0),d.saleClasses??[s.planned-(s.externalPlanned??0),0,0],0) as Classes;if(s.queue)d.customerQueue=queueStats(s.queue);d.sold=s.sold;if(s.externalPlanned||s.externalSold)d.externalSales=s.externalSold??0;delete d.adSales;delete d.eventSales;
 d.revenue=s.sold*s.unit-(s.externalSold??0)*(s.unit-(s.externalUnit??s.unit));const fixed=liveShopFixed(s,d.mall,day.at-day.start);
 d.fixedExpense=Math.round(Math.round(fixed*s.factor)*s.operating)+(s.payroll??0);d.expense=Math.round(Math.round((fixed+(s.sold-(day.supply?.manual?(day.supply.stores[k]?.used??0):0))*s.unit*s.variable)*s.factor)*s.operating)+(s.payroll??0);d.activity=clamp(d.sold/Math.max(1,d.capacity),0,1);delete d.saleClasses;if(mobility&&origins)mobility.work(p.id!,room,d.staff,staffOrigins(origins,e.people?.staff[k]));
 if(!s.office){
  market[s.group].demand+=s.feverArrived??0;
  market[s.group].sold+=s.sold;market[s.group].spent+=d.revenue;
  const part=r.participation?.[s.group];if(part)part.sold+=s.sold;
  const observed=emptyClasses();
  if(mobility)for(const [from,sales] of Object.entries(s.observedSales??{})){
   if(mobility.confirmedSale(from,p.id!,s.group,room,s.unit,{count:sum(sales.classes),hours:sales.hours}))
    sales.classes.forEach((count,i)=>observed[i]+=count);
  }
  for(let i=0;i<3;i++){
   spent[i]+=classes[i]*s.unit;
   if(TIER[s.group]===0)primaryActual[i]+=classes[i];
   if(part)part.classSales[i]+=classes[i];
   mobility?.sale(p.id!,s.group,room,classes[i]-observed[i],s.unit,i);
  }
 }}
 const queues=Object.values(day.sales).flatMap(s=>s.queue?[s.queue]:[]);const arrived=queues.reduce((n,q)=>n+q.arrived,0),lost=queues.reduce((n,q)=>n+q.left-q.redirected,0),overflow=queues.reduce((n,q)=>n+q.overflowSeconds,0);if(arrived)r.satisfaction=clamp(r.satisfaction-Math.min(8,Math.round(5*lost/arrived+overflow/120)),0,100);
 settleResources(p.game.building,p.management,simulate(p.game.building,p.management,e.activity,at-1),r.rooms,
  p.buildingPermit?housingPolicyAt(p.management.housingPolicy,e.day+1).waste:undefined);
 const haulExpense=takeHaulExpense(p.management.resources);
 if(haulExpense)r.haulExpense=haulExpense;
 else delete r.haulExpense;
 r.supply=day.supply;
 if(r.housingTurnover&&e.removedResidents){
  r.housingTurnover.departures+=e.removedResidents;
  delete e.removedResidents;
 }
 r.income=sum(Object.values(r.rooms).map(d=>d.revenue));
 r.expenses=sum(Object.values(r.rooms).map(d=>d.expense))+r.utility+r.relaxation+haulExpense;
 r.tax=Math.floor(Math.max(0,r.income-r.expenses)*(r.taxRate??.1));
 r.net=r.income-r.expenses-r.tax;
 p.game.local+=r.net-day.credited+haulExpense;
 e.taxGlobal=(e.taxGlobal??e.totalTax/(e.rate||BASE_EXCHANGE_RATE))+r.tax/(e.rate||BASE_EXCHANGE_RATE);e.totalTax+=r.tax;e.day++;r.day=e.day;r.at=at;e.activity=Object.fromEntries(Object.entries(r.rooms).map(([k,d])=>[k,d.activity]));e.report=r;recordRoomHistory(e,r.rooms);recordDailyFinance(e,r,p.game.local);delete e.liveDay;pruneEconomy(e,p.game.building);restockDailyShops(p.game.building,p.management);updateDebt(p.game,e,at);}
 for(const p of planned){const r=p.economy.report!;r.market=structuredClone(market);const c=r.districtConsumption;if(c){const old=[...c.spent];c.spent=[...spent];c.remaining=c.remaining.map((v,i)=>Math.max(0,v+old[i]-spent[i])) as Classes;c.primaryFulfillment=c.classes.map((n,i)=>{const demand=c.primaryRequested?.[i]??GROUPS.filter(k=>TIER[k]===0).reduce((a,k)=>a+Math.round(n*FREQUENCY[k]),0);return demand?Math.round(100*primaryActual[i]/demand):0;}) as Classes;}}
 return {market,rate:first.report.rate,population:planned.reduce((n,p)=>n+(p.economy.report?.population??0),0),mobility:mobility?.finish()};
}
export function updateDebt(g:Game,e:Economy,now:number){if(e.bankrupt)return;if(g.local>=0)e.negativeSince=null;else if(e.negativeSince===null)e.negativeSince=now;if(e.negativeSince!==null&&now-e.negativeSince>=INSOLVENCY){e.bankrupt=true;g.jobs=[];}}
export function advance(g:Game,m:Management,e:Economy,now:number,live=false,centralResources=false){
 initializePeople({game:g,management:m,economy:e});
 if(centralResources&&!e.liveDay)enableResources(m,g.building,e.inventory);
 e.dayLengthMs??=LEGACY_DAY;
 let finished=0,failed=0,days=0,changed=false;
 now=Math.max(e.lastAt,Math.floor(now));
 const end=Math.min(now,e.lastAt+MAX_OFFLINE);
 const member={game:g,management:m,economy:e};
 const scheduleRepairs=(at:number)=>{
  if(!e.bankrupt&&Object.keys(m.resources?.autoRepair??{}).length){
   changed=startAutomaticRepairs(g,m,simulate(g.building,m,e.activity),at)||changed;
  }
 };
 while(!e.bankrupt){
  const debt=e.negativeSince===null?Infinity:e.negativeSince+INSOLVENCY;
  const job=Math.min(Infinity,...g.jobs.map(j=>j.ends));
  const at=Math.min(e.nextAt,job,debt);
  if(at>end)break;
  updateDebt(g,e,at);
  if(e.bankrupt)break;
  const r=settle(g,at);
  finished+=r.finished;failed+=r.failed;
  if(e.nextAt>at)continue;
  if(e.liveDay?.at===at){
   advanceLiveSales(member,at);
   closeLiveDistrict([member],at);
  }else settleDay(g,m,e,at,live);
  if(centralResources&&!e.liveDay)enableResources(m,g.building,e.inventory);
  Object.assign(e,nextDay(at,end,e.dayLengthMs));
  days++;
  if(e.nextAt<=end)scheduleRepairs(at);
 }
 if(now>end){
  e.skippedMs+=now-end;e.nextAt+=now-end;
  if(e.negativeSince!==null&&!e.bankrupt)e.negativeSince+=now-end;
  for(const j of g.jobs){j.started+=now-end;j.ends+=now-end;}
 }
 if(live&&!e.bankrupt&&e.dayLengthMs===DAY&&days&&!e.liveDay){
  prepareLiveDistrict([member],e.nextAt-DAY,e.nextAt,DEFAULT_POLICY,true,true);
  changed=true;
 }
 if(!e.liveDay&&!e.bankrupt&&m.resources){
  changed=finishRepairs(g.building,m,end)||changed;
  changed=advanceResources(g,m,simulate(g.building,m,e.activity),end)||changed;
 }
 if(e.liveDay)changed=advanceLiveSales(member,now)||changed;
 scheduleRepairs(now);
 if(e.liveDay)redirectLiveCustomers([member],now);
 e.lastAt=now;
 return {finished,failed,days,changed};
}
export type Direction='LG'|'GL';
export function exchangeQuote(e:Economy,d:Direction,n:number){
 if(!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(e.rate)||e.rate<=0)return 0;
 const amount=BigInt(n),rate=BigInt(e.rate);
 const output=Number(d==='LG'?amount*93n/(100n*rate):amount*rate*93n/100n);
 return Number.isSafeInteger(output)?output:0;
}
export function upgradeEconomyRate(e:Economy){
 if(!isLegacyRate(e.rate))return;
 e.taxGlobal??=e.totalTax/e.rate;
 e.rate=e.day===0?BASE_EXCHANGE_RATE:normalizeExchangeRate(e.rate);
}

export function exchange(g:Game,e:Economy,d:Direction,n:number,now:number):Result{if(e.bankrupt)return {ok:false,reason:'Gedung bangkrut.'};const output=exchangeQuote(e,d,n);if(!output||!Number.isSafeInteger(output))return {ok:false,reason:'Nominal terlalu kecil atau tidak valid.'};if(d==='LG'){if(g.local<n||!Number.isSafeInteger(e.global+output))return {ok:false,reason:'Saldo tidak cukup atau melebihi batas.'};g.local-=n;e.global+=output;}else{if(e.global<n||!Number.isSafeInteger(g.local+output))return {ok:false,reason:'Saldo tidak cukup atau melebihi batas.'};e.global-=n;g.local+=output;}updateDebt(g,e,now);return {ok:true};}
function validLiveShopDay(day:LiveDay){
 const fever=day.fever;
 if(fever){
  const visits=Object.values(fever.visits??{});
  if(!Number.isSafeInteger(fever.startsAt)||fever.startsAt<day.start||fever.endsAt>day.at||
   fever.endsAt-fever.startsAt!==FEVER_SECONDS*1000||
   !visits.length||visits.some(n=>!Number.isSafeInteger(n)||n<1||n>FEVER_VISITS_PER_SHOP)||sum(visits)>FEVER_VISIT_LIMIT)return false;
 }
 return Object.entries(day.sales).every(([key,sale])=>{
  const extra=sale.feverArrived??0;
  return [sale.planned,sale.sold,sale.attempted,sale.unit,extra].every(n=>Number.isSafeInteger(n)&&n>=0)&&
   extra<=(fever?.visits[key]??0)&&sale.sold<=sale.attempted+extra+(sale.queue?.incoming??0)&&sale.attempted<=sale.planned;
 });
}
export function decodeEconomy(v:unknown):Economy{if(!v||typeof v!=='object')throw Error('Ekonomi tidak valid');const e=v as Economy;const ints=[e.global,e.day,e.nextAt,e.lastAt,e.totalTax,e.rate,e.skippedMs];if(e.version!==1||ints.some(n=>!Number.isSafeInteger(n)||n<0)||(!isLegacyRate(e.rate)&&!validExchangeRate(e.rate))||e.nextAt<=e.lastAt&&!e.bankrupt||typeof e.bankrupt!=='boolean'||(e.negativeSince!==null&&(!Number.isSafeInteger(e.negativeSince)||e.negativeSince>e.lastAt))||!e.residents||!e.prices||!e.activity||!Array.isArray(e.history)||e.history.length>30)throw Error('Format ekonomi tidak valid');for(const c of Object.values(e.residents))if(!Array.isArray(c)||c.length!==3||c.some(n=>!Number.isSafeInteger(n)||n<0||n>1000))throw Error('Populasi tidak valid');for(const n of Object.values(e.prices))if(!Number.isSafeInteger(n)||n<=0)throw Error('Harga tidak valid');for(const n of Object.values(e.activity))if(!Number.isFinite(n)||n<0||n>1)throw Error('Aktivitas tidak valid');if(e.report&&(!e.report.market||!e.report.rooms||!Array.isArray(e.report.classes)||e.report.classes.length!==3||GROUPS.some(k=>!e.report!.market[k])))throw Error('Laporan tidak valid');if(e.housingRents!==undefined){
 if(!e.housingRents||typeof e.housingRents!=='object'||Array.isArray(e.housingRents))throw Error('Tarif hunian tidak valid');
 for(const [id,value] of Object.entries(e.housingRents)){
  const type=roomType(id);
  if(type?.kind!=='housing'||!Number.isSafeInteger(value)||value<priceBounds(type,1).min||value>priceBounds(type,1).max)
   throw Error('Tarif hunian tidak valid');
 }
}if(e.people!==undefined)e.people=readPeople(e.people);if(e.housingApplications!==undefined)e.housingApplications=readHousingApplications(e.housingApplications);if(e.inventory!==undefined)e.inventory=normalizeInventory(e.inventory);if(e.liveDay){const l=e.liveDay;if(!Number.isSafeInteger(l.at)||l.at!==e.nextAt||!Number.isSafeInteger(l.start)||l.start>=l.at||!l.report?.rooms||!l.sales||!Number.isSafeInteger(l.credited)||l.credited<0||!validLiveShopDay(l))throw Error("Jurnal transaksi hari berjalan tidak valid");}upgradeEconomyRate(e);return e;}
