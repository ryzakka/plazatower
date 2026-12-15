import {buildingHoursAt,readOperatingHours} from './building-hours.ts';
import {neighborhoodEffects,neighborhoodView,requestAction,settleNeighborhood,type Community} from './neighborhood.ts';
import {mallAgency,mallGroup,mallPolicyAt,mallShift,mallUnitPolicy,queueMallPolicy,readMallOverride,readMallRestock,ownerCounter,starterMallCounter,stockoutMode,type MallPolicy} from './mall-policy.ts';
import {autoHaulThreshold,housingPolicyAt} from './housing-policy.ts';
import {acceptHousingApplications,respondHousingApplication} from './housing-applications.ts';
import {jobCommand,jobMarketView,notifyRemovedWorkplace,plannedJobs,reconcileJobs,relocateEmployedResidents,type DistrictJobs} from './district-jobs.ts';
import {BUILDING_PERMITS,classifyBuilding,isBuildingPermit,permitAllows,permitCompensation,permitForUnit,type BuildingPermit,type PermitCompensation} from './building-permits.ts';
import {readFacadePackage,setFacadeFinish} from './facade-finish.ts';
import {DEFAULT_BRAND_PRICE,DEFAULT_RESEARCH_PRICES,type MarketPricing} from './market-pricing.ts';
import {BUILDING_EFFECT_ACTIONS,buildingEffectCommand} from './building-effect-orders.ts';
import {drawPack,EPIC_RESEARCH_UNITS,EXCLUSIVE_UNIT_ID,PACK_OFFERS,packSize,prunePackHistory,publicPacks,type PackMarket,type PackReward} from './pack-catalog.ts';
import {brandBuildProblem,brandMaterialSupport,createBrandPartnership,hasBrandLicense,isBrandHolder,licenseView,openBrandOutlet,partnershipOutcome,partnershipTerms,samePartnershipTerms,type BrandContract,type BrandStoryEvent,type PartnershipOutcome} from './brand-licenses.ts';
import {LICENSED_STORES,licensedStore,nationalRestaurant} from './specialty-stores.ts';
import {managerAutomation,managerCandidate,recruitmentPrice} from './manager-catalog.ts';
import {canUseBlueprints,earnBlueprints,emptyBlueprints,unitResearchPayment,type BlueprintInventory,type BlueprintRecipe} from './blueprints.ts';
import {BASE_EXCHANGE_RATE,districtCurrency,formatCurrency,indexedExchangeRate,isLegacyRate} from './currency.ts';
import {PROJECTS,PROJECT_DESIGNS,PROJECT_VALUE_SCALE,PROJECT_VOTE_MS,projectDefinition,projectDesign,projectTarget,publicProject,type Project} from './district-projects.ts';
export {PROJECTS} from './district-projects.ts';
export type {Project} from './district-projects.ts';
import {initializePeople,PEOPLE_ACTIONS,peopleCommand,peopleView} from './people.ts';
import {advanceTutorial,advanceTutorialScene,dismissTutorial,newTutorialStory,observeTutorial} from './tutorial.ts';
import {advanceResources,enableResources,finishRepairs,merchandise,packRelocationStock,RESOURCE_ACTIONS,resourceCommand,startAutomaticHaul,startAutomaticRepairs,startManagerRestock,stockedProducts,stockPrize} from './resources.ts';
import {DEFAULT_MOBILITY,keepMobility,visibleMobility,summarizeNeighborRoutes,type MobilityPolicy,type MobilityDay} from './district-mobility.ts';
import {DEFAULT_POLICY,type EconomicPolicy} from './economic-policy.ts';
import {publicDistrictMarket} from './district-market.ts';
import type {Observation} from './competitive-history.ts';
import {pushNotice,noticesFor,markNotices,pruneSocial,addContribution,contributorsFor,safeChatText,REPORT_REASONS,type ServerNotice,type Contributor,type ModerationReport} from './release-social.ts';
import {playerIdentity,validPlayerIdentity,type PlayerIdentity} from './player-identity.ts';
import {observeAchievements,claimAchievement,type AchievementState} from './achievements.ts';
import {ensureCompetition,publicCompetition,districtTowers,inactivePlots,SEASON_MS,type CompetitionState} from './competition.ts';
import {SAVANA_DISTRICT,SAVANA_PLOT_COUNT,savanaBuildingSlot,savanaFootTraffic} from './savana-buildings.ts';
import {demolish,unlockTransit,newGame,start,quote,constructionPayment,planStructureBatch,commitStructureBatch,footprint,settle,cancel,buyLand,landPurchaseQuote,type Target,type Game} from './construction.ts';
import {roomAt,exactRoom,removeRoom,key,type Result,type Room} from './building.ts';
import {setTransportRole,setWaitingRoom,newManagement,upgrade,toggle,canToggle,prune,PRIORITIES,roomKey,setting,simulate,type Management,type Priority} from './management.ts';
import {LEGACY_DAY,nextDay} from './day-clock.ts';
import {readExterior} from './exterior-catalog.ts';
import {releaseResidentPurchase,residentAccounts} from './resident-finances.ts';
import {finishQueue} from './customer-queue.ts';
import {newEconomy,upgradeEconomyRate,settleDistrict,prepareLiveDistrict,advanceLiveSales,redirectLiveCustomers,closeLiveDistrict,DAY,INSOLVENCY,updateDebt,exchange,exchangeQuote,setPrice,changeHousingPolicy,pruneEconomy,profile,GROUPS,type Economy,type MarketLine} from './economy.ts';
import {roomType,CATALOG,OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP} from './catalog.ts';
import {HOUSING_SYSTEMS,HOUSING_FACILITY_RESEARCH,THEMED_HOMES} from './tower-operations.ts';
import {HOUSING_STARTER_BUSINESSES,MALL_FOOD_COURT,MALL_STARTER_BUSINESSES,UNIT_MILESTONES,unitMilestone,unitMilestoneProgress} from './unit-progression.ts';
export const PENDAR_DISTRICT=5;
export const DISTRICTS=[{name:'Arunika',color:'#c79c56',emblem:'☀'},{name:'Embun',color:'#6fa6bd',emblem:'❋'},{name:'Nirmala',color:'#849b75',emblem:'◆'},{name:'Savana',color:'#b28d68',emblem:'✦'},{name:'Cakrawala',color:'#a291bf',emblem:'✧'},{name:'Pendar',color:'#cf835c',emblem:'▲'}];
export const COLORS=['#b57c78','#c79c56','#849b75','#6fa6bd','#a291bf','#89766b','#568f88','#536b8b'];
export const EMBLEMS=['☀','◆','✦','✧','❋','▲','●','♜'];
const DORMANT=7*INSOLVENCY,EXPIRE=10*INSOLVENCY,SEASON=7*INSOLVENCY;
// Provisional research and project parameters.
export const RESEARCH=[
 {id:'technology',name:'Teknologi',max:5,description:'Mempercepat konstruksi.'},
 {id:'economy',name:'Ekonomi',max:5,description:'Mengurangi biaya operasional langsung.'},
 ...HOUSING_SYSTEMS,
];
export type Identity={name:string;emblem:string;color:string};
export type Member={community?:Community;unitUnlocks?:string[];staffRulesNotice?:true;presenceAt?:number;buildingPermit?:BuildingPermit;permitAssignedAt?:number;permitNoticeReadAt?:number;permitArchive?:PermitArchive;brandOutcomes?:Partial<Record<string,PartnershipOutcome>>;packMarket?:PackMarket;packUnlocks?:string[];blueprints?:BlueprintInventory;joinedAt?:number;achievements?:AchievementState;id:string;district:number;slot:number;identity:Identity;game:Game;management:Management;economy:Economy;lastSeen:number;status:'active'|'dormant'|'bankrupt';frozenAt:number|null;transferSeason:number;sent:number;seasonIncome:number;priorIncome:number;research:Record<string,number>;researchJob:{id:string;ends:number;cost:number;globalCost?:number}|null;contribution:number;international:Record<string,number>;lastAction:number;receipts:string[]};
export type District={festivalUntil?:number;liveDayAt?:number;dayLengthMs?:number;lastSettledAt?:number;mobility?:MobilityDay[];economicPolicy?:EconomicPolicy;nextAt:number;rate:number;market:Record<string,MarketLine>;projects:Project[]};
export type Chat={id:string;sender:string;name:string;district:number|null;senderDistrict?:number;text:string;at:number};
type TransferHistory={transferSeason:number;sent:number;seasonIncome:number;priorIncome:number};
type ReceiptHistory={at:number;ids:string[]};
export type World={districtJobs?:DistrictJobs;unitUnlockArchive?:Record<string,string[]>;permitRulesAt?:number;permitRelocations?:Record<string,PermitRelocation>;baseExchangeRate?:number;brandContracts?:BrandContract[];towerLikes?:Record<string,string[]>;centralResources?:boolean;customerExperienceEnabled?:boolean;liveSalesEnabled?:boolean;version:1;supplyEnabled?:boolean;mobilityPolicy?:MobilityPolicy;economicPolicy?:EconomicPolicy;competitiveHistory?:Observation[];notices?:Record<string,ServerNotice[]>;projectContributors?:Record<string,Contributor[]>;pendingChat?:Chat[];lastChatAt?:Record<string,number>;moderationVersion?:1;playerProfiles?:Record<string,PlayerIdentity>;transferHistory?:Record<string,TransferHistory>;receiptHistory?:Record<string,ReceiptHistory>;openDistricts?:number[];chatEnabled?:boolean;chatMode?:'review'|'direct';competition?:CompetitionState;members:Member[];districts:District[];chat:Chat[];reports:ModerationReport[];mutes:Record<string,string[]>;blocks?:Record<string,string[]>};
export type PermitArchive={identity:Identity;district:number;slot:number;at:number;rooms:number;floors:number;heights:number[];compensation:PermitCompensation;workerRefund:number};
type PermitRelocation={archive:PermitArchive;local:number;global:number;stock:Record<string,number>;
 assets:Pick<Member,'packMarket'|'packUnlocks'|'blueprints'|'achievements'|'research'|'researchJob'|'contribution'|'brandOutcomes'>;
 facade?:Management['facade'];exterior?:Management['exterior'];managers?:Management['managers'];effects?:Management['effects']};
function assignRegulationPermit(p:Member,permit:BuildingPermit,permitsAt:number){
 p.buildingPermit=permit;
 p.permitAssignedAt=permitsAt;
}

function regulationPermit(p:Member|undefined,permitsAt:number|undefined){
 if(p?.status!=='active'||!p.buildingPermit||permitsAt===undefined)return;
 if(p.permitAssignedAt===permitsAt||p.joinedAt===undefined||p.joinedAt<permitsAt)return p.buildingPermit;
}

export function initializeBuildingPermits(w:World){
 if(w.permitRulesAt===undefined)return;
 for(const p of w.members){
  if(!p.buildingPermit){
   const classification=classifyBuilding(p.game);
   if(isBuildingPermit(classification))assignRegulationPermit(p,classification,w.permitRulesAt);
  }
  if(p.buildingPermit==='housing'){
   const owned=[...p.game.building.rooms.map(r=>r.type),...p.game.jobs.flatMap(j=>j.target.kind==='room'?[j.target.type]:[])];
   for(const id of owned)if(HOUSING_FACILITY_RESEARCH[id])p.research['room:'+id]??=1;
  }
 }
}

