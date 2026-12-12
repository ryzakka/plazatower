import {streetPromotion} from './building-effect-shop.ts';
import {licensedStore} from './specialty-stores.ts';
import {buildingReputation} from './building-reputation.ts';
import {buildingHoursAt,openingWindows,overlappingHours,type PublicServiceHours} from './building-hours.ts';
import {mallOpening,mallPolicyAt,mallUnitPolicy} from './mall-policy.ts';
import {facadeOnBuilding} from './facade-modules.ts';
import {readExterior} from './exterior-catalog.ts';
import {brandAds,hasBrandLicense} from './brand-licenses.ts';
import {BASE_EXCHANGE_RATE} from './currency.ts';
import {liveQueue,price,profile} from './economy.ts';
import type {QueueStats} from './customer-queue.ts';
import {publicHistory} from './competitive-history.ts';
import {playerIdentity,type PlayerIdentity} from './player-identity.ts';
import type {World,Member} from './world.ts';
import {roomType} from './catalog.ts';
import {simulate,roomKey,setting} from './management.ts';
import {merchandise,reserveLeft,resourceLayout,shopDailyCapacity,starterLeft} from './resources.ts';
import {SAVANA_DISTRICT,savanaDimensions,savanaTower,savanaVacancies} from './savana-buildings.ts';
export const SEASON_MS=7*86400000;
export const METRICS=['height','population','economy','development','prestige','tax','research','contribution'] as const;
export type Metric=typeof METRICS[number];
export type Scores=Record<Metric,number>;
const zero=():Scores=>({height:0,population:0,economy:0,development:0,prestige:0,tax:0,research:0,contribution:0});
const sum=(a:Scores,b:Scores)=>{for(const k of METRICS)a[k]+=b[k];return a;};
export function scores(p:Member):Scores{const r=p.economy.report;return {height:Math.max(0,...p.game.building.cells.map(c=>c.f+1)),population:r?.population??0,economy:Object.values(r?.rooms??{}).reduce((s,d)=>s+d.sold,0),development:p.game.building.rooms.filter(r=>!setting(p.management,r).off).reduce((s,r)=>s+(roomType(r.type)?.width??1)*setting(p.management,r).level,0),prestige:0,tax:p.economy.taxGlobal??p.economy.totalTax/(p.economy.rate||BASE_EXCHANGE_RATE),research:Object.values(p.research).reduce((a,b)=>a+b,0),contribution:p.contribution};}
const memberKey=(p:Member)=>`${p.id}:${p.district}:${p.identity.name}`;
const districtScores=(w:World,d:number)=>{const s=w.members.filter(p=>p.status==='active'&&p.district===d).reduce((a,p)=>sum(a,scores(p)),zero());s.prestige=w.districts[d].projects.filter(p=>p.complete).length;return s;};
type Baseline={season:number;at:number;districts:Scores[];members:Record<string,Scores>};
export type SeasonPlace={rank:number;district:number;name:string;score:number;playerProfile?:PlayerIdentity};
export type CategoryAward={metric:Metric;value:number;winners:SeasonPlace[]};
export type SeasonResult={closedAt:number;baselineAt:number;podium:SeasonPlace[];players:SeasonPlace[];districtCategories:CategoryAward[];playerCategories:CategoryAward[]};
export type Awards={season:number;district:number|null;building:string|null;result?:SeasonResult;districtWinners?:number[];buildingWinners?:string[]};
export type CompetitionState={base:Baseline;lastAward?:Awards;archive?:Awards[];championMembers?:{id:string;joinedAt?:number;district:number;name:string}[]};
const capture=(w:World,now:number):Baseline=>({season:Math.floor(now/SEASON_MS),at:now,districts:w.districts.map((_,i)=>districtScores(w,i)),members:Object.fromEntries(w.members.filter(p=>p.status==='active').map(p=>[memberKey(p),scores(p)]))});
type Raw={playerProfile?:PlayerIdentity;name:string;district:number;values:Scores;base:Scores};
export type RankRow={playerProfile?:PlayerIdentity;name:string;district:number;values:Scores;growth:Scores;overall:number;seasonal:number};
const districtKeys:Metric[]=['height','population','economy','development','prestige'];
const playerKeys:Metric[]=['height','population','economy','development','tax','research','contribution'];
export function rank(rows:Raw[],keys:Metric[]):RankRow[]{return rows.map(r=>{const growth=zero();for(const k of METRICS)growth[k]=r.values[k]-r.base[k];const overall=keys.reduce((s,k)=>s+Math.max(0,r.values[k])/Math.max(1,...rows.map(x=>x.values[k])),0)*100/keys.length;const seasonal=keys.reduce((s,k)=>{const delta=(x:Raw)=>x.values[k]-x.base[k];const pct=(x:Raw)=>delta(x)/Math.max(1,x.base[k]);return s+.5*delta(r)/Math.max(1,...rows.map(x=>Math.abs(delta(x))))+.5*pct(r)/Math.max(1,...rows.map(x=>Math.abs(pct(x))));},0)*100/keys.length;return {playerProfile:r.playerProfile,name:r.name,district:r.district,values:r.values,growth,overall,seasonal};});}
export function rankings(w:World,base:Baseline){return {districts:rank(w.districts.map((_,d)=>({name:String(d),district:d,values:districtScores(w,d),base:base.districts[d]??zero()})),districtKeys),players:rank(w.members.filter(p=>p.status==='active').map(p=>({name:p.identity.name,district:p.district,playerProfile:playerIdentity(w.playerProfiles?.[p.id]),values:scores(p),base:base.members[memberKey(p)]??zero()})),playerKeys)};}
/** Positive growth only; equal scores share a rank, with no arbitrary tie-break victory. */
function places(rows:RankRow[],value:(r:RankRow)=>number,limit:number):SeasonPlace[]{const ordered=rows.filter(r=>value(r)>0).slice().sort((a,b)=>value(b)-value(a)||a.district-b.district||a.name.localeCompare(b.name));return ordered.map(r=>({rank:1+ordered.filter(x=>value(x)>value(r)).length,district:r.district,name:r.name,score:value(r),...(r.playerProfile?{playerProfile:{...r.playerProfile}}:{})})).filter(r=>r.rank<=limit);}
function categories(rows:RankRow[],keys:Metric[]):CategoryAward[]{return keys.flatMap(metric=>{const winners=places(rows,r=>r.growth[metric],1);return winners.length?[{metric,value:winners[0].score,winners}]:[];});}
export function closeSeason(w:World,base:Baseline):Awards{const r=rankings(w,base),districts=r.districts.filter(x=>w.members.some(p=>p.status==='active'&&p.district===x.district));const podium=places(districts,x=>x.seasonal,3),players=places(r.players,x=>x.seasonal,3);return {season:base.season,district:podium[0]?.district??null,building:players[0]?.name??null,districtWinners:podium.filter(x=>x.rank===1).map(x=>x.district),buildingWinners:players.filter(x=>x.rank===1).map(x=>x.name),result:{closedAt:(base.season+1)*SEASON_MS,baselineAt:base.at,podium,players,districtCategories:categories(districts,districtKeys),playerCategories:categories(r.players,playerKeys)}};}
export function districtWon(a: Awards|undefined|null,d:number){return a?.result?a.result.podium.some(x=>x.rank===1&&x.district===d):a?.districtWinners?a.districtWinners.includes(d):a?.district===d;}
export function ensureCompetition(w:World,now:number){const s=Math.floor(now/SEASON_MS);if(!w.competition){w.competition={base:capture(w,now)};return;}const old=w.competition;if(old.base.season>=s)return;let lastAward=old.lastAward;let championMembers:CompetitionState['championMembers']=[];const archive=[...(old.archive??(old.lastAward?[old.lastAward]:[]))];if(old.base.season+1===s){lastAward=closeSeason(w,old.base);championMembers=w.members.filter(p=>p.status==='active'&&lastAward!.result!.players.some(x=>x.rank===1&&x.district===p.district&&x.name===p.identity.name)).map(p=>({id:p.id,joinedAt:p.joinedAt,district:p.district,name:p.identity.name}));if(!archive.some(a=>a.season===lastAward!.season))archive.push(lastAward);}else{lastAward=undefined;}w.competition={base:capture(w,now),lastAward,championMembers,archive:archive.map((a,i)=>i<archive.length-24&&a.result?{season:a.season,district:a.district,building:a.building,districtWinners:a.districtWinners,buildingWinners:a.buildingWinners}:a)};}
export function buildingWon(w:World,p:Member){return p.status==='active'&&!!w.competition?.championMembers?.some(x=>x.id===p.id&&x.joinedAt===p.joinedAt&&x.district===p.district&&x.name===p.identity.name);}
export function publicTower(p:Member,now=Date.now()){
 const {game:{building},management,economy,buildingPermit}=p;
 const snap=simulate(building,management,economy.activity,now);
 const day=economy.day+1;
 const hours=buildingHoursAt(management.buildingHours,day);
 const publicHours={hours,nextAt:economy.nextAt,dayLengthMs:economy.dayLengthMs};
 const mall=buildingPermit==='mall'?mallPolicyAt(management.mallPolicy,day,management.agencyOptOut):undefined;
 const live=economy.liveDay?.at===economy.nextAt?economy.liveDay:undefined;
 const storage=management.resources?resourceLayout(building,management,snap).storage:undefined;
 const rooms=building.rooms.map(r=>{
  const k=roomKey(r),type=roomType(r.type)!;
  const state=snap.rooms.get(k),last=economy.report?.rooms[k],sale=live?.sales[k];
  const supply=sale?.cancelled?undefined:live?.supply?.stores[k];
  const legacyShelf=management.resources?.shelf[k]??0;
  const stock=storage&&merchandise(r.type)?{
   remaining:starterLeft(management,r)+legacyShelf,direct:shopDailyCapacity(r)+legacyShelf,
   reserve:reserveLeft(management,storage,r)-legacyShelf,
  }:undefined;
  const stockout=stock?stock.remaining+stock.reserve===0:supply?.outOfStock??(!live&&economy.report?.supply?.stores[k]?.outOfStock===true);
  let serviceHours:PublicServiceHours|undefined;
  if(type.kind==='business'){
   const base=profile(type),rules=mall&&!base.office?mallUnitPolicy(mall,k,base.group):undefined;
   const opening=mallOpening(rules?.shift??'standard',base);
   const windows=live
    ?sale&&!sale.cancelled?sale.windows??openingWindows(sale):[]
    :overlappingHours(hours,opening);
   serviceHours={windows,...((stock?stockout:sale?.stockoutShift?.standby)?{standby:true}:{})};
  }
  return {...r,licenseExpired:!!licensedStore(r.type)&&!hasBrandLicense(management.brandLicenses,r.type,now),serviceHours,customerQueue:liveQueue(economy,k),
   stockout,stockLive:!!stock||!!live,
   stock:stock??(supply?{remaining:supply.remaining,direct:supply.direct,reserve:supply.availableReserve??0}:undefined),
   active:!!state?.active&&!economy.bankrupt,level:setting(management,r).level,
   price:['business','housing'].includes(type.kind)?price(economy,management,r):null,
   capacity:last?.capacity??0,activity:last?.sold??0,staff:last?.staff??0,occupants:last?.occupants??0,productivity:last?.productivity??0};
 });
 return {buildingPermit,publicHours,streetPromotion:economy.bankrupt?undefined:streetPromotion(management.effects,economy.day),
  reputation:economy.bankrupt?undefined:buildingReputation(buildingPermit,economy.history,economy.day),
  facade:management.facade?.placements.length?facadeOnBuilding(building,management.facade):undefined,
  facadeFinish:management.facade?.finish,
  exterior:economy.bankrupt?undefined:readExterior(management.exterior),
  brandAds:economy.bankrupt?[]:brandAds(management.brandLicenses,now),
  id:p.id,slot:p.slot,identity:p.identity,land:building.land,cells:building.cells.map(c=>({...c})),rooms,
  population:economy.report?.population??0,height:scores(p).height,
  jobs:p.game.jobs.map(({id,target,started,ends})=>({id,target:{...target},started,ends})),reportDay:economy.report?.day??0};
}
// Nonactive buildings are only a public silhouette in their district, not a visitable tower.
export function inactivePlots(w:World,d:number){const occupied=new Set(w.members.filter(p=>p.district===d&&p.status==='active').map(p=>p.slot));const used=new Set<number>();return w.members.filter(p=>p.district===d&&p.status!=='active'&&!occupied.has(p.slot)).sort((a,b)=>(b.frozenAt??0)-(a.frozenAt??0)).filter(p=>{if(used.has(p.slot))return false;used.add(p.slot);return true;}).map(p=>({slot:p.slot,land:p.game.building.land,height:scores(p).height,status:p.status as 'dormant'|'bankrupt'}));}
export function districtTowers(w:World,district:number,viewer:string,now=Date.now()):DistrictTower[]{
 const residents=w.members.filter(p=>p.status==='active'&&p.district===district);
 const towers:DistrictTower[]=residents.map(p=>({...publicTower(p,now),district,seasonChampion:buildingWon(w,p),
  playerProfile:playerIdentity(w.playerProfiles?.[p.id])}));
 if(district===SAVANA_DISTRICT){
  const nameKey=(name:string)=>name.normalize('NFKC').toLocaleLowerCase('id-ID');
  const names=new Set(towers.map(t=>nameKey(t.identity.name)));
  for(const slot of savanaVacancies(new Set(residents.map(p=>p.slot)))){
   const tower=savanaTower(slot,w.districts[district]),original=tower.identity.name;
   let name=original;
   for(let suffix=2;names.has(nameKey(name));suffix++)name=original+' '+suffix;
   names.add(nameKey(name));
   towers.push({...tower,identity:{...tower.identity,name},seasonChampion:false});
  }
 }
 return towers.sort((a,b)=>a.slot-b.slot).map(tower=>{
  const id=tower.id,likes=w.towerLikes?.[id]??[];
  return {...tower,likes:likes.length,liked:likes.includes(viewer),
   canLike:viewer!==id&&!(w.blocks?.[id]??[]).includes(viewer)&&!(w.blocks?.[viewer]??[]).includes(id)};
 });
}
function districtSkyline(w:World,district:number){
 const buildings=w.members.filter(p=>p.status==='active'&&p.district===district)
  .map(p=>({slot:p.slot,height:scores(p).height,land:p.game.building.land}));
 if(district===SAVANA_DISTRICT){
  for(const slot of savanaVacancies(new Set(buildings.map(t=>t.slot))))buildings.push({slot,...savanaDimensions(slot)});
 }
 return buildings.sort((a,b)=>a.slot-b.slot).map(({height,land})=>({height,land}));
}
export function publicCompetition(w:World,p:Member|undefined,now:number,historyAfter?:number){if(!p||p.status!=='active')return null;const base=w.competition?.base??capture(w,now);const history=publicHistory(w,now),accepted=history.some(x=>x.at===historyAfter)?historyAfter!:null;return {historyAfter:accepted,history:accepted===null?history:history.filter(x=>x.at>accepted),season:base.season,baselineAt:base.at,ends:(base.season+1)*SEASON_MS,lastAward:w.competition?.lastAward??null,archive:w.competition?.archive??(w.competition?.lastAward?[w.competition.lastAward]:[]),...rankings(w,base),inactive:inactivePlots(w,p.district),skyline:w.districts.map((_,d)=>({district:d,rate:w.districts[d].rate,buildings:districtSkyline(w,d),completed:w.districts[d].projects.filter(x=>x.complete).map(x=>x.id)})),towers:districtTowers(w,p.district,p.id,now)};}
export type PublicCompetition=NonNullable<ReturnType<typeof publicCompetition>>;
type TowerProjection=ReturnType<typeof publicTower>;
type OptionalTowerFields='buildingPermit'|'jobs'|'reportDay'|'brandAds'|'exterior'|'facade'|'facadeFinish'|'publicHours'|'reputation'|'streetPromotion';
export type PublicTower={district?:number;likes?:number;liked?:boolean;canLike?:boolean}&Omit<TowerProjection,OptionalTowerFields|'rooms'>&Partial<Pick<TowerProjection,OptionalTowerFields>>&{rooms:(Omit<TowerProjection['rooms'][number],'staff'|'stockout'|'stockLive'|'stock'|'customerQueue'|'serviceHours'|'licenseExpired'>&{licenseExpired?:boolean;serviceHours?:PublicServiceHours;customerQueue?:QueueStats;staff?:number;stockout?:boolean;stockLive?:boolean;stock?:{remaining:number;direct:number;reserve:number}})[]};

type DistrictTower=PublicTower & {district:number;seasonChampion:boolean;playerProfile:PlayerIdentity;brandAds:string[]};