function createDistrict(now:number,rate=BASE_EXCHANGE_RATE):District{
 return {nextAt:Math.floor(now/DAY)*DAY+DAY,dayLengthMs:DAY,rate,market:{},
  projects:PROJECTS.map(p=>({id:p.id,funded:0,ends:null,complete:false}))};
}
export const createWorld=(now:number):World=>({version:1,members:[],districts:DISTRICTS.map(()=>createDistrict(now)),chat:[],reports:[],mutes:{},blocks:{}});
export const active=(w:World,d:number)=>w.members.filter(p=>p.district===d&&p.status==='active');
// Server admission policy. Unset enables registration in districts with space.
// Invalid explicit configuration fails closed; existing members are unaffected.
export function parseOpenDistricts(raw:string|undefined):number[]{
 const ids=DISTRICTS.map((_,i)=>i);if(raw===undefined)return ids;
 const value=raw.trim().toLowerCase();if(value==='all')return ids;if(value==='none'||!value)return [];
 const names=value.split(',').map(x=>x.trim());const found=names.map(n=>DISTRICTS.findIndex(d=>d.name.toLowerCase()===n));
 return found.some(i=>i<0)?[]:ids.filter(i=>found.includes(i));
}
export function districtCapacity(district:number){return district===SAVANA_DISTRICT?SAVANA_PLOT_COUNT:20;}
export function districtAdmission(w:World){
 return DISTRICTS.map((_,i)=>{
  const count=active(w,i).length;
  const registrationOpen=w.openDistricts===undefined||w.openDistricts.includes(i);
  const plotCount=i===SAVANA_DISTRICT?SAVANA_PLOT_COUNT:undefined;
  return {count,plotCount,registrationOpen,joinable:registrationOpen&&(plotCount??count)<districtCapacity(i)};
 });
}

export function projectEffects(d:Pick<District,'projects'>){
 let quality=0,satisfaction=0,research=0;
 const done=new Set<string>();
 for(const p of d.projects){
  if(!p.complete||done.has(p.id))continue;
  done.add(p.id);
  const def=projectDefinition(p.id),design=def&&projectDesign(def.id,p.campaign?.variant);
  quality+=design?.quality??2;
  satisfaction+=design?.satisfaction??(p.id==='park'?3:0);
  research+=design?.research??(p.id==='library'?10:0);
 }
 return {quality,satisfaction,researchFactor:1-research/100};
}
// Current assets and cash position change immediately, but demand and productivity only come from confirmed daily reports.
// The index never creates a transaction or updates a historical report. Empty districts retain the base rate.
export function districtIndex(w:World,d:number){const members=active(w,d);let blocks=0,population=0,productivity=0,productiveRooms=0,stability=0;for(const p of members){const report=p.economy.report;for(const r of p.game.building.rooms){const type=roomType(r.type);if(!type||setting(p.management,r).off||!['business','housing'].includes(type.kind))continue;blocks+=type.width;const day=report?.rooms[roomKey(r)];if(type.kind==='housing')population+=day?.occupants??0;else{productiveRooms++;productivity+=(day?.productivity??0)/100;}}stability+=((p.game.local>=0?1:0)+(report&&report.net>=0?1:0))/2;}
 const market=w.districts[d].market,primary=['food','daily','health'];const demand=primary.reduce((n,g)=>n+(market[g]?.demand??0),0),sold=primary.reduce((n,g)=>n+(market[g]?.sold??0),0);
 const factors={productivity:Math.min(1,productiveRooms?productivity/productiveRooms:0),fulfillment:demand?Math.min(1,sold/demand):0,assets:Math.min(1,blocks/100),stability:members.length?stability/members.length:0,population:Math.min(1,population/500)};
 const strength=.35*factors.productivity+.25*factors.fulfillment+.20*factors.assets+.15*factors.stability+.05*factors.population;
 const base=w.baseExchangeRate??BASE_EXCHANGE_RATE;
 return {...factors,rate:blocks&&members.some(p=>p.economy.report)?indexedExchangeRate(strength,base):base};}
export function refreshDistrictRate(w:World,d:number){const rate=districtIndex(w,d).rate;w.districts[d].rate=rate;for(const p of active(w,d)){if(w.baseExchangeRate===undefined)upgradeEconomyRate(p.economy);p.economy.rate=rate;}return rate;}
const no=(reason:string):Result=>({ok:false,reason}),yes:Result={ok:true};
export const season=(now:number)=>Math.floor(now/SEASON);
function roll(p:TransferHistory,now:number){const s=season(now);if(s!==p.transferSeason){p.priorIncome=s===p.transferSeason+1?p.seasonIncome:0;p.seasonIncome=0;p.sent=0;p.transferSeason=s;}}
// The seasonal outgoing quota belongs to the account. Resigning or losing a
// building must not refill it. Other building progress is still reset.
function saveTransferHistory(w:World,p:Member,now:number){
 roll(p,now);
 (w.transferHistory??={})[p.id]={transferSeason:p.transferSeason,sent:p.sent,seasonIncome:p.seasonIncome,priorIncome:p.priorIncome};
 const completed=Object.keys(p.research).filter(id=>id.startsWith('room:')&&p.research[id]>0).map(id=>id.slice(5));
 const units=Array.from(new Set([...(p.unitUnlocks??legacyUnitUnlocks(p)),...completed.filter(permanentUnit)]));
 if(units.length)(w.unitUnlockArchive??={})[p.id]=units;
}
function restoreTransferHistory(w:World,id:string,now:number):TransferHistory{const h=w.transferHistory?.[id];const out=h?{...h}:{transferSeason:season(now),sent:0,seasonIncome:0,priorIncome:0};roll(out,now);if(w.transferHistory)delete w.transferHistory[id];return out;}
// Receipts survive resignation/rejoin for a bounded retry window. Only the server
// stores them; no additional tables, and no private IDs in the public projection.
export const RECEIPT_TTL=INSOLVENCY;
export function hasRequest(w:World,id:string,requestId:string,now:number){const h=w.receiptHistory?.[id];return !!(h&&now-h.at<RECEIPT_TTL&&h.ids.includes(requestId))||!!w.members.find(p=>p.id===id)?.receipts.includes(requestId);}
export function rememberRequest(w:World,id:string,requestId:string,now:number){const history=w.receiptHistory??={};const h=history[id];const ids=h&&now-h.at<RECEIPT_TTL?h.ids:[];history[id]={at:now,ids:[...ids.filter(x=>x!==requestId),requestId].slice(-128)};}
function pruneAccountHistory(w:World,now:number){for(const [id,h] of Object.entries(w.transferHistory??{}))if(season(now)-h.transferSeason>1)delete w.transferHistory![id];for(const [id,h] of Object.entries(w.receiptHistory??{}))if(now-h.at>=RECEIPT_TTL)delete w.receiptHistory![id];}
export const transferLimit=(p:Member)=>Math.min(500000,50000+Math.floor(p.priorIncome*.05));
function release(p:Member){for(const k of Object.keys(p.international))if(!p.game.jobs.some(j=>String(j.id)===k))delete p.international[k];}
function scheduleMaintenance(p:Member,at:number){
 if(p.status!=='active'||p.economy.bankrupt||!p.management.resources)return;
 const {managers,resources}=p.management;
 const policy=p.buildingPermit?housingPolicyAt(p.management.housingPolicy,p.economy.day+1):undefined;
 const repair=policy?.maintenance.mode!=='manual'&&(policy?.maintenance.mode==='auto'||managerAutomation(managers,'repair')||Object.keys(resources.autoRepair??{}).length>0);
 const restock=managerAutomation(managers,'restock');
 const haul=autoHaulThreshold(policy?.waste);
 if(!repair&&!restock&&!haul)return;
 const snapshot=simulate(p.game.building,p.management,p.economy.activity,at);
 if(repair)startAutomaticRepairs(p.game,p.management,snapshot,at,policy?.maintenance);
 if(haul)startAutomaticHaul(p.game,p.management,snapshot,at,haul);
 if(restock){
  const day=p.economy.day+1;
  const mall=p.buildingPermit==='mall'?mallPolicyAt(p.management.mallPolicy,day,p.management.agencyOptOut):undefined;
  startManagerRestock(p.game,p.management,snapshot,at,mall?{
   day,policy:mall.restock,
   allows:room=>mallUnitPolicy(mall,roomKey(room),profile(roomType(room.type)!).group).restock,
  }:undefined);
 }
}
function brandOffer(w:World,p:Member,id:string,pricing?:MarketPricing){
 const store=licensedStore(id)!;
 const room=roomType(id)!;
 const market=profile(room);
 const material=quote({kind:'room',type:id,x:0,f:0},w.economicPolicy?.constructionCost??1).material;
 const hasOutlet=p.game.building.rooms.some(r=>r.type===id)
  ||p.game.jobs.some(job=>job.target.kind==='room'&&job.target.type===id);
 const category=pricing?.brandCategories?.[store.line]??DEFAULT_BRAND_PRICE;
 const brand=pricing?.brands?.[id];
 const price={...category,...brand,bonus_local:brand?.bonus_local??(brand?.bonus_percent===undefined?category.bonus_local:null)};
 return partnershipTerms(material,market.capacity*room.width,w.districts[p.district].market[market.group]?.demand??0,hasOutlet,price,w.districts[p.district].dayLengthMs??DAY);
}
function brandMessage(w:World,p:Member,room:string,stage:BrandStoryEvent['stage'],text:string,at:number){
 pushNotice(w,p.id,text,at,{room,stage,text});
}
function activateBrandOutlet(w:World,p:Member,room:Room,at:number){
 const period=p.management.brandLicenses?.[room.type],partnership=period?.partnership;
 const contract=period&&w.brandContracts?.find(entry=>isBrandHolder(entry,p)&&entry.room===room.type&&entry.startsAt===period.startsAt);
 if(!contract||!period||!partnership||partnership.openedAt!==undefined||at<period.startsAt)return;
 const brand=licensedStore(room.type)?.brand??room.type;
 const schedule=partnership.terms.schedule;
 if(schedule){
  if(at>(partnership.readyBy??partnership.buildBy))return;
  const finished=partnership.builtAt===undefined;
  if(finished){
   partnership.builtAt=at;
   partnership.readyBy=partnership.buildBy+schedule.ready*schedule.dayMs;
   period.endsAt=contract.endsAt=partnership.readyBy;
  }
  const prospect={...p.management,brandLicenses:{...p.management.brandLicenses,[room.type]:{startsAt:period.startsAt,endsAt:period.endsAt+1}}};
  const status=simulate(p.game.building,prospect,p.economy.activity,at).rooms.get(roomKey(room));
  if(!status?.active){
   if(finished)brandMessage(w,p,room.type,'ready',`Gerai ${brand} sudah dibangun. Siapkan akses dan utilitas sebelum tenggat kesiapan.`,at);
   return;
  }
 }
 if(openBrandOutlet(contract,period,room,at))
  brandMessage(w,p,room.type,'opened',`Gerai ${brand} siap melayani. Masa operasi kontrak dimulai.`,at);
}
function settleBrandPartnerships(w:World,p:Member,at:number){
 const periods=p.management.brandLicenses;
 if(!periods)return;
 for(const [id,period] of Object.entries(periods)){
  const partnership=period?.partnership;
  if(!period||!partnership)continue;
  const brand=licensedStore(id)?.brand??id;
  const local=(amount:number)=>formatCurrency(amount,districtCurrency(p.district));
  if(period.endsAt>at){
   const schedule=partnership.terms.schedule;
   const warnAt=schedule?period.startsAt+schedule.warning*schedule.dayMs:Infinity;
   const building=p.game.jobs.some(j=>j.target.kind==='room'&&j.target.type===id);
   if(at>=warnAt&&!building&&partnership.builtAt===undefined&&partnership.openedAt===undefined&&partnership.warnedAt===undefined){
    partnership.warnedAt=at;
    const left=Math.ceil((partnership.buildBy-at)/schedule!.dayMs);
    brandMessage(w,p,id,'warning',`Gerai ${brand} wajib dibangun. Sisa ${left} hari virtual. Potongan jaminan jika gugur: G ${partnership.terms.missedBuildG??0}.`,at);
   }
   if(partnership.terms.targetOnly&&partnership.openedAt!==undefined&&partnership.sold>=partnership.terms.target&&partnership.bonusPaidAt===undefined){
    const bonus=partnership.terms.bonus;
    p.game.local+=bonus;
    partnership.bonusPaidAt=at;
    brandMessage(w,p,id,'bonus',`Target kontrak ${brand} tercapai.${bonus?` Bonus ${local(bonus)} diterima.`:''}`,at);
   }
   continue;
  }
  const outcome=partnershipOutcome(period)!;
  (p.brandOutcomes??={})[id]=outcome;
  p.economy.global+=outcome.refund;
  if(partnership.bonusPaidAt===undefined)p.game.local+=outcome.bonus;
  delete periods[id];
  const result=outcome.kind==='missedBuild'?(partnership.builtAt===undefined?'tenggat bangun terlewat':'tenggat kesiapan terlewat'):`${outcome.sold}/${outcome.target} transaksi`;
  const bonus=outcome.bonus?` Bonus ${local(outcome.bonus)} ${partnership.bonusPaidAt===undefined?'diterima':'sudah diterima'}.`:'';
  brandMessage(w,p,id,'ended',`Kontrak ${brand} selesai · ${result}. Kembali G ${outcome.refund}.${bonus}`,outcome.endedAt);
 }
}
function announceStaffRequirements(w:World,p:Member,at:number){
 if(!w.centralResources||p.staffRulesNotice)return;
 p.staffRulesNotice=true;
 const rooms=p.game.building.rooms;
 if(!rooms.length)return;
 const needsOffice=!rooms.some(room=>room.type===OPERATIONS_OFFICE);
 const needsWorkshop=!rooms.some(room=>room.type===TECHNICIAN_WORKSHOP);
 const requirements=[needsOffice?'Genset dan pompa memerlukan Kantor Operasional aktif.':'',
  needsWorkshop?'Perbaikan baru memerlukan Bengkel Teknisi aktif.':''].filter(Boolean);
 if(requirements.length)pushNotice(w,p.id,`Aturan petugas berubah. ${requirements.join(' ')} Buka Kelola untuk menyiapkan pos.`,at);
}
function finalize(w:World,p:Member,at:number){initializePeople(p);const oldStatus=p.status;if(p.researchJob&&p.researchJob.ends<=at){const id=p.researchJob.id;p.research[id]=(p.research[id]??0)+1;
 if(THEMED_HOMES.some(home=>id==='room:'+home)){
  for(const home of THEMED_HOMES)p.research['room:'+home]??=1;
 }
 p.researchJob=null;pushNotice(w,p.id,'Penelitian selesai: '+(id.startsWith('room:')?(roomType(id.slice(5))?.name??id):id),at);}const openingJobs=p.game.jobs.filter(job=>job.ends<=at&&job.target.kind==='room'&&p.management.brandLicenses?.[job.target.type]?.partnership);
 const completed=settle(p.game,at);
 for(const job of openingJobs)if(job.target.kind==='room'){
  const room=exactRoom(p.game.building,job.target.x,job.target.f,job.target.type);
  if(room)activateBrandOutlet(w,p,room,job.ends);
 }
 for(const room of p.game.building.rooms){
  const partnership=p.management.brandLicenses?.[room.type]?.partnership;
  if(partnership?.terms.schedule&&partnership.builtAt!==undefined&&partnership.openedAt===undefined)
   activateBrandOutlet(w,p,room,at);
 }
 if(w.centralResources&&!p.economy.liveDay)enableResources(p.management,p.game.building,p.economy.inventory);
 announceStaffRequirements(w,p,at);
 if(!p.economy.liveDay&&!p.economy.bankrupt)finishRepairs(p.game.building,p.management,at);
 if(p.management.resources&&!p.economy.liveDay&&(p.management.resources.orders.length||p.management.resources.relocationStock||p.management.resources.haulAt!==undefined)&&!p.economy.bankrupt)advanceResources(p.game,p.management,simulate(p.game.building,p.management,p.economy.activity,at),at);if(completed.finished)pushNotice(w,p.id,`${completed.finished} proyek konstruksi selesai.`,at);if(completed.failed)pushNotice(w,p.id,`${completed.failed} proyek konstruksi gagal diselesaikan.`,at);release(p);observeTutorial(p.game.building,p.management);observeAchievements(p,p.achievements??={});updateDebt(p.game,p.economy,at);if(p.economy.bankrupt){p.status='bankrupt';p.frozenAt=at;p.international={};p.researchJob=null;if(oldStatus!=='bankrupt')pushNotice(w,p.id,'Gedung bangkrut.',at);}}
function finishProjects(w:World,d:number,at:number){
 const members=active(w,d);
 for(const project of w.districts[d].projects){
  const def=projectDefinition(project.id),c=project.campaign;
  if(!def||project.complete)continue;
  if(c&&!c.variant&&at>=c.voteEnds){
   const tally=new Map<string,number>();
   const eligibleVotes:typeof c.votes={};
   for(const member of members){
    const vote=Object.hasOwn(c.votes,member.id)?c.votes[member.id]:undefined;
    if(vote&&vote.joinedAt===(member.joinedAt??0)){
     tally.set(vote.variant,(tally.get(vote.variant)??0)+1);
     Object.defineProperty(eligibleVotes,member.id,{value:vote,enumerable:true,writable:true,configurable:true});
    }
   }
   const first=Object.values(c.votes)[0]?.variant;
   const ranked=PROJECT_DESIGNS[def.id].slice().sort((a,b)=>(tally.get(b.id)??0)-(tally.get(a.id)??0));
   const winner=tally.size?ranked[0]:projectDesign(def.id,first)??ranked[0];
   c.variant=winner.id;c.votes=eligibleVotes;
   for(const member of members)pushNotice(w,member.id,`Urun daya ${winner.name} dibuka setelah voting.`,at);
  }
  if(project.ends===null||project.ends>at)continue;
  project.complete=true;
  const name=projectDesign(def.id,c?.variant)?.name??def.name;
  for(const member of members)pushNotice(w,member.id,`${name} selesai dibangun.`,at);
 }
}
type ScheduledEconomicPolicy={policy:EconomicPolicy;updatedAt:number;baseExchangeRate?:number};

// Run only a bounded number of virtual days per request. Cron and later requests drain backlog.
export function advanceWorld(w:World,now:number,limit=24,settings?:ScheduledEconomicPolicy){
 // Existing snapshots keep their district indices and gain new districts at the end.
 while(w.districts.length<DISTRICTS.length)w.districts.push(createDistrict(now,w.baseExchangeRate));
 initializeBuildingPermits(w);
 for(const p of w.members){
  p.unitUnlocks??=legacyUnitUnlocks(p);
  if(p.management.facade)p.management.facade=readFacadePackage(p.management.facade);
 }
 for(const relocation of Object.values(w.permitRelocations??{}))
  if(relocation.facade)relocation.facade=readFacadePackage(relocation.facade);
 if(w.baseExchangeRate===undefined){
  for(const p of w.members)upgradeEconomyRate(p.economy);
  for(const [d,district] of w.districts.entries())if(isLegacyRate(district.rate))refreshDistrictRate(w,d);
 }
 if(!w.competition)ensureCompetition(w,now);
 // Catch up every district to the same season boundary before awarding prizes.
 // Limit work to at most two batches; player actions wait until catch-up is done.
 for(let pass=0;pass<2;pass++){
  const boundary=(w.competition!.base.season+1)*SEASON_MS,target=Math.min(now,boundary);
  if(advanceWorldSlice(w,target,limit,now,settings))return true;
  if(target===boundary){
   const closed=w.competition!.base.season;
   ensureCompetition(w,boundary);
   if(w.competition?.lastAward?.season===closed)for(const p of w.members.filter(x=>x.status==='active'))pushNotice(w,p.id,`Musim ${closed} berakhir. Musim ${w.competition.base.season} dimulai! Lihat hasil dan penghargaan di Globe.`,boundary);
  }
  if(target!==now)continue;
  // A spot-rate edit applies to new quotes, after any elapsed days have been settled.
  const base=settings?.baseExchangeRate;
  if(base!==undefined&&w.baseExchangeRate!==base){
   for(const p of w.members)p.economy.taxGlobal??=p.economy.totalTax/(p.economy.rate||BASE_EXCHANGE_RATE);
   w.baseExchangeRate=base;
   for(const [d] of w.districts.entries())refreshDistrictRate(w,d);
  }
  return false;
 }
 return true;
}
function advanceWorldSlice(w:World,now:number,limit:number,clockNow:number,settings?:ScheduledEconomicPolicy){
 let pending=false;for(let d=0;d<DISTRICTS.length;d++){const dist=w.districts[d],baseExchangeRate=w.baseExchangeRate??BASE_EXCHANGE_RATE;dist.dayLengthMs??=LEGACY_DAY;
 // A district keeps its current policy until a virtual day starts after the edit.
 const policyForDay=(start:number)=>{
  if(!settings)return w.economicPolicy??DEFAULT_POLICY;
  if(start>=settings.updatedAt)dist.economicPolicy=settings.policy;
  else dist.economicPolicy??=w.economicPolicy??settings.policy;
  return dist.economicPolicy;
 };
 const districtAccounts=()=>residentAccounts(w.members.filter(p=>p.district===d));
 const finances=!!w.liveSalesEnabled&&w.customerExperienceEnabled!==false;
 const planned=()=>w.members.filter(p=>p.district===d&&p.economy.liveDay?.at===dist.nextAt);
 const notifyJob=(id:string,message:string)=>pushNotice(w,id,message,now);
 const inputs=(a:Member[],at=now)=>{const effects=projectEffects(dist);return a.map(p=>({...p,neighborhood:p.buildingPermit?neighborhoodEffects(p,dist):undefined,jobStaff:plannedJobs(w,p,at),economyLevel:p.research.economy??0,projectBonus:effects.quality,satisfactionBonus:effects.satisfaction}));};
 if(!active(w,d).length&&!planned().length&&dist.nextAt<=now){dist.nextAt=Math.floor(now/DAY)*DAY+DAY;dist.dayLengthMs=DAY;delete dist.lastSettledAt;delete dist.liveDayAt;dist.rate=baseExchangeRate;dist.market={};dist.mobility=[];}
 let count=0;while(dist.nextAt<=now&&count<limit){const at=dist.nextAt,clock=nextDay(at,clockNow,dist.dayLengthMs);const policy=policyForDay(at-dist.dayLengthMs);const hadPlan=dist.liveDayAt===at||planned().length>0;
 // Execute only the elapsed, eligible sales before closing. A dormant member earns nothing after the inactivity deadline.
 const closingAccounts=hadPlan?districtAccounts():undefined;
 if(hadPlan)for(const p of planned()){const cutoff=Math.min(at,p.lastSeen+DORMANT,p.economy.negativeSince===null?Infinity:p.economy.negativeSince+INSOLVENCY);advanceLiveSales(p,cutoff,p.status==='active',closingAccounts);}
 finishProjects(w,d,at);for(const p of active(w,d)){if(at>=p.lastSeen+DORMANT){p.status='dormant';p.frozenAt=p.lastSeen+DORMANT;pushNotice(w,p.id,'Gedung memasuki status dorman.',at);continue;}finalize(w,p,at);}
 const a=active(w,d);const participants=hadPlan?planned():a;
 reconcileJobs(w,d,at-1,notifyJob);
 if(participants.length){refreshDistrictRate(w,d);const result=hadPlan?closeLiveDistrict(inputs(participants),at,(w.mobilityPolicy??DEFAULT_MOBILITY).enabled):settleDistrict(inputs(a,at-1),at,{...policy,baseExchangeRate},(w.mobilityPolicy??DEFAULT_MOBILITY).enabled,w.supplyEnabled!==false,false,at-1,finances);if(result){settleNeighborhood(w,d,participants,at);for(const p of participants){if(p.economy.report)earnBlueprints(p.blueprints??=emptyBlueprints(),p.economy.report);observeUnitMilestone(w,p,at);}if(result.mobility)dist.mobility=keepMobility(dist.mobility,result.mobility,(w.mobilityPolicy??DEFAULT_MOBILITY).historyDays);dist.rate=result.rate;dist.market=result.market;dist.lastSettledAt=at;}for(const p of participants){roll(p,at);p.seasonIncome+=p.economy.report?.income??0;p.economy.lastAt=at;if(p.status==='active')finalize(w,p,at);}refreshDistrictRate(w,d);for(const p of active(w,d))if(p.economy.report)p.economy.report.rate=dist.rate;}
 else if(!hadPlan||!a.length){dist.rate=baseExchangeRate;dist.market={};dist.mobility=[];}
 for(const p of w.members)if(p.district===d)settleBrandPartnerships(w,p,at);
 delete dist.liveDayAt;Object.assign(dist,clock);for(const p of active(w,d)){
  p.economy.nextAt=clock.nextAt;p.economy.dayLengthMs=clock.dayLengthMs;
  if(clock.nextAt<=now)scheduleMaintenance(p,at);
 }count++;}
 if(dist.nextAt<=now){pending=true;continue;}
 const policy=policyForDay(dist.nextAt-dist.dayLengthMs);
 // Only prepare the current, unclosed day; historical catch-up remains the proven daily settlement.
 if(w.liveSalesEnabled&&count&&dist.dayLengthMs===DAY&&active(w,d).length&&!dist.liveDayAt){reconcileJobs(w,d,dist.nextAt-DAY,notifyJob);prepareLiveDistrict(inputs(active(w,d),dist.nextAt-DAY),dist.nextAt-DAY,dist.nextAt,{...policy,baseExchangeRate},w.supplyEnabled!==false,w.customerExperienceEnabled!==false,finances,(w.mobilityPolicy??DEFAULT_MOBILITY).enabled);dist.liveDayAt=dist.nextAt;}
 const liveAccounts=districtAccounts();
 for(const p of active(w,d)){
  const end=Math.min(now,p.lastSeen+DORMANT);
  if(p.economy.liveDay?.at===dist.nextAt)advanceLiveSales(p,Math.min(end,p.economy.negativeSince===null?Infinity:p.economy.negativeSince+INSOLVENCY),true,liveAccounts);
  finalize(w,p,end);
  if(p.status!=='active')continue;
  if(now>=p.lastSeen+DORMANT){p.status='dormant';p.frozenAt=end;pushNotice(w,p.id,'Gedung memasuki status dorman.',end);}
  else scheduleMaintenance(p,end);
 }
 for(const p of w.members)if(p.district===d)settleBrandPartnerships(w,p,now);
 reconcileJobs(w,d,now,notifyJob);redirectLiveCustomers(inputs(active(w,d)),now,liveAccounts);finishProjects(w,d,now);refreshDistrictRate(w,d);}
 if(!pending){for(const p of w.members)if(p.status==='dormant'&&now>=p.lastSeen+EXPIRE)saveTransferHistory(w,p,now);w.members=w.members.filter(p=>p.status!=='dormant'||now<p.lastSeen+EXPIRE);if(w.towerLikes){const ids=new Set(w.members.map(p=>p.id));for(const id of Object.keys(w.towerLikes))if(!ids.has(id)&&savanaBuildingSlot(id)===undefined)delete w.towerLikes[id];}}pruneAccountHistory(w,now);pruneSocial(w,now);return pending;}

const validText=(v:unknown,min:number,max:number)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\p{Cc}\p{Cf}]/u.test(v);
const norm=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('id-ID');
const integer=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v);
function permanentUnit(id:string){return !!roomType(id)&&id!==EXCLUSIVE_UNIT_ID&&!licensedStore(id);}
function legacyStarter(id:string,permit?:BuildingPermit){
 const t=roomType(id);
 if(permit==='housing'&&HOUSING_FACILITY_RESEARCH[id])return false;
 return !!t&&permanentUnit(id)&&!nationalRestaurant(id)&&(t.kind!=='business'||['food','daily','health'].includes(profile(t).group));
}
export function starter(id:string,permit?:BuildingPermit){
 if(permit&&roomType(id)?.kind==='business'){
  const businesses=permit==='mall'?MALL_STARTER_BUSINESSES:HOUSING_STARTER_BUSINESSES;
  return businesses.has(id);
 }
 return legacyStarter(id,permit);
}
function legacyUnitUnlocks(p:Pick<Member,'buildingPermit'|'game'>){
 const permits:BuildingPermit[]=p.buildingPermit?[p.buildingPermit]:['mall','housing'];
 const units=CATALOG.filter(t=>permits.some(permit=>permitAllows(permit,t.id)&&legacyStarter(t.id,permit)&&!starter(t.id,permit))).map(t=>t.id);
 const owned=[...p.game.building.rooms.map(room=>room.type),...p.game.jobs.flatMap(job=>job.target.kind==='room'?[job.target.type]:[])];
 for(const id of owned){
  if(permanentUnit(id)&&permits.some(permit=>permitAllows(permit,id)&&!starter(id,permit)))units.push(id);
 }
 return [...new Set(units)];
}
export const isUnitResearch=(id:string,permit?:BuildingPermit)=>
 permanentUnit(id)&&!starter(id,permit)&&permitAllows(permit,id)&&unitMilestone(id,permit)?.research!==false;
export const researchFitsPermit=(permit:BuildingPermit|undefined,id:string)=>
 id.startsWith('room:')?permitAllows(permit,id.slice(5)):!HOUSING_SYSTEMS.some(branch=>branch.id===id)||permit==='housing';
export const unlocked=(p:Pick<Member,'research'>&Partial<Pick<Member,'management'|'packUnlocks'|'buildingPermit'|'unitUnlocks'>>,id:string,now=Date.now())=>
 permitAllows(p.buildingPermit,id)&&(id===EXCLUSIVE_UNIT_ID?!!p.packUnlocks?.includes(id):
 licensedStore(id)?hasBrandLicense(p.management?.brandLicenses,id,now):starter(id,p.buildingPermit)||!!p.research['room:'+id]
  ||(p.unitUnlocks?.includes(id)??legacyStarter(id,p.buildingPermit)));

function observeUnitMilestone(w:World,p:Member,at:number){
 if(!p.buildingPermit||p.economy.report?.at!==at)return;
 const id=UNIT_MILESTONES[p.buildingPermit];
 const goal=unitMilestone(id,p.buildingPermit);
 if(!goal||unlocked(p,id)||unitMilestoneProgress(id,p.economy.report)<goal.required)return;
 (p.unitUnlocks??=[]).push(id);
 if(p.researchJob?.id==='room:'+id)p.researchJob.ends=at;
 pushNotice(w,p.id,`${roomType(id)!.name} terbuka. Pilih unit ini di katalog Bangun.`,at);
}

// A smaller room in the same operational family can be a prerequisite if the permit allows it.
export function researchRequirement(t:NonNullable<ReturnType<typeof roomType>>,permit?:BuildingPermit){
 const housing=permit==='housing'&&HOUSING_FACILITY_RESEARCH[t.id];
 if(housing)return {technology:housing.blueprints?1:0,economy:0,room:housing.previous??null};
 if(permit==='mall'&&t.id===MALL_FOOD_COURT)return {technology:1,economy:0,room:null};
 const national=nationalRestaurant(t.id);
 if(national)return {technology:t.width===4?2:0,economy:0,room:national.prerequisite};
 const pr=profile(t);
 const candidates=t.width>=3?CATALOG.filter(x=>
  x.kind==='business'&&x.width<t.width&&isUnitResearch(x.id,permit)&&!nationalRestaurant(x.id)&&profile(x).key===pr.key
 ).sort((a,b)=>b.width-a.width||a.id.localeCompare(b.id)):[];
 return {technology:Math.max(0,t.width-2),economy:pr.group==='luxury'?2:0,room:candidates[0]?.id??null};
}

export function unitResearchOffer(type:NonNullable<ReturnType<typeof roomType>>,pricing?:MarketPricing,permit?:BuildingPermit){
 const requirement=researchRequirement(type,permit);
 const complexity=1+requirement.technology*.15+requirement.economy*.12+(requirement.room?.length ? .1 : 0);
 const housing=permit==='housing'&&HOUSING_FACILITY_RESEARCH[type.id];
 const global=pricing?.researchUnits?.[type.id]?.global_price??0;
 const seconds=120*type.width*(housing?1:complexity);
 let payment:ReturnType<typeof unitResearchPayment>;
 if(housing){
  if(housing.blueprints)payment={tier:'intermediate',cost:0,
   blueprint:{field:'housing',ordinary:housing.blueprints,legendary:0}};
  else{
   const base=pricing?.research?.basic??DEFAULT_RESEARCH_PRICES.basic;
   payment={tier:'basic',cost:Math.round(base.upgrade_local_per_level*type.width/5),blueprint:undefined};
  }
 }else payment=unitResearchPayment(type,complexity,pricing);
 return {...payment,...(global>0&&{cost:0,blueprint:undefined}),global,requirement,seconds};
}

export function researchQuote(p:Pick<Member,'research'|'buildingPermit'|'unitUnlocks'>,id:string,district?:Pick<District,'projects'>,pricing?:MarketPricing){
 const factor=district?projectEffects(district).researchFactor:1;
 const branch=RESEARCH.find(r=>r.id===id);
 if(branch){
  if(!researchFitsPermit(p.buildingPermit,id))return null;
  const level=(p.research[id]??0)+1;
  const price=pricing?.research?.basic??DEFAULT_RESEARCH_PRICES.basic;
  return level>branch.max?null:{cost:price.upgrade_local_per_level*level,global:0,seconds:Math.ceil(180*level*factor),blueprint:undefined};
 }
 const type=id.startsWith('room:')?roomType(id.slice(5)):undefined;
 if(!type||!isUnitResearch(type.id,p.buildingPermit)||unlocked(p,type.id))return null;
 const {requirement,cost,global,blueprint,seconds}=unitResearchOffer(type,pricing,p.buildingPermit);
 if((p.research.technology??0)<requirement.technology||(p.research.economy??0)<requirement.economy
    ||requirement.room&&!unlocked(p,requirement.room))return null;
 return {cost,global,seconds:Math.ceil(seconds*factor),blueprint};
}
export function constructionQuote(w:World,p:Member,t:Target,now=Date.now(),pricing?:MarketPricing){
 const q=quote(t,w.economicPolicy?.constructionCost,p.research.technology);
 const support=t.kind==='room'?brandMaterialSupport(p.management.brandLicenses,t.type,q.material,now):0;
 return constructionPayment(q,support,t.kind==='room'?pricing?.constructionUnits?.[t.type]??0:0);
}
// Online action protocol never accepts a balance, state snapshot or client clock.
// Blocking is account-level, independent of building ownership. Lists are private.
export function blockedPair(w:World,a:string,b:string){return (w.blocks?.[a]??[]).includes(b)||(w.blocks?.[b]??[]).includes(a);}
function joinBuilding(w:World,id:string,op:Record<string,unknown>,now:number):Result{
 const {district,slot,name,color,emblem,permit}=op;
 if(!integer(district)||Number(district)<0||Number(district)>=DISTRICTS.length||!integer(slot)||Number(slot)<0||Number(slot)>=districtCapacity(Number(district))
  ||!validText(name,3,32)||!validText(typeof name==='string'?norm(name):'',3,32)||!COLORS.includes(String(color))||!EMBLEMS.includes(String(emblem)))return no('Identitas atau lahan tidak valid.');
 const relocation=w.permitRelocations?.[id];
 if((w.permitRulesAt!==undefined||relocation)&&!isBuildingPermit(permit))return no('Pilih izin Menara Mall atau Menara Hunian.');
 if(relocation&&district!==relocation.archive.district)return no('Gunakan ganti rugi di distrik asal.');
 const d=Number(district),s=Number(slot),admission=districtAdmission(w)[d];
 // Returning owners can reclaim a plot occupied by a sample tower.
 const occupied=relocation?admission.count:admission.plotCount??admission.count;
 if(occupied>=districtCapacity(d))return no(relocation?'Distrik penuh. Pilih lahan saat tersedia.':'Distrik penuh. Pilih distrik lain.');
 if(!relocation&&!admission.registrationOpen)return no('Pendaftaran distrik ini ditutup sementara.');
 if(active(w,d).some(x=>x.slot===s))return no('Lahan sudah terisi.');
 if(w.members.some(x=>x.status!=='bankrupt'&&norm(x.identity.name)===norm(String(name))))return no('Nama gedung sudah digunakan.');
 const economy=newEconomy(now),game=newGame(),management=newManagement(),districtState=w.districts[d];
 economy.nextAt=districtState.nextAt;economy.dayLengthMs=districtState.dayLengthMs??LEGACY_DAY;economy.rate=districtState.rate;
 if(w.centralResources||relocation)enableResources(management,game.building);
 if(!relocation&&isBuildingPermit(permit))management.tutorial=newTutorialStory();
 if(relocation){
  game.local=relocation.local;economy.global=relocation.global;
  management.facade=readFacadePackage(relocation.facade);management.exterior=relocation.exterior;management.managers=relocation.managers;management.effects=relocation.effects;
  if(management.facade)delete management.facade.layout;
  if(Object.keys(relocation.stock).length)management.resources!.relocationStock=relocation.stock;
 }
 w.members.push({id,district:d,slot:s,joinedAt:now,staffRulesNotice:true,identity:{name:String(name).normalize('NFKC').trim().replace(/\s+/g,' '),color:String(color),emblem:String(emblem)},
  game,management,economy,lastSeen:now,status:'active',frozenAt:null,...restoreTransferHistory(w,id,now),research:{},researchJob:null,
  contribution:0,international:{},lastAction:0,receipts:[],buildingPermit:isBuildingPermit(permit)?permit:undefined,
  ...relocation?.assets,permitArchive:relocation?.archive,unitUnlocks:w.unitUnlockArchive?.[id]??[]});
 if(w.unitUnlockArchive)delete w.unitUnlockArchive[id];
 if(relocation)delete w.permitRelocations![id];
 refreshDistrictRate(w,d);
 return yes;
}
function takeoverQuote(p:Member){
 const compensation=permitCompensation(p.game,p.management);
 const workerRefund=p.game.jobs.reduce((sum,job)=>sum+(p.international[String(job.id)]??0)*3,0);
 return {compensation,workerRefund};
}
function claimTakeover(w:World,p:Member,op:Record<string,unknown>,now:number):Result{
 const {compensation,workerRefund}=takeoverQuote(p);
 if(op.confirm!==true||op.plot!==p.slot||op.expectedLocal!==compensation.local||op.expectedGlobal!==compensation.deposit+workerRefund)
  return no('Rincian penilaian berubah. Periksa lagi sebelum mengonfirmasi pembongkaran.');
 const local=p.game.local+compensation.local,global=p.economy.global+compensation.deposit+workerRefund;
 if(!Number.isSafeInteger(local)||!Number.isSafeInteger(global))return no('Saldo hasil ganti rugi melebihi batas.');
 const b=p.game.building,heights=Array<number>(b.land).fill(0);
 for(const cell of b.cells)heights[cell.x]=Math.max(heights[cell.x],cell.f+1);
 const archive={identity:p.identity,district:p.district,slot:p.slot,at:now,rooms:b.rooms.length,floors:Math.max(0,...heights),heights,compensation,workerRefund};
 (w.permitRelocations??={})[p.id]={archive,local,global,stock:packRelocationStock(b,p.management,p.economy.inventory),
  assets:{packMarket:p.packMarket,packUnlocks:p.packUnlocks,blueprints:p.blueprints,achievements:p.achievements,research:p.research,researchJob:p.researchJob,contribution:p.contribution,brandOutcomes:p.brandOutcomes},
  facade:p.management.facade?{finish:p.management.facade.finish}:undefined,
  exterior:p.management.exterior,managers:p.management.managers,effects:p.management.effects?{items:p.management.effects.items,campaigns:{}}:undefined};
 const accounts=residentAccounts(w.members.filter(member=>member.district===p.district));
 for(const sale of Object.values(p.economy.liveDay?.sales??{})){
  for(const purchase of sale.purchases?.flat()??[])releaseResidentPurchase(accounts,purchase);
  if(sale.queue){
   finishQueue(sale.queue);
   for(const purchase of [...(sale.queue.refunds??[]),...(sale.queue.residentRedirects??[])])releaseResidentPurchase(accounts,purchase);
  }
 }
 if(w.brandContracts)w.brandContracts=w.brandContracts.filter(contract=>!isBrandHolder(contract,p));
 if(w.towerLikes)delete w.towerLikes[p.id];
 saveTransferHistory(w,p,now);
 w.members=w.members.filter(member=>member!==p);
 refreshDistrictRate(w,p.district);
 return yes;
}

export function command(w:World,id:string,op:Record<string,unknown>,now:number,pricing?:MarketPricing):Result{
 const p=w.members.find(a=>a.id===id),a=op.action;
 if(p)p.unitUnlocks??=legacyUnitUnlocks(p);
 const permitsAt=w.permitRulesAt;
 if(permitsAt!==undefined&&p?.status==='active'&&!p.buildingPermit){
  const classification=classifyBuilding(p.game);
  if(isBuildingPermit(classification))assignRegulationPermit(p,classification,permitsAt);
  else if(a==='claimPermitCompensation'&&classification==='mixed')return claimTakeover(w,p,op,now);
  else if(a==='chooseBuildingPermit'&&classification==='unassigned'&&isBuildingPermit(op.permit)){
   p.buildingPermit=op.permit;p.permitNoticeReadAt=permitsAt;p.lastSeen=now;return yes;
  }else if(a!=='snapshot')return no(classification==='mixed'?'Gedung dalam mode lihat. Sepakati surat distrik untuk melanjutkan.':'Pilih izin menara untuk melanjutkan.');
 }
 if(a==='acknowledgePermitRegulation'){
  if(!p||op.permitsAt!==permitsAt||!regulationPermit(p,permitsAt))return no('Surat pemberitahuan izin tidak tersedia.');
  p.permitNoticeReadAt=permitsAt;
  return yes;
 }
 if(a==='readNotices')return markNotices(w,id,op.ids)?yes:no('Daftar notifikasi tidak valid.');
 if(a==='playerProfile'){if(!validPlayerIdentity(op))return no('Pilihan foto profil tidak valid.');(w.playerProfiles??={})[id]=playerIdentity(op);return yes;}
 if(a==='join')return p?no('Akun sudah memiliki gedung atau status yang perlu diselesaikan.'):joinBuilding(w,id,op,now);
 if(a==='unblock'&&typeof op.to==='string'){if(w.blocks?.[id])w.blocks[id]=w.blocks[id].filter(x=>x!==op.to);return yes;}
 if(a==='claimPermitCompensation'&&w.permitRelocations?.[id])return yes;
 if(!p)return a==='snapshot'?yes:no('Bergabung ke distrik dahulu.');
 if(a==='block'&&typeof op.to==='string'&&op.to!==id){if(!w.members.some(x=>x.id===op.to)&&!w.chat.some(x=>x.sender===op.to))return no('Pemain tidak ditemukan.');const blocks=w.blocks??={};const list=blocks[id]??=[];if(list.includes(op.to))return yes;if(list.length>=100)return no('Daftar blokir penuh.');list.push(op.to);return yes;}
 if(a==='resign'){const d=p.district;if(w.brandContracts)w.brandContracts=w.brandContracts.filter(contract=>!isBrandHolder(contract,p)||!p.management.brandLicenses?.[contract.room]?.partnership);if(w.towerLikes)delete w.towerLikes[id];saveTransferHistory(w,p,now);w.members=w.members.filter(x=>x.id!==id);refreshDistrictRate(w,d);return yes;}
 if(a==='resume'){if(p.status!=='dormant')return no('Gedung tidak dalam status dorman.');const used=new Set(active(w,p.district).map(x=>x.slot));const capacity=districtCapacity(p.district);if(used.size>=capacity)return no('Distrik penuh; mulai ulang diperlukan.');const elapsed=now-(p.frozenAt??now);if(used.has(p.slot))p.slot=Array.from({length:capacity},(_,i)=>i).find(i=>!used.has(i))!;for(const j of p.game.jobs){j.started+=elapsed;j.ends+=elapsed;}if(p.researchJob)p.researchJob.ends+=elapsed;if(p.management.resources){for(const job of Object.values(p.management.resources.repairs??{}))job.ends+=elapsed;for(const order of p.management.resources.orders)order.arrives+=elapsed;if(p.management.resources.haulAt!==undefined)p.management.resources.haulAt+=elapsed;}if(p.economy.negativeSince!==null)p.economy.negativeSince+=elapsed;p.economy.lastAt=now;p.economy.nextAt=w.districts[p.district].nextAt;p.economy.dayLengthMs=w.districts[p.district].dayLengthMs??LEGACY_DAY;p.status='active';p.frozenAt=null;p.lastSeen=now;refreshDistrictRate(w,p.district);return yes;}
 if(a==='editExterior'){
  if(p.status!=='active'||p.economy.bankrupt)return no('Gedung tidak aktif.');
  const exterior=readExterior(op.exterior);
  if(op.exterior!==null&&!exterior)return no('Model atau lokasi papan iklan tidak valid.');
  if(exterior)p.management.exterior=exterior;
  else delete p.management.exterior;
  p.lastSeen=now;
  return yes;
 }
 if(a==='snapshot'){
  if(p.status==='active'){
   if(now-p.lastSeen>=60000)p.lastSeen=now;
   const bucket=Math.floor(now/5000)*5000;
   if(op.presence===true&&(p.presenceAt===undefined||bucket-p.presenceAt>=25000))p.presenceAt=bucket;
  }
  return yes;
 }
 if(p.status!=='active')return no('Gedung tidak aktif.');p.lastSeen=now;roll(p,now);const g=p.game,e=p.economy,m=p.management;const r=integer(op.x)&&integer(op.f)?(typeof op.type==='string'?exactRoom(g.building,Number(op.x),Number(op.f),op.type):roomAt(g.building,Number(op.x),Number(op.f))):undefined;let result:Result=no('Tindakan tidak dikenal.');
 if(a==='setTowerLike'){
  const target=op.to;
  if(typeof target!=='string'||target===id||typeof op.liked!=='boolean'||blockedPair(w,id,target))return no('Papan suka gedung ini tidak tersedia.');
  const slot=savanaBuildingSlot(target);
  const openPilotPlot=slot!==undefined&&!active(w,SAVANA_DISTRICT).some(player=>player.slot===slot);
  if(!openPilotPlot&&!w.members.some(player=>player.id===target&&player.status==='active'))return no('Papan suka gedung ini tidak tersedia.');
  const ratings=w.towerLikes??={},likes=ratings[target]??[];
  if(op.liked&&!likes.includes(id))ratings[target]=[...likes,id];
  if(!op.liked&&likes.includes(id))ratings[target]=likes.filter(player=>player!==id);
  return yes;
 }
 if(a==='communityRequest')return requestAction(p,op);
 if(a==='tutorial'&&!e.bankrupt){
  if(m.tutorial?.scene&&p.buildingPermit){
   if(op.scene!==m.tutorial.scene)return no('Adegan tutorial sudah berubah.');
   if(op.dismiss===true){dismissTutorial(m);return yes;}
   return advanceTutorialScene({permit:p.buildingPermit,building:g.building,management:m,economy:e,
    snapshot:simulate(g.building,m,e.activity,now),now},op.scene);
  }
  if(op.scene!==undefined)return no('Adegan tutorial sudah berubah.');
  observeTutorial(g.building,m);
  if(op.dismiss===true){dismissTutorial(m);return yes;}
  return advanceTutorial(m,op.stage,op.stage==='utilities'&&op.skip===true);
 }
 const notifyJob=(id:string,message:string)=>pushNotice(w,id,message,now);
 const finishRemoval=()=>{
  if(r){
   if(p.community)delete p.community.shops[roomKey(r)];
   if(roomType(r.type)?.kind==='housing')relocateEmployedResidents(w,p,r,now,notifyJob);
   else notifyRemovedWorkplace(w,p,r,notifyJob);
  }
  prune(m,g.building);
  pruneEconomy(e,g.building);
  reconcileJobs(w,p.district,now,notifyJob);
 };
 if(['promoteResident','trainResident','postJob','closeJob','applyJob','withdrawJob','decideJob','houseDisplacedResident'].includes(String(a))){
  if(a==='postJob'&&r&&[e.day+1,e.day+2].some(day=>mallPolicyAt(m.mallPolicy,day,m.agencyOptOut).units[roomKey(r)]?.owner))
   return no('Simpan aturan Pakai pegawai dan tunggu hingga berlaku sebelum membuka lowongan.');
  reconcileJobs(w,p.district,now,notifyJob);
  result=jobCommand(w,p,r,op,now,(first,second)=>blockedPair(w,first,second),notifyJob);
 }else if(PEOPLE_ACTIONS.includes(String(a))){
  if(a==='assignShopStaff'&&w.districtJobs?.hires.some(job=>job.resident===op.resident))return no('Penghuni sudah memiliki kontrak kerja.');
  if(a==='assignShopStaff'&&r&&w.districtJobs?.openings.some(job=>job.employer===p.id&&job.room===roomKey(r)))
   return no('Isi posisi unit ini lewat Bursa Kerja selama lowongannya terbuka.');
  result=peopleCommand(active(w,p.district),p,r,op,building=>!blockedPair(w,id,building));
 }
 else if(a==='mallStaffAgency'){
  if(p.buildingPermit!=='mall'||e.bankrupt||typeof op.enabled!=='boolean')return no('Atur pegawai agensi melalui Menara Mall aktif.');
  if(m.mallPolicy){
   m.mallPolicy=queueMallPolicy(m.mallPolicy,e.day+1,!!m.agencyOptOut,{agency:op.enabled?'all':'none'});
  }else if(op.enabled)delete m.agencyOptOut;
  else m.agencyOptOut=true;
  result=yes;
 }
 else if(a==='waitingRoom')result=r&&!e.bankrupt?setWaitingRoom(g.building,m,r,op.value):no('Pilih unit layanan aktif.');
 else if(a==='buildingHours'){
  if(!p.buildingPermit||e.bankrupt)return no('Jam gedung tersedia untuk menara dengan izin aktif.');
  const hours=readOperatingHours(op.value);
  if(!hours)return no('Pilih jadwal buka dan tutup yang valid.');
  m.buildingHours={current:buildingHoursAt(m.buildingHours,e.day+1),pending:{day:e.day+2,hours}};
  result=yes;
 }
 else if(a==='mallPolicy'){
  if(p.buildingPermit!=='mall'||e.bankrupt)return no('Kebijakan toko memerlukan Menara Mall aktif.');
  const {section,value}=op;
  const saved=mallPolicyAt(m.mallPolicy,e.day+2,m.agencyOptOut);
  let change:Partial<MallPolicy>;
  if(section==='stockout'&&stockoutMode(value))change={stockout:value};
  else if(section==='agency'&&mallAgency(value))change={agency:value};
  else if(section==='restock'){
   const restock=value===null?null:readMallRestock(value);
   if(restock===undefined)return no('Tentukan ambang dan batas anggaran stok yang valid.');
   change={restock};
  }else if(section==='shift'&&mallGroup(op.group)&&mallShift(value)){
   const shifts={...saved.shifts};
   if(value==='standard')delete shifts[op.group];
   else shifts[op.group]=value;
   change={shifts};
  }else if((section==='unit'||section==='unitStockout')&&r){
   const type=roomType(r.type)!,key=roomKey(r);
   if(type.kind!=='business'||profile(type).office)return no('Pilih unit toko yang dapat melayani pengunjung.');
   const unit=section==='unitStockout'
    ?stockoutMode(value)?{...saved.units[key],stockout:value}:undefined
    :readMallOverride(value);
   if(!unit)return no('Pengecualian unit tidak valid.');
   if(section==='unit'&&unit.owner&&starterMallCounter(g.building)!==r&&ownerCounter(g.building,saved)!==r)return no('Jaga sendiri tersedia saat hanya ada satu Kedai Minuman.');
   if(section==='unit'&&unit.owner&&(w.districtJobs?.openings.some(job=>job.employer===p.id&&job.room===key)
    ||w.districtJobs?.hires.some(job=>job.employer===p.id&&job.room===key)))
    return no('Jaga sendiri tersedia untuk kedai tanpa lowongan atau kontrak kerja aktif.');
   if(!merchandise(r.type)&&(unit.stockout!==undefined||unit.restock!==undefined))
    return no('Toko ini tidak menggunakan persediaan.');
   const units={...saved.units};
   if(Object.keys(unit).length)units[key]=unit;
   else delete units[key];
   change=op.starterShift===true&&section==='unit'&&unit.owner&&unit.shift==='peak'&&starterMallCounter(g.building)===r
    ?{units,agency:'none'}:{units};
  }else return no('Pengaturan toko tidak valid.');
  m.mallPolicy=queueMallPolicy(m.mallPolicy,e.day+1,!!m.agencyOptOut,change);
  result=yes;
 }
 else if(BUILDING_EFFECT_ACTIONS.includes(String(a)))result=op.id==='fever'&&p.buildingPermit!=='mall'
  ?no('Fever memerlukan izin Menara Mall.')
  :buildingEffectCommand(g,m,e,simulate(g.building,m,e.activity,now),op,now,pricing?.effects,p.buildingPermit);
 else if(a==='setFacadeFinish')result=e.bankrupt?no('Gedung tidak aktif.'):setFacadeFinish(m,op.finish,{building:g.building,layout:op.layout});
 else if(RESOURCE_ACTIONS.includes(String(a)))result=resourceCommand(g,m,simulate(g.building,m,e.activity,now),op,now,
  p.buildingPermit?housingPolicyAt(m.housingPolicy,e.day+1).maintenance:undefined);
 else if(a==='housingPolicy'||a==='housingRentType'||a==='housingRentUnit')
  result=changeHousingPolicy(p,r,op,w.districts[p.district].economicPolicy?.operatingCost??w.economicPolicy?.operatingCost,districtCurrency(p.district));
 else if(a==='housingApplication')result=respondHousingApplication(p,r,op,now);
 else if(a==='acceptHousingApplications')result=acceptHousingApplications(p,now);
 else if(a==='unlockTransit'&&!e.bankrupt)result=unlockTransit(g,op.type,op.expectedCost);
 else if(a==='startBatch'){
  const first=op.first as {x:number;f:number}|undefined,last=op.last as {x:number;f:number}|undefined;
  if(!first||!last)return no('Rentang tidak valid.');
  const plan=planStructureBatch(g,first,last,now,w.economicPolicy?.constructionCost,p.research.technology);
  if(!plan.ok)return plan;
  if(op.expectedLocal!==plan.local||(op.expectedSeconds??plan.seconds)!==plan.seconds||(op.expectedGlobal??0)!==0)
   return no('Perkiraan berubah. Pilih ulang rentang.');
  commitStructureBatch(g,plan);result=yes;
 }
 else if(a==='start'){
  const t=op.target as Target;
  if(!t||!['room','structure'].includes(t.kind)||!footprint(t).length)return no('Target tidak valid.');
  if(t.kind==='room'){
   const required=permitForUnit(t.type);
   if(required&&p.buildingPermit&&required!==p.buildingPermit)return no(`Unit ini memerlukan izin ${BUILDING_PERMITS[required]}.`);
   const licenseError=brandBuildProblem(g,m.brandLicenses,t.type,now);if(licenseError)return no(licenseError);
   if(!unlocked(p,t.type,now)){
    const milestone=unitMilestone(t.type,p.buildingPermit);
    return no(t.type===EXCLUSIVE_UNIT_ID?'Unit ini diperoleh dari Pasar Paket.':milestone?`${milestone.label}${milestone.research?' atau selesaikan riset unit.':'.'}`:'Ruangan belum dibuka melalui penelitian.');
   }
  }
  const q=constructionQuote(w,p,t,now,pricing);
  const partnership=t.kind==='room'?m.brandLicenses?.[t.type]?.partnership:undefined;
  if(partnership&&now+q.seconds*1000>partnership.buildBy)return no('Pekerjaan tidak akan selesai sebelum tenggat kontrak.');
  if(op.expectedLocal!==q.cost||(op.expectedSeconds??q.seconds)!==q.seconds||(op.expectedGlobal??0)!==q.global)
   return no('Perkiraan berubah. Buka kembali konfirmasi.');
  if(e.global<q.global)return no('Saldo Global belum cukup untuk membangun unit.');
  result=start(g,t,now,q);
  if(result.ok)e.global-=q.global;
 }
 else if(a==='cancel'&&integer(op.id)){result=cancel(g,Number(op.id));release(p);}
 else if(a==='land'&&integer(op.count)&&g.local>=0){
  const count=Number(op.count),cost=landPurchaseQuote(g,count,pricing?.landPermitFees);
  if(!cost)return no('Jumlah blok perluasan tidak valid.');
  if((op.expectedGlobal??0)!==cost.global||
   ((cost.global>0||op.expectedLand!==undefined||op.expectedLocal!==undefined)&&
    (op.expectedLand!==g.building.land||op.expectedLocal!==cost.local)))
   return no('Batas atau harga lahan berubah. Pilih ulang bloknya.');
  if(e.global<cost.global)return no('Saldo Global belum cukup untuk izin perluasan.');
  result=buyLand(g,count);
  if(result.ok)e.global-=cost.global;
 }
 else if(a==='demolish'&&!e.bankrupt&&typeof op.x==='number'&&integer(op.x)&&typeof op.f==='number'&&integer(op.f)){
  const {x,f,kind,type}=op;
  observeTutorial(g.building,m);
  if(kind==='structure')result=demolish(g,{kind,x,f});
  else if((kind==='room'||kind==='layer')&&typeof type==='string')result=demolish(g,{kind,x,f,type});
  else return no('Pilih ruang, struktur, atau lapis yang akan dibongkar.');
  if(result.ok)finishRemoval();
 }
 else if(a==='remove'&&r){observeTutorial(g.building,m);result=removeRoom(g.building,r.x,r.f,r.type);if(result.ok)finishRemoval();}
 else if(a==='upgrade'&&r&&g.local>=0)result=upgrade(g,m,r);
 else if(a==='setTransportRole'&&r&&!e.bankrupt)result=setTransportRole(g,m,e.activity,r,op.role,op.expected);
 else if(a==='toggle'&&r&&canToggle(r)){toggle(m,r);result=yes;}
 else if(a==='price'&&r&&integer(op.value)){
  const currency=districtCurrency(p.district);
  result=p.buildingPermit==='housing'&&roomType(r.type)?.kind==='housing'
   ?changeHousingPolicy(p,r,{action:'housingRentUnit',value:op.value},w.districts[p.district].economicPolicy?.operatingCost??w.economicPolicy?.operatingCost,currency)
   :setPrice(e,m,r,Number(op.value),currency);
 }
 else if(a==='priority'&&Array.isArray(op.value)&&op.value.length===4&&new Set(op.value).size===4&&op.value.every(v=>PRIORITIES.includes(v as Priority))){m.priority=op.value as Priority[];result=yes;}
 else if(a==='floor'&&integer(op.f)&&Number(op.f)>=-5&&Number(op.f)<=49&&validText(op.value,0,40)){m.floorNames[String(op.f)]=String(op.value).trim();result=yes;}
 else if(a==='exchange'&&(op.direction==='LG'||op.direction==='GL')&&integer(op.amount)){e.rate=refreshDistrictRate(w,p.district);if(op.expectedRate!==e.rate||op.expectedOutput!==exchangeQuote(e,op.direction,Number(op.amount)))return no('Kurs telah berubah. Periksa hasil konversi terbaru.');result=exchange(g,e,op.direction,Number(op.amount),now);}
 else if(a==='transfer'&&integer(op.amount)&&Number(op.amount)>0){const recipient=active(w,p.district).find(x=>x.id===op.to&&x.id!==id),n=Number(op.amount);if(!recipient||blockedPair(w,id,recipient.id)||g.local<n||p.sent+n>transferLimit(p)||!Number.isSafeInteger(recipient.game.local+n))return no('Transfer tidak valid, saldo atau kuota kurang.');g.local-=n;p.sent+=n;recipient.game.local+=n;updateDebt(recipient.game,recipient.economy,now);const amount=formatCurrency(n,districtCurrency(p.district));pushNotice(w,recipient.id,`Transfer diterima: ${amount} dari ${p.identity.name}.`,now);pushNotice(w,id,`Transfer terkirim: ${amount} ke ${recipient.identity.name}.`,now);result=yes;}
 else if(a==='claimBrandLicense'&&typeof op.id==='string'){
  if(e.bankrupt)return no('Gedung tidak aktif.');
  const store=licensedStore(op.id);
  if(!store||!permitAllows(p.buildingPermit,store.id))return no('Jenama ini memerlukan izin Menara Mall.');
  const contracts=w.brandContracts??[];
  const offer=licenseView(contracts,p,store.id,now);
  if(offer.status==='lineTaken')return no('Gedung sudah memiliki kontrak di lini yang sama.');
  if(offer.status!=='available')return no('Jenama sudah terikat kontrak di distrik ini.');
  const terms=brandOffer(w,p,store.id,pricing);
  if(!samePartnershipTerms(op.expectedTerms,terms))return no('Ketentuan kontrak berubah. Tinjau penawaran terbaru.');
  if(e.global<terms.deposit)return no('Saldo Global belum cukup untuk jaminan kontrak.');
  const {contract,period}=createBrandPartnership(p,store.id,now,terms);
  w.brandContracts=[...contracts.filter(entry=>entry.endsAt>now),contract];
  (m.brandLicenses??={})[store.id]=period;
  e.global-=terms.deposit;
  const existing=g.building.rooms.find(room=>room.type===store.id);
  brandMessage(w,p,store.id,'signed',`Kontrak ${store.brand} ditandatangani. Jaminan G ${terms.deposit} ditahan.`,now);
  if(existing)activateBrandOutlet(w,p,existing,now);
  result=yes;
 }
 else if(a==='buyRewardPack'){
  if(e.bankrupt||!packSize(op.size)||typeof op.purchaseId!=='string'||!validText(op.purchaseId,16,64))return no('Pilih paket yang valid.');
  if(p.packMarket?.packs.some(pack=>pack.purchaseId===op.purchaseId))return yes;
  const price=pricing?.packs?.[op.size]??PACK_OFFERS[op.size].price;
  if(op.expectedGlobal!==price)return no('Harga paket berubah. Periksa kembali.');
  if(e.global<price)return no('Saldo Global belum cukup.');
  const available=EPIC_RESEARCH_UNITS.filter(unit=>{
   const q=researchQuote(p,'room:'+unit.id,w.districts[p.district],pricing);
   return !!q&&!q.blueprint?.legendary&&p.researchJob?.id!=='room:'+unit.id;
  });
  const rewards=drawPack(op.size,stockedProducts(g.building,'pack').map(product=>product.id),available).map((reward):PackReward=>
   reward.kind==='unit'&&!permitAllows(p.buildingPermit,reward.id)?{kind:'legendary',rarity:4}:reward);
  const market=p.packMarket??={nextId:1,packs:[]};
  market.packs.push({id:market.nextId++,purchaseId:op.purchaseId,size:op.size,rewards});
  e.global-=price;
  result=yes;
 }
 else if(a==='revealRewardPack'){
  const market=p.packMarket,pack=market?.packs.find(entry=>entry.id===op.id);
  if(e.bankrupt||!market||!pack)return no('Paket tidak ditemukan.');
  if(pack.revealed)return yes;
  const owned=new Set(p.packUnlocks);
  const researched=new Set(Object.keys(p.research).filter(key=>p.research[key]>0));
  if(p.researchJob)researched.add(p.researchJob.id);
  const rewards=pack.rewards.map((reward):PackReward=>{
   if(reward.kind!=='unit')return reward;
   if(!permitAllows(p.buildingPermit,reward.id))return reward.exclusive?{kind:'legendary',rarity:4}:{kind:'blueprint',field:reward.field,quantity:5,rarity:reward.rarity};
   const id=reward.exclusive?reward.id:'room:'+reward.id;
   const collection=reward.exclusive?owned:researched;
   if(collection.has(id)||!reward.exclusive&&unlocked(p,reward.id,now))return {kind:'blueprint',field:reward.field,quantity:5,rarity:reward.rarity,duplicateOf:reward.id};
   collection.add(id);
   return reward;
  });
  const cash=rewards.reduce((sum,reward)=>sum+(reward.kind==='local'?reward.amount:0),g.local);
  if(!Number.isSafeInteger(cash))return no('Saldo Lokal melebihi batas.');
  for(const reward of rewards){
   if(reward.kind==='blueprint'){
    const inventory=p.blueprints??=emptyBlueprints();
    inventory.ordinary[reward.field]=(inventory.ordinary[reward.field]??0)+reward.quantity;
   }else if(reward.kind==='legendary')(p.blueprints??=emptyBlueprints()).legendary++;
   else if(reward.kind==='unit'){
    if(reward.exclusive)(p.packUnlocks??=[]).push(reward.id);
    else p.research['room:'+reward.id]=1;
   }
  }
  g.local=cash;
  pack.rewards=rewards;pack.revealed=true;prunePackHistory(market);
  result=yes;
 }
 else if(a==='claimPackStock'){
  const market=p.packMarket,pack=market?.packs.find(entry=>entry.id===op.id);
  const reward=pack?.revealed&&typeof op.index==='number'&&integer(op.index)?pack.rewards[op.index]:undefined;
  if(e.bankrupt||!market||reward?.kind!=='stock')return no('Hadiah stok tidak ditemukan.');
  if(reward.claimed)return yes;
  const delivery=stockPrize(g,m,simulate(g.building,m,e.activity,now),reward.sku,reward.quantity);
  if(!delivery.ok)return delivery;
  reward.claimed=true;prunePackHistory(market);
  result=yes;
 }
 else if(a==='hireManager'&&typeof op.id==='string'){
  const candidate=managerCandidate(op.id);
  if(e.bankrupt||!candidate)return no('Kandidat tidak tersedia.');
  const price=recruitmentPrice(candidate,pricing?.managers);
  if(op.expectedGlobal!==price)return no('Biaya rekrutmen berubah. Periksa kembali.');
  if(m.managers?.hired.includes(candidate.id))return no('Manajer sudah direkrut.');
  if(e.global<price)return no('Saldo Global belum cukup.');
  e.global-=price;
  (m.managers??={hired:[]}).hired.push(candidate.id);
  result=yes;
 }
 else if(a==='assignManager'){
  if(op.id===null){if(m.managers)delete m.managers.active;result=yes;}
  else if(typeof op.id==='string'&&m.managers?.hired.includes(op.id)&&managerCandidate(op.id)){
   m.managers.active=op.id;result=yes;
  }else return no('Pilih manajer yang sudah direkrut.');
 }
 else if(a==='research'&&typeof op.id==='string'){
  const q=researchQuote(p,op.id,w.districts[p.district],pricing);
  if(!q||p.researchJob)return no('Riset belum tersedia atau sedang berjalan.');
  if((op.expectedGlobal??0)!==q.global)return no('Biaya riset berubah. Periksa rincian riset.');
  if(q.global>0){
   if(op.expectedBlueprint!==undefined||(op.expectedCost??0)!==0)return no('Biaya riset berubah. Periksa rincian riset.');
   if(e.global<q.global)return no('Saldo Global belum cukup.');
   e.global-=q.global;
  }else if(q.blueprint){
   const {field,ordinary,legendary}=q.blueprint;
   const expected=op.expectedBlueprint as Partial<BlueprintRecipe>|undefined;
   if(!expected||expected.field!==field||expected.ordinary!==ordinary||expected.legendary!==legendary)
    return no('Syarat cetak biru berubah. Periksa rincian riset.');
   if(!canUseBlueprints(p.blueprints,q.blueprint))return no('Cetak biru belum cukup.');
   const inventory=p.blueprints!;
   if(field&&ordinary)inventory.ordinary[field]=(inventory.ordinary[field]??0)-ordinary;
   inventory.legendary-=legendary;
  }else{
   if(op.expectedBlueprint!==undefined||(pricing||op.expectedCost!==undefined)&&op.expectedCost!==q.cost)return no('Biaya riset berubah. Periksa rincian riset.');
   if(g.local<q.cost)return no('Saldo Lokal belum cukup.');
   g.local-=q.cost;
  }
  p.researchJob={id:op.id,cost:q.cost,...(q.global&&{globalCost:q.global}),ends:now+q.seconds*1000};
  result=yes;
 }
 else if(a==='researchFinish'&&p.researchJob){
  const job=p.researchJob;
  if(!researchFitsPermit(p.buildingPermit,job.id))return no('Riset unit ini mengikuti izin gedung sebelumnya.');
  const cost=Math.max(1,Math.ceil((job.ends-now)/60000)*2);
  if(e.global<cost||op.expectedGlobal!==cost)return no('Saldo Global kurang atau biaya telah berubah.');
  e.global-=cost;job.ends=now;finalize(w,p,now);result=yes;
 }
 else if(a==='openProjectVote'||a==='voteProject'||a==='contributeLocalProject'){
  const def=projectDefinition(op.id);
  const project=def&&w.districts[p.district].projects.find(x=>x.id===def.id);
  if(!def||!project||project.complete||project.ends!==null||e.bankrupt)return no('Proyek distrik tidak tersedia.');
  finishProjects(w,p.district,now);
  const design=projectDesign(def.id,op.variant),c=project.campaign;
  const vote=design?{variant:design.id,joinedAt:p.joinedAt??0}:undefined;
  if(a==='openProjectVote'){
   if(c||!vote)return no('Voting sudah dibuka atau pilihan desain tidak valid.');
   project.campaign={voteEnds:now+PROJECT_VOTE_MS,votes:{[id]:vote},fundedLocal:project.funded*PROJECT_VALUE_SCALE};
   for(const member of active(w,p.district))if(member.id!==id)pushNotice(w,member.id,`Voting ${def.name.toLowerCase()} dibuka.`,now);
  }else if(a==='voteProject'){
   if(!c||c.variant||!vote)return no('Voting telah ditutup atau pilihan tidak valid.');
   Object.defineProperty(c.votes,id,{value:vote,enumerable:true,writable:true,configurable:true});
  }else{
   const n=Number(op.amount),target=projectTarget(def.id);
   if(!c?.variant||c.variant!==op.variant||!integer(op.amount)||n<1||g.local<n||c.fundedLocal+n>target)
    return no('Periksa desain terpilih, sisa target, dan saldo Lokal.');
   g.local-=n;c.fundedLocal+=n;p.contribution+=n/PROJECT_VALUE_SCALE;
   addContribution(w,p,project.id,n,true);
   pushNotice(w,id,`Urun daya ${formatCurrency(n,districtCurrency(p.district))} untuk ${projectDesign(def.id,c.variant)!.name} tercatat.`,now);
   if(c.fundedLocal===target)project.ends=now+def.seconds*1000;
  }
  result=yes;
 }
 else if(a==='contribute')return no('Buka Proyek distrik untuk ikut voting dan urun daya Lokal.');
 else if(a==='claimAchievement'&&typeof op.id==='string'){result=claimAchievement(p,p.achievements??={},op.id);}
 else if(a==='chat'&&!w.chatEnabled){return no('Percakapan publik belum dibuka.');}
 else if(a==='chat'&&validText(op.text,1,240)&&(op.scope==='district'||op.scope==='global')){const text=String(op.text).normalize('NFKC').trim();if(!safeChatText(text))return no('Pesan tidak valid atau berisi kontak/tautan.');const pending=w.pendingChat??=[];const direct=w.chatMode==='direct';if(direct&&!safeChatText(p.identity.name))return no('Nama tampilan tidak memenuhi aturan percakapan.');if(direct&&w.reports.filter(x=>!x.resolved).length>=500)return no('Percakapan langsung dijeda sampai laporan ditinjau.');if(!direct&&(pending.length>=100||pending.filter(x=>x.sender===id).length>=3))return no('Antrean moderasi penuh.');if((w.lastChatAt?.[id]!==undefined&&now-w.lastChatAt[id]<15000)||[...w.chat,...pending].some(x=>x.sender===id&&now-x.at<15000))return no('Tunggu 15 detik sebelum mengirim pesan lagi.');(w.lastChatAt??={})[id]=now;const msg={id:crypto.randomUUID(),sender:id,name:p.identity.name,district:op.scope==='district'?p.district:null,senderDistrict:p.district,text,at:now};if(direct){w.chat.push(msg);w.chat=w.chat.slice(-300);}else pending.push(msg);result=yes;}
 else if(a==='mute'&&typeof op.to==='string'&&op.to!==id){const list=w.mutes[id]??[];if(!list.includes(op.to)&&!w.members.some(x=>x.id===op.to)&&!w.chat.some(x=>x.sender===op.to))return no('Pemain tidak ditemukan.');w.mutes[id]=list.includes(op.to)?list.filter(x=>x!==op.to):[...list,op.to].slice(-100);result=yes;}
 else if(a==='report'&&typeof op.id==='string'){const msg=w.chat.find(x=>x.id===op.id&&(x.district===null||x.district===p.district)&&x.sender!==id&&!blockedPair(w,id,x.sender));if(!msg||w.reports.some(x=>x.reporter===id&&x.messageId===op.id))return no('Pesan tidak tersedia atau sudah dilaporkan.');if(w.reports.filter(x=>x.reporter===id&&now-x.at<3600000).length>=5||w.reports.filter(x=>!x.resolved).length>=500)return no('Batas laporan tercapai.');const reason=REPORT_REASONS.find(x=>x===op.reason)??'lainnya';w.reports=w.reports.filter(x=>!x.resolved||now-x.at<7*86400000);w.reports.push({reporter:id,messageId:msg.id,at:now,text:msg.text,reason});result=yes;}

 if(result.ok){observeTutorial(g.building,m);observeAchievements(p,p.achievements??={});}updateDebt(g,e,now);if(result.ok)refreshDistrictRate(w,p.district);return result;
}
export function projection(w:World,id:string,now:number,historyAfter?:number,browseDistrict?:unknown,pricing?:MarketPricing){const p=w.members.find(x=>x.id===id),admission=districtAdmission(w);const mobilityPolicy=w.mobilityPolicy??DEFAULT_MOBILITY;
 const districts=DISTRICTS.map((district,i)=>{
  const towers=active(w,i);
  return {...district,id:i,...admission[i],
   slots:towers.map(tower=>tower.slot),population:towers.reduce((sum,tower)=>sum+(tower.economy.report?.population??0),0)};
 });
 const districtPolicy=p?w.districts[p.district]?.economicPolicy:undefined;
 const economicPolicy=districtPolicy?{...districtPolicy,constructionCost:w.economicPolicy?.constructionCost??districtPolicy.constructionCost}:w.economicPolicy??DEFAULT_POLICY;
 const foreign=p?.status==='active'&&typeof browseDistrict==='number'&&integer(browseDistrict)&&browseDistrict!==p.district&&w.districts[browseDistrict]?browseDistrict:undefined;
 const visitDistrict=foreign===undefined?undefined:{id:foreign,towers:districtTowers(w,foreign,id,now),inactive:inactivePlots(w,foreign),marketAnalysis:publicDistrictMarket(w,id,foreign),
  projects:w.districts[foreign].projects.map(x=>({...publicProject(x),tally:{}}))};
 const competition=publicCompetition(w,p,now,historyAfter);
 const savanaTowers=p?.district===SAVANA_DISTRICT?competition?.towers:visitDistrict?.id===SAVANA_DISTRICT?visitDistrict.towers:undefined;
 const savanaTraffic=savanaTowers&&mobilityPolicy.enabled?savanaFootTraffic(savanaTowers):undefined;
 const members=p?.status==='active'?active(w,p.district):[];
 // Only share the expiry for players the viewer can see. The timestamp is rounded at the heartbeat.
 const presence=Object.fromEntries((foreign===undefined?members:[...members,...active(w,foreign)]).flatMap(member=>{
  const expires=(member.presenceAt??-Infinity)+85000;
  return expires>now&&!blockedPair(w,id,member.id)?[[member.id,expires] as const]:[];
 }));
 const mobility=p?.status==='active'&&mobilityPolicy.enabled?visibleMobility(w.districts[p.district].mobility,
  new Set(members.map(m=>m.id)),now,mobilityPolicy.historyDays,new Map(members.map(m=>[m.id,m.joinedAt??0]))):[];
 const latest=mobility.at(-1),settledAt=p?w.districts[p.district].lastSettledAt:undefined;
 const neighborRoutes=p&&latest&&(settledAt===undefined||latest.at===settledAt)?summarizeNeighborRoutes({
  ...latest,routes:latest.routes.filter(r=>!blockedPair(w,p.id,r.from)&&!blockedPair(w,p.id,r.to)),
 },p.id):null;
 const baseExchangeRate=w.baseExchangeRate??BASE_EXCHANGE_RATE;
 const permitsAt=w.permitRulesAt;
 const classification=permitsAt!==undefined&&p?.status==='active'&&!p.buildingPermit?classifyBuilding(p.game):undefined;
 const permit=regulationPermit(p,permitsAt);
 const relocation=w.permitRelocations?.[id];
 const permitCase=classification==='mixed'&&p?{kind:'mixed' as const,plot:p.slot,...takeoverQuote(p)}
  :classification==='unassigned'?{kind:'unassigned' as const}:undefined;
 const permitRegulation=permit&&p?.permitNoticeReadAt!==permitsAt?{kind:'classified' as const,permit}:undefined;
 return {now,presence,neighborhood:p?.status==='active'&&p.buildingPermit?neighborhoodView(w,p):undefined,permitsAt,permitCase,permitRegulation,relocation:relocation?{archive:relocation.archive,local:relocation.local,global:relocation.global}:undefined,baseExchangeRate,progressionVersion:1,marketPricing:pricing?{
  research:pricing.research,researchUnits:pricing.researchUnits,constructionUnits:pricing.constructionUnits,landPermitFees:pricing.landPermitFees,
  premium:pricing.premium,effects:pricing.effects,managers:pricing.managers,packs:pricing.packs,
 }:undefined,packs:p?.status==='active'?publicPacks(p.packMarket):[],brandLicenses:p?.status==='active'
  ?LICENSED_STORES.filter(store=>permitAllows(p.buildingPermit,store.id)).map(store=>{
   const offer=licenseView(w.brandContracts??[],p,store.id,now);
   return {...offer,
    terms:offer.status==='available'?brandOffer(w,p,store.id,pricing):undefined,
    partnership:offer.status==='yours'?p.management.brandLicenses?.[store.id]?.partnership:undefined,
    outcome:p.brandOutcomes?.[store.id],
   };
  }):[],visitDistrict,savanaTraffic,jobMarket:p?.status==='active'&&p.buildingPermit?jobMarketView(w,p,now,(first,second)=>blockedPair(w,first,second)):undefined,people:p?.status==='active'?peopleView(active(w,p.district),id,building=>!blockedPair(w,id,building)):undefined,liveSalesEnabled:!!w.liveSalesEnabled,mobilityPolicy,mobility,neighborRoutes,economicPolicy,districtMarket:publicDistrictMarket(w,id),notices:noticesFor(w,id,now),pendingChatCount:(w.pendingChat??[]).filter(x=>x.sender===id).length,playerProfile:playerIdentity(w.playerProfiles?.[id]),chatEnabled:!!w.chatEnabled,chatMode:w.chatMode??'review',competition,me:p?{...p,presenceAt:undefined,receipts:undefined,packMarket:undefined}:null,districts,neighbors:p?active(w,p.district).map(x=>({id:x.id,slot:x.slot,identity:x.identity,playerProfile:playerIdentity(w.playerProfiles?.[x.id]),population:x.economy.report?.population??0,height:Math.max(0,...x.game.building.cells.map(c=>c.f+1)),land:x.game.building.land,rooms:x.game.building.rooms.length})):[],market:p?w.districts[p.district].market:{},rate:p?w.districts[p.district].rate:baseExchangeRate,rateIndex:p?districtIndex(w,p.district):null,projects:p?w.districts[p.district].projects.map(x=>({...publicProject(x,id),contributors:contributorsFor(w,p.district,x.id)})):[],quota:p?transferLimit(p)-p.sent:0,chat:w.chatEnabled&&p&&p.status==='active'?w.chat.filter(x=>(x.district===null||x.district===p.district)&&!(w.mutes[id]??[]).includes(x.sender)&&!blockedPair(w,id,x.sender)&&!w.reports.some(r=>r.reporter===id&&r.messageId===x.id)).slice(-80).map(x=>({...x,playerProfile:playerIdentity(w.playerProfiles?.[x.sender])})):[],muted:w.mutes[id]??[],blocked:(w.blocks?.[id]??[]).map(target=>({id:target,name:w.members.find(x=>x.id===target)?.identity.name??'Pemain tidak aktif'})),transferTargets:p?active(w,p.district).filter(x=>x.id!==id&&!blockedPair(w,id,x.id)).map(x=>x.id):[]};}
export type Projection=ReturnType<typeof projection>;
