import {queuedBubbleIcon} from './visitor-bubble';
import {NpcBubbles,preloadStatusBubbles} from './status-bubbles';
import {unitBubbleIssues,type IssueKind} from './unit-bubble-status';
import type {BubbleIcon} from './status-bubble-assets';
import {showBrandStory} from './brand-story';
import {canLinkWaitingRoom,linkedWaitingRoom,waitingRoomChoices,waitingSeats} from './waiting-rooms';
import {mountUnitInspector,unitButton,unitCue,type UnitAction,type UnitCue,type UnitMetric,type UnitSummary,type UnitRoster,type UnitPerson,type UnitSection} from './unit-inspector-ui';
import {renderUnitUpgrade,unitUpgrade} from './unit-upgrade-ui';
import './tower-navigation.css';
import {focusBuildingHours,renderBuildingHours} from './building-hours-ui';
import {buildingHoursAt,buildingOpenAt,clockHour,hoursLabel,opensAt,overlappingHours,publicGateOpen,publicHourAt} from './building-hours';
import {focusMallAgency,focusMallPolicy,focusMallStock,renderMallPolicies} from './mall-policy-ui';
import {residentWage} from './resident-finances';
import {mallOpening,mallPolicyAt,mallUnitPolicy,starterMallCounter,ownerCounter} from './mall-policy';
import {BUILDING_PERMITS,permitAllows,permitForUnit,type BuildingPermit} from './building-permits';
import {mountBuildingEffectShop} from './building-effect-ui';
import {buildingActivities} from './building-activities';
import {mountBuildingActivity} from './building-activity-ui';
import {serviceGroup,streetPromotion} from './building-effect-shop';
import {diagnoseUnitAccess,hasAccessIssue} from './unit-access';
import {mountUnitDiagnosis,mountUnitMarkers,UNIT_ISSUES,type UnitIssue} from './unit-diagnosis';
import {buildingEffectCommand,effectTargets,effectVisitEstimate,feverReadiness} from './building-effect-orders';
import {mountPackMarket} from './pack-market-ui';
import {EXCLUSIVE_UNIT_ID} from './pack-catalog';
import {FACILITY_CATEGORIES} from './facility-category';
import {FACILITY_CATALOG_GROUPS,facilityCatalogPath,facilityCatalogPlacement} from './facility-catalog-category';
import {renderFinance} from './finance-ui';
import {renderTopUp} from './currency-top-up-ui';
import {initShopHub,type ShopPage} from './shop-hub-ui';
import {initInventory,mountInventoryBlueprints} from './inventory-ui';
import {renderResearch,researchName,type ResearchFilters} from './research-ui';
import {newSupplierDraft} from './supplier-cart-ui';
import {incomingStock,updateShipmentEtas} from './shipment-ui';
import {restaurantDish} from './restaurant-menu';
import {DISTRICT_CURRENCIES,districtCurrency,formatCurrency,GLOBAL_CURRENCY,LOCAL_CURRENCY} from './currency';
import {renderCurrencyExchange,renderWallet,type ComparisonDraft} from './currency-exchange-ui';
import {currencyArt,currencyLabel,localMoney,ownCurrency,saleIndicator,setCurrencyDistrict,setHudMoney,setMoneyText} from './currency-ui';
import {renderBuildingStatistics,renderComparisonStatistics,renderDistrictStatistics,renderUnitUtilities} from './statistics-ui';
import {renderBuildingStatisticsCharts,type BuildingStatisticsSection} from './building-statistics-charts';
import {renderDailyRecapFindings,renderTowerDaily} from './tower-daily-ui';
import {closedCashMovement,housingBreakEven} from './recap-finances';
import type {RecapAction} from './daily-recap-findings';
import {housingStarterGoal,mallStockReview,type TowerDailyAction} from './tower-daily';
import {peopleCommand,peopleView,personSeed,residentName,type Resident} from './people';
import {residentLeaseSummary,openPeoplePage,renderHousingApplications,renderPeople,updateHousingApplicationClocks,type HousingApplicationControls} from './people-ui';
import {acceptableHousingApplications,housingApplicationDeadline,visibleHousingApplications} from './housing-applications';
import {economyTile,renderMarketOverview} from './market-overview-ui';
import {buildingEffects,gameIcon,iconControl,managementTab,setGameIcon,utilityLabels,utilityLevelIcons,utilityPreview,type GameIcon} from './building-ui';
import {openStoreDetail,shopButton,shopTile} from './storefront-ui';
import {confirmMoneyAction} from './money-confirm-ui';
import {openGuide,roomEffect} from './player-guide';
import './player-guide.css';
import {DELIVERY_MS,stockOrderPlan,automaticRepairQueue,canRepair,conditionOf,crewCapacity,isPlant,REPAIR_WARNING,repairOf,repairQuote,repairReachable,techniciansBusy,enableResources,inventoryWarehouses,orderSpace,reserveLeft,merchandise,resourceLayout,shopStockDetail,starterLeft,resourceCommand,stockedProductName,warehouseShipments,type StockCartItem,DEPOT,incomingForRoom} from './resources';
import {maintenanceStatus,operatorAction,renderPatrolDuty,renderResources,renderManagedStock,renderSupplierStore,renderInventoryStock} from './resources-ui';
import {isPatrolPost,patrolAlerts,patrolStatus,type PatrolAlert} from './patrol-status';
import {focusMaintenance,renderMaintenance} from './maintenance-ui';
import {renderStaffRoom,repairProgress,staffButton,staffRoomIcons,staffRoomTypes,type StaffRoom} from './staff-rooms-ui';
import {focusHousingRent,renderHousingPolicy,renderHousingRents} from './housing-policy-ui';
import {housingPolicyAt} from './housing-policy';
import {mountManagerCatalog} from './manager-catalog-ui';
import {mountBrandLicenses} from './brand-license-ui';
import {brandAds,brandBuildProblem,brandMaterialSupport,hasBrandLicense} from './brand-licenses';
import {licensedStore,nationalRestaurant,type BrandLine} from './specialty-stores';
import {initBuildResize} from './build-panel';
import './resources.css';
import {queueCorridor,type Customer,type QueueStats} from './customer-queue';
import {visitorId} from './visitor-needs';
import {mountVisitorInspection} from './visitor-inspection';
import {personAt,visitorActivity,ROOM_ACTIVITY_LABELS,type PersonCard,type PersonSpot} from './tower-people-details';
import {VisitorWalkers,visitingNpc} from './visitor-walkers';
import {TowerQueueActors,type QueuePosition} from './tower-queue-actors';
import {refreshNeighborhood,openNeighborhood} from './neighborhood-ui';
import {residentRoutes,tripFrame,type ResidentTrip} from './resident-trips';
import {residentRoutine,roomPerformance,visibleShopStaff,type RoomActivity} from './tower-life';
import {visitorModel,visitRoom} from './visitor-model';
import {DEFAULT_POLICY} from './economic-policy';
import {initHome} from './home-screen';
import {renderDistrictMarket,selectMarketGroup} from './district-market-ui';
import {localDistrictMarket} from './district-market';
import {DEFAULT_PLAYER} from './player-identity';
import {atmosphere,applyAtmosphere,colorMix,districtWeather,feverLighting,hex,streetLampPower,type Atmosphere} from './atmosphere';
import {TowerAtmosphere} from './tower-atmosphere';
import {TowerShutters,preloadShutters} from './tower-shutters';
import {sampleEntryJourney} from './entry-motion';
import {TowerFrontage,streetFleet} from './tower-transit';
import {preloadExterior} from './exterior-signs';
import {exteriorLayout,type SignRole} from './exterior-layout';
import {EXTERIOR_SLOTS,billboardModel,fitsExteriorSlot,type ExteriorSlot} from './exterior-catalog';
import {mountExteriorEditor} from './exterior-editor';
import {readFacadePackage,setFacadeFinish} from './facade-finish';
import {mountFacadeFinish} from './facade-finish-ui';
import {preloadDutyEffects,TowerDuty} from './tower-duty';
import {drawRepairSparks} from './staff-effects';
import {advanceTutorial,basicUtilitiesDone,dismissTutorial,observeTutorial,readTutorial,readyTutorialScene,starterUnitType,startupUtilityTasks,storyUnit,tutorialLandWidth,tutorialStages,tutorialStory,type TutorialScene} from './tutorial';
import {mountTutorialStory,tutorialLine,type StoryView} from './tutorial-story-ui';
import {civilianNpc,dutyNpc,npcFrame,npcSeed,residentNpc,staffNpc,NPC_ASSET,NPC_FRAME_SIZE,NPC_TEXTURE} from './npc';
import {IMMERSION_TEXTURES,districtPanoramaPath,repeatPositions,immersionPath} from './immersion';
import {buildingShell,roofBanner,streetFacilityInset,streetWingOffset,STREET_WING_OFFSET} from './building-shell';
import {CameraGesture,type ScreenPoint} from './camera-gesture';
import {INSPECTIONS,INSPECTION_LABELS,roomMark,relaxationCells,type Inspection,type Tone} from './inspection';
import {initInterface,recordNotice,refreshNoticeScope,setApplicationNotice,setDailyNotice} from './interface-ui';
import {PUBLIC_LIFT_TEXTURES,TRANSPORT_TEXTURES,transportAsset,transportTexture} from './transport-style';
import {classicUnitArt,unitArt,unitArtStyle} from './unit-art';
import {publicTransport,roleLabel,transportRole,transportRoles,type TransportRole} from './transport-role';
import {CITY_STOP,BUS_TERMINAL,LARGE_TERMINAL,TICKET_OFFICE,LEFT_TRANSIT_EDGE,TRANSIT_PLOTS,externalCapacity,externalRate,facility,facilityUnits,goodsFamily,transitWingRoom,transitPlot,transitWingSlot,transitWingSlotAt} from './facilities';
import {GOODS,GOODS_LABEL,stockCommodity,stockTotal,warehouseCapacity,loadingBonus} from './supply-chain';
import {housingCapacity,housingComfortBonus,housingMix,housingPowerFactor} from './room-profile';
import {HOUSING_DEPARTURE_REASONS,HOUSING_ISSUES,RESIDENT_PROFILES,residentProfile,type HousingDepartureReason,type ResidentProfile} from './tower-operations';
import {roomAdvice} from './akbar-ui';
import {ACHIEVEMENTS,observeAchievements,claimAchievement,decodeAchievements,type AchievementState} from './achievements';
import {initPolish,renderAchievements} from './polish';
import {hourAt,phase,openAt as defaultOpenAt,routeFinder,routeLegKind} from './life';
import {journey,sampleJourney,doorMotion,roomVisualEvents,type Journey} from './tower-motion';
import {towerEventChanges} from './tower-event-effects';
import {GAME_ICONS} from './ui-icon-catalog';
import {initWorldview,changeScale,viewScale,refreshWorld,districtEnvironment,openDistrictStation,openDistrictFlows,openDistrict,prepareDistrictFlows,renderWorldRanks,findVisitableTower,setMallLike,returnToDistrict,districtName} from './worldview';
import {type PublicTower} from './competition';
import type {Cell} from './building';
import {initOnline,onlineBusy,onlineMode,onlinePermitPending,onlineView,remote,openService,openDistrictJobs,readPremiumStorePrices} from './online';
import {DISTRICTS,unlocked,type Projection} from './world';
import {unitMilestone,unitMilestoneProgress} from './unit-progression';
import {initExperience,playCue,setStreetAmbience} from './experience';
import Phaser from 'phaser';
import {LEGACY_DAY} from './day-clock';
import {newEconomy,decodeEconomy,advance,exchange,exchangeQuote,price,priceBounds,setPrice,pruneEconomy,liveStore,liveQueue,LABELS,profile,INSOLVENCY,type Direction,type Group} from './economy';
import {type Target,type DemolitionTarget,checkDemolition,demolish,checkTransportBuild,liftShaft,structureRange,planStructureBatch,commitStructureBatch,newGame,decodeGame,settle,quote as modelQuote,constructionPayment,checkStart,checkTransitUnlock,unlockTransit,start,cancel,buyLand,landPurchaseQuote,footprint} from './construction';
import './style.css';
import './feature-skins.css';
import './world-art.css';
import './complete-interface.css';
import './complete-experience.css';
import './release-polish.css';
import './art-direction.css';
import './open-view.css';
import './immersion.css';
import './premium-i.css';
import './premium-ii.css';
import './tower-renaissance.css';
import './home-screen.css';
import './first-journey.css';
import './open-tower-visit.css';
import {reputationBadge,visitorBuildingSign,loveBoard} from './building-sign';
import {publicHoursBadge,updatePublicHoursBadge} from './public-hours-ui';
import {basementAlpha,facadeModes,readFacadeMode,readWallMode,wallFloorVisible,wallModes,type FacadeMode,type WallMode} from './facade-view';
import {TOWER_FACADE_ASSETS,TowerFacade} from './tower-facade';
import './build-market-ux.css';
import './tower-starter.css';
import './land-grid.css';
import './build-layout.css';
import './mobile-build-catalog.css';
import './navigation.css';
import './menu-layout.css';
import './world-navigation.css';
import './unit-inspector.css';
import './district-view.css';
import './game-shell.css';
import './interface-navigation.css';
import './interface-icons.css';
import {closeLinkedPanels,markNavigation,openLinkedPanel,setInterfacePath} from './interface-navigation';
import {newManagement,decodeManagement,simulate,setting,setTransportRole,setWaitingRoom,transportRolePlan,canUpgrade,canToggle,upgrade,toggle,prune,roomKey,source,theme,BALANCE,PRIORITIES,type Priority,type Management} from './management';
import type {Room} from './building';
import {CATALOG,OPERATIONS_OFFICE,STRUCTURE_ASSET,TECHNICIAN_WORKSHOP,roomType,type RoomType} from './catalog';
import {type Building,type Result,MIN_FLOOR,MAX_FLOOR,MAX_LAND,emptyBuilding,decodeBuilding,checkStructure,checkRoom,addStructure,addRoom,removeRoom,expand,key,floorName,roomAt,inLand,isFrontTransport,isTransportLayer,transportAt,exactRoom} from './building';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const asset=(path:string)=>`${import.meta.env.BASE_URL}assets/${path}`;
const unitTransportArt=(type:RoomType,role:TransportRole)=>unitArt(transportAsset(type,role));
const el=(tag:string,text?:string,cls?:string)=>{const node=document.createElement(tag);if(text!==undefined)setMoneyText(node,text);if(cls)node.className=cls;return node;};
const STORE='plazatower.03.local.v4', BC_STORE='plazatower.02bc.local.v3', PREV_STORE='plazatower.02a.local.v2', OLD_STORE='plazatower.01b.local.v1';
let achievements:AchievementState={};
let game=newGame(),management=newManagement(),economy=newEconomy(Date.now()),saveWarning='',blocked=false;
try {const raw=localStorage.getItem(STORE),bc=localStorage.getItem(BC_STORE),prev=localStorage.getItem(PREV_STORE),old=localStorage.getItem(OLD_STORE);if(raw){const v=JSON.parse(raw);if(v.version!==4)throw Error('Format');game=decodeGame(JSON.stringify(v.game));management=decodeManagement(v.management);economy=decodeEconomy(v.economy);achievements=decodeAchievements(v.achievements);enableResources(management,game.building,economy.inventory);advance(game,management,economy,Date.now(),true,true);}else {if(bc){const v=JSON.parse(bc);if(v.version!==3)throw Error('Format');game=decodeGame(JSON.stringify(v.game));management=decodeManagement(v.management);}else if(prev)game=decodeGame(prev);else if(old)game=newGame(decodeBuilding(old));settle(game,Date.now());economy=newEconomy(Date.now());enableResources(management,game.building);}prune(management,game.building);pruneEconomy(economy,game.building);}catch{blocked=true;saveWarning='Simpanan tidak dapat dibaca. Data tidak ditimpa; reset uji jika ingin memulai baru.';}
let b=game.building;let snapshot=simulate(b,management,economy.activity);
const fmt=(n:number)=>n.toLocaleString('id-ID');
const target=(x:number,f:number):Target=>mode==='structure'?{kind:'structure',x,f}:{kind:'room',type:selected,x,f};
const nameFor=(t:Target)=>t.kind==='structure'?'Struktur':roomType(t.type)?.name??'Ruangan';
let jobSignature='';
function refreshJobs(){
 const count=game.jobs.length,root=$('jobs');
 $('projectOpen').hidden=!count;
 for(const id of ['projectOpen','buildProjects'])$(id).setAttribute('aria-label',`Proyek konstruksi · ${count} aktif`);
 $('projectCount').textContent=$('buildProjectCount').textContent=String(count);
 const signature=JSON.stringify([game.jobs,blocked,economy.bankrupt,unitArtStyle()]);
 if(signature!==jobSignature){
  jobSignature=signature;root.replaceChildren();
  for(const j of game.jobs){
   const name=nameFor(j.target),location=`${floorName(j.target.f)} · Blok ${j.target.x+1}`;
   const item=el('div',undefined,'job');
   const progress=document.createElement('progress');
   progress.max=1;progress.setAttribute('aria-label',`Kemajuan ${name} · ${location}`);
   const button=action('Batal',()=>{
    tick();
    if(!game.jobs.some(v=>v.id===j.id))return;
    if(!confirm('Batalkan konstruksi? Biaya tidak dikembalikan.'))return;
    if(onlineMode())void remote({action:'cancel',id:j.id});
    else world?.finish(cancel(game,j.id),'Proyek dibatalkan.');
   });
   button.className='secondary';
   button.setAttribute('aria-label',`Batalkan ${name} · ${location}`);
   button.disabled=blocked||economy.bankrupt;
   const image=document.createElement('img');
   image.src=asset(unitArt(j.target.kind==='room'?roomType(j.target.type)?.asset??STRUCTURE_ASSET:STRUCTURE_ASSET));
   image.alt='';image.className='project-sprite';
   const text=el('div',undefined,'project-progress');
   const remaining=el('small',undefined,'panel-icon-text');
   remaining.append(gameIcon('remainingTime'),el('span'));
   text.append(el('strong',`${name} · ${location}`),remaining,progress);
   item.append(image,text,button);root.append(item);
  }
  if(!count)root.append(el('p','Belum ada proyek berjalan.','manage-note'));
 }
 const now=Date.now();
 for(const [index,j] of game.jobs.entries()){
  const item=root.children[index];
  const remaining=Math.max(0,Math.ceil((j.ends-now)/1000));
  item.querySelector('small > span')!.textContent=remaining?`${constructionDuration(remaining)} tersisa`:'Menunggu penyelesaian';
  item.querySelector('progress')!.value=Math.max(0,Math.min(1,(now-j.started)/(j.ends-j.started)));
 }
}
function constructionDuration(seconds:number){
 const minutes=Math.floor(seconds/60),rest=seconds%60;
 return minutes?`${minutes} mnt${rest?` ${rest} dtk`:''}`:`${seconds} dtk`;
}
function tick(){
 const now=Date.now();
 updateShipmentEtas(now);updateHousingApplicationClocks(now);updateTutorialClock(now);updateApplicationShortcut();
 rpgTutorial.sync();
 refreshActivity();
 refreshUnitClock();
 for(const status of document.querySelectorAll<HTMLElement>('[data-repair-ends]')){
  const seconds=Math.max(0,Math.ceil((Number(status.dataset.repairEnds)-now)/1000));
  status.textContent=seconds?`Diperbaiki · ${seconds} dtk`:'Menunggu selesai';
 }
 for(const meter of document.querySelectorAll<HTMLProgressElement>('progress[data-repair-started]')){
  const started=Number(meter.dataset.repairStarted),ends=Number(meter.dataset.repairDeadline);
  meter.value=Math.max(0,Math.min(1,(now-started)/Math.max(1,ends-started)));
 }
if(visitor&&(!onlineMode()||onlineView()?.me?.status!=='active')){leaveVisitor();openDistrict(0);}refreshWorld();refreshEnvironment(now);if(onlineMode()){refreshJobs();updateEconomyHud();return;}if(blocked)return;const before=economy.bankrupt,previousDay=economy.day,previousAt=economy.liveDay?.at,previousCredit=economy.liveDay?.credited??0;const r=advance(game,management,economy,Date.now(),true,true);if(r.finished||r.failed||r.days||r.changed||before!==economy.bankrupt){refreshManagement();world?.draw();stats();save();dailyFeedback(previousDay,previousAt,previousCredit);if(r.finished||r.failed||r.days||before!==economy.bankrupt)message(economy.bankrupt?'Gedung bangkrut. Operasi dihentikan.':`${r.days?r.days+' hari ekonomi diselesaikan. ':''}${r.finished?r.finished+' proyek selesai. ':''}${r.failed?r.failed+' proyek gagal.':''}`,!!r.failed||economy.bankrupt);}else {refreshJobs();updateEconomyHud();}}

let statusTimer:ReturnType<typeof setTimeout>|undefined;
function message(text:string,error=false){const status=$('status');setMoneyText(status,text);status.hidden=!text;status.classList.toggle('error',error);clearTimeout(statusTimer);if(text)statusTimer=setTimeout(()=>{status.hidden=true;},error?5000:3200);recordNotice(text,error);if(error)playCue('error');}
function save(){if(onlineMode())return true;try{if(blocked)return false;observeTutorial(b,management);observeAchievements({game,management,economy},achievements);localStorage.setItem(STORE,JSON.stringify({version:4,game,management,economy,achievements}));saveWarning='';return true;}catch{message('Simpanan lokal gagal. Progres hanya berada dalam sesi ini.',true);return false;}}
function updateMaintenanceAlert(){
 const count=blocked||economy.bankrupt||visitor?0:b.rooms.filter(room=>{
  const status=snapshot.rooms.get(roomKey(room));
  return !setting(management,room).off&&status?.condition===0&&!status.repairing;
 }).length;
 const recommend=staffReminders().length>0;
 const badge=$('maintenanceAlert');
 badge.hidden=!count&&!recommend;
 badge.textContent=count?String(count):recommend?'!':'';
 const notice=$('noticeMaintenance');
 notice.hidden=count===0;
 const repairLabel=count?`Perbaiki ${count} unit`:'Perbaikan';
 notice.querySelector('span')!.textContent=repairLabel;
 $('manageIssue').hidden=count===0;
 $('manageIssue').querySelector('span')!.textContent=repairLabel;
 $('manageDaily').hidden=!economy.report;
 $('manageOpen').title=count?`${count} unit perlu perbaikan`:recommend?'Pos operator atau teknisi belum aktif':'Kelola';
}
function updateApplicationShortcut(){
 const member=onlineView()?.me,entry=$('manageApplications'),notice=$('noticeApplications');
 const unavailable=member?.status!=='active'||member.buildingPermit!=='housing'||blocked||!!visitor||economy.bankrupt;
 const count=unavailable?0:visibleHousingApplications(economy).filter(offer=>!offer.accepted).length;
 entry.hidden=!count;
 const label=count?`Kontrak masuk · ${fmt(count)}`:'Kontrak masuk';
 if(entry.querySelector('span')!.textContent!==label)entry.querySelector('span')!.textContent=label;
 const shortLabel='Kontrak · '+fmt(count);
 if(notice.querySelector('span')!.textContent!==shortLabel)notice.querySelector('span')!.textContent=shortLabel;
 notice.hidden=!count;
 setApplicationNotice(count);
}
function stats(){refreshNeighborhood(blocked||!!visitor||economy.bankrupt);refreshRecapBalance();updateMaintenanceAlert();updateApplicationShortcut();refreshActivity();renderStarterChecklist();updateEconomyHud();updateLandShortcut();setHudMoney($('cashStat'),game.local,ownCurrency());refreshJobs();const land=currentLandQuote(Number($<HTMLInputElement>('landCount').value));setMoneyText($('landCost'),land?buildPaymentText(land.local,land.global):'—');$('landStat').textContent=`${b.land} / ${MAX_LAND} blok`;updateBuildCounts();$('floorStat').textContent=`${new Set(b.cells.filter(c=>c.f>=0).map(c=>c.f)).size} lantai`;$('roomStat').textContent=`${b.rooms.filter(r=>!isFrontTransport(r.type)).length} ruang`;$<HTMLButtonElement>('expand').disabled=blocked||economy.bankrupt||game.local<0||b.land>=MAX_LAND;}
type Mode='view'|'structure'|'room'|'remove'|'exterior';let mode:Mode='view';let removalTool:DemolitionTarget['kind']|undefined;let selected='entry';let transportVisible=true,transportSelect=false;let focusRoom:Room|undefined;let focusStructure:Cell|undefined;let choices:Room[]=[];let quickRemovalPending=false;
let world:Tower|undefined;
let basementMode:FacadeMode='street',visitBasementMode:FacadeMode='cutaway';
let wallMode:WallMode='interior',visitWallMode:WallMode='interior';
try{
 basementMode=readFacadeMode(localStorage.getItem('plaza-facade-mode'),localStorage.getItem('plaza-facade-glass'));
 wallMode=readWallMode(localStorage.getItem('plaza-tower-wall-view'));
}catch{}
const wallToggle=$<HTMLButtonElement>('wallViewToggle'),basementToggle=$<HTMLButtonElement>('basementViewToggle');
const basementLabels={street:'Rubanah tersembunyi',mixed:'Rubanah redup',cutaway:'Rubanah terbuka'} as const;
const wallLabels={interior:'Interior',mixed:'Campuran',exterior:'Eksterior'} as const;
const effectiveBasement=()=>visitor?visitBasementMode:basementMode;
const forceInterior=()=>!visitor&&(mode!=='view'||!$('tools').hidden);
const effectiveWall=()=>visitor?visitWallMode:forceInterior()?'interior':wallMode;
const streetVisible=()=>!visitor&&effectiveBasement()!=='cutaway';
const floorAlpha=(f:number)=>basementAlpha(effectiveBasement(),f);
const floorVisible=(f:number)=>floorAlpha(f)>0;
function syncTowerView(){
 const wall=effectiveWall(),basement=effectiveBasement();
 $('app').dataset.wallView=wall;
 $('app').dataset.basementView=basement;
 iconControl(wallToggle,{interior:'roomLayer',mixed:'structure',exterior:'housing'}[wall] as GameIcon,
  forceInterior()?'Interior saat membangun':'Dinding · '+wallLabels[wall]);
 iconControl(basementToggle,{street:'closedDoor',mixed:'floorRange',cutaway:'warehouse'}[basement] as GameIcon,basementLabels[basement]);
 wallToggle.disabled=forceInterior();
}
function setBasementMode(next:FacadeMode){
 if(visitor)visitBasementMode=next;
 else{
  basementMode=next;
  try{localStorage.setItem('plaza-facade-mode',next);}catch{}
 }
 if(next==='street'&&Math.min(focusRoom?.f??0,focusStructure?.f??0,visitorFocus?.f??0)<0){
  focusStructure=undefined;focusRoom=undefined;visitorFocus=undefined;choices=[];renderContext();
 }
 syncTowerView();
 world?.refreshFacade();
}
wallToggle.onclick=()=>{
 const next=wallModes[(wallModes.indexOf(effectiveWall())+1)%wallModes.length];
 if(visitor)visitWallMode=next;
 else{
  wallMode=next;
  try{localStorage.setItem('plaza-tower-wall-view',next);}catch{}
 }
 syncTowerView();
 world?.draw();
};
basementToggle.onclick=()=>setBasementMode(facadeModes[(facadeModes.indexOf(effectiveBasement())+1)%facadeModes.length]);
const roomLocation=(r:Room)=>transitWingRoom(r)?'Sayap kiri · L1':`${floorName(r.f)} · Blok ${r.x+1}`;
const personRoom=(r:Room)=>`${roomType(r.type)!.name} · ${floorName(r.f)}`;

const tutorialCopy={
 welcome:{title:'Selamat datang',hint:'Bangun menara pertamamu. Seret untuk menggeser kamera. Tombol L1 membawamu kembali ke lantai dasar.'},
 utilities:{title:'Siapkan gedung',hint:'Aktifkan akses, listrik, dan air untuk unit pertama.'},
 business:{title:'Buka usaha pertama',hint:'Hunian mendatangkan pelanggan. Lihat kebutuhan mereka di Pasar, lalu pilih toko dari Bangun → Fasilitas → Usaha.'},
 stock:{title:'Kelola stok',hint:'Stok awal bisa habis. Pesan barang dari Katalog Pemasok dan pantau truk di Inventaris → Kiriman.'},
 district:{title:'Jelajahi distrik',hint:'Lihat gedung tetangga dan Stasiun Induk di Distrik. Panduan bermain tersedia di Menu Pemain.'},
} as const;
let tutorialSignature='',tutorialPending=false,openedTutorialScope='';
const rpgTutorial=mountTutorialStory($<HTMLDialogElement>('rpgTutorialDialog'),$('rpgTutorialDock'),
 ()=>onlineMode()&&onlineView()?.me?.status==='active'&&!blocked&&!visitor&&!economy.bankrupt&&!onlineBusy()&&$('loadingScreen').hidden);
let rpgTutorialScope:string|undefined;
function showTutorialBuild(type?:string){
 if(visitor||blocked||economy.bankrupt)return;
 closeViewTools();
 setPanel(true);
 if(type){
  selected=type;
  setMode('room');
 }else setMode('structure');
 world?.jumpFloor(0);
}
function staffConstruction(type:string){
 return game.jobs.some(job=>job.target.kind==='room'&&job.target.type===type);
}
function staffReminders(){
 if(visitor||blocked||economy.bankrupt||!management.resources||onlineMode()&&onlineView()?.me?.status!=='active')return [];
 const stage=management.tutorial?.stage??'welcome';
 const preparing=stage==='welcome'||stage==='utilities'||stage==='business'||stage==='stock';
 const needsRepair=[...snapshot.rooms.values()].some(room=>room.condition!==undefined&&room.condition<=REPAIR_WARNING);
 return staffRoomTypes.filter(type=>(type!==TECHNICIAN_WORKSHOP||!preparing||needsRepair)&&
  !b.rooms.some(room=>room.type===type&&snapshot.rooms.get(roomKey(room))?.active));
}
function prepareStaffConstruction(type:string){
 if(visitor||blocked||economy.bankrupt)return;
 closeLinkedPanels($<HTMLDialogElement>('manage'));
 $<HTMLDialogElement>('roomInfo').close();
 if(staffConstruction(type)){$('projectOpen').click();return;}
 if(viewScale()!=='tower')changeScale('tower');
 showTutorialBuild(type);
}
function staffAction(type:StaffRoom){
 const name=roomType(type)!.name,room=staffPost(type);
 const verb=room?'Periksa':staffConstruction(type)?'Pantau':'Bangun';
 return {message:verb+' '+name,icon:staffRoomIcons[type],open:()=>room?openStaffRoom(room):prepareStaffConstruction(type)};
}
function staffBuildButton(type:StaffRoom){
 const {message,icon,open}=staffAction(type);
 return staffButton(icon,message,open);
}
const staffRequirement=(type:StaffRoom)=>type===OPERATIONS_OFFICE
 ?'Operator 0. Genset dan pompa memerlukan Kantor Operasional aktif.'
 :'Teknisi 0. Perbaikan baru memerlukan Bengkel Teknisi aktif.';
function renderStaffReminders(){
 const types=staffReminders();
 $('staffBuildReminder').hidden=!types.length;
 $('staffBuildNote').textContent=types.map(type=>type===OPERATIONS_OFFICE
  ?'Genset dan pompa perlu operator.':'Perbaikan perlu teknisi.').join(' ');
 $('staffBuildActions').replaceChildren(...types.map(staffBuildButton));
}
function mallBuyerAccess(){
 const routes=b.rooms.filter(transitWingRoom);
 return routes.find(room=>snapshot.rooms.get(roomKey(room))?.active)??routes.find(room=>room.type===CITY_STOP)??routes[0];
}
function openMallBuyerAccess(source?:HTMLDialogElement,label='Panduan awal'){
 const route=mallBuyerAccess();
 const target=$<HTMLDialogElement>(route?'roomInfo':'transitUnlock');
 const open=()=>route?showRoom(route,'Operasional'):showTransitUnlock(CITY_STOP);
 if(source)openLinkedPanel(source,target,open,label);
 else open();
}
function updateTutorialClock(now=Date.now()){
 const clock=$('tutorialHint').querySelector<HTMLTimeElement>('time');
 if(!clock)return;
 const seconds=Math.max(0,Math.ceil((Number(clock.dataset.ends)-now)/1000));
 const label=seconds?`${constructionDuration(seconds)} lagi`:'menunggu sinkronisasi';
 if(clock.textContent!==label)clock.textContent=label;
}
function renderRpgTutorial(scene:TutorialScene,permit:BuildingPermit,scope:string){
 const now=Date.now(),context={permit,building:b,management,economy,snapshot,now};
 const ready=readyTutorialScene(scene,context);
 const story=tutorialStory(permit);
 const unit=storyUnit(context);
 const width=tutorialLandWidth(permit);
 const type=scene==='lobby'?'entry':scene==='office'?OPERATIONS_OFFICE:scene==='power'||scene==='water'?scene
  :scene==='unit'||scene==='stock'?starterUnitType(permit):undefined;
 const jobs=game.jobs.filter(job=>scene==='structure'?job.target.kind==='structure'&&job.target.f===0&&job.target.x<width
  :!!type&&job.target.kind==='room'&&job.target.type===type);
 const offers=scene==='contract'?visibleHousingApplications(economy,now).filter(offer=>snapshot.rooms.get(offer.lease.home)?.active):[];
 const applicant=offers.find(offer=>!offer.accepted);
 const view:StoryView={key:scope+'/'+scene,ready,step:`Tutorial · ${story.indexOf(scene)+1}/${story.length}`,
  nextLabel:scene==='finish'?'Lihat sasaran':undefined,
  line:tutorialLine(scene,permit,applicant?.class===0,!!applicant||ready),
  advance:skip=>remote({action:'tutorial',scene,dismiss:skip})};
 const work=(label:string,run:()=>void,detail?:string)=>{view.work={label,run};view.detail=detail;};
 const detailRoom=(room:Room,section:string)=>{locatePeopleRoom(peopleViewer(),room);showRoom(room,section);};
 if(jobs.length&&!ready){
  work('Pantau proyek',()=>$('projectOpen').click(),`${jobs.length} proyek sedang dikerjakan.`);
  view.waitUntil=Math.max(...jobs.map(job=>job.ends));
 }else if(scene==='land'&&!ready)work(`Tambah ${width-b.land} blok`,()=>showLandOrder(width-b.land));
 else if(scene==='structure'&&!ready)work('Bangun struktur L1',()=>{
  showTutorialBuild();$<HTMLInputElement>('rangeBuild').checked=true;
 },`Seret blok 1 sampai ${width} di lantai dasar.`);
 else if(scene==='crew'&&!ready){
  const power=b.rooms.some(room=>room.type==='power'&&snapshot.rooms.get(roomKey(room))?.active);
  work('Tempatkan operator',()=>openManagement(power?'water':'power'),'Aktifkan genset dan pompa.');
 }else if((scene==='unit'||scene==='stock')&&unit&&!ready){
  work('Periksa unit',()=>detailRoom(unit,'Operasional'),'Penuhi kebutuhan unit agar bisa beroperasi.');
 }else if(type&&!ready)work(`Bangun ${roomType(type)!.name}`,()=>showTutorialBuild(type),'Pilih petak yang terhubung ke lobi.');

 if(scene==='contract'){
  if(ready)view.inspect={label:'Tinjau kontrak',run:openHousingApplications};
  else if(unit&&snapshot.rooms.get(roomKey(unit))?.active){
   view.detail='Tawaran diperiksa pada awal hari berikutnya.';view.waitUntil=economy.nextAt;
  }else if(unit)work('Periksa hunian',()=>detailRoom(unit,'Operasional'),'Tawaran memerlukan hunian aktif.');
  else work('Bangun hunian',()=>showTutorialBuild(starterUnitType('housing')));
 }
 if(scene==='stock'&&unit&&ready)view.inspect={label:'Lihat stok gerai',run:()=>detailRoom(unit,'Stok')};
 if(scene==='supply')view.peek={label:'Lihat kiriman',run:()=>inventory.open('orders')};
 if(scene==='classes'&&unit)view.peek={label:'Lihat kenyamanan unit',run:()=>detailRoom(unit,'Operasional')};
 if(scene==='halte')view.peek={label:'Lihat akses Halte Kota',run:()=>openMallBuyerAccess()};
 if(scene==='terminal')view.peek={label:'Lihat Terminal',run:()=>{
  const terminal=b.rooms.find(room=>room.type===BUS_TERMINAL||room.type===LARGE_TERMINAL);
  if(terminal)detailRoom(terminal,'Operasional');else showTransitUnlock(BUS_TERMINAL);
 }};
 rpgTutorial.render(view);
}
function renderStarterChecklist(){
 const panel=$<HTMLDetailsElement>('starterChecklist');
 if(!onlineMode()&&!visitor&&!blocked)observeTutorial(b,management);
 const state=management.tutorial??readTutorial(undefined);
 const me=onlineView()?.me,permit=me?.buildingPermit;
 const first=me?.community?.firstSuccess||economy.people?.residents.length&&permit==='housing'||
  permit==='mall'&&(Object.values(economy.report?.rooms??{}).some(r=>r.sold>0)||Object.values(ownLiveDay()?.sales??{}).some(r=>r.sold>0));
 const stage=state.stage==='district'&&permit&&!first?'stock':state.stage;
 const hidden=stage==='done'||blocked||economy.bankrupt||!!visitor||(onlineMode()&&onlineView()?.me?.status!=='active');
 const scope=me?`${me.id}:${me.joinedAt}`:'local';
 $('tutorialDock').hidden=hidden;
 panel.hidden=hidden||!!state.scene;
 $('tutorialDismiss').hidden=panel.hidden;
 if(!hidden&&state.scene&&permit){
  rpgTutorialScope=scope;
  renderRpgTutorial(state.scene,permit,scope);
  return;
 }
 rpgTutorial.render();
 if(hidden)return;
 if(state.stage==='district'&&rpgTutorialScope===scope){panel.open=true;rpgTutorialScope=undefined;}
 if(stage==='welcome'&&openedTutorialScope!==scope){
  panel.open=true;
  openedTutorialScope=scope;
 }
 const housing=permit==='housing',mall=permit==='mall';
 const goalStage=stage==='district'&&!!permit;
 const type=housing?'home1':'drink';
 const early=stage==='welcome'||stage==='utilities'||stage==='business';
 const units=stage==='business'||stage==='stock'?b.rooms.filter(room=>roomType(room.type)?.kind===(housing?'housing':'business')&&
  (!permit||permitForUnit(room.type)===permit)):[];
 const residents=new Set(housing?economy.people?.residents.map(person=>person.home):undefined);
 const live=ownLiveDay();
 const successfulUnit=units.find(room=>{
  const key=roomKey(room);
  return housing?residents.has(key)||(live?.report.rooms[key]?.occupants??0)>0||(economy.report?.rooms[key]?.occupants??0)>0
   :(live?.sales[key]?.sold??0)>0||(economy.report?.rooms[key]?.sold??0)>0;
 });
 const unit=successfulUnit??units.find(room=>snapshot.rooms.get(roomKey(room))?.active)??units[0];
 const active=!!unit&&snapshot.rooms.get(roomKey(unit))?.active===true;
 const earned=!!successfulUnit;
 const offers=housing&&(stage==='stock'||goalStage)?visibleHousingApplications(economy)
  .filter(offer=>!goalStage||snapshot.rooms.get(offer.lease.home)?.active):[];
 const unsigned=offers.some(offer=>!offer.accepted);
 const accepted=offers.some(offer=>offer.accepted);
 const contractCount=offers.filter(offer=>!offer.accepted).length;
 const housingGoal=goalStage&&housing?housingStarterGoal(housingImpas(),economy.people?.residents.length
  ??economy.liveDay?.report.population??economy.report?.population??0,contractCount,accepted):undefined;
 const mallReview=goalStage&&mall?mallStockReview(economy.report):undefined;
 const firstLiveSales=mallReview&&!mallReview.sales&&live&&Object.values(live.sales).some(sale=>sale.sold>0);
 const mallGoal=goalStage&&mall?{title:'Tinjau biaya dan permintaan',hint:mallReview&&!firstLiveSales
  ?`H${mallReview.day} · ${mallReview.sales} penjualan${mallReview.visits===undefined?'':` dari ${mallReview.visits} kunjungan`}. ${mallReview.response.title}.`
  :'Bandingkan penjualan dan biaya setelah penutupan hari sebelum belanja stok.'}:undefined;
 const access=mall&&stage==='stock'?mallBuyerAccess():undefined;
 const planned=mall&&!!unit&&(live?.sales[roomKey(unit)]?.planned??0)>0;
 const needsBuyers=mall&&stage==='stock'&&active&&!earned&&!planned;
 const task=stage==='utilities'?startupUtilityTasks.find(task=>!state.completed.includes(task.id)):undefined;
 const pendingType=task?.room??(stage==='business'&&!unit&&permit?type:undefined);
 const building=pendingType?staffConstruction(pendingType):task?.id==='structure'&&game.jobs.some(job=>job.target.kind==='structure'&&job.target.f===0);
 const minimum=permit&&early?roomType(type)!.width+startupUtilityTasks.reduce((sum,item)=>sum+(item.room?roomType(item.room)!.width:0),0):0;
 const missingLand=Math.max(0,minimum-b.land);
 const foundation=b.cells.filter(cell=>cell.f===0&&cell.x<minimum).length;
 const moreFoundation=minimum>foundation&&!!task&&task.id!=='structure'&&!building;
 const waitingForDay=stage==='stock'&&active&&!earned&&(housing&&(accepted||!unsigned)||mall&&
  (planned||!!access&&snapshot.rooms.get(roomKey(access))?.active===true));
 const counter=mall&&onlineMode()?starterMallCounter(b):undefined;
 const saved=mallPolicyAt(management.mallPolicy,economy.day+2,management.agencyOptOut);
 const shift=counter&&saved.units[roomKey(counter)];
 const jobs=onlineView()?.jobMarket;
 const canGuard=counter&&!jobs?.units.some(u=>u.hasOpening&&roomKey(u.room)===roomKey(counter))&&
  !jobs?.hires.some(h=>h.owned&&roomKey(h.room)===roomKey(counter));
 const suggestShift=canGuard&&(!shift?.owner||shift.shift!=='peak')&&(stage==='stock'||goalStage);
 const signature=JSON.stringify([state,scope,stage,suggestShift,permit,unit&&roomKey(unit),active,unsigned,accepted,earned,building,
  access&&roomKey(access),planned,waitingForDay?economy.nextAt:0,minimum,b.land,foundation,game.jobs.length,housingGoal,mallGoal]);
 if(signature===tutorialSignature)return;
 tutorialSignature=signature;
 const copy=stage==='business'&&permit
  ?{title:housing?'Buka hunian pertama':'Buka gerai pertama',
   hint:active?'Unit sudah aktif.':unit?'Periksa yang dibutuhkan agar unit bisa aktif.':housing?'Pilih petak yang terhubung ke lobi.':'Letakkan gerai di jalur dari lobi.'}
  :stage==='stock'&&housing
   ?{title:earned?'Penghuni pertama sudah masuk':'Terima kontrak pertama',
    hint:earned?'Lihat profil dan sewa penghuni. Unit yang masih kosong bisa menerima kontrak berikutnya.'
     :!active?'Siapkan hunian aktif untuk membuka tawaran.'
     :accepted?'Penghuni masuk pada awal hari berikutnya · ':unsigned?'Pilih calon penghuni dan tinjau tawarannya.'
     :'Tawaran diperiksa pada awal hari berikutnya · '}
  :stage==='stock'&&mall
   ?{title:earned?'Penjualan pertama tercatat':needsBuyers?'Datangkan pembeli pertama':'Sambut pelanggan pertama',
    hint:earned?'Tinjau biaya dan permintaan sebelum memutuskan isi ulang.'
     :!active?'Periksa kesiapan gerai pertama.'
     :planned?'Pembeli dijadwalkan pada jam buka hari ini. Hari berganti dalam '
     :!access?`Buka Halte Kota seharga ${localMoney(transitPlot(CITY_STOP)!.cost)} untuk mendatangkan pembeli dari luar gedung.`
     :waitingForDay?'Akses pengunjung aktif. Arus pembeli dihitung ulang dalam '
     :'Periksa akses pengunjung agar pembeli bisa datang.'}
   :housingGoal?{title:housingGoal.title,hint:housingGoal.detail}
   :mallGoal?mallGoal
    :tutorialCopy[stage];
 $('tutorialTitle').textContent=copy.title;
 const hint=$('tutorialHint');
 setMoneyText(hint,copy.hint);
 if(waitingForDay){
  const clock=document.createElement('time');
  clock.dateTime=new Date(economy.nextAt).toISOString();
  clock.dataset.ends=String(economy.nextAt);
  hint.append(clock);
  updateTutorialClock();
 }
 const land=$('tutorialLand');
 land.hidden=!minimum;
 if(minimum){
  land.replaceChildren(gameIcon('land'),el('span',missingLand?`Rencana L1 perlu ${minimum} blok · lahan ${b.land}/${minimum}.`
   :`Rencana L1 · ${foundation}/${minimum} petak siap.`));
 }
 $('tutorialStep').textContent=goalStage?'Sasaran':`${tutorialStages.indexOf(stage)+1}/${tutorialStages.length}`;
 const checklist=$('starterSteps'),actions=$('tutorialActions');
 checklist.replaceChildren();
 actions.replaceChildren();
 checklist.hidden=!task;
 const option=(text:string,click:()=>void)=>{
  const button=action(text,click);
  button.className='secondary';
  actions.append(button);
 };
 if(task){
  const progress=el('li',`${startupUtilityTasks.filter(task=>state.completed.includes(task.id)).length}/${startupUtilityTasks.length} siap`);
  checklist.append(progress);
  option(building?'Pantau konstruksi':task.label,()=>{
   if(building){$('projectOpen').click();return;}
   if(task.id!=='crew'){showTutorialBuild(task.room);return;}
   const hasUnstaffedGenerator=b.rooms.some(r=>r.type==='power'&&!management.resources?.crew[roomKey(r)]?.operator);
   openManagement(hasUnstaffedGenerator?'power':'water');
  });
 }
 if(missingLand&&stage!=='welcome')option(`Tambah ${missingLand} blok lahan`,()=>showLandOrder(missingLand));
 else if(moreFoundation)option('Siapkan petak L1',()=>showTutorialBuild());
 if(stage==='business'&&permit&&!active){
  if(unit)option('Periksa unit',()=>showRoom(unit,'Operasional'));
  else if(building)option('Pantau konstruksi',()=>$('projectOpen').click());
  else option(housing?'Bangun hunian':'Bangun kedai minuman',()=>showTutorialBuild(type));
 }else if(stage==='business'&&!permit)option('Lihat Pasar',()=>openEconomy('market'));
 if(stage==='stock'){
  if(housing){
   if(earned&&unit)option('Lihat penghuni',()=>openUnitPeople(unit,'residents'));
   else if(!unit)option('Bangun hunian',()=>showTutorialBuild(type));
   else if(!active)option('Periksa unit',()=>showRoom(unit,'Operasional'));
   else option('Kontrak masuk',openHousingApplications);
  }else if(mall){
   if(!unit)option('Bangun kedai minuman',()=>showTutorialBuild(type));
   else if(needsBuyers&&!access)option('Buka Halte Kota',()=>openMallBuyerAccess());
   else if(needsBuyers&&access&&!waitingForDay)option('Periksa akses pengunjung',()=>openMallBuyerAccess());
   else if(!earned)option('Periksa gerai',()=>showRoom(unit,'Pelayanan'));
  }else option('Cek pasokan',()=>inventory.open('shops'));
 }
 if(housingGoal){
  if(housingGoal.action==='residents')option('Lihat keterisian',()=>openStatistics('building',undefined,false,false,'residents'));
  else if(housingGoal.action==='finance')option('Lihat hasil harian',()=>openStatistics('building',undefined,false,false,'finance'));
  else if(housingGoal.action==='rent')option('Tinjau tarif sewa',()=>{focusHousingRent();openManagement('housingRents');});
  else option(contractCount?`Kontrak masuk · ${contractCount}`:'Kontrak masuk',openHousingApplications);
 }else if(mallGoal)option('Tinjau biaya & permintaan',()=>openStatistics('building',undefined,false,false,'finance'));
 else if(stage==='district')option('Lihat Distrik',()=>{setPanel(false);changeScale('district');});
 if(suggestShift&&counter)option('Besok jaga 11–19 · nonaktifkan agensi gedung',()=>void remote({
  action:'mallPolicy',section:'unit',...counter,starterShift:true,value:{...shift,owner:true,shift:'peak'}
 }));
 const move=async(skip=false,dismiss=false)=>{
  if(tutorialPending||visitor||blocked||economy.bankrupt)return;
  tutorialPending=true;
  const controls=[...actions.querySelectorAll('button')];
  controls.forEach(button=>button.disabled=true);
  try{
   if(onlineMode()){
    if(!await remote({action:'tutorial',stage:state.stage,skip,dismiss}))return;
   }else{
    if(dismiss)dismissTutorial(management);
    else{
     const result=advanceTutorial(management,stage,skip);
     if(!result.ok){message(result.reason,true);return;}
    }
    renderStarterChecklist();
    save();
   }
   if(!document.querySelector('dialog[open]')){
    if(panel.hidden)wallToggle.focus({preventScroll:true});
    else if((management.tutorial?.stage??'welcome')!==stage)panel.querySelector('summary')?.focus({preventScroll:true});
   }
  }finally{
   tutorialPending=false;
   controls.forEach(button=>button.disabled=false);
  }
 };
 const incomplete=stage==='utilities'&&!basicUtilitiesDone(state.completed);
 const waiting=!!permit&&(stage==='business'&&!active||stage==='stock'&&!earned);
 if(incomplete||waiting)option('Lewati tahap',()=>void move(incomplete));
 else if(!goalStage)actions.append(action(stage==='welcome'?'Mulai':stage==='district'?'Selesai':stage==='stock'&&permit?'Lihat sasaran':'Lanjut',()=>void move()));
 const dismiss=$<HTMLButtonElement>('tutorialDismiss'),dismissLabel=goalStage?'Tutup sasaran':'Tutup panduan';
 dismiss.setAttribute('aria-label',dismissLabel);
 dismiss.title=dismissLabel;
 dismiss.onclick=()=>void move(false,true);
}
let visitor:PublicTower|undefined,visitorData:ReturnType<typeof visitorModel>|undefined,visitorFocus:Room|undefined,visitorSignature='';
function visualState(){if(visitorData)return {...visitorData,economy:{nextAt:visitor?.publicHours?.nextAt??economy.nextAt,dayLengthMs:visitor?.publicHours?(visitor.publicHours.dayLengthMs??LEGACY_DAY):economy.dayLengthMs,bankrupt:false,report:visitorData.report},focusRoom:visitorFocus};return {b,management,snapshot,game,economy,focusRoom};}
function npcReport(){return visitor?visitorData?.report:economy.liveDay?.report??economy.report;}
function displayBuilding(){return visitorData?.b??b;}
function displayBrandAds(){
 return visitor?visitor.brandAds??[]:economy.bankrupt?[]:brandAds(management.brandLicenses,Date.now());
}
function refreshVisitor(t:PublicTower){const sig=JSON.stringify(t);visitor=t;if(sig===visitorSignature)return false;visitorSignature=sig;visitorData=visitorModel(t);$('visitorBuilding').replaceChildren(visitorBuildingSign(t));
 const hoursBadge=publicHoursBadge();
 hoursBadge.id='visitorHours';
 hoursBadge.setAttribute('role','status');
 updatePublicHoursBadge(hoursBadge,t.publicHours,Date.now());
 $('visitorBuilding').append(hoursBadge);
 const reputation=reputationBadge(t);
 if(reputation)$('visitorBuilding').append(reputation);
 const returnLabel='Kembali ke '+districtName(t.district??onlineView()?.me?.district??0);iconControl($<HTMLButtonElement>('visitorReturn'),'back',returnLabel);const board=$('visitorLove');board.replaceChildren(...(t.likes===undefined?[]:[loveBoard(t,setMallLike)]));renderStarterChecklist();renderContext();refreshVisitorRoom();return true;}
function leaveVisitor(){if(!visitor)return;visitor=undefined;syncTowerView();visitorData=undefined;visitorFocus=undefined;visitorSignature='';$('app').classList.remove('visiting');$('visitorBar').hidden=true;renderStarterChecklist();for(const selector of ['.hud .stats','.hud .hud-actions','#quickNav','.panel','#layerTools']){const e=document.querySelector<HTMLElement>(selector);if(e)e.inert=false;}$<HTMLDialogElement>('visitorRoomDialog').close();focusRoom=undefined;choices=[];renderContext();world?.draw();world?.home();}
function enterVisitor(t:PublicTower){const v=onlineView();const fresh=v&&findVisitableTower(v,t);if(v?.me?.status!=='active'||!fresh||fresh.id===v.me.id)return;for(const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]'))d.close();setPanel(false);setMode('view');setInspection('none');closeViewTools();visitorFocus=undefined;visitorSignature='';refreshVisitor(fresh);syncTowerView();$('app').classList.add('visiting');$('visitorBar').hidden=false;for(const selector of ['.hud .stats','.hud .hud-actions','#quickNav','.panel','#layerTools']){const e=document.querySelector<HTMLElement>(selector);if(e)e.inert=true;}changeScale('tower');world?.draw();world?.home();
 $('visitorReturn').focus({preventScroll:true});
}
$('visitorReturn').onclick=()=>{if(visitor)returnToDistrict(visitor);};
$('visitorHome').onclick=()=>{
 leaveVisitor();changeScale('tower');
 document.querySelector<HTMLButtonElement>('.world-nav [data-scale="tower"]')?.focus({preventScroll:true});
};

let inspection:Inspection='none';
const inspectionColors:Record<Tone,number>={good:0x55b888,warn:0xe6b33e,bad:0xd95b57,neutral:0x8795a0,provider:0x56a8cf};
function setInspection(value:Inspection){inspection=value;$<HTMLSelectElement>('inspectionMode').value=value;$('inspectionLegend').hidden=value==='none';$('inspectionHint').textContent=value==='profit'?'Laba langsung ruangan hari terakhir, sebelum biaya bersama/pajak.':value==='occupancy'?'Hunian atau transaksi dibanding kapasitas pada laporan terakhir.':value==='productivity'?'Laporan hari terakhir · ? = belum ada laporan':value==='relax'?'Pilih fasilitas relaksasi untuk melihat zona radius.':value==='synergy'?'Bonus aktual · tema lantai pada label kiri.':value==='attention'?'! = membutuhkan perhatian; ruangan normal tanpa penanda.':value==='access'?'Akses dari lobi. Toko, hunian, dan fasilitas relaksasi memakai jalur umum.':'Angka = pemakaian / kebutuhan; — = tidak relevan atau belum dihitung.';renderContext();world?.drawInspection();}
$('inspectionMode').onchange=()=>{const v=$<HTMLSelectElement>('inspectionMode').value;if(INSPECTIONS.includes(v as Inspection)){if(v!=='none'){if(mode!=='view')setMode('view');setPanel(false);}setInspection(v as Inspection);closeViewTools(true);}};
$('inspectionClose').onclick=()=>setInspection('none');
const currentPolicy=()=>onlineMode()?(onlineView()?.economicPolicy??DEFAULT_POLICY):DEFAULT_POLICY;
const quote=(t:Target,at=Date.now())=>{
 const costs=modelQuote(t,currentPolicy().constructionCost,onlineMode()?onlineView()?.me?.research.technology:0);
 const support=onlineMode()&&t.kind==='room'?brandMaterialSupport(management.brandLicenses,t.type,costs.material,at):0;
 const global=onlineMode()&&t.kind==='room'?onlineView()?.marketPricing?.constructionUnits?.[t.type]??0:0;
 return constructionPayment(costs,support,global);
};
function placementCheck(t:Target,q:ReturnType<typeof quote>,at:number):Result{
 if(blocked||economy.bankrupt)return {ok:false,reason:'Gedung tidak dapat membangun.'};
 if(!onlineMode()){
  if(t.kind==='room'&&(licensedStore(t.type)||nationalRestaurant(t.type)||t.type===EXCLUSIVE_UNIT_ID))
   return {ok:false,reason:'Unit ini memerlukan gedung online aktif.'};
 }else{
  const member=onlineView()?.me;
  if(member?.status!=='active')return {ok:false,reason:'Gedung online belum aktif.'};
  if(t.kind==='room'){
   const required=permitForUnit(t.type);
   if(required&&!permitAllows(member.buildingPermit,t.type))return {ok:false,reason:`Unit ini memerlukan izin ${BUILDING_PERMITS[required]}.`};
   const reason=brandBuildProblem(game,member.management.brandLicenses,t.type,at);
   if(reason)return {ok:false,reason};
   if(!unlocked(member,t.type,at))return {ok:false,reason:t.type===EXCLUSIVE_UNIT_ID?'Unit ini diperoleh dari Pasar Paket.':'Ruangan belum diteliti.'};
   const partnership=member.management.brandLicenses?.[t.type]?.partnership;
   if(partnership&&at+q.seconds*1000>partnership.buildBy)
    return {ok:false,reason:'Pekerjaan tidak akan selesai sebelum tenggat kontrak.'};
  }
 }
 if(economy.global<q.global)return {ok:false,reason:'Saldo Global belum cukup untuk membangun unit.'};
 return checkStart(game,t,q.cost);
}

function setPanel(open:boolean){
 const previousWalls=effectiveWall();
 $('tools').hidden=!open;
 document.querySelector('.panel')!.classList.toggle('closed',!open);
 $('app').classList.toggle('building-open',open);
 $('collapse').setAttribute('aria-expanded',String(open));
 $('buildOpen').setAttribute('aria-pressed',String(open));
 $(open?'buildStatusSlot':'worldStatusSlot').append($('status'));
 $(open?'buildContextSlot':'worldContextSlot').append($('contextStrip'));
 $(open?'buildTutorialSlot':'towerTutorialSlot').append($('tutorialDock'));
 if(open){closeViewTools();updateBuildCounts();}
 world?.setLandGrid(open);
 syncTowerView();
 if(previousWalls!==effectiveWall())world?.draw();
}
type BuildPage='room'|'land'|'exterior';
let exteriorTab:'facade'|'billboard'='facade';
const editingBillboard=()=>mode==='exterior'&&exteriorTab==='billboard';
const exteriorEditable=()=>!visitor&&!blocked&&!economy.bankrupt&&(!onlineMode()||onlineView()?.me?.status==='active');
async function submitFacadeFinish(operation:Record<string,unknown>):Promise<Result>{
 if(!exteriorEditable())return {ok:false,reason:'Gedung belum dapat dikustomisasi.'};
 if(onlineMode())return await remote(operation)?{ok:true}:{ok:false,reason:$('onlineStatus').textContent||'Perubahan belum tersimpan.'};
 tick();
 if(!exteriorEditable())return {ok:false,reason:'Gedung belum dapat dikustomisasi.'};
 const previous=management.facade;
 const result=setFacadeFinish(management,operation.finish,{building:b,layout:operation.layout});
 if(!result.ok||!save()){
  management.facade=previous;
  return result.ok?{ok:false,reason:'Perubahan belum tersimpan. Coba lagi.'}:result;
 }
 refreshManagement();world?.draw();stats();
 return result;
}
const refreshFacadeFinish=mountFacadeFinish(()=>({
 available:!onlineMode()||onlineView()?.me?.status==='active',
 editable:exteriorEditable(),facade:management.facade,building:b,
}),submitFacadeFinish,asset);

const exteriorEditor=mountExteriorEditor($('exteriorPane'),$<HTMLDialogElement>('exteriorPicker'),()=>({
 saved:management.exterior,brands:displayBrandAds(),
 editable:exteriorEditable(),
}),focus=>{
 world?.draw();
 if(focus)world?.focusBillboards();
},async exterior=>{
 if(visitor||blocked||economy.bankrupt)return false;
 if(onlineMode())return remote({action:'editExterior',exterior});
 const previous=management.exterior;
 if(exterior)management.exterior=exterior;
 else delete management.exterior;
 if(save())return true;
 if(previous)management.exterior=previous;
 else delete management.exterior;
 return false;
});
const displayExterior=()=>visitor?visitor.exterior:economy.bankrupt?undefined:exteriorEditor.preview()??management.exterior;
const displayPromotion=()=>visitor?visitor.streetPromotion:economy.bankrupt?undefined:streetPromotion(management.effects,economy.day);
function openLicensePage(id:string){
 const store=licensedStore(id);
 if(!store)return;
 selectedLicenseLine=store.line;
 shopHub.open('licenses');
 const tile=document.querySelector<HTMLElement>(`[data-brand-store="${CSS.escape(id)}"] button`);
 tile?.scrollIntoView({block:'nearest'});
 tile?.focus({preventScroll:true});
 tile?.click();
}
function readStreetSign(role:SignRole){
 const dialog=document.createElement('dialog');
 dialog.className='manage-dialog brand-sign-dialog';
 const labels={brand:'Layar jenama',access:'Akses gedung',promotion:'Promosi di gedung',directory:'Direktori gerai'};
 dialog.setAttribute('aria-label',labels[role]);
 const header=el('header',undefined,'dialog-head');
 const close=action('×',()=>dialog.close());close.setAttribute('aria-label','Tutup papan');
 header.append(el('h2',labels[role]),close);
 dialog.append(header);
 const list=el('div',undefined,'brand-sign-list');
 const rooms=displayBuilding().rooms;
 const locate=(room:Room)=>{
  dialog.close();
  world?.jumpRoom(room);
  if(visitor)showVisitorRoom(room);
  else showRoom(room);
 };
 if(role==='access'){
  list.append(el('p','Pintu masuk, halte, dan terminal menghubungkan pengunjung dengan gerai yang siap melayani.'));
  for(const room of rooms.filter(r=>transitWingRoom(r)||r.f===0&&roomType(r.type)?.kind==='entry'))
   list.append(action(roomType(room.type)!.name,()=>locate(room)));
 }
 if(role==='promotion')list.append(el('p',displayPromotion()??'Promosi gedung belum dijadwalkan.'));
 for(const id of displayBrandAds()){
  const store=licensedStore(id);if(!store)continue;
  const room=rooms.find(r=>r.type===id);
  const publicRoom=visitor&&room?visitRoom(visitor,room):undefined;
  const open=room&&(visitor?publicRoom?.active:snapshot.rooms.get(roomKey(room))?.active);
  const label=room?`${store.brand} · ${floorName(room.f)} · ${open?'Siap melayani':'Sedang tutup'}`:`${store.brand} · Segera buka`;
  if(room)list.append(action(label,()=>locate(room)));
  else list.append(el('p',label));
 }
 dialog.append(list);
 $('app').append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
}
function openExteriorTab(tab:typeof exteriorTab){
 exteriorEditor.end();exteriorTab=tab;
 $('facadeTab').setAttribute('aria-pressed',String(tab==='facade'));
 $('billboardTab').setAttribute('aria-pressed',String(tab==='billboard'));
 $('exteriorPane').hidden=tab!=='billboard';
 $('facadePane').hidden=tab!=='facade';
 if(tab==='facade')refreshFacadeFinish();
 else exteriorEditor.begin();
 world?.draw();
 requestAnimationFrame(()=>{
  if(mode!=='exterior'||tab!==exteriorTab)return;
  if(tab==='billboard')world?.focusBillboards();
 });
}
$('facadeTab').onclick=()=>{if(exteriorTab!=='facade')openExteriorTab('facade');};
$('billboardTab').onclick=()=>{if(exteriorTab!=='billboard')openExteriorTab('billboard');};
function updateBuildCounts(){
 $('buildLandCapacity').textContent=$('landStat').textContent;
}
function showBuildPage(page:BuildPage){
 markNavigation(document.querySelectorAll<HTMLButtonElement>('[data-build-page]'),button=>button.dataset.buildPage===page);
 $('buildPane').hidden=page!=='room';
 $('exteriorTabs').hidden=page!=='exterior';
 $('landPane').hidden=page!=='land';
 $('tools').scrollTop=0;
}
const mobileBuild=matchMedia('(max-width:700px), (pointer:coarse) and (max-width:1000px)');
const buildCatalogDialog=$<HTMLDialogElement>('buildCatalogDialog');
const catalogHome=$('catalogWrap').parentElement!;
function showBuildCatalog(open:boolean){
 const wrap=$('catalogWrap'),modal=open&&mobileBuild.matches;
 if(modal){
  $('buildCatalogBody').append(wrap);
  wrap.hidden=false;
  if(!buildCatalogDialog.open){
   buildCatalogDialog.showModal();
   $('buildCatalogTitle').focus({preventScroll:true});
  }
 }else{
  if(buildCatalogDialog.open)buildCatalogDialog.close();
  if(wrap.parentElement!==catalogHome)catalogHome.append(wrap);
  wrap.hidden=!open;
 }
 $('app').classList.toggle('catalog-open',open&&!modal);
 $('buildHeading').textContent=mode==='structure'?'Struktur':mode==='remove'?'Bongkar':mode==='exterior'?'Kustomisasi':'Bangun';
 $('buildToolbar').hidden=open;
 $('toggleCatalog').textContent=mode==='view'?'Buka kategori fasilitas':mode==='room'?'Ganti ruangan':'Kembali ke Fasilitas';
 $('toggleCatalog').setAttribute('aria-expanded',String(open));
 if(!open)$('tools').scrollTop=0;
}
function setMode(m:Mode){
 if(visitor)return;
 const enteringExterior=m==='exterior'&&mode!=='exterior';
 if(mode==='exterior'&&m!=='exterior'){
  exteriorEditor.end();$('facadePane').hidden=true;$('exteriorPane').hidden=true;$('exteriorTabs').hidden=true;
 }
 if(m!=='view'){setInspection('none');showBuildPage(m==='exterior'?'exterior':'room');}
 mode=m;removalTool=undefined;focusStructure=undefined;focusRoom=undefined;choices=[];
 renderContext();showBuildCatalog(false);
 $('rangeWrap').hidden=m!=='structure';
 $('demolitionTools').hidden=m!=='remove';
 $('buildTip').hidden=m==='view';
 $('app').dataset.mode=m;
 const selectedRoom=roomType(selected);
 const wing=m==='room'&&transitWingSlot(selected)!==undefined;
 $('buildWing').hidden=!wing;
 $('buildTip').textContent=m==='room'&&selectedRoom?`${selectedRoom.name}. ${roomEffect(selectedRoom)}${wing?'':' Pilih petaknya di gedung.'}`
 :m==='structure'?'Ketuk petak kosong. Petak yang selesai bisa ditempati ruangan atau dilalui.'
 :m==='remove'?'Pilih alat bongkar.'
 :'Ketuk ruangan untuk melihat fungsi, status, dan kebutuhan.';
 updateDemolitionTools();
 if(enteringExterior){
  openExteriorTab(exteriorTab);
 }
 syncTowerView();
 world?.clearPreview();world?.draw();
 if(m==='exterior')$('status').hidden=true;
 else message(m==='structure'?'Pilih blok kosong untuk membangun struktur.':m==='room'?`Pilih lokasi ${roomType(selected)?.name}.${roomType(selected)?.height===2?' Klik lantai bawah fasilitas.':''}`:m==='remove'?'Pilih alat bongkar.':'Ketuk orang atau ruangan untuk melihat aktivitas.');}
function candidates(x:number,f:number,building=b){
 const room=roomAt(building,x,f),transport=visitor||transportVisible?transportAt(building,x,f):[];
 return visitor||!transportSelect?[...(room?[room]:[]),...transport]:[...transport,...(room?[room]:[])];
}
function renderContext(){
 const root=$('contextStrip'),meta=$('contextMeta'),operations=$('contextOperation');
 const detail=$('contextDetail'),remove=$<HTMLButtonElement>('contextRemove');
 const select=$<HTMLSelectElement>('contextChoice');
 const source=displayBuilding();
 choices=choices.map(candidate=>exactRoom(source,candidate.x,candidate.f,candidate.type)).filter((room):room is Room=>!!room);
 const selected=visitor?visitorFocus:focusRoom;
 const room=selected&&exactRoom(source,selected.x,selected.f,selected.type);
 if(!visitor)focusRoom=room;
 const cell=!visitor&&!room&&mode==='view'&&focusStructure&&source.cells.find(c=>c.x===focusStructure!.x&&c.f===focusStructure!.f);
 root.hidden=(!room&&!cell)||(mode!=='view'&&mode!=='remove');
 if(root.hidden)return;
 select.hidden=!room||choices.length<2;
 detail.hidden=!room;
 remove.hidden=!!visitor||!!room&&mode!=='remove';
 remove.disabled=blocked||economy.bankrupt||quickRemovalPending;
 if(room){
  const publicRoom=visitor&&visitRoom(visitor,room);
  const info=publicRoom?publicUnitStatus(publicRoom):ownUnitStatus(room);
  const type=roomType(room.type)!;
  $('contextName').textContent=type.name;
  $<HTMLImageElement>('contextImage').src=asset(unitTransportArt(type,transportRole(room)));
  const top=info.status;
  const diagnostic=!visitor&&roomMark(inspection,room,snapshot,economy,ownCurrency());
  const signature=JSON.stringify([roomLocation(room),top,info.issues.length,mode,info.primary?.label,diagnostic]);
  if(meta.dataset.summary!==signature){
   meta.dataset.summary=signature;
   meta.replaceChildren(el('span',roomLocation(room)),unitCue(top));
   if(info.issues.length>1){
    const more=el('span','+'+(info.issues.length-1),'unit-context-count');
    more.title=(info.issues.length-1)+' masalah lain';
    meta.append(more);
   }
   if(diagnostic){
    const measure=el('span',diagnostic.label,'unit-context-measure');
    measure.title=diagnostic.detail;
    measure.setAttribute('aria-label',diagnostic.detail+' · '+diagnostic.label);
    meta.append(measure);
   }
   operations.replaceChildren();
   if(info.primary&&mode==='view')operations.append(unitButton({...info.primary,run:()=>{
    if(!visitor&&focusRoom)ownUnitStatus(focusRoom).primary?.run();
   }},'unit-primary'));
   operations.hidden=!operations.childElementCount;
  }
  const choicesKey=choices.map(roomKey).join('|');
  if(select.dataset.choices!==choicesKey){
   select.dataset.choices=choicesKey;
   select.replaceChildren(...choices.map(candidate=>new Option(
    roomType(candidate.type)!.name+' · '+floorName(candidate.f)+(isFrontTransport(candidate.type)?' → '+floorName(candidate.f+1):''),roomKey(candidate),
   )));
  }
  select.value=roomKey(room);
 }else if(cell){
  delete meta.dataset.summary;
  operations.replaceChildren();
  operations.hidden=true;
  $('contextName').textContent='Struktur kosong';
  meta.textContent=floorName(cell.f)+' · Blok '+(cell.x+1);
  $<HTMLImageElement>('contextImage').src=asset(STRUCTURE_ASSET);
 }
}
function chooseAt(x:number,f:number){choices=candidates(x,f);focusRoom=transportSelect?choices.find(r=>isFrontTransport(r.type))??choices[0]:choices[0];focusStructure=!focusRoom&&!transportSelect?b.cells.find(c=>c.x===x&&c.f===f):undefined;renderContext();world?.draw();if(!focusRoom&&!focusStructure)message(transportSelect?'Tidak ada tangga/eskalator pada posisi ini.':`${floorName(f)} · Blok ${x+1} · ${b.cells.some(c=>c.x===x&&c.f===f)?'Struktur kosong':'Belum dibangun'}`);}
$('contextChoice').onchange=()=>{
 const chosen=choices.find(room=>roomKey(room)===$<HTMLSelectElement>('contextChoice').value);
 if(visitor)visitorFocus=chosen;
 else focusRoom=chosen;
 renderContext();world?.draw();
};
$('contextDetail').onclick=()=>{if(visitor){if(visitorFocus)showVisitorRoom(visitorFocus);return;}if(focusRoom)showRoom(focusRoom);};
$('contextClose').onclick=()=>{visitorFocus=undefined;focusStructure=undefined;focusRoom=undefined;choices=[];renderContext();world?.draw();};
$('contextRemove').onclick=async()=>{if(visitor||blocked||economy.bankrupt||quickRemovalPending)return;
 if(focusStructure&&!focusRoom){openDemolition([{kind:'structure',x:focusStructure.x,f:focusStructure.f}]);return;}
 if(!focusRoom)return;const target={...focusRoom};tick();const r=exactRoom(b,target.x,target.f,target.type);if(!r||!confirm(`Hancurkan ${roomType(r.type)?.name} di ${floorName(r.f)}, blok ${r.x+1}? Biaya tidak dikembalikan. Struktur dan objek lain tetap. ${facility(roomType(r.type)!)?.kind==='storage'?' Stok gudang dikembalikan ke pemasok tanpa uang pengganti.':''}`))return;if(visitor||blocked||economy.bankrupt)return;const button=$<HTMLButtonElement>('contextRemove');if(button.disabled)return;quickRemovalPending=true;button.disabled=true;try{if(onlineMode()){if(!await remote({action:'remove',x:r.x,f:r.f,type:r.type}))return;}else{const result=removeRoom(b,r.x,r.f,r.type);if(!result.ok){message(result.reason,true);return;}world?.finish(result,'Objek dihancurkan. Struktur dan layer lain tetap.');}if(focusRoom?.x===r.x&&focusRoom.f===r.f&&focusRoom.type===r.type){focusRoom=undefined;choices=[];}renderContext();world?.draw();}finally{quickRemovalPending=false;button.disabled=blocked||economy.bankrupt;}};
function updateLayerControls(){
 const transport=$('transportToggle'),layer=$('layerSelect');
 transport.setAttribute('aria-pressed',String(transportVisible));
 transport.title=transportVisible?'Sembunyikan jalur transportasi':'Tampilkan jalur transportasi';
 layer.setAttribute('aria-pressed',String(transportSelect));
 layer.title=transportSelect?'Lapisan transportasi dipilih':'Lapisan ruangan dipilih';
 setGameIcon(layer,transportSelect?'transportLayer':'roomLayer');
 focusRoom=undefined;focusStructure=undefined;choices=[];renderContext();world?.draw();
}
$('transportToggle').onclick=()=>{transportVisible=!transportVisible;if(!transportVisible)transportSelect=false;updateLayerControls();};
$('layerSelect').onclick=()=>{transportSelect=!transportSelect;if(transportSelect)transportVisible=true;updateLayerControls();};
let catalogResearchSignature='';
function brandedOutlets(){
 return [...game.building.rooms.map(room=>room.type),
  ...game.jobs.flatMap(job=>job.target.kind==='room'?[job.target.type]:[])].filter(id=>licensedStore(id));
}
function catalogSignature(view=onlineView()){
 return JSON.stringify([view?.me?.buildingPermit,view?.me?.research,view?.me?.unitUnlocks,view?.me?.economy.report?.day,view?.me?.packUnlocks,view?.brandLicenses,brandedOutlets(),currentPolicy().constructionCost,view?.marketPricing?.constructionUnits,!!management.resources,ownCurrency().code]);
}
function selectBuildRoom(id:string){
 selected=id;
 const type=roomType(id);
 if(type)buildCategory=facilityCatalogPlacement(type).category;
 $('catalog').querySelectorAll<HTMLButtonElement>('[data-room]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.room===selected)));
 setMode('room');
 const slot=transitWingSlot(selected);
 if(slot!==undefined){
  world?.jumpRoom({x:slot,f:0,type:selected});
  $('buildWing').focus({preventScroll:true});
 }else $('toggleCatalog').focus({preventScroll:true});
}
type BuildCategory=keyof typeof FACILITY_CATEGORIES;
const buildCategories=[
 {id:'operations',label:'Operasional & utilitas',icon:'power',hint:'Listrik, air, petugas, dan logistik'},
 {id:'housing',label:FACILITY_CATEGORIES.housing,icon:'housing',hint:'Kos, studio, dan apartemen'},
 {id:'access',label:FACILITY_CATEGORIES.access,icon:'access',hint:'Lift, tangga, dan eskalator'},
 {id:'business',label:FACILITY_CATEGORIES.business,icon:'business',hint:'Kuliner, toko, dan jasa'},
 {id:'public',label:FACILITY_CATEGORIES.public,icon:'brand',hint:'Lobi, toilet, dan informasi'},
 {id:'relaxation',label:FACILITY_CATEGORIES.relaxation,icon:'relax',hint:'Taman, ruang santai, dan olahraga'},
 {id:'transport',label:FACILITY_CATEGORIES.transport,icon:'transport',hint:'Halte, stasiun, dan terminal'},
] as const satisfies readonly {id:BuildCategory;label:string;icon:GameIcon;hint:string}[];
let buildCategory:BuildCategory|undefined;

function showBuildCategory(category?:BuildCategory){
 const previous=buildCategory;
 buildCategory=category;
 renderCatalog();
 $('tools').scrollTop=0;
 $('buildCatalogBody').scrollTop=0;
 const focus=!category&&previous?$('buildCategories').querySelector<HTMLElement>(`[data-build-category="${previous}"]`):null;
 (focus??$('buildCategoryTitle')).focus({preventScroll:true});
}
function openFacilityCatalog(){
 setMode('view');
 showBuildPage('room');
 showBuildCatalog(true);
 showBuildCategory();
}
function renderCatalog(){
 const member=onlineView()?.me;
 const available=CATALOG.filter(type=>type.id!==LARGE_TERMINAL&&permitAllows(member?.buildingPermit,type.id))
  .map(t=>({t,placement:facilityCatalogPlacement(t)}));
 const availableCategories=new Set(available.map(item=>item.placement.category));
 for(const card of $('buildCategories').querySelectorAll<HTMLElement>('[data-build-category]')){
  card.hidden=!availableCategories.has(card.dataset.buildCategory as BuildCategory);
 }
 if(buildCategory&&!availableCategories.has(buildCategory))buildCategory=undefined;
 const category=buildCategory;
 $('buildFacilityMenu').hidden=!!category;
 $('buildFacilityItems').hidden=!category;
 $('buildCategoryBack').hidden=!category;
 $('buildCategoryTitle').textContent=buildCategories.find(item=>item.id===category)?.label??'Kategori fasilitas';
 const width=$<HTMLSelectElement>('widthFilter').value;
 $('buildCatalogTitle').textContent=member?.buildingPermit?BUILDING_PERMITS[member.buildingPermit]+' · Katalog Fasilitas':'Katalog Fasilitas';
 $('buildResearchLink').hidden=member?.status!=='active'||blocked;
 catalogResearchSignature=catalogSignature();
 const catalog=$('catalog');
 catalog.replaceChildren();
 if(!category)return;
 const onlyUnlocked=$<HTMLInputElement>('onlyUnlocked').checked;
 const now=Date.now();
 const lockReason=(id:string)=>{
  if(id===EXCLUSIVE_UNIT_ID&&(!member||!unlocked(member,id,now)))return 'Hadiah eksklusif Pasar Paket';
  if(licensedStore(id))return brandBuildProblem(game,member?.management.brandLicenses,id,now);
  if(member?!unlocked(member,id,now):nationalRestaurant(id)){
   const milestone=unitMilestone(id,member?.buildingPermit);
   return milestone?`${milestone.label}${milestone.research?' atau riset':''}`:'Butuh penelitian';
  }
 };
 const catalogGroups=FACILITY_CATALOG_GROUPS[category];
 const items=available.flatMap(({t,placement})=>{
  if(category!==placement.category)return [];
  if(width!=='all'&&Number(width)!==t.width)return [];
  const reason=lockReason(t.id);
  return onlyUnlocked&&reason?[]:[{t,placement,reason}];
 }).sort((a,b)=>(a.placement.group?catalogGroups.indexOf(a.placement.group):catalogGroups.length)
              -(b.placement.group?catalogGroups.indexOf(b.placement.group):catalogGroups.length));
 const mobile=mobileBuild.matches;
 catalog.className=mobile?'store-grid store-grid-wide mobile-build-grid':'catalog';
 $('catalogCount').textContent=items.length?`${items.length} fasilitas`:'';
 const showGroups=new Set(items.map(item=>item.placement.group)).size>1;
 for(const [i,{t,placement,reason}] of items.entries()){
  if(showGroups&&(i===0||placement.group!==items[i-1].placement.group)){
   catalog.append(el('h4',placement.group?.name??'Lainnya','build-result-group'));
  }
  const milestone=reason&&unitMilestone(t.id,member?.buildingPermit);
  const progress=milestone&&Math.min(milestone.required,unitMilestoneProgress(t.id,member?.economy.report));
  const size=`${t.width} blok${t.height===2?' × 2 lantai':''}`;
  const plot=transitPlot(t.id);
  const q=quote({kind:'room',type:t.id,x:0,f:0});
  const price=plot?localMoney(plot.cost):buildPaymentText(q.cost,q.global);
  const choose=()=>{
   if(!reason){selectBuildRoom(t.id);return;}
   const store=licensedStore(t.id);
   const page=store?'licenses':t.id===EXCLUSIVE_UNIT_ID?'packs':'research';
   if(store)selectedLicenseLine=store.line;
   if(page==='research'){
    const filters=researchFilters[member?.buildingPermit??'shared'];
    Object.assign(filters,{search:t.name,group:'all',method:'all',done:false});
   }
   openLinkedPanel(buildCatalogDialog,$<HTMLDialogElement>('shopDialog'),()=>shopHub.open(page),'Katalog Fasilitas');
  };
  if(mobile){
   const tile=shopTile({id:`build-${t.id}`,name:t.name,art:unitArt(t.asset),price,mark:reason?'Terkunci':undefined,wide:true,tone:'research'});
   tile.trigger.dataset.room=t.id;
   const tiers=utilityLevelIcons(t,!!management.resources);
   if(tiers.children.length)tile.trigger.append(tiers);
   tile.trigger.onclick=()=>{
    const detail=openStoreDetail(tile.trigger,{name:t.name,art:unitArt(t.asset),wide:true,tone:'research'});
    const facts=el('dl');
    facts.append(el('dt','Ukuran'),el('dd',size),el('dt',plot||q.global?'Biaya awal':'Perkiraan biaya awal'),el('dd',price));
    if(facility(t)?.groundOnly)facts.append(el('dt','Lokasi'),el('dd',transitWingSlot(t.id)!==undefined?'Sayap kiri · L1':'Khusus lantai 1'));
    detail.body.append(facts,el('p',roomEffect(t)),buildingEffects(t,1,!!management.resources,false));
    const utility=utilityPreview(t,1,!!management.resources,true);
    if(utility.children.length){
     const expand=el('details',undefined,'store-detail-section');
     expand.append(el('summary','Rincian utilitas'),el('p','Kebutuhan pada level 1 saat beban penuh.'),utility);
     detail.body.append(expand);
    }
    if(reason)detail.status.textContent=reason;
    if(milestone)detail.body.append(el('p',`Rekap terakhir · ${progress} / ${milestone.required}`,'manage-note'));
    if(!milestone||milestone.research)detail.actions.append(shopButton(reason?'Lihat cara membuka':'Pilih ruangan',()=>{detail.close(false);choose();}));
   };
   catalog.append(tile.root);
   continue;
  }
  const button=document.createElement('button');
  button.type='button';
  button.dataset.room=t.id;
  button.title=roomEffect(t);
  button.dataset.width=String(t.width);
  button.classList.toggle('research-locked',!!reason);
  button.setAttribute('aria-pressed',String(t.id===selected));
  const img=document.createElement('img');
  img.src=asset(unitArt(t.asset));
  img.className='catalog-sprite';
  img.alt='';
  img.loading='lazy';
  button.append(img,el('span',t.name,'catalog-room-name'));
  if(placement.section)button.append(el('small',placement.section.name,'catalog-room-category'));
  button.append(el('small',`${size} · ${price}${plot||q.global?'':'+'}`,'catalog-price'),buildingEffects(t,1,!!management.resources,false));
  const utilities=utilityPreview(t,1,!!management.resources);
  if(utilities.childElementCount)button.append(utilities);
  if(facility(t)?.groundOnly)button.append(el('small',transitWingSlot(t.id)!==undefined?'Sayap kiri · L1':'Khusus lantai 1'));
  if(reason)button.append(el('small',reason,'lock-label'));
  button.onclick=milestone&&!milestone.research?()=>{
   const detail=openStoreDetail(button,{name:t.name,art:unitArt(t.asset),wide:true,tone:'research'});
   detail.body.append(el('p',milestone.label),el('p',`Rekap terakhir · ${progress} / ${milestone.required}`,'manage-note'));
  }:choose;
  catalog.append(button);
 }
 if(!items.length)catalog.append(el('p','Tidak ada fasilitas yang cocok.','build-result-group'));
}
function buildCategoryCard(label:string,hint:string,icon:GameIcon,activate:()=>void){
 const card=document.createElement('button');
 card.type='button';card.onclick=activate;
 card.className='build-category-card';
 const copy=el('span'),chevron=el('span','›','build-category-chevron');
 copy.append(el('strong',label),el('small',hint));
 chevron.setAttribute('aria-hidden','true');
 card.append(gameIcon(icon),copy,chevron);
 return card;
}
const categoriesRoot=$('buildCategories');
categoriesRoot.append(buildCategoryCard('Struktur','Petak lantai untuk membangun','structure',()=>{
 setMode('structure');
 $('rangeBuild').focus({preventScroll:true});
}));
for(const {id,label,icon,hint} of buildCategories){
 const card=buildCategoryCard(label,hint,icon,()=>showBuildCategory(id));
 card.dataset.buildCategory=id;
 categoriesRoot.append(card);
}
$('buildDemolish').onclick=()=>{
 setMode('remove');
 $('demolitionTools').querySelector('button')?.focus({preventScroll:true});
};
$('buildCategoryBack').onclick=()=>showBuildCategory();
for(const id of ['onlyUnlocked','widthFilter']){
 $(id).addEventListener('change',()=>renderCatalog());
}
$('buildCatalogClose').onclick=()=>{
 showBuildCatalog(false);
 $('toggleCatalog').focus({preventScroll:true});
};
$('buildResearchLink').onclick=()=>{
 openLinkedPanel(buildCatalogDialog,$<HTMLDialogElement>('shopDialog'),()=>shopHub.open('research'),'Katalog Fasilitas');
};
buildCatalogDialog.addEventListener('close',()=>{
 if(buildCatalogDialog.open||$('catalogWrap').parentElement===catalogHome)return;
 showBuildCatalog(false);
 $('toggleCatalog').focus({preventScroll:true});
});
buildCatalogDialog.addEventListener('cancel',event=>{
 if(!buildCategory)return;
 event.preventDefault();
 showBuildCategory();
});
mobileBuild.addEventListener('change',()=>{
 if(buildCatalogDialog.open||!$('catalogWrap').hidden)showBuildCatalog(true);
 renderCatalog();
});
renderCatalog();
$('buildWing').onclick=()=>{
 const slot=transitWingSlot(selected);
 if(slot===undefined||visitor||mode!=='room')return;
 const existing=roomAt(b,slot,0);
 if(existing){world?.jumpRoom(existing);showRoom(existing);}
 else showTransitUnlock(selected);
};
$('toggleCatalog').onclick=()=>{
 if(mode!=='room'){openFacilityCatalog();return;}
 showBuildCatalog(true);
 world?.clearPreview();
 showBuildCategory(buildCategory);
};
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-build-page]'))button.onclick=()=>{
 const page=button.dataset.buildPage as BuildPage;
 if(page==='land'){setMode('view');showBuildPage('land');}
 else if(page==='exterior')setMode('exterior');
 else openFacilityCatalog();
};
const demolitionNames={room:'Bongkar ruang',structure:'Bongkar struktur',layer:'Bongkar lapis'} as const;
const demolitionHints={
 room:'Ketuk toko, hunian, atau fasilitas yang ingin dibongkar.',
 structure:'Ketuk petak struktur kosong dari ujung kolom.',
 layer:'Ketuk tangga, eskalator, atau segmen lift yang ingin dibongkar.',
} as const;
function updateDemolitionTools(){
 for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-demolish]'))
  button.setAttribute('aria-pressed',String(mode==='remove'&&button.dataset.demolish===removalTool));
}
for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-demolish]')){
 button.onclick=()=>{
  setMode('remove');
  removalTool=button.dataset.demolish as DemolitionTarget['kind'];
  $('buildTip').textContent=demolitionHints[removalTool];
  updateDemolitionTools();
  world?.draw();
 };
}
function chooseDemolition(x:number,f:number){
 if(!removalTool||!$('catalogWrap').hidden||blocked||economy.bankrupt)return;
 if(removalTool==='structure'){
  openDemolition([{kind:'structure',x,f}]);return;
 }
 const room=roomAt(b,x,f);
 const candidates=removalTool==='room'?(room&&!isTransportLayer(room.type)?[room]:[])
  :[...transportAt(b,x,f),...(room&&isTransportLayer(room.type)?[room]:[])];
 if(!candidates.length){
  message(removalTool==='room'?'Tidak ada ruang di petak ini.':'Tidak ada tangga, eskalator, atau lift di petak ini.',true);
  return;
 }
 const kind=removalTool;
 openDemolition(candidates.map(r=>({kind,x:r.x,f:r.f,type:r.type})));
}
const demolitionDialog=$<HTMLDialogElement>('demolitionDialog');
const demolitionSegment=$<HTMLSelectElement>('demolitionSegment');
const demolitionConfirm=$<HTMLButtonElement>('demolitionConfirm');
let demolitionOptions:DemolitionTarget[]=[];
function demolitionLabel(target:DemolitionTarget){
 const position=`${floorName(target.f)} · Blok ${target.x+1}`;
 return target.kind==='structure'?`Struktur · ${position}`:`${roomType(target.type)?.name??'Objek'} · ${position}`;
}
function renderDemolition(){
 const target=demolitionOptions[Number(demolitionSegment.value)];
 if(!target)return;
 $('demolitionTitle').textContent=demolitionNames[target.kind];
 $('demolitionTarget').textContent=demolitionLabel(target);
 $('demolitionDetail').textContent=target.kind==='structure'?'Lahan tetap milikmu. Biaya pembangunan tidak dikembalikan.'
  :target.kind==='layer'?'Segmen ini dihapus dari jaringan akses gedung. Biaya pembangunan tidak dikembalikan.'
  :facility(roomType(target.type)!)?.kind==='storage'?'Stok gudang dikembalikan ke pemasok tanpa penggantian biaya.'
  :'Petak bisa dibangun kembali. Biaya pembangunan tidak dikembalikan.';
 const check=checkDemolition(game,target);
 const view=onlineView(),impact=$('demolitionJobs');
 const unit=target.kind==='room'?roomKey(target):undefined;
 const shop=view?.people?.shops.find(entry=>roomKey(entry.room)===unit);
 const employed=new Set([...(shop?.staff.map(person=>person.id)??[]),...(view?.jobMarket?.hires.filter(h=>h.owned&&roomKey(h.room)===unit).map(h=>h.resident)??[])]).size;
 const applications=view?.jobMarket?.openings.find(entry=>roomKey(entry.room)===unit)?.applications.length??0;
 const workers=unit&&target.kind==='room'&&roomType(target.type)?.kind==='housing'?
  view?.people?.residents.filter(person=>person.home===unit&&view.jobMarket?.hires.some(job=>job.resident===person.id)).length??0:0;
 impact.hidden=!(employed||applications||workers);
 impact.textContent=[employed?`${employed} penempatan pegawai akan berakhir.`:'',applications?`${applications} lamaran akan ditutup.`:'',
  workers?`${workers} penghuni bekerja perlu unit hunian pengganti.`:''].filter(Boolean).join(' ');
 $('demolitionStatus').hidden=check.ok;
 $('demolitionStatus').textContent=check.ok?'':check.reason;
 demolitionConfirm.disabled=!check.ok||quickRemovalPending||blocked||economy.bankrupt;
}
function openDemolition(targets:DemolitionTarget[]){
 if(quickRemovalPending||demolitionDialog.open||visitor||blocked||economy.bankrupt)return;
 demolitionOptions=targets;
 demolitionSegment.replaceChildren(...targets.map((target,i)=>new Option(demolitionLabel(target),String(i))));
 $('demolitionChoice').hidden=targets.length<2;
 renderDemolition();
 demolitionDialog.showModal();
}
demolitionSegment.onchange=renderDemolition;
$('demolitionClose').onclick=$('demolitionCancel').onclick=()=>demolitionDialog.close();
demolitionConfirm.onclick=async()=>{
 const target=demolitionOptions[Number(demolitionSegment.value)];
 if(!target||quickRemovalPending||visitor||blocked||economy.bankrupt)return;
 tick();
 renderDemolition();
 if(demolitionConfirm.disabled)return;
 quickRemovalPending=true;
 demolitionConfirm.disabled=true;
 try{
  if(onlineMode()){
   if(!await remote({action:'demolish',...target})){
    $('demolitionStatus').hidden=false;
    $('demolitionStatus').textContent=$('status').textContent||'Objek belum dibongkar.';
    return;
   }
  }else{
   const result=demolish(game,target);
   if(!result.ok){renderDemolition();return;}
   world?.finish(result,'Pembongkaran selesai.');
  }
  demolitionDialog.close();
 }finally{
  quickRemovalPending=false;
  if(demolitionDialog.open)demolitionConfirm.disabled=!checkDemolition(game,target).ok;
 }
};
initBuildResize(document.querySelector<HTMLElement>('.panel')!,$<HTMLButtonElement>('buildResize'));
$('collapse').onclick=()=>{const open=$('tools').hidden;setPanel(open);if(!open){setMode('view');if(document.activeElement===$('collapse'))$('buildOpen').focus();}};setPanel(false);
const CELL=128, GROUND=0;
const buildGridOpen=()=>!visitor&&!$('tools').hidden;
const expansionCell=({x,f}:Cell)=>buildGridOpen()&&x===b.land&&f===0&&b.land<MAX_LAND;
function currentLandQuote(count:number){
 return landPurchaseQuote(game,count,onlineMode()?onlineView()?.marketPricing?.landPermitFees:undefined);
}
function buildPaymentText(local:number,global:number){
 if(!global)return localMoney(local);
 const amount=formatCurrency(global,GLOBAL_CURRENCY);
 return local?`${localMoney(local)} + ${amount}`:amount;
}
function updateLandShortcut(){
 const cost=currentLandQuote(1);
 $('landShortcutRow').hidden=cost===null;
 if(cost)setMoneyText($('landShortcut'),`Beli satu blok · ${buildPaymentText(cost.local,cost.global)}`);
 $<HTMLButtonElement>('landShortcut').disabled=blocked||economy.bankrupt||(onlineMode()&&onlineView()?.me?.status!=='active');
}
const yFor=(f:number)=>GROUND-(f+1)*CELL;
const fAt=(y:number)=>-Math.floor(y/CELL)-1;
class Tower extends Phaser.Scene {
 private scenery!:Phaser.GameObjects.Graphics;
 private environment!:TowerAtmosphere;
 private ambient=atmosphere(12);
 private rainAt=0;
 private rainShelter=new Set<string>();
 private sheltered=(x:number,y:number)=>y<0&&this.rainShelter.has(key(Math.floor(x/CELL),fAt(y)));
 private structureShade!:Phaser.GameObjects.Graphics;
 private litFloors:Cell[]=[];
 private streetLights:number[]=[];
 private lastSky=0;
 private landscapePools=new Map<string,Phaser.GameObjects.Image[]>();
 private landscapeStamp='';
 private roofIcon?:Phaser.GameObjects.Image;
 private wallFacade!:TowerFacade;
 private wallInteriorMask?:Phaser.Display.Masks.GeometryMask;
 private wallInteriorClip?:Phaser.GameObjects.Graphics;
 private displayedWall:WallMode='interior';
 private openWallFloor=0;
 private roomOnView(floor:number){return floorVisible(floor)&&wallFloorVisible(this.displayedWall,this.openWallFloor,floor);}
 private exposeFloor(floor:number){
  if(floor<0||this.openWallFloor===floor)return;
  this.openWallFloor=floor;
  if(effectiveWall()==='mixed')this.draw();
 }
 private clipInterior(land:number){
  if(this.displayedWall!=='interior'){
   this.wallInteriorClip??=this.make.graphics({x:0,y:0},false);
   this.wallInteriorMask??=this.wallInteriorClip.createGeometryMask();
   const height=(MAX_FLOOR+5)*CELL;
   const edge=land*CELL;
   const clip=this.wallInteriorClip.clear().fillStyle(0xffffff);
   clip.fillRect(-CELL*8,0,edge+CELL*16,yFor(MIN_FLOOR)+CELL*3);
   clip.fillRect(-CELL*8,-height,CELL*8,height).fillRect(edge,-height,CELL*8,height);
   if(this.displayedWall==='mixed')clip.fillRect(0,yFor(this.openWallFloor),edge,CELL);
  }
  for(const layer of [this.layer,this.front,this.people,this.queueLayer,this.glow,this.roomPeople]){
   if(!layer)continue;
   if(this.displayedWall==='interior')layer.clearMask();
   else if(this.wallInteriorMask)layer.setMask(this.wallInteriorMask);
  }
 }
 private landscapeRows(id:string,texture:string,positions:{x:number;y:number}[],w:number,h:number,depth:number,tint:number,alpha=1){
  if(this.failed.has(texture))return;let pool=this.landscapePools.get(id);if(!pool){pool=[];this.landscapePools.set(id,pool);}
  for(const [i,p] of positions.entries()){let image=pool[i];if(!image){image=this.add.image(p.x,p.y,texture).setOrigin(0).setDepth(depth);pool.push(image);}image.setTexture(texture).setPosition(p.x,p.y).setDisplaySize(w,h).setTint(tint).setAlpha(alpha).setVisible(true);}
  for(let i=positions.length;i<pool.length;i++)pool[i].setVisible(false);
 }
 private paintLandscape(h:number,now:number,district:number){
  const c=this.cameras.main,a=c.getWorldPoint(0,0),z=c.getWorldPoint(c.width,c.height);
  const drift=this.motion?Math.floor(now/1200):0,ambient=this.ambient;
  const stamp=[drift,Math.round(a.x/4),Math.round(a.y/4),Math.round(z.x/4),Math.round(z.y/4),district,Math.round(h*12),Math.round(ambient.weather.overcast*24)].join(':');
  if(stamp===this.landscapeStamp)return;
  this.landscapeStamp=stamp;
  const row=(id:string,key:string,y:number,w:number,height:number,depth:number,shift=0,tint=ambient.tint,alpha=1)=>
   this.landscapeRows(id,key,y+height>a.y&&y<z.y?repeatPositions(a.x,z.x,w,shift).map(x=>({x,y})):[],w,height,depth,tint,alpha);
  const cloudY=a.y+Math.max(12,(z.y-a.y)*.06),mist=ambient.weather.overcast;
  const cloud=colorMix(ambient.tint,0x8b99b5,mist*.73);
  row('broad-clouds','im-clouds',cloudY+24,1500,335,-.95,a.x*.32+drift*.42+560,cloud,ambient.cloud*(.29+mist*.29));
  row('clouds','im-clouds',cloudY,1024,230,-.9,a.x*.57+drift*1.25,cloud,ambient.cloud*(1-ambient.night*.66));
  const panorama=`im-panorama-${district}`;
  if(this.textures.exists(panorama)){
   const frame=this.textures.getFrame(panorama),height=CELL*3.35;
   row('panorama',panorama,-height,Math.round(height*frame.width/frame.height),height,-.65,a.x*.21,
    colorMix(0xffffff,0x717f94,ambient.night*.78+mist*.16));
   this.landscapeRows('far',`im-far-${district}`,[],0,0,-.8,0xffffff);
   this.landscapeRows('grove',`im-grove-${district}`,[],0,0,-.6,0xffffff);
  }else{
   // Hide a previously loaded panorama when a district texture is missing.
   for(const image of this.landscapePools.get('panorama')??[])image.setVisible(false);
   row('far',`im-far-${district}`,-320,1024,320,-.8,a.x*.27,ambient.tint,1-ambient.night*.48-mist*.12);
   row('grove',`im-grove-${district}`,-192,1024,192,-.6,a.x*.12,ambient.tint,1-ambient.night*.36-mist*.15);
  }
  row('grass',`im-grass-${district}`,-8,256,16,.12);
  row('paving','im-paving',5,256,17,.13);
  const promenade=!visitor&&streetVisible();
  this.landscapeRows('far-sidewalk','im-paving',promenade&&a.y<184&&z.y>140?repeatPositions(a.x,z.x,256).map(x=>({x,y:140})):[],256,44,.165,ambient.tint);
  this.landscapeRows('far-verge',`im-grass-${district}`,promenade&&a.y<250&&z.y>232?repeatPositions(a.x,z.x,256).map(x=>({x,y:232})):[],256,18,.165,ambient.tint);
  const soil:{x:number;y:number}[]=[];
  for(let y=Math.max(22,22+Math.floor((a.y-22)/256)*256);y<Math.min(z.y,1558);y+=256)
   for(const x of repeatPositions(a.x,z.x,256))soil.push({x,y});
  this.landscapeRows('soil','im-soil',soil,256,256,.1,ambient.tint);
  const lamps=this.streetLights.filter(x=>x+24>a.x&&x-24<z.x&&z.y>-110&&a.y<18).map(x=>({x:x-24,y:-110}));
  this.landscapeRows('street-lamps','im-lamp',lamps,48,128,.18,ambient.tint);
  const icon=$<HTMLImageElement>('districtHud'),path=immersionPath('icon',district);
  if(icon.dataset.path!==path){icon.src=asset(path);icon.dataset.path=path;}
  icon.hidden=!onlineView()?.me;
  icon.title=onlineView()?.districts[district]?.name??'Distrik';
 }
 private lastScale='';
 private grid!:Phaser.GameObjects.Graphics;
 private landMarker!:Phaser.GameObjects.Text;
 private landCoin!:Phaser.GameObjects.Image;
 private lastLandTap?:{column:number;at:number};
 private gridLand?:number;
 setLandGrid(open:boolean){
  if(!open)this.lastLandTap=undefined;
  this.drawLandGrid();
 }
 private revealExpansion(){
  const c=this.cameras.main;
  const right=c.getWorldPoint(c.width,0).x;
  const bottom=c.getWorldPoint(0,c.height).y,top=c.getWorldPoint(0,0).y;
  const edge=b.land*CELL;
  const margin=c.width>700?146:32;
  const needed=edge+CELL+margin/c.zoom;
  if(top<yFor(0)+CELL/2&&bottom>=0&&right+CELL>=edge&&right<needed)c.scrollX+=needed-right;
 }
 private drawLandGrid(){
  if(!this.grid||!this.landMarker||!this.landCoin)return;
  const g=this.grid;
  g.clear();
  this.landMarker.setVisible(false);
  this.landCoin.setVisible(false);
  const focused=this.lastLandTap?.column===b.land;
  const hint=focused?`Blok ${b.land+1} dipilih · ketuk lagi`:'Ketuk dua kali blok emas';
  if($('landTapHint').textContent!==hint)$('landTapHint').textContent=hint;
  if(!buildGridOpen()||mode==='exterior'||buildCatalogDialog.open){this.gridLand=undefined;return;}
  if(this.gridLand!==b.land&&b.land<MAX_LAND)this.revealExpansion();
  this.gridLand=b.land;

  // A single line per boundary keeps the world visible behind the grid, even
  // at maximum land and at the lowest zoom.
  const left=0,right=b.land*CELL,top=yFor(MAX_FLOOR),bottom=effectiveBasement()==='street'?0:yFor(MIN_FLOOR)+CELL;
  for(const [stroke,color,alpha] of [[5,0x395653,.73],[2,0xf5f2d6,.88]]){
   g.lineStyle(stroke,color,alpha);
   g.beginPath();
   for(let x=0;x<=b.land;x++){
    g.moveTo(x*CELL,top);
    g.lineTo(x*CELL,bottom);
   }
   for(let f=(effectiveBasement()==='street'?-1:MIN_FLOOR-1);f<=MAX_FLOOR;f++){
    g.moveTo(left,yFor(f));
    g.lineTo(right,yFor(f));
   }
   g.strokePath();
  }
  const px=right,cost=currentLandQuote(1),y=yFor(0);
  if(cost===null)return;
  g.fillStyle(0xe8b452,focused?.36:.18).fillRect(px+2,y+2,CELL-4,CELL-4);
  for(let p=4;p<CELL-4;p+=24){
   const end=Math.min(p+14,CELL-4);
   for(const [stroke,color] of [[8,0x614b2b],[4,0xffdc76]]){
    g.lineStyle(stroke,color,1).lineBetween(px+p,y+4,px+end,y+4);
    g.lineBetween(px+p,y+CELL-4,px+end,y+CELL-4);
    g.lineBetween(px+4,y+p,px+4,y+end);
    g.lineBetween(px+CELL-4,y+p,px+CELL-4,y+end);
   }
  }
  const currency=ownCurrency();
  this.landMarker.setPosition(px+CELL/2,y+CELL*.32).setText(`Beli lahan\n${currencyLabel(cost.local,currency)}${cost.global?`\n+ ${formatCurrency(cost.global,GLOBAL_CURRENCY)}`:''}`).setVisible(true);
  this.landCoin.setTexture('coin-'+currency.code).setVisible(true);
 }
 private tapExpansion(column:number,at:number){
  const double=this.lastLandTap?.column===column&&at-this.lastLandTap.at<=600;
  this.lastLandTap=double?undefined:{column,at};
  this.drawLandGrid();
  if(double)showLandOrder(1);
 }
 private shell!:Phaser.GameObjects.Graphics;
 private highlight!:Phaser.GameObjects.Graphics;
 private layer!:Phaser.GameObjects.Container;
 private front!:Phaser.GameObjects.Container;
 private selectedOutline!:Phaser.GameObjects.Graphics;
 private gestures=new CameraGesture();
 private failed=new Set<string>();
 private people!:Phaser.GameObjects.Container;
 private outsideWalkers!:Phaser.GameObjects.Container;
 private frontage!:TowerFrontage;
 private duty!:TowerDuty;
 private queueLayer!:Phaser.GameObjects.Container;
 private queueActors!:TowerQueueActors;
 private roomPeople!:Phaser.GameObjects.Container;
 private roomActors=new Map<string,{room:Room;image:Phaser.GameObjects.Image;character:number;seed:number;x:number;y:number;
  wide:boolean;office?:boolean;resident?:string;employee?:string;profile?:ResidentProfile;work?:Room;worksElsewhere?:boolean;activity?:RoomActivity;trip?:ResidentTrip;out?:Pick<PersonCard,'activity'|'place'|'headingTo'>}>();
 private roomActorScope?:string;
 private visitorWalkers!:VisitorWalkers;
 private npcBubbles!:NpcBubbles;
 private queueVisitors=new Map<string,{image:Phaser.GameObjects.Image;card:PersonCard;resident?:string}>();
 private supportPeople:{image:Phaser.GameObjects.Image;card:PersonCard}[]=[];
 private previousQueueSales:Record<string,number>={};
 private queueSaleDay?:number;
 private walkers:{sprite:Phaser.GameObjects.Image;journey:Journey;offset:number;character:number;worker:boolean;origin:Room;target:Room;street:boolean;side:1|-1;returning?:boolean;arrived?:boolean}[]=[];
 private buildVisuals:{id:number;image:Phaser.GameObjects.Image[];text:Phaser.GameObjects.Text;worker?:Phaser.GameObjects.Image;character:number;x:number;y:number}[]=[];
 private taskVisuals:{image:Phaser.GameObjects.Image;ends:number;icon:BubbleIcon;repairSeed?:number}[]=[];
 private repairSparks!:Phaser.GameObjects.Graphics;
 private roleBadges:{badge:Phaser.GameObjects.Text;role:TransportRole;front:boolean}[]=[];
 private lockedTransitLabels:Phaser.GameObjects.Container[]=[];
 private roomImages:{room:Room;image:Phaser.GameObjects.Image}[]=[];
 private classicArtRequests=new Set<string>();
 private unitArtRefreshQueued=false;
 private shutters!:TowerShutters;
 private lastHour=-1;
 private liftImages=new Map<string,{image:Phaser.GameObjects.Image;role:TransportRole}>();
 private readonly motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
 private get motion(){return !this.motionPreference.matches;}
 
 private planSignature='';
 private transportMotion!:Phaser.GameObjects.Graphics;
 private glow!:Phaser.GameObjects.Graphics;
 private escalators:Room[]=[];
 private eventScope?:string|object;
 private previousEvents?:ReturnType<typeof towerEventChanges>['state'];
 private previousRefills?:Record<string,number>;
 private previousLevels?:Record<string,number>;
 private previousReportDay?:number;
 private bursts:{image:Phaser.GameObjects.Image;start:number;frames:number;text?:Phaser.GameObjects.Text;y:number;floor:number;rise:number;textOffset:number}[]=[];
 private burstLayer!:Phaser.GameObjects.Container;
 private addBurst(x:number,y:number,kind:string,frames:number,options:{label?:string;delay?:number;size?:number;rise?:number;floor?:number}={}){
  if(!this.motion||this.bursts.length>=24||this.failed.has('fx-'+kind))return;
  const {label,delay=0,size=44,rise=35,floor=fAt(y)}=options;
  const image=this.add.image(x,y,'fx-'+kind,frames?0:undefined).setDisplaySize(size,size).setVisible(delay===0);
  const textOffset=size/2+9;
  const text=label?this.add.text(x,y-textOffset,label,{fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',color:'#fff1b0',stroke:'#5b4734',strokeThickness:3}).setOrigin(.5).setVisible(false):undefined;
  this.burstLayer.add(text?[image,text]:[image]);
  this.bursts.push({image,text,start:Date.now()+delay,frames,y,floor,rise,textOffset});
 }
 private syncTowerEvents(visibleRooms:Room[],newRooms:string[]){
  if(visitor)return;
  const {state,events}=towerEventChanges(this.previousEvents,b,economy,management.resources,newRooms,environmentNow(Date.now()));
  this.previousEvents=state;
  if(!this.motion||economy.bankrupt||blocked||document.hidden||viewScale()!=='tower')return;
  let shown=0,feverShown=0;
  for(const event of events){
   let floor:number,position:number;
   if(event.kind==='structure'){
    floor=event.floor;
    position=event.x*CELL;
   }else{
    const room=visibleRooms.find(r=>roomKey(r)===event.room);
    if(!room||!transportVisible&&isFrontTransport(room.type))continue;
    floor=room.f;
    position=(room.x+roomType(room.type)!.width*(event.kind==='moveIn'?.35:.5))*CELL-streetWingOffset(room);
   }
   if(!floorVisible(floor))continue;
   const y=yFor(floor)+(event.kind==='moveIn'?.68:.48)*CELL;
   if(!this.cameras.main.worldView.contains(position,y))continue;
   if(event.kind==='fever'&&feverShown>=3)continue;
   const delay=shown++*180,options={delay,floor};
   switch(event.kind){
    case 'structure':
    case 'room': {
     const label=event.kind==='structure'&&event.count>1?`${fmt(event.count)} blok selesai`:'Konstruksi selesai';
     this.addBurst(position,yFor(floor)+CELL*.72,'debu_konstruksi',8,{...options,size:66,rise:-8});
     this.addBurst(position,y,'bintang_kilap',5,{...options,delay:delay+220,size:52,label});
     break;
    }
    case 'delivery':
     this.addBurst(position,y,'kiriman-tiba',0,{...options,size:46,label:`Kiriman +${fmt(event.count)} unit`});
     break;
    case 'moveIn':
     this.addBurst(position,y,'hati_kepuasan',8,{...options,size:50,label:`${fmt(event.count)} penghuni masuk`});
     break;
    case 'repair':
     this.addBurst(position,y,'indikator_pemulihan',5,{...options,size:48,label:'Perbaikan selesai'});
     break;
    case 'fever':
     this.addBurst(position,y,'bintang_kilap',5,{...options,size:50,label:feverShown++===0?'Mall Fever':undefined});
     break;
   }
   if(shown>=6)break;
  }
 }

 private effects:{image:Phaser.GameObjects.Image;frames:number;phase:number;kind:string;room?:Room}[]=[];
 private overlay!:Phaser.GameObjects.Container;
 private unitMarkers!:ReturnType<typeof mountUnitMarkers>;
 private hoverImage!:Phaser.GameObjects.Image;
 private ghost!:Phaser.GameObjects.Image;
 private inspectLayer!:Phaser.GameObjects.Container;
 private addEffect(x:number,y:number,kind:string,frames:number,room?:Room){if(!this.motion||this.effects.length>=36||this.failed.has('fx-'+kind)||room&&!this.roomOnView(room.f))return;const image=this.add.image(x,y,'fx-'+kind,0).setDisplaySize(52,52).setDepth(7);this.overlay.add(image);this.effects.push({image,frames,phase:(x+y+100000)%1700,kind,room});}


 constructor(){super('tower');}
 preload(){
 preloadStatusBubbles(this,asset);
 preloadExterior(this,asset);
 preloadShutters(this,asset);
 preloadDutyEffects(this,asset);
 for(const [key,path] of Object.entries(TOWER_FACADE_ASSETS))this.load.image(key,asset(path));
 for(let district=0;district<DISTRICTS.length;district++)this.load.image(`im-panorama-${district}`,asset(districtPanoramaPath(district)));
 for(const currency of [LOCAL_CURRENCY,...DISTRICT_CURRENCIES])
  this.load.image('coin-'+currency.code,asset(currencyArt(currency)));
 for(const [kind,frame] of Object.entries(streetFleet))this.load.spritesheet('wing-'+kind,asset('district-transit/'+kind+'.webp'),frame);for(const t of IMMERSION_TEXTURES)this.load.image(t.key,asset(t.path));for(const district of DISTRICTS.keys())this.load.image('im-icon-'+district,asset(immersionPath('icon',district)));this.load.on('progress',(v:number)=>{($('loadProgress') as HTMLProgressElement).value=v;$('loadPercent').textContent=Math.round(v*100)+'%';});this.load.on('loaderror',(file:Phaser.Loader.File)=>this.failed.add(file.key));this.load.image('structure',asset(STRUCTURE_ASSET));this.load.spritesheet(NPC_TEXTURE,asset(NPC_ASSET),{frameWidth:NPC_FRAME_SIZE,frameHeight:NPC_FRAME_SIZE});for(const t of CATALOG)this.load.image(t.id,asset(t.asset));for(const [name,path] of Object.entries({...TRANSPORT_TEXTURES,...PUBLIC_LIFT_TEXTURES}))this.load.image(name,asset(path));
 for(const n of ['kerangka_perancah','konstruksi_papan','konstruksi_terpal','kosong_jendela_kota','kosong_ubin_abu'])this.load.image('floor-'+n,asset('paket_dasar_lantai_1_blok_22/128x128/'+n+'.png'));
 for(const n of ['dipilih','valid','tidak_valid'])this.load.image('marker-'+n,asset('paket_ui_apartemen_jilid5/penanda/'+n+'.png'));
 for(const n of ['debu_konstruksi','kilau_pendapatan','hati_kepuasan','percikan_air','bintang_kilap','koin_lokal','level_up','pop_interaksi','indikator_pemulihan','uap'])this.load.spritesheet('fx-'+n,asset('paket_partikel_apartemen_vol1/spritesheet_64/'+n+'.png'),{frameWidth:64,frameHeight:64});
 this.load.image('fx-kiriman-tiba',asset(GAME_ICONS.shipmentArrived));
 if(unitArtStyle()==='classic')for(const room of displayBuilding().rooms){
  if(transitWingRoom(room))continue;
  const type=roomType(room.type);
  if(type)this.roomArtworkTexture(type,transportRole(room));
 }
 for(const n of ['peringatan'])this.load.image('thought-'+n,asset('paket_ui_apartemen_jilid2_HUD/ikon/'+n+'.png'));}

 create(){world=this;this.unitMarkers=mountUnitMarkers($('unitMarkers'),openUnitDiagnosis);this.cameras.main.setBackgroundColor('#c7e2e5');this.environment=new TowerAtmosphere(this);this.wallFacade=new TowerFacade(this,CELL);this.scenery=this.add.graphics();this.grid=this.add.graphics().setDepth(1);this.landMarker=this.add.text(0,0,'',{align:'center',fontFamily:'system-ui',fontSize:'17px',fontStyle:'bold',color:'#fff1bd',backgroundColor:'#674b28',padding:{left:26,right:5,top:3,bottom:3}}).setOrigin(.5).setDepth(6).setVisible(false);this.landCoin=this.add.image(0,0,'coin-L').setDepth(6.1).setVisible(false);this.shell=this.add.graphics().setDepth(1.5);this.layer=this.add.container(0,0).setDepth(2);this.shutters=new TowerShutters(this,CELL,yFor);this.front=this.add.container(0,0).setDepth(3);this.transportMotion=this.add.graphics();this.front.add(this.transportMotion);this.glow=this.add.graphics().setDepth(3.2);this.people=this.add.container(0,0).setDepth(4);this.outsideWalkers=this.add.container().setDepth(4.89);this.frontage=new TowerFrontage(this,CELL,asset);this.duty=new TowerDuty(this,CELL);this.npcBubbles=new NpcBubbles(this);this.visitorWalkers=new VisitorWalkers(this,CELL,yFor,this.npcBubbles);this.queueLayer=this.add.container(0,0).setDepth(4.5);this.selectedOutline=this.add.graphics().setDepth(5);this.highlight=this.add.graphics().setDepth(6);this.overlay=this.add.container(0,0).setDepth(7);this.repairSparks=this.add.graphics().setDepth(7.1).setName('repair-action-sparks');this.burstLayer=this.add.container(0,0).setDepth(9);this.hoverImage=this.add.image(0,0,'marker-valid').setOrigin(0).setDepth(8).setVisible(false);this.ghost=this.add.image(0,0,'structure').setOrigin(0).setDepth(5.6).setAlpha(.62).setVisible(false);this.inspectLayer=this.add.container(0,0).setDepth(8.5);this.input.addPointer(1);this.input.mouse?.disableContextMenu();this.focusTower();this.draw();stats();if(!blocked)save();setMode('view');if(this.failed.size){const notice=$('loadErrors');notice.textContent=`${this.failed.size} aset gagal dimuat: ${[...this.failed].slice(0,8).join(', ')}. Periksa public/assets.`;notice.hidden=false;$('loadDismiss').hidden=false;$('loadHeading').textContent='Aset belum lengkap';message(`Gagal memuat ${this.failed.size} aset. Periksa folder public/assets.`,true);}else {$('loadingScreen').hidden=true;if(saveWarning)message(saveWarning,true);}
  // Pointer capture keeps drag coherent when the pointer leaves the canvas.
  // Native pointer events cover mouse, pen and touch with one gesture state.
  const canvas=this.game.canvas as HTMLCanvasElement,region=$('world');
  const markerAt=(event:PointerEvent)=>(event.target as HTMLElement).closest<HTMLButtonElement>('[data-unit-marker]');
  const point=(e:PointerEvent|WheelEvent):ScreenPoint=>{const r=canvas.getBoundingClientRect(),c=this.cameras.main;return {x:(e.clientX-r.left)*c.width/Math.max(1,r.width),y:(e.clientY-r.top)*c.height/Math.max(1,r.height)};};
  let rangePointer:number|undefined,rangeFirst:Cell|undefined;
  let billboardPointer:number|undefined;
  const cancelEdit=()=>{
   billboardPointer=undefined;
   this.clearPreview();
  };
  const clear=()=>{
   rangePointer=undefined;rangeFirst=undefined;
   cancelEdit();
   this.gestures.reset();
  };
  const leave=()=>{if(!this.gestures.active)this.clearPreview();};
  const down=(e:PointerEvent)=>{
   if(e.button!==0||viewScale()!=='tower')return;
   const marker=markerAt(e),p=point(e),cell=this.location(p);
   if(!marker)e.preventDefault();
   this.clearPreview();
   if(this.gestures.active){
    rangePointer=undefined;rangeFirst=undefined;
    cancelEdit();
   }else if(editingBillboard()&&exteriorEditable()&&this.billboardHit(p)){
    billboardPointer=e.pointerId;
   }else if(!visitor&&mode==='structure'&&$<HTMLInputElement>('rangeBuild').checked
     &&floorVisible(cell.f)&&transitWingSlotAt(cell.x,cell.f)===undefined&&!expansionCell(cell)){
    rangePointer=e.pointerId;rangeFirst=cell;this.previewRange(cell,cell);
   }
   this.gestures.start(e.pointerId,p);
   try{(marker??canvas).setPointerCapture(e.pointerId);}catch{}
  };
  const move=(e:PointerEvent)=>{
   const p=point(e),action=this.gestures.move(e.pointerId,p);
   if(billboardPointer===e.pointerId){
    if(editingBillboard()&&action?.kind==='pan')this.previewBillboardZones(p);
    return;
   }
   if(rangePointer===e.pointerId&&rangeFirst&&mode==='structure'){this.previewRange(rangeFirst,this.location(p));return;}
   if(action?.kind==='pan'||action?.kind==='pinch'){
    const c=this.cameras.main;
    c.setScroll(c.scrollX-action.dx/c.zoom,c.scrollY-action.dy/c.zoom);
    this.clampCamera();
    if(action.kind==='pinch')this.zoomBy(action.factor,action.anchor.x,action.anchor.y,false);
    this.clearPreview();
   }else if(!this.gestures.active&&e.pointerType==='mouse')this.hover(p);
  };
  const up=(e:PointerEvent)=>{
   const p=point(e),action=this.gestures.end(e.pointerId,p);
   const available=!onlinePermitPending()&&viewScale()==='tower'&&!document.querySelector('dialog[open]');
   if(billboardPointer===e.pointerId){
    billboardPointer=undefined;
    this.clearPreview();
    if(available&&editingBillboard()){
     if(action?.kind==='tap')this.tap(p,e.timeStamp);
     else{
      const slot=this.billboardZoneAt(p);
      if(slot)exteriorEditor.selectSlot(slot);
     }
    }
    return;
   }
   if(rangePointer===e.pointerId&&rangeFirst){
    const first=rangeFirst,last=this.location(p);
    rangePointer=undefined;rangeFirst=undefined;this.clearPreview();
    if(!visitor&&mode==='structure'&&available)showRangeOrder(first,last);
    return;
   }
   if(action?.kind==='tap'&&available){
    const marker=markerAt(e);
    if(marker){
     marker.focus({preventScroll:true});
     openUnitDiagnosis(marker.dataset.unitMarker!);
    }else if(!this.inspectPersonAt(action.point))this.tap(action.point,e.timeStamp);
   }
   this.clearPreview();
  };
  const cancel=(e:PointerEvent)=>{
   if(billboardPointer===e.pointerId)cancelEdit();
   if(rangePointer===e.pointerId){rangePointer=undefined;rangeFirst=undefined;this.clearPreview();}
   this.gestures.end(e.pointerId,point(e),true);
  };
  const wheel=(e:WheelEvent)=>{
   if(viewScale()!=='tower')return;
   e.preventDefault();
   const p=point(e);
   this.zoomBy(e.deltaY>0?.86:1.16,p.x,p.y,mode!=='exterior');
   this.clearPreview();
  };
  const context=(e:Event)=>e.preventDefault();
  region.addEventListener('pointerdown',down);region.addEventListener('pointermove',move);region.addEventListener('pointerup',up);region.addEventListener('pointercancel',cancel);region.addEventListener('lostpointercapture',cancel);region.addEventListener('pointerleave',leave);region.addEventListener('wheel',wheel,{passive:false});region.addEventListener('contextmenu',context);window.addEventListener('blur',clear);
  this.events.once('shutdown',()=>{region.removeEventListener('pointerdown',down);region.removeEventListener('pointermove',move);region.removeEventListener('pointerup',up);region.removeEventListener('pointercancel',cancel);region.removeEventListener('pointerleave',leave);region.removeEventListener('lostpointercapture',cancel);region.removeEventListener('wheel',wheel);region.removeEventListener('contextmenu',context);window.removeEventListener('blur',clear);});
  let width=this.cameras.main.width,height=this.cameras.main.height;
  this.scale.on('resize',()=>{
   const camera=this.cameras.main;
   camera.centerOn(camera.scrollX+width/2,camera.scrollY+height/2);
   width=camera.width;height=camera.height;
   this.clampCamera();this.draw();
  });
  const parent=new ResizeObserver(()=>{
   if(this.scale.getParentBounds())this.scale.refresh();
  });
  parent.observe($('world'));
  this.events.once('shutdown',()=>parent.disconnect());
 }
 resumeView(){this.lastLandTap=undefined;this.drawLandGrid();this.clampCamera();this.lastSky=0;this.landscapeStamp='';}
 focusTower(){
  const cells=displayBuilding().cells.filter(cell=>floorVisible(cell.f));
  const camera=this.cameras.main,canvas=this.game.canvas.getBoundingClientRect();
  if(!cells.length||!canvas.height){this.home();return;}
  const left=Math.min(...cells.map(cell=>cell.x))*CELL;
  const right=(Math.max(...cells.map(cell=>cell.x))+1)*CELL;
  const roof=yFor(Math.max(...cells.map(cell=>cell.f)))-CELL*(this.displayedWall==='interior'?.25:1.55);
  const street=Math.max(0,yFor(Math.min(...cells.map(cell=>cell.f)))+CELL)+CELL*.9;
  const fromScreen=camera.height/canvas.height;
  const hudBottom=document.querySelector('.hud')!.getBoundingClientRect().bottom;
  const top=Phaser.Math.Clamp((hudBottom-canvas.top)*fromScreen+12,12,camera.height*.4);
  const bottom=camera.height-18;
  const viewHeight=Math.max(1,bottom-top);
  const viewWidth=Math.max(1,camera.width-(camera.width<700?36:100));
  const zoom=Phaser.Math.Clamp(Math.min(viewWidth/(right-left),viewHeight/(street-roof)),.2,1.05);
  // Keep the entrance visible if a very tall tower does not fit at minimum zoom.
  const centerY=street-Math.min(street-roof,viewHeight/zoom)/2+(camera.height-top-bottom)/(2*zoom);
  camera.setZoom(zoom);
  camera.centerOn((left+right)/2,centerY);
  this.clampCamera();
 }
 home(){
  this.exposeFloor(0);
  const b=displayBuilding(),c=this.cameras.main,narrow=c.width<700||c.height>c.width;
  const usable=narrow?c.width-12:Math.max(250,c.width-60);
  const signs=this.billboards();
  const transitLeft=visitor?Math.min(0,...b.rooms.filter(transitWingRoom).map(r=>r.x-STREET_WING_OFFSET/CELL)):LEFT_TRANSIT_EDGE-STREET_WING_OFFSET/CELL;
  const left=Math.min(transitLeft*CELL,signs?.left??0),right=Math.max(b.land*CELL,signs?.right??0);
  const zoom=Phaser.Math.Clamp(usable/(right-left+100),left<0?.18:.25,.8);
  c.setZoom(zoom);
  const rise=narrow?25/zoom:20/zoom;
  const center=(right+left)/2,visible=usable/(2*zoom);
  const x=signs?Phaser.Math.Clamp(center,signs.right-visible,signs.left+visible):center;
  c.centerOn(x,-CELL/2+rise);
  this.clampCamera();
 }
 private billboards(){return exteriorLayout(displayBuilding(),CELL,!visitor,displayBrandAds(),displayExterior(),displayPromotion());}
 private billboardZones(){
  const current=exteriorEditor.preview();
  if(!current)return [];
  const model=billboardModel(current.model)!;
  return (Object.keys(EXTERIOR_SLOTS) as ExteriorSlot[]).flatMap(slot=>{
   if(!fitsExteriorSlot(model,slot))return [];
   const layout=exteriorLayout(b,CELL,true,displayBrandAds(),{...current,slot});
   return layout?[{slot,layout}]:[];
  });
 }
 private billboardHit(p:ScreenPoint){
  const signs=this.billboards(),point=this.cameras.main.getWorldPoint(p.x,p.y);
  return signs?.signs.find(sign=>point.x>=sign.x&&point.x<=sign.x+sign.width&&point.y>=sign.y&&point.y<=sign.y+sign.height);
 }
 private billboardZoneAt(p:ScreenPoint){
  const {x,y}=this.cameras.main.getWorldPoint(p.x,p.y);
  const pad=CELL*.4;
  return this.billboardZones().find(({layout:{main}})=>x>=main.x-pad&&x<=main.x+main.width+pad
   &&y>=main.y-pad&&y<=main.y+main.height+pad)?.slot;
 }
 private previewBillboardZones(p:ScreenPoint){
  this.clearPreview();
  const over=this.billboardZoneAt(p);
  for(const {slot,layout:{main}} of this.billboardZones()){
   this.brackets(this.highlight,main.x,main.y,main.width,main.height,
    over===slot?0x60e2b1:0xffdd8d,true);
  }
 }
 focusBillboards(){
  if(!this.cameras?.main)return;
  const zones=this.billboardZones().map(({layout})=>layout),c=this.cameras.main;
  if(!zones.length)return;
  const left=Math.min(...zones.map(sign=>sign.left)),right=Math.max(...zones.map(sign=>sign.right));
  const top=Math.min(...zones.map(sign=>sign.top)),bottom=Math.max(...zones.map(sign=>sign.bottom));
  const zoom=Phaser.Math.Clamp(Math.min((c.width-24)/(right-left),(c.height-76)/(bottom-top)),.2,.95);
  c.setZoom(zoom);
  c.centerOn((left+right)/2,(top+bottom)/2-25/zoom);
  this.clampCamera();
 }
 clampCamera(){const c=this.cameras.main;const centerX=c.scrollX+c.width/2,centerY=c.scrollY+c.height/2;
 const signs=this.billboards();
 const x=Phaser.Math.Clamp(centerX,Math.min(CELL*(LEFT_TRANSIT_EDGE-2),signs?.left??0),Math.max(MAX_LAND*CELL+CELL*2,signs?.right??0));const y=Phaser.Math.Clamp(centerY,yFor(MAX_FLOOR)-CELL*2,yFor(MIN_FLOOR)+CELL*3);c.centerOn(x,y);}
 zoomBy(factor:number,x?:number,y?:number,allowScale=true){const c=this.cameras.main;const px=x??c.width/2,py=y??c.height/2;const before={x:c.scrollX+c.width/2+(px-c.width/2)/c.zoom,y:c.scrollY+c.height/2+(py-c.height/2)/c.zoom};if(allowScale&&factor<1&&c.zoom<=.21){changeScale('district');return;}const z=Phaser.Math.Clamp(c.zoom*factor,.2,1.6); // Camera transforms use center origin; preserve anchor analytically.
  const targetX=before.x-(px-c.width/2)/z,targetY=before.y-(py-c.height/2)/z;c.setZoom(z);c.centerOn(targetX,targetY);this.clampCamera();}
 refreshFacade(){const c=this.cameras.main;
  if(effectiveBasement()==='street'&&c.scrollY+c.height/2>0)c.centerOn(c.scrollX+c.width/2,-CELL/2);
  this.landscapeStamp='';this.lastSky=0;this.draw();
 }
 jumpRoom(r:Room){if(!floorVisible(r.f))setBasementMode('cutaway');this.exposeFloor(r.f);const t=roomType(r.type)!;this.cameras.main.centerOn((r.x+t.width/2)*CELL-streetWingOffset(r),yFor(r.f+(t.height??1)-1)+(t.height??1)*CELL/2);this.clampCamera();this.clearPreview();}
 focusAccess(cell:Cell){
  if(!floorVisible(cell.f))setBasementMode('cutaway');
  this.exposeFloor(cell.f);
  const camera=this.cameras.main;
  camera.setZoom(Math.max(camera.zoom,.65));
  camera.centerOn((cell.x+.5)*CELL,yFor(cell.f)+CELL/2);
  this.clampCamera();
  const pulse=this.add.graphics().setDepth(22);
  this.brackets(pulse,cell.x*CELL,yFor(cell.f),CELL,CELL,0xffc56a,true);
  this.time.delayedCall(4200,()=>pulse.destroy());
 }
 jumpFloor(f:number){if(!floorVisible(f))setBasementMode('cutaway');this.exposeFloor(f);const b=displayBuilding();const c=this.cameras.main;c.centerOn(b.land*CELL/2,yFor(f)+CELL/2);this.clampCamera();this.clearPreview();}
 moveFloor(delta:number){const c=this.cameras.main;if(delta<0&&effectiveBasement()==='street'&&c.scrollY+c.height/2+CELL>=0)setBasementMode('cutaway');c.scrollY-=delta*CELL;this.clampCamera();this.exposeFloor(fAt(c.scrollY+c.height/2));}
 private location(p:ScreenPoint){const c=this.cameras.main;const v={x:c.scrollX+c.width/2+(p.x-c.width/2)/c.zoom,y:c.scrollY+c.height/2+(p.y-c.height/2)/c.zoom};const f=fAt(v.y);
 const wingX=Math.floor((v.x+STREET_WING_OFFSET)/CELL);
 const slot=v.x<0?transitWingSlotAt(wingX,f):undefined;
 return {x:Math.floor(v.x/CELL),f,wingX,slot};}
 clearPreview(){this.highlight?.clear();this.hoverImage?.setVisible(false);this.ghost?.setVisible(false);if($('placementHint'))$('placementHint').hidden=true;}
 private roomArtworkTexture(type:RoomType,role:TransportRole,frame=0){
  const normal=transportTexture(type,role,frame);
  const path=unitArtStyle()==='classic'&&classicUnitArt(transportAsset(type,role,frame));
  if(!path)return normal;
  const key='unit-classic:'+path;
  if(this.textures.exists(key))return key;
  if(!this.classicArtRequests.has(key)){
   this.classicArtRequests.add(key);
   const image=new Image();
   image.onload=()=>{
    this.textures.addImage(key,image);
    if(this.unitArtRefreshQueued||unitArtStyle()!=='classic')return;
    this.unitArtRefreshQueued=true;
    requestAnimationFrame(()=>{
     this.unitArtRefreshQueued=false;
     this.refreshUnitArtwork();
    });
   };
   image.src=asset(path);
  }
  return normal;
 }
 refreshUnitArtwork(){
  const update=(image:Phaser.GameObjects.Image,type:RoomType,role:TransportRole)=>{
   const next=this.roomArtworkTexture(type,role);
   if(image.texture.key===next||!this.textures.exists(next))return;
   const {displayWidth,displayHeight}=image;
   image.setTexture(next).setDisplaySize(displayWidth,displayHeight);
  };
  for(const {room,image} of this.roomImages){
   if(transitWingRoom(room))continue;
   const type=roomType(room.type);
   if(type&&(type.kind!=='lift'||!this.liftImages.has(key(room.x,room.f))))update(image,type,transportRole(room));
  }
  const preview=mode==='room'&&this.ghost?.visible?roomType(selected):undefined;
  if(preview)update(this.ghost,preview,'public');
 }
 private hover(p:ScreenPoint){this.clearPreview();if(visitor||mode==='view'||mode==='remove'||mode==='exterior'||!$('catalogWrap').hidden)return;const {x,f}=this.location(p);if(!floorVisible(f)||!inLand(b,x,f)||mode==='room'&&transitWingSlot(selected)!==undefined)return;const base=target(x,f),t=base.kind==='room'&&base.type==='lift'?{...base,role:transportRole(liftShaft(game,base)[0]??base)}:base,type=t.kind==='room'?roomType(t.type):undefined,w=type?.width??1,h=type?.height??1,at=Date.now(),q=quote(t,at),check=placementCheck(t,q,at),color=check.ok?0x3cbf91:0xea7764;const texture=type&&t.kind==='room'?this.roomArtworkTexture(type,transportRole(t)):'structure';const tex=this.failed.has(texture)?type?.id??'structure':texture;if(!this.failed.has(tex))this.ghost.setTexture(tex).setPosition(x*CELL,yFor(f+h-1)).setDisplaySize(w*CELL,h*CELL).setTint(check.ok?0xffffff:0xffaaaa).setVisible(true);this.brackets(this.highlight,x*CELL,yFor(f+h-1),w*CELL,h*CELL,color,true);const marker=check.ok?'marker-valid':'marker-tidak_valid';if(!this.failed.has(marker))this.hoverImage.setTexture(marker).setPosition(x*CELL,yFor(f+h-1)).setDisplaySize(w*CELL,h*CELL).setVisible(true);setMoneyText($('placementHint'),`${nameFor(t)} · ${floorName(f)} / ${x+1} · ${check.ok?`${buildPaymentText(q.cost,q.global)} · ${constructionDuration(q.seconds)}`:check.reason}`);$('placementHint').classList.toggle('invalid',!check.ok);$('placementHint').hidden=false;}
 private previewRange(a:Cell,z:Cell){this.clearPreview();if(!floorVisible(z.f))return;const cells=structureRange(a,z,b.land),p=rangePlan(a,z);for(const c of cells)this.brackets(this.highlight,c.x*CELL,yFor(c.f),CELL,CELL,p.ok?0x3cbf91:0xea7764,true);setMoneyText($('placementHint'),p.ok?`${cells.length} blok · ${ownCurrency().code} ${fmt(p.local)} · ${constructionDuration(p.seconds)}`:p.reason);$('placementHint').classList.toggle('invalid',!p.ok);$('placementHint').hidden=false;}
 drawInspection(){if(!this.inspectLayer)return;this.inspectLayer.removeAll(true);if(visitor||inspection==='none'||viewScale()!=='tower')return;const g=this.add.graphics();this.inspectLayer.add(g);const label=(x:number,y:number,text:string,color:number,align=.5)=>{const coin=inspection==='profit'&&/\d/.test(text)&&!this.failed.has('coin-'+ownCurrency().code);const obj=this.add.text(x,y,text,{fontFamily:'system-ui',fontSize:'16px',fontStyle:'bold',color:'#ffffff',backgroundColor:'#'+color.toString(16).padStart(6,'0'),stroke:'#273d38',strokeThickness:2,padding:{left:coin?21:4,right:4,top:2,bottom:2}}).setOrigin(align,.5);this.inspectLayer.add(obj);if(coin)this.inspectLayer.add(this.add.image(x-obj.width*align+10,y,'coin-'+ownCurrency().code).setDisplaySize(15,15));};
 if(inspection==='relax'&&focusRoom&&this.roomOnView(focusRoom.f)&&roomType(focusRoom.type)?.kind==='relaxation'){const st=snapshot.rooms.get(roomKey(focusRoom));if(st?.active&&!economy.bankrupt){for(const c of relaxationCells(b,focusRoom,st.level)){if(!this.roomOnView(c.f))continue;g.fillStyle(0x66c9aa,c.strength*.28).fillRect(c.x*CELL+2,yFor(c.f)+2,CELL-4,CELL-4);g.lineStyle(2,0x63c9ab,c.strength).strokeRect(c.x*CELL+2,yFor(c.f)+2,CELL-4,CELL-4);}}}
 for(const r of b.rooms){if(!this.roomOnView(r.f))continue;const front=isFrontTransport(r.type);if(front&&!transportVisible)continue;const mark=roomMark(inspection,r,snapshot,economy,ownCurrency());if(!mark)continue;const t=roomType(r.type)!,x=r.x*CELL-streetWingOffset(r),y=yFor(r.f+(t.height??1)-1),w=t.width*CELL,h=(t.height??1)*CELL,c=inspectionColors[mark.tone];if(!front){g.fillStyle(c,.22).fillRect(x+2,y+2,w-4,h-4);g.lineStyle(3,c,.92).strokeRect(x+2,y+2,w-4,h-4);}label(front?x+w-22:x+w/2,front?y+h-24:y+24,mark.label,c);if(inspection==='attention'&&!this.failed.has('thought-peringatan'))this.inspectLayer.add(this.add.image(x+w-17,y+48,'thought-peringatan').setDisplaySize(30,30));}
 if(inspection==='synergy')for(const [f,v] of snapshot.floors){if(!this.roomOnView(f))continue;label(-14,yFor(f)+CELL/2,`${floorName(f)} · ${v.theme} ${Math.round(v.share*100)}% · +${v.bonus}%`,v.bonus?inspectionColors.good:inspectionColors.neutral,1);}
 }
 private overlayGraphics(){const g=this.add.graphics();this.overlay.add(g);return g;}
 private brackets(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,color:number,fill=false){if(fill)g.fillStyle(color,.13).fillRect(x,y,w,h);const k=15;g.lineStyle(4,color,1);for(const [px,py,dx,dy] of [[x+3,y+3,1,1],[x+w-3,y+3,-1,1],[x+3,y+h-3,1,-1],[x+w-3,y+h-3,-1,-1]]){g.lineBetween(px,py,px+dx*k,py);g.lineBetween(px,py,px,py+dy*k);}}
 private tap(p:ScreenPoint,at:number){
  if(mode==='room'&&!$('catalogWrap').hidden)return;
  if(mode==='exterior'){
  if(!editingBillboard())return;
  if(this.billboardHit(p))$<HTMLButtonElement>('exteriorModel').click();
  else{
   const slot=this.billboardZoneAt(p);
   if(slot)exteriorEditor.selectSlot(slot);
  }
  return;
 }
 const board=this.billboardHit(p);
 if(mode==='view'&&board){readStreetSign(board.role);return;}
 const {x,f,wingX,slot}=this.location(p),building=displayBuilding();
 if(mode==='view'&&f>=0&&building.cells.some(c=>c.x===x&&c.f===f)){
  if(this.displayedWall==='exterior')return;
  const wasOpen=this.roomOnView(f);
  this.exposeFloor(f);
  if(!wasOpen)return;
 }
 if(visitor){
  if(!floorVisible(f))return;
  choices=x<0&&slot===undefined?[]:candidates(x<0?wingX:x,f,building);
  visitorFocus=choices[0];renderContext();this.draw();return;
 }
 if(onlineMode()&&onlineView()?.me?.status!=='active'){message('Gedung online belum aktif.',true);return;}
 tick();if(mode!=='remove'&&expansionCell({x,f})){this.tapExpansion(x,at);return;}if(this.lastLandTap){this.lastLandTap=undefined;this.drawLandGrid();}if(!floorVisible(f))return;
 if(mode==='remove'){chooseDemolition(slot===undefined?x:wingX,f);return;}
 if(slot!==undefined){const existing=roomAt(b,wingX,f);if(existing){chooseAt(wingX,f);return;}const plot=TRANSIT_PLOTS.find(p=>p.x===slot);if(plot)showTransitUnlock(plot.type);return;}
if(!inLand(b,x,f)){if(mode==='view'){focusRoom=undefined;focusStructure=undefined;choices=[];renderContext();this.draw();return;}message('Pilih blok di dalam lahan.',true);return;}if(mode==='view'){chooseAt(x,f);return;}if(mode==='room'&&transitPlot(selected)){showTransitUnlock(selected);return;}if(blocked||economy.bankrupt){message(economy.bankrupt?'Gedung bangkrut. Buka Pengaturan → Mode uji untuk memulai kembali.':saveWarning,true);return;}const t=target(x,f),now=Date.now(),q=quote(t,now),check=placementCheck(t,q,now);if(!check.ok){message(check.reason,true);return;}showOrder(t,q);}
 finish(result:Result,text:string){if(!result.ok){message(result.reason,true);return;}refreshManagement();this.draw();stats();if(save())message(text);}
 draw(){if(!this.layer)return;const {b,management,snapshot,game,economy,focusRoom}=visualState();this.clearPreview();this.lockedTransitLabels=[];this.roleBadges=[];this.roomImages=[];this.buildVisuals=[];this.taskVisuals=[];this.liftImages.clear();this.overlay.removeAll(true);this.effects=[];const s=this.scenery;s.clear();s.fillStyle(0x8da868,1).fillRect(-10000,GROUND,20000,22);s.fillStyle(0x86786a,1).fillRect(-10000,22,20000,1500);s.fillStyle(0xc3ce96,1).fillRect(-10000,0,20000,7);s.fillStyle(0xbab19b,1).fillRect(-10000,8,20000,13);s.lineStyle(2,0x8e8a75,1).lineBetween(-10000,21,10000,21);for(let x=-2560;x<MAX_LAND*CELL+2560;x+=32){s.lineStyle(1,0x968e7c,.65).lineBetween(x,8,x,21);}s.fillStyle(0x687d55,1).fillRect(-10000,0,20000,3);s.lineStyle(3,0x677c62,1).lineBetween(0,0,b.land*CELL,0);s.fillStyle(0x534c4e,1).fillRect(-10000,22,20000,1500);for(let row=0;row<12;row++){const y=25+row*128;s.fillStyle(row%2===0?0x665a54:0x615651,1).fillRect(-10000,y,20000,127);s.fillStyle(0x79685b,.38).fillRect(-10000,y+2,20000,2);for(let x=-1024;x<MAX_LAND*CELL+1024;x+=160){const jitter=(Math.abs(Math.floor(x/160)*37+row*53)%47);s.fillStyle(0x9b8069,.22).fillRect(x+jitter,y+14+jitter%24,8+jitter%10,3);s.fillStyle(0x463f43,.25).fillRect(x+29,y+40,18,3);}}s.fillStyle(0x9a856e,1).fillRect(-10000,18,20000,6);s.fillStyle(0xd8c7a6,1).fillRect(-10000,5,20000,3);s.fillStyle(0x5e7354,1).fillRect(-10000,0,20000,2);this.drawLandGrid();this.layer.removeAll(true);this.front.removeAll(true);this.transportMotion=this.add.graphics();this.escalators=[];this.front.setVisible(transportVisible||(mode==='remove'&&removalTool==='layer'));this.selectedOutline.clear();
  const active=(r:Room)=>!economy.bankrupt&&snapshot.rooms.get(roomKey(r))?.active===true;
  const wall=effectiveWall(),facade=visitor
   ?visitor.facadeFinish&&{finish:visitor.facadeFinish,layout:visitor.facadeLayout}
   :management.facade;
  const facadeRooms=wall==='interior'?[]:b.rooms.filter(r=>r.f>=0).map(r=>({...r,active:active(r)}));
  this.displayedWall=this.wallFacade.show(wall,this.openWallFloor,b.cells,facadeRooms,facade)?wall:'interior';
  this.clipInterior(b.land);
  const report=npcReport();
  const ads=displayBrandAds();
  const adLabel=ads.length?'Papan iklan: '+ads.map(id=>licensedStore(id)?.brand).join(', '):'';
  if($('brandAdInfo').textContent!==adLabel)$('brandAdInfo').textContent=adLabel;
  this.rainShelter=new Set(b.cells.map(cell=>key(cell.x,cell.f)));
  const ground=b.cells.filter(cell=>cell.f===0).map(cell=>cell.x);
  const left=ground.length?Math.min(...ground)*CELL:0,right=ground.length?(Math.max(...ground)+1)*CELL:b.land*CELL;
  this.streetLights=[visitor?left-62:LEFT_TRANSIT_EDGE*CELL-58,right+62];
  this.landscapeStamp='';
  this.lastSky=0;
  this.frontage.draw(b,active,!visitor,streetVisible(),!!report&&(report.population>0||Object.values(report.rooms).some(r=>r.staff>0)),ads,displayExterior(),displayPromotion());
  if(!visitor)for(const plot of TRANSIT_PLOTS){
   if(roomAt(b,plot.x,plot.f)||game.jobs.some(j=>j.target.x===plot.x&&j.target.f===plot.f))continue;
   const inset=streetFacilityInset(plot);
   this.layer.add(this.add.image(plot.x*CELL-STREET_WING_OFFSET+inset.x,-CELL+inset.y,plot.type).setOrigin(0)
    .setDisplaySize(CELL*2-inset.x*2,CELL-inset.y).setTint(0xa29f94).setAlpha(.58));
   const currency=ownCurrency(),narrow=this.cameras.main.width<700;
   const copy=this.add.text(0,0,narrow?`Terkunci\n${currencyLabel(plot.cost,currency)}`:`Terkunci · ${currencyLabel(plot.cost,currency)}`,{
    align:'center',fontFamily:'system-ui',fontStyle:'bold',fontSize:'20px',color:'#ffe4a3',backgroundColor:'#483641',padding:{left:31,right:8,top:5,bottom:5}
   }).setOrigin(.5);
   const coin=this.add.image(-copy.width/2+17,0,'coin-'+currency.code).setDisplaySize(24,24);
   const label=this.add.container((plot.x+1)*CELL-STREET_WING_OFFSET,-CELL+9,[copy,coin]);
   this.overlay.add(label);
   this.lockedTransitLabels.push(label);
  }
  const visibleCells=b.cells.filter(c=>floorVisible(c.f)),visibleRooms=b.rooms.filter(r=>floorVisible(r.f));
  this.shell.clear();
  for(const r of buildingShell(visibleCells)){
   const top=this.displayedWall==='mixed'?Math.max(r.y,yFor(this.openWallFloor)):r.y;
   const bottom=this.displayedWall==='mixed'?Math.min(r.y+r.h,yFor(this.openWallFloor)+CELL,0):Math.min(r.y+r.h,0);
   if(this.displayedWall!=='exterior'&&bottom>top)this.shell.fillStyle(r.color,1).fillRect(r.x,top,r.w,bottom-top);
   const basement=Math.max(0,r.y);
   if(r.y+r.h>basement)this.shell.fillStyle(r.color,floorAlpha(-1)).fillRect(r.x,basement,r.w,r.y+r.h-basement);
  }
  this.roofIcon?.destroy();this.roofIcon=undefined;const flag=roofBanner(b.cells),flagKey='im-icon-'+(visitor?.district??onlineView()?.me?.district??0);if(this.displayedWall==='interior'&&flag&&!this.failed.has(flagKey))this.roofIcon=this.add.image(flag.x+16,flag.y+10,flagKey).setDisplaySize(20,20).setDepth(1.6);
  for(const c of visibleCells){const variant=c.f<0?'floor-kosong_ubin_abu':c.f>0&&c.x%5===4?'floor-kosong_jendela_kota':'structure';const img=this.add.image(c.x*CELL,yFor(c.f),this.failed.has(variant)?'structure':variant).setOrigin(0).setDisplaySize(CELL,CELL).setAlpha(floorAlpha(c.f));this.layer.add(img);}
  this.litFloors=visibleCells.filter(cell=>cell.f>=0);
  this.structureShade=this.add.graphics();
  this.layer.add(this.structureShade);
  for(const r of [...visibleRooms].sort((a,c)=>a.f-c.f)){const t=roomType(r.type)!;const inset=streetFacilityInset(r);
   const role=transportRole(r);
   const texture=transitWingRoom(r)?t.id:this.roomArtworkTexture(t,role);
   if(transportRoles(r.type).length){
    const badge=this.add.text((r.x+t.width*.5)*CELL,yFor(r.f+(t.height??1)-1)+10,roleLabel[role],{
     fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',color:'#fff1d5',
     backgroundColor:role==='service'?'#704b38':role==='priority'?'#634d83':'#314957',padding:{x:6,y:3}
    }).setOrigin(.5,0);
    badge.setAlpha(floorAlpha(r.f));
    this.roleBadges.push({badge,role,front:isFrontTransport(r.type)});
   }
   const img=this.add.image(r.x*CELL-streetWingOffset(r)+inset.x,yFor(r.f+(t.height??1)-1)+inset.y,this.failed.has(texture)?r.type:texture)
    .setOrigin(0).setDisplaySize(t.width*CELL-inset.x*2,(t.height??1)*CELL-inset.y);img.setAlpha(floorAlpha(r.f));const st=snapshot.rooms.get(roomKey(r));if(economy.bankrupt||!st?.active)img.setTint(0x777f89);(isFrontTransport(r.type)?this.front:this.layer).add(img);this.roomImages.push({room:r,image:img});if(t.kind==='lift'&&st?.active&&!economy.bankrupt)this.liftImages.set(key(r.x,r.f),{image:img,role:transportRole(r)});if(t.kind==='escalator'&&st?.active&&!economy.bankrupt)this.escalators.push(r);if(canUpgrade(r)&&st){const stars=this.add.text(r.x*CELL+5,yFor(r.f)+4,`★`.repeat(st.level),{fontFamily:"system-ui",fontSize:"15px",color:"#ffdc80",stroke:"#35291e",strokeThickness:3});this.layer.add(stars);}}
  for(const {badge,role,front} of this.roleBadges){
   (front?this.front:this.layer).add(badge);
   badge.setVisible(role!=='public'||this.cameras.main.zoom>=.62);
  }
  for(const r of visibleRooms.filter(room=>room.type===TICKET_OFFICE&&(room.x<0||this.roomOnView(room.f)))){
   const label=this.add.text((r.x+1)*CELL,yFor(r.f)+20,'LOKET TIKET STASIUN',{fontFamily:'monospace',fontStyle:'bold',fontSize:'13px',backgroundColor:'#25384e',color:'#fff3cf',padding:{x:7,y:3}}).setOrigin(.5);
   this.overlay.add(label);
  }
  for(const room of visibleRooms){
   if(!this.roomOnView(room.f))continue;
   if(!licensedStore(room.type))continue;
   const expired=visitor?visitRoom(visitor,room)?.licenseExpired:!hasBrandLicense(management.brandLicenses,room.type,Date.now());
   if(!expired)continue;
   const width=roomType(room.type)!.width;
   const label=this.add.text((room.x+width/2)*CELL,yFor(room.f)+24,'LISENSI HABIS',{
    fontFamily:'system-ui',fontSize:'20px',fontStyle:'bold',color:'#fff4d5',backgroundColor:'#7c3e3b',padding:{x:9,y:4},
   }).setOrigin(.5,0);
   this.overlay.add(label);
  }
  this.drawUnitMarkers(visibleRooms.filter(room=>room.x<0||this.roomOnView(room.f)));
  this.front.add(this.transportMotion);
  for(const j of game.jobs.filter(job=>this.roomOnView(job.target.f))){const transport=j.target.kind==='room'&&isFrontTransport(j.target.type);const progress=Math.max(0,Math.min(1,(Date.now()-j.started)/Math.max(1,j.ends-j.started)));const stage=j.target.kind==='structure'?'floor-kerangka_perancah':progress<.5?'floor-konstruksi_papan':'floor-konstruksi_terpal';const images:Phaser.GameObjects.Image[]=[];if(!transport&&!this.failed.has(stage)){for(const c of footprint(j.target)){const img=this.add.image(c.x*CELL,yFor(c.f),stage).setOrigin(0).setDisplaySize(CELL,CELL);this.layer.add(img);images.push(img);}}this.addEffect((j.target.x+.5)*CELL,yFor(j.target.f)+CELL*.7,'debu_konstruksi',8);const g=this.add.graphics();for(const c of footprint(j.target)){g.fillStyle(0xcca04d,.55).fillRect(c.x*CELL+3,yFor(c.f)+3,CELL-6,CELL-6);g.lineStyle(4,0xe8c274,1).strokeRect(c.x*CELL+3,yFor(c.f)+3,CELL-6,CELL-6);}(transport?this.front:this.layer).add(g);const txt=this.add.text(j.target.x*CELL+CELL/2,yFor(j.target.f)+CELL/2,'DIBANGUN',{fontSize:'16px',fontFamily:'system-ui',color:'#ffffff',backgroundColor:'#765c35',padding:{x:4,y:4}}).setOrigin(.5);(transport?this.front:this.layer).add(txt);const x=j.target.x*CELL+CELL*.25,y=yFor(j.target.f)+CELL-8;const character=dutyNpc('technician',npcSeed(j.target));const worker=!transport&&!this.failed.has(NPC_TEXTURE)?this.npcImage(x,y,character,44):undefined;if(worker)this.overlay.add(worker);this.buildVisuals.push({id:j.id,image:images,text:txt,worker,character,x,y});}
  if(mode==='structure'||mode==='room'){for(let f=floorVisible(-1)?MIN_FLOOR:0;f<=MAX_FLOOR;f++){const txt=this.add.text(-12,yFor(f)+CELL/2,floorName(f),{fontFamily:'system-ui',fontSize:'22px',color:f<0?'#f5e5c1':'#405f65',stroke:f<0?'#665e53':'#c7e2e5',strokeThickness:3}).setOrigin(1,.5);this.layer.add(txt);}for(let x=0;x<b.land;x++){const txt=this.add.text(x*CELL+CELL/2,4,String(x+1),{fontFamily:'system-ui',fontSize:'18px',color:'#f8e5b2',stroke:'#52684c',strokeThickness:3}).setOrigin(.5,0);this.layer.add(txt);}}
 if(focusRoom&&this.roomOnView(focusRoom.f)){const r=exactRoom(b,focusRoom.x,focusRoom.f,focusRoom.type);if(r){const t=roomType(r.type)!;this.brackets(this.selectedOutline,r.x*CELL-streetWingOffset(r),yFor(r.f+(t.height??1)-1),t.width*CELL,(t.height??1)*CELL,0x42c69b);if(!this.failed.has('marker-dipilih'))this.overlay.add(this.add.image(r.x*CELL-streetWingOffset(r),yFor(r.f+(t.height??1)-1),'marker-dipilih').setOrigin(0).setDisplaySize(t.width*CELL,(t.height??1)*CELL));}}
 if(!visitor&&focusStructure&&floorVisible(focusStructure.f))
  this.brackets(this.selectedOutline,focusStructure.x*CELL,yFor(focusStructure.f),CELL,CELL,0xfce7ad);
 for(const r of visibleRooms){const st=snapshot.rooms.get(roomKey(r)),d=economy.report?.rooms[roomKey(r)],t=roomType(r.type)!;if(!st?.active||economy.bankrupt)continue;const x=(r.x+t.width*.5)*CELL,y=yFor(r.f)+CELL*.32;if(source(t)==='water')this.addEffect(x,y,'percikan_air',8,r);else if(t.kind==='relaxation')this.addEffect(x,y,'bintang_kilap',5,r);else if(t.kind==='business'&&d?.sold&&profile(t).group==='food')this.addEffect(x,y,'uap',8,r);}
 const member=onlineView()?.me;
 const scope=visitor?'visitor:'+visitor.id:onlineMode()?`online:${member?.id}:${member?.joinedAt}`:'local';
 const eventScope=scope==='local'?game:scope;
 if(eventScope!==this.eventScope){
  this.eventScope=eventScope;
  this.previousEvents=undefined;
  this.previousLevels=undefined;
  this.previousRefills=undefined;
  this.previousReportDay=undefined;
  this.previousQueueSales={};
  this.queueSaleDay=undefined;
  this.burstLayer.removeAll(true);
  this.bursts=[];
 }
 const levels=Object.fromEntries(b.rooms.map(r=>[roomKey(r),setting(management,r).level]));
 const day=economy.report?.day??-1;
 const ev=roomVisualEvents(this.previousLevels,levels,this.previousReportDay,day);
 this.syncTowerEvents(visibleRooms,ev.newRooms);
 if(!visitor&&!economy.bankrupt){
  let incomeEffects=0;
  for(const r of visibleRooms){
   const k=roomKey(r),t=roomType(r.type)!;
   const x=(r.x+t.width*.5)*CELL,y=yFor(r.f)+CELL*.32;
   const refilled=(management.resources?.refills[k]??0)-(this.previousRefills?.[k]??0);
   if(this.previousRefills&&refilled>0)this.addBurst(x,y,'pop_interaksi',5,{label:'Isi ulang stok'});
   else if(ev.upgrades.includes(k))this.addBurst(x,y,'level_up',5,{label:'Level '+levels[k]});
   else if(ev.settlement&&!ownLiveDay()&&incomeEffects<6&&(economy.report?.rooms[k]?.revenue??0)>0){
    this.addBurst(x,y,'koin_lokal',8,{label:'+'+localMoney(economy.report?.rooms[k]?.revenue??0)+' bruto',delay:incomeEffects*280});
    incomeEffects++;
   }
  }
 }
 this.previousLevels=levels;
 this.previousRefills={...management.resources?.refills};
 this.previousReportDay=day;
 const hour=hourAt(economy.nextAt,Date.now(),economy.dayLengthMs??LEGACY_DAY);
 this.shutters.sync(scope,visibleRooms,performance.now(),room=>active(room)&&openAt(room,hour),floorAlpha);
 this.drawDutyWorkers();this.syncDutyRounds();this.drawQueues();this.syncRoomLife();this.planWalkers();this.drawInspection();
 }
 private lastUnitMarkerAt=0;
 private drawUnitMarkers(rooms:Room[],now=Date.now()){
  this.lastUnitMarkerAt=now;
  if(!visitor&&(blocked||economy.bankrupt)){
   this.unitMarkers.update([]);
   return;
  }
  const context=visitor?undefined:unitIssueContext(now);
  const markers=rooms.flatMap(room=>{
   if(!transportVisible&&isFrontTransport(room.type))return [];
   const issues=visitor?visitedUnitIssues(room,now):unitIssues(room,context);
   if(!issues.length)return [];
   const type=roomType(room.type)!;
   return [{
    key:roomKey(room),name:type.name,issues,
    x:(room.x+type.width-.28)*CELL-streetWingOffset(room),
    y:yFor(room.f+(type.height??1)-1)+CELL*.22,
   }];
  });
  this.unitMarkers.update(markers);
  this.unitMarkers.place(this.cameras.main,CELL);
 }
 private npcImage(x:number,y:number,character:number,size:number){
  return this.add.image(x,y,NPC_TEXTURE,npcFrame(character,'front')).setOrigin(.5,1).setDisplaySize(size,size);
 }
 private drawDutyWorkers(){
  this.supportPeople=[];
  if(this.failed.has(NPC_TEXTURE))return;
  const {b,management,snapshot:visualSnapshot,economy}=visualState();
  if(economy.bankrupt)return;
  const resources=management.resources, now=environmentNow(Date.now());
  let trucks=resources?warehouseShipments(resources).length:0;
  for(const room of b.rooms){
   if(!floorVisible(room.f))continue;
   const type=roomType(room.type)!;
   const x=(room.x+type.width*.32)*CELL,y=yFor(room.f)+CELL-9;
   const seed=npcSeed(room);
   const worker=(character:number,name:string,activity:string)=>{
    const image=this.npcImage(x,y,character,46).setAlpha(floorAlpha(room.f));
    this.overlay.add(image);
    this.supportPeople.push({image,card:{id:'support/'+roomKey(room)+'/'+name,role:'staff',name,character,activity,place:personRoom(room)}});
    return image;
   };
   const repair=resources&&repairOf(resources,room);
   if(repair&&repair.ends>now){
    const character=dutyNpc('technician',seed);
    const image=worker(character,'Teknisi','Memperbaiki unit').setFrame(npcFrame(character,'back'));
    this.taskVisuals.push({image,ends:repair.ends,icon:'bantuan-teknisi',repairSeed:seed});
   }
   if(!visualSnapshot.rooms.get(roomKey(room))?.active)continue;
   const support=facility(type)?.kind;
   if(room.type==='security'&&(visitor||!resources))worker(dutyNpc('guard',seed),'Satpam','Berjaga di pos');
   else if(room.type==='clean'&&(visitor||!resources))worker(dutyNpc('cleaner',seed),'Petugas kebersihan','Siaga di pos');
   else if(room.type===OPERATIONS_OFFICE||(isPlant(room)&&(!resources||snapshot.rooms.get(roomKey(room))?.operatorPost)))worker(dutyNpc('operator',seed),'Operator','Memantau operasional');
   else if(room.type===TECHNICIAN_WORKSHOP&&(!resources||Object.values(resources.repairs??{}).flatMap(job=>job.posts??[]).filter(post=>post===roomKey(room)).length<setting(management,room).level))worker(dutyNpc('technician',seed),'Teknisi','Siaga di bengkel');
   else if(support==='storage')worker(dutyNpc('logistics',seed),'Petugas gudang','Mengurus stok gudang');
   else if(support==='loading'){
    const unloading=resources?.lastUnload;
    if(unloading?.dock===roomKey(room)&&recentUnitEvent(unloading.at,now)){
     const image=worker(dutyNpc('logistics',seed),'Petugas kiriman','Membongkar muatan');
     this.taskVisuals.push({image,ends:unloading.at+UNIT_EVENT_MS,icon:'bongkar-muatan'});
    }else if(trucks>0){worker(dutyNpc('logistics',seed),'Petugas kiriman','Menangani kiriman');trucks--;}
   }
  }
 }
 private syncDutyRounds(){
  const resources=visitor?undefined:management.resources;
  const active=(room:Room)=>!economy.bankrupt&&snapshot.rooms.get(roomKey(room))?.active===true;
  const canCollect=!!resources&&!economy.bankrupt&&resources.waste<resourceLayout(b,management,snapshot).wasteCapacity;
  this.duty.sync(b,resources,active,canCollect,onlineMode()?onlineView()?.me?.id??'pending':'local',economy.day,snapshot.floorServices);
 }
 private updateDutyTasks(now:number,clock:number){
  this.repairSparks.clear();
  const {worldView}=this.cameras.main, motion=this.motion;
  for(const {image,ends,icon,repairSeed} of this.taskVisuals){
   image.setVisible(clock<ends);
   if(!image.visible)continue;
   if(repairSeed!==undefined){
    const phase=now+repairSeed*37,lean=motion?Math.sin(phase/175)*2:0;
    image.setAngle(lean);
    if(motion&&worldView.contains(image.x,image.y-16))
     drawRepairSparks(this.repairSparks,image.x+10+lean,image.y-22,phase,image.alpha);
   }
   this.npcBubbles.add(icon,image.x,image.y-41,4,image.alpha);
  }
 }
 private buyerId(id:string){return `buyer/${economy.liveDay?.start??'batch'}/${id}`;}
 private buyerName(id:string|undefined,resident?:string){
  if(resident)return residentName(resident);
  const sequence=id?.split('/').at(-1);
  return sequence&&/^\d+$/.test(sequence)?'Pembeli '+sequence:'Pembeli';
 }
 private drawQueues(){
  this.queueActors??=new TowerQueueActors(this,this.npcBubbles,this.queueLayer);
  const day=!visitor&&!economy.bankrupt&&!this.failed.has(NPC_TEXTURE)?economy.liveDay:undefined;
  this.visitorWalkers.setMoves(day?.start??0,day?.visitorMoves?[...day.visitorMoves]:undefined);
  const state=visualState(),building=state.b,now=Date.now();
  const hour=hourAt(state.economy.nextAt,now,state.economy.dayLengthMs??LEGACY_DAY);
  const qday=visitor?undefined:economy.liveDay?.at;
  const hasSprites=!this.failed.has(NPC_TEXTURE);
  const nextSales:Record<string,number>={},occupied=new Set<string>();
  const positions:QueuePosition[]=[],cards=new Map<string,{card:PersonCard;resident?:string}>();
  let bursts=0;
  for(const room of building.rooms){
   if(!floorVisible(room.f))continue;
   const key=roomKey(room),q=displayQueue(room);
   if(!q)continue;
   nextSales[key]=q.served;
   if(!state.snapshot.rooms.get(key)?.active||state.economy.bankrupt||!openAt(room,hour))continue;
   const type=roomType(room.type)!,x=room.x*CELL,width=type.width*CELL;
   const sale=day?.sales[key],queue=sale?.queue;
   const add=(position:number,slot:string,index:number,customer?:Customer,seatedRoom?:Room,entryX?:number)=>{
    if(positions.length>=96||!hasSprites)return;
    const serving=slot==='service',seated=!!seatedRoom;
    const id=customer?.visit??(customer?.arrival===undefined?undefined:visitorId(key,customer.arrival));
    const resident=customer?.purchase?.resident;
    const character=id?visitingNpc(id,resident):civilianNpc(npcSeed(room)+index);
    const floor=(seatedRoom??room).f;
    const actorKey=id??key+'/'+slot+'/'+index;
    positions.push({key:actorKey,visitor:id,room,floor,x:position,y:yFor(floor)+CELL-9,
     // Shoppers with a replay trail are handed off from the walking layer.
     entryX:customer?.visit?undefined:entryX,seated,character,
     icon:queuedBubbleIcon(serving,seated,customer&&queue?queue.cursor-customer.since:0,queue?.patience??0),
    });
    cards.set(actorKey,{resident,card:{
     id:this.buyerId(actorKey),role:'buyer',name:this.buyerName(id,resident),character,
     activity:serving?'Sedang dilayani':seated?'Duduk di ruang tunggu':'Sedang mengantre',
     place:seatedRoom?personRoom(seatedRoom):slot==='corridor'?`Koridor · ${floorName(floor)}`:personRoom(room),
     purchase:customer&&sale&&queue?{
      shop:personRoom(room),knownNeeds:false,
      patience:serving?undefined:Math.max(0,1-(queue.cursor-customer.since)/queue.patience),
      cash:customer.purchase?.cash??(customer.external?sale.externalUnit??sale.unit:sale.unit),reserve:customer.purchase?.bank??0,
     }:undefined,
    }});
   };
   const serviceCapacity=Math.max(1,Math.min(q.slots,type.width*2));
   for(let i=0;i<Math.min(q.serving,serviceCapacity);i++){
    add(x+width*(.64+.26*(i+.5)/serviceCapacity),'service',i,queue?.service[i],undefined,x+width*.56);
   }
   const standing=queue?.wait.filter(c=>!c.seat);
   const lineCapacity=Math.max(1,Math.min(q.inside,type.width*2));
   // The head stays by the counter and advances when a customer is served.
   for(let i=0;i<Math.min(q.waiting-(q.seated??0),lineCapacity);i++){
    add(x+width*(.56-.43*i/lineCapacity),'line',i,standing?.[i],undefined,x+width*.08);
   }
   for(const customer of queue?.wait??[]){
    const seat=customer.seat;
    if(!seat)continue;
    const lounge=building.rooms.find(site=>roomKey(site)===seat.room);
    const status=state.snapshot.rooms.get(seat.room);
    if(!lounge||!status?.active||!floorVisible(lounge.f))continue;
    const capacity=waitingSeats(lounge,status.level);
    add((lounge.x+roomType(lounge.type)!.width*(seat.slot+.5)/capacity)*CELL,'seat',seat.slot,customer,lounge);
   }
   const corridor=queueCorridor(building,room);
   for(let i=0;i<Math.min(q.overflow,corridor.length*2);i++){
    const cell=corridor[Math.floor(i/2)],slot=i%2,place=`${room.f}:${cell}:${slot}`;
    if(occupied.has(place))continue;
    occupied.add(place);
    add((cell+.25+slot*.5)*CELL,'corridor',i,standing?.[q.inside+i]);
   }
   if(!visitor&&qday!==undefined&&qday===this.queueSaleDay&&this.previousQueueSales[key]!==undefined&&q.served>this.previousQueueSales[key]&&bursts<6){
    const amount=(q.served-this.previousQueueSales[key])*(sale?.unit??0);
    if(amount>0){this.addBurst(x+width*.75,yFor(room.f)+CELL-54,'koin_lokal',8,{label:'+L '+fmt(amount),delay:bursts*120});bursts++;}
   }
  }
  this.queueActors.sync(`${visitor?.id??onlineView()?.me?.id??'local'}/${qday??state.economy.nextAt}`,positions,now);
  this.queueVisitors.clear();
  for(const [id,details] of cards){
   const image=this.queueActors.image(id);
   if(image)this.queueVisitors.set(id,{image,...details});
  }
  this.queueSaleDay=qday;
  this.previousQueueSales=nextSales;
 }
 private canInspectPeople(){return !visitor&&!economy.bankrupt&&!blocked&&mode==='view'&&viewScale()==='tower';}
 private inspectPersonAt(p:ScreenPoint){
  if(!this.canInspectPeople())return false;
  const camera=this.cameras.main;
  const x=camera.scrollX+camera.width/2+(p.x-camera.width/2)/camera.zoom;
  const y=camera.scrollY+camera.height/2+(p.y-camera.height/2)/camera.zoom;
  const card=personAt(this.peopleSpots(),x,y,camera.zoom);
  if(!card)return false;
  visitorInspection.open(card);
  return true;
 }
 private peopleSpots():PersonSpot[]{
  if(!this.canInspectPeople())return [];
  const spots:PersonSpot[]=[];
  const add=(image:Phaser.GameObjects.Image,card:PersonCard)=>{
   if(image.visible&&image.alpha>.1)spots.push({card,x:image.x,y:image.y-image.displayHeight*.42});
  };
  const rooms=new Map(b.rooms.map(room=>[roomKey(room),room]));
  const location=(site?:string,cell?:Cell)=>{
   const room=(site&&rooms.get(site))||(cell&&roomAt(b,cell.x,cell.f));
   return room?personRoom(room):cell?'Koridor · '+floorName(cell.f):undefined;
  };
  for(const [id,{move,second,x,y,character,hittable}] of this.visitorWalkers.inspectable){
   if(!hittable)continue;
   const info=move.inspection;
   const shop=location(id.split('/')[0])??'Toko tujuan';
   spots.push({x,y,card:{
    id:this.buyerId(id),role:'buyer',name:this.buyerName(id,info?.resident??move.resident),character,
    ...visitorActivity(move,shop,location),
    purchase:info?{shop,knownNeeds:true,energy:info.needs.includes('rest')?'rest':undefined,
     toilet:info.needs.includes('toilet')?'toilet':undefined,cash:info.cash,reserve:info.reserve,
     patience:Math.min(1,Math.max(0,(info.deadline-second)/Math.max(1,info.deadline-info.started))),
    }:undefined,
   }});
  }
  for(const {image,card} of this.queueVisitors.values())add(image,card);
  for(const [id,{room,image,character,activity,profile,resident,employee,out}] of this.roomActors){
   if(!activity||!image.visible)continue;
   const person=profile?resident:employee;
   add(image,{id:'room/'+id,role:profile?'resident':'staff',
    name:person?residentName(person):profile?'Penghuni':'Pegawai gerai',
    character,activity:ROOM_ACTIVITY_LABELS[activity],place:personRoom(room),...out,
   });
  }
  for(const [id,{round,sprite,character,sample}] of this.duty.people()){
   if(!sample||!sprite.visible)continue;
   const cleaner=round.post.type==='clean';
   const destination=sample.destination;
   const at=destination?roomAt(b,destination.x,destination.f):roomAt(b,sample.x,sample.f);
   const place=destination?(at&&(at.type===DEPOT||roomKey(at)===roomKey(round.post))
    ?personRoom(at):'Koridor · '+floorName(destination.f))
    :sample.action==='stand'?personRoom(round.post):at?.type===DEPOT?personRoom(at):'Koridor · '+floorName(sample.f);
   const actions={stand:'Siaga di pos',check:'Memeriksa lantai',sweep:'Membersihkan koridor',pickup:'Mengambil sampah',drop:'Menyetor sampah'};
   add(sprite,{id:'duty/'+id,role:'staff',name:cleaner?'Petugas kebersihan':'Satpam',character,place,
    activity:sample.action==='walk'?sample.carrying?'Membawa sampah':cleaner?'Menuju area tugas':'Berpatroli':actions[sample.action],
    headingTo:!!destination,
   });
  }
  for(const {image,card} of this.supportPeople)add(image,card);
  for(const {id,worker,character} of this.buildVisuals){
   const job=game.jobs.find(job=>job.id===id);
   if(!worker?.visible||!job)continue;
   const {target}=job;
   add(worker,{id:'builder/'+id,role:'staff',name:'Pekerja konstruksi',character,activity:'Membangun',
    place:target.kind==='room'?personRoom(target):'Struktur · '+floorName(target.f),
   });
  }
  for(const {sprite,character,origin,target,worker,offset,returning,arrived,street} of this.walkers){
   if(!sprite.visible)continue;
   const local=roomType(origin.type)?.kind==='housing';
   const role=worker?'staff':local?'resident':'buyer';
   const name=worker?'Pegawai':local?'Penghuni':'Pembeli';
   const place=returning&&street&&!arrived?'Jalan depan gedung':personRoom(returning?origin:target);
   add(sprite,{id:'ambient/'+roomKey(origin)+'/'+roomKey(target)+'/'+offset,role,name,character,place,
    activity:arrived?(worker&&!returning?'Bekerja di gerai':'Sedang singgah'):returning?'Sedang kembali':'Sedang berjalan',
    headingTo:!arrived,
   });
  }
  return spots;
 }
 inspectablePeople(){
  const scope=onlineMode()?onlineView()?.me?.id??'pending':'local';
  return {scope,cards:this.peopleSpots().map(spot=>spot.card)};
 }
 private paintLighting(h:number,fever:number){
  const a=this.ambient,g=this.glow.clear();
  const {b,snapshot,economy:displayEconomy}=visualState();
  const permit=visitor?.buildingPermit??onlineView()?.me?.buildingPermit;
  const report=npcReport();
  const shade=this.structureShade.clear();
  const darkness=a.night*.37+a.weather.overcast*.12;
  if(darkness>.05){
   shade.fillStyle(0x23304b,darkness);
   for(const cell of this.litFloors)shade.fillRect(cell.x*CELL,yFor(cell.f),CELL,CELL);
  }
  for(const {room,image} of this.roomImages){
   const type=roomType(room.type)!;
   const active=snapshot.rooms.get(roomKey(room))?.active&&!displayEconomy.bankrupt;
   const closed=type.kind==='business'&&!openAt(room,h);
   const home=type.kind==='housing',occupied=home&&(report?.rooms[roomKey(room)]?.occupants??0)>0;
   if(room.f>=0&&!isFrontTransport(room.type)){
    const dim=!active||closed?darkness*.72:home&&!occupied?darkness*.55:darkness*.18;
    if(dim>.03)g.fillStyle(0x28334e,dim)
     .fillRect(image.x+4,image.y+7,image.displayWidth-8,image.displayHeight-10);
   }
   if(!active){image.setTint(0x777f89);continue;}
   if(closed){image.setTint(colorMix(0x929aa9,a.tint,.39));continue;}
   const light=occupied?Math.max(a.light,a.warm*.62):home?a.light*.42:a.light;
   const tone=occupied?0xffbf7d:permit==='mall'&&(type.kind==='entry'||type.kind==='business')?0xffd9a1:0xffce94;
   image.setTint(colorMix(colorMix(0xffffff,a.tint,home&&!occupied?.33:.20),tone,occupied?light*.26:a.warm*.15));
   if(light<.075||isFrontTransport(room.type)||type.kind==='lift')continue;
   const x=(room.x+type.width*.5)*CELL,y=yFor(room.f)+CELL*.35;
   g.fillStyle(tone,light*(occupied?.20:.10)).fillEllipse(x,y,type.width*CELL*.84,64);
   if(occupied)g.fillStyle(0xffdeaa,light*.12).fillEllipse(x,y-5,type.width*CELL*.58,42);
  }
  for(const [i,x] of this.streetLights.entries()){
   const power=streetLampPower(a.light,i);
   if(power<.04)continue;
   g.fillStyle(0xffd494,.14*power).fillEllipse(x,-97,90,65);
   g.fillStyle(0xffe5ae,.26*power).fillEllipse(x,-101,43,29);
   g.fillStyle(0xffefc9,.94*power).fillRect(x-3,-105,6,6);
  }
  const lobby=fever>0?b.rooms.find(room=>room.f===0&&roomType(room.type)?.kind==='entry'&&snapshot.rooms.get(roomKey(room))?.active):undefined;
  const entrance=lobby?(lobby.x+roomType(lobby.type)!.width/2)*CELL:undefined;
  if(lobby&&entrance!==undefined){
   const width=roomType(lobby.type)!.width*CELL;
   g.fillStyle(0xffad63,fever*.26).fillEllipse(entrance,-42,width*1.26,90);
   g.fillStyle(0xffe2a1,fever*.75).fillRect(entrance-width*.37,-96,width*.74,3);
  }
  this.frontage.light(a,this.streetLights,fever,entrance);
 }
 private syncRoomLife(){
  if(!this.roomPeople){
   this.roomPeople=this.add.container(0,0).setDepth(3.9);
   if(this.displayedWall!=='interior'&&this.wallInteriorMask)this.roomPeople.setMask(this.wallInteriorMask);
  }
  const state=visualState(),report=npcReport();
  const hour=hourAt(state.economy.nextAt,Date.now(),state.economy.dayLengthMs??LEGACY_DAY);
  const scope=visitor?'visit:'+visitor.id:onlineView()?.me?.id??'local';
  if(this.roomActorScope!==scope){
   this.roomPeople.removeAll(true);
   this.roomActors.clear();
   this.roomActorScope=scope;
  }
  const wanted=new Set<string>();
  if(!state.economy.bankrupt&&!this.failed.has(NPC_TEXTURE)){
   const occupants=new Map<string,Resident[]>();
   const work=new Map<string,Room>();
   const view=visitor?null:onlineView();
   const districtWorkers=new Set(view?.people?.residents.filter(person=>person.job&&person.job.building!==view.me?.id).map(person=>person.id));
   if(!visitor){
    for(const person of economy.people?.residents??[]){
     const list=occupants.get(person.home)??[];
     list.push(person);
     occupants.set(person.home,list);
    }
    const rooms=new Map(state.b.rooms.map(room=>[roomKey(room),room]));
    for(const [key,staff] of Object.entries(economy.people?.staff??{})){
     const room=rooms.get(key);
     if(room)for(const id of staff)work.set(id,room);
    }
   }
   const available=(r:Room)=>!!state.snapshot.rooms.get(roomKey(r))?.active;
   const route=!visitor&&hour>=7&&(hour<8||hour>=17&&hour<21)
    ?residentRoutes(state.b,available,r=>available(r)&&publicTransport(r)):undefined;
   let workers=0,residents=0;
   for(const slot of [0,1]){
    for(const room of state.b.rooms){
     const type=roomType(room.type)!;
     const key=roomKey(room),daily=report?.rooms[key];
     const seed=npcSeed(room)+slot*13;
     const wide=type.width>1;
     if(!floorVisible(room.f)||slot&&!wide)continue;
     let person:Resident|undefined;
     if(type.kind==='business'){
      if(workers>=36||visibleShopStaff(daily)<=slot||!state.snapshot.rooms.get(key)?.active||!openAt(room,hour))continue;
      workers++;
     }else if(type.kind==='housing'){
      const count=visitor?daily?.occupants??0:(economy.residents[key]??[]).reduce((n,value)=>n+value,0);
      if(residents>=48||count<=slot)continue;
      person=occupants.get(key)?.[slot];
      residents++;
     }else continue;
     const home=type.kind==='housing';
     const id=home?person?.id:undefined;
     const char=home?(id?residentNpc(id):civilianNpc(seed)):staffNpc(type,seed);
     const actorKey=key+'/'+slot+(id?'/'+id:'');
     const anchor=home?(slot ? .67 : .3):(slot ? .84 : .67);
     const x=(room.x+type.width*anchor)*CELL,y=yFor(room.f)+CELL-(home?12:22);
     const image=this.roomActors.get(actorKey)?.image??this.npcImage(x,y,char,46);
     if(!image.parentContainer)this.roomPeople.add(image);
     const characterSeed=id?personSeed(id):seed;
     const bio=id?view?.me?.community?.residents[id]:undefined;
     const trip=id&&route&&!work.has(id)?route(room,hour,characterSeed,person?.life?.profile??residentProfile(room.type,characterSeed),
      districtWorkers.has(id),bio?.energy??70,economy.day):undefined;
     this.roomActors.set(actorKey,{room,image,character:char,seed:characterSeed,x,y,wide,trip,
      office:home?undefined:!!profile(type).office,
      profile:home?person?.life?.profile??residentProfile(room.type,characterSeed):undefined,
      resident:id,employee:home||visitor?undefined:economy.people?.staff[key]?.[slot],
      work:id?work.get(id):undefined,worksElsewhere:!!id&&districtWorkers.has(id),
     });
     wanted.add(actorKey);
    }
   }
  }
  for(const [key,actor] of this.roomActors)if(!wanted.has(key)){
   actor.image.destroy();
   this.roomActors.delete(key);
  }
 }
 private updateRoomLife(now:number,hour:number,roomOpen:(room:Room)=>boolean,roomActive:(room:Room)=>boolean){
  const away=new Set(this.visitorWalkers.residents);
  for(const {image,resident} of this.queueVisitors.values())if(image.visible&&resident)away.add(resident);
  const serving=new Map<string,boolean>();
  for(const actor of this.roomActors.values()){
   const {room,image,character,seed,x,y,wide}=actor;
   if(!floorVisible(room.f)||actor.resident&&away.has(actor.resident)){
    image.setVisible(false);
    continue;
   }
   actor.out=undefined;
   let activity:RoomActivity;
   if(actor.profile){
    const working=actor.work?roomOpen(actor.work):!!actor.worksElsewhere&&hour>=8&&hour<17;
    const routine=residentRoutine(hour,seed,roomActive(room),working,actor.profile);
    const trip=this.motion&&actor.trip;
    const pos=trip&&roomActive(trip.target)&&roomActive(room)&&tripFrame(trip,hour,seed);
    if(trip&&pos&&!working){
     const dx=pos.leg?(pos.leg.b.x-pos.leg.a.x)*(pos.back?-1:1):0;
     const pose=pos.standing||pos.kind==='lift'?'front':dx<0?'left':'right';
     const target=pos.back?room:trip.target;
     actor.activity='home';
     actor.out={activity:pos.back?'Pulang':pos.arrived||trip.commute?trip.activity:'Menuju '+roomType(target.type)!.name,
      place:personRoom(target),headingTo:!pos.arrived};
     image.setPosition((pos.x+.5)*CELL,yFor(pos.f)+CELL-12).setAlpha(floorAlpha(pos.f))
      .setFrame(npcFrame(character,pose,pos.standing||pos.kind!=='walk'?0:Math.floor(now/155)))
      .setVisible(floorVisible(pos.f)&&!(pos.kind==='lift'&&doorMotion(pos.p).hidden));
     continue;
    }
    if(routine==='away'){image.setVisible(false);continue;}
    activity=routine;
   }else{
    if(!roomOpen(room)){image.setVisible(false);continue;}
    const key=roomKey(room);
    if(!serving.has(key))serving.set(key,!!displayQueue(room)?.serving);
    activity=actor.office?'desk':serving.get(key)?'counter':'shop';
   }
   actor.activity=activity;
   const pose=roomPerformance(activity,now,seed,this.motion,wide);
   image.setVisible(true).setAlpha(floorAlpha(room.f)).setPosition(x+pose.offset,y+pose.drop)
    .setFrame(npcFrame(character,pose.pose,pose.step));
  }
 }
 private planWalkers(){if(!this.people)return;const {b,snapshot,economy:displayEconomy}=visualState();const h=hourAt(displayEconomy.nextAt,Date.now(),displayEconomy.dayLengthMs??LEGACY_DAY),report=npcReport();const active=(r:Room)=>!!snapshot.rooms.get(roomKey(r))?.active&&!displayEconomy.bankrupt;
 const publicOpen=visitor?(!visitor.publicHours||publicGateOpen(visitor.publicHours,Date.now())===true):buildingOpenAt(buildingHoursAt(management.buildingHours,economy.day+1),h);
 const entries=b.rooms.filter(r=>roomType(r.type)?.kind==='entry'&&active(r));
 const homes=b.rooms.filter(r=>roomType(r.type)?.kind==='housing'&&active(r)&&(report?.rooms[roomKey(r)]?.occupants??0)>0);
 // Shops with live queues use customer movement and queue sprites instead of repeat traffic.
 const targets=b.rooms.filter(r=>{
  const t=roomType(r.type)!,d=report?.rooms[roomKey(r)];
  if(!active(r)||!d)return false;
  if(t.kind==='relaxation')return (visitor||!economy.people?.residents.length)&&(publicOpen||homes.length>0)&&(report?.population??0)>0&&h>=7&&h<21;
  return t.kind==='business'&&publicOpen&&openAt(r,h)&&(visitor||!displayQueue(r))&&(d.sold>0||profile(t).office&&d.staff>0);
 });
 const activity=targets.reduce((n,r)=>{const d=report!.rooms[roomKey(r)];return n+d.sold+d.staff;},0);
 const signature=JSON.stringify([visitor?.id??'owner',b.cells,b.rooms,homes,entries,
  targets.map(room=>{const d=report!.rooms[roomKey(room)];return [room,d.sold,d.staff];}),
  b.rooms.filter(r=>publicTransport(r)&&active(r)),publicOpen,report?.population]);
 if(signature===this.planSignature)return;
 this.planSignature=signature;this.people.removeAll(true);this.outsideWalkers.removeAll(true);this.walkers=[];
 if(!entries.length||!targets.length||this.failed.has(NPC_TEXTURE))return;
 const publicRoute=(r:Room)=>active(r)&&publicTransport(r);
 const find=routeFinder(b,publicRoute);const count=Math.min(40,Math.max(1,Math.ceil(Math.sqrt(activity)*1.7)));const weight=(r:Room)=>{const d=report!.rooms[roomKey(r)];return Math.max(1,roomType(r.type)?.kind==='relaxation'?Math.min(8,Math.ceil((report?.population??0)/30)):d.sold+d.staff);};const total=targets.reduce((a,r)=>a+weight(r),0);
 const legKind=routeLegKind(b,publicRoute);
 for(let i=0;i<count;i++){let pick=(i+.5)*total/count;const t=targets.find(r=>(pick-=weight(r))<=0)??targets[0];const from=homes.length&&(!publicOpen||i%3!==0)?homes[i%homes.length]:entries[i%entries.length];const dest={x:t.x+Math.floor((roomType(t.type)!.width-1)/2),f:t.f};const route=find({x:from.x,f:from.f},dest);if(!route.length)continue;const type=roomType(t.type)!,d=report!.rooms[roomKey(t)];const worker=type.kind==='business'&&(d.staff>0&&(d.sold===0||profile(type).office||i%3===0));const character=worker?staffNpc(type,npcSeed(t)+i):civilianNpc(i);const sprite=this.npcImage(0,0,character,50);this.people.add(sprite);this.walkers.push({sprite,journey:journey(route,legKind,1700+i%4*650),offset:i*1907,character,worker,origin:from,target:t,street:from.f===0&&roomType(from.type)?.kind==='entry',side:i%2===0?1:-1});}
 }
 update(){if(!this.people)return;const {b,snapshot,game,economy}=visualState();const now=Date.now(),h=hourAt(economy.nextAt,now,economy.dayLengthMs??LEGACY_DAY);const hr=Math.floor(h);const scale=viewScale();if(this.lastScale!==scale){this.lastScale=scale;this.drawInspection();}if(scale!=='tower')return;
 if(now-this.lastUnitMarkerAt>=1000)this.drawUnitMarkers(b.rooms.filter(room=>room.x<0?floorVisible(room.f):this.roomOnView(room.f)),now);
 this.unitMarkers.place(this.cameras.main,CELL);
 this.npcBubbles.begin();
 const weatherNow=environmentNow(now);
 if(now-this.lastSky>=200){
  this.lastSky=now;
  const district=visitor?.district??onlineView()?.me?.district??0;
  const sceneHour=hourAt(economy.nextAt,weatherNow,economy.dayLengthMs??LEGACY_DAY);
  this.ambient=atmosphere(sceneHour,districtWeather(district,weatherNow));
  this.wallFacade.tint(colorMix(0xffffff,0x9a9bab,this.ambient.night*.70+this.ambient.weather.overcast*.24));
  this.cameras.main.setBackgroundColor(hex(this.ambient.skyTop));
  this.environment.paintSky(this.cameras.main,this.ambient);
  this.paintLandscape(sceneHour,weatherNow,district);
  const fever=visitor?undefined:ownLiveDay()?.fever;
  const glow=fever?feverLighting(fever.startsAt,fever.endsAt,weatherNow,this.motion):0;
  this.paintLighting(h,glow);
 }
 if(now-this.rainAt>=33){
  this.rainAt=now;
  this.environment.paintRain(this.cameras.main,weatherNow,this.ambient.weather.rain,this.motion,this.sheltered);
 }
 this.frontage.update(now,this.motion,this.ambient);
 for(const {badge,role} of this.roleBadges)badge.setVisible(role!=='public'||this.cameras.main.zoom>=.62);
 for(const label of this.lockedTransitLabels)label.setScale(Math.max(1,.48/this.cameras.main.zoom));
 if(this.landMarker.visible){
  const size=Math.max(1,.58/this.cameras.main.zoom);
  this.landMarker.setScale(size);
  this.landCoin.setPosition(this.landMarker.x-this.landMarker.displayWidth/2+16*size,this.landMarker.y+7*size)
   .setDisplaySize(20*size,20*size);
 }
 for(const fx of this.effects){
  const cycle=(now+fx.phase)%4800;
  fx.image.setVisible(this.motion&&cycle<fx.frames*110&&(!fx.room||this.shutters.openFront(fx.room)&&openAt(fx.room,h)))
   .setFrame(Math.min(fx.frames-1,Math.floor(cycle/110)));
 }
 const burstLabels:{x:number;y:number;width:number;height:number}[]=[];
 const labelScale=Math.min(1.75,Math.max(1,.74/this.cameras.main.zoom));
 this.bursts=this.bursts.filter(fx=>{
  const elapsed=now-fx.start;
  if(!this.motion||elapsed>=1400){
   fx.image.destroy();
   fx.text?.destroy();
   return false;
  }
  if(elapsed<0)return true;
  const visible=floorVisible(fx.floor),alpha=Math.min(1,(1400-elapsed)/350),progress=elapsed/1400;
  if(fx.frames)fx.image.setFrame(Math.min(fx.frames-1,Math.floor(elapsed/130)));
  fx.image.setVisible(visible).setY(fx.y-fx.rise*progress).setAlpha(alpha);
  if(fx.text){
   const y=fx.y-fx.textOffset-49*progress;
   const bounds={x:fx.text.x,y,width:fx.text.width*labelScale+6,height:fx.text.height*labelScale};
   const clear=!burstLabels.some(other=>Math.abs(other.x-bounds.x)<(other.width+bounds.width)/2&&Math.abs(other.y-y)<(other.height+bounds.height)/2);
   fx.text.setScale(labelScale).setVisible(visible&&clear).setY(y).setAlpha(alpha);
   if(visible&&clear)burstLabels.push(bounds);
  }
  return true;
 });
 if(hr!==this.lastHour){this.lastHour=hr;this.syncRoomLife();this.planWalkers();}
 const g=this.transportMotion;g.clear();if(this.motion&&transportVisible){for(const r of this.escalators){const t=roomType(r.type)!,left=t.direction===-1;for(let i=0;i<8;i++){const p=(i/8+now/2100)%1;const xx=(left?1-(.23+.49*p):.23+.49*p)*t.width*CELL+r.x*CELL;const yy=yFor(r.f+1)+(0.82-.42*p)*CELL*2;g.lineStyle(2,0xd5f4f2,.55).lineBetween(xx-3,yy,xx+3,yy);}}}
 for(const v of this.buildVisuals){const j=game.jobs.find(j=>j.id===v.id);if(!j)continue;const p=Math.max(0,Math.min(1,(now-j.started)/Math.max(1,j.ends-j.started)));v.text.setText(`${Math.floor(p*100)}% · ${Math.max(0,Math.ceil((j.ends-now)/1000))} dtk`);if(j.target.kind==='room'){const stage=p<.5?'floor-konstruksi_papan':'floor-konstruksi_terpal';if(!this.failed.has(stage))for(const img of v.image)if(img.texture.key!==stage)img.setTexture(stage);}if(v.worker){
  const phase=now/650+v.id;
  const direction=Math.cos(phase)<0?'left':'right';
  v.worker.setPosition(v.x+(this.motion?Math.sin(phase)*9:0),v.y)
   .setFrame(npcFrame(v.character,this.motion?direction:'front',Math.floor(now/180)));
 }}
 this.updateDutyTasks(now,weatherNow);
 const doors=new Map<string,number>();
 const alphaAt=(floor:number)=>floorVisible(floor)?floorAlpha(floor):0;
 this.duty.update(now,this.motion,alphaAt,doors,this.ambient.night);
 if(!this.motion){
  for(const [,{round,sprite}] of this.duty.people()){
   if(sprite.visible)this.npcBubbles.add(round.post.type==='clean'?'jangkauan-kebersihan':'jangkauan-satpam',sprite.x,sprite.y-41,1,sprite.alpha);
  }
 }
 this.visitorWalkers.update(now,onlineView()?.now,this.motion,alphaAt,doors);
 const opening=new Map<string,boolean>();
 const roomActive=(room:Room)=>!economy.bankrupt&&!!snapshot.rooms.get(roomKey(room))?.active;
 const roomOpen=(room:Room)=>{
  const key=roomKey(room);
  if(!opening.has(key))opening.set(key,roomActive(room)&&openAt(room,h));
  return opening.get(key)!;
 };
 this.shutters.update(performance.now(),this.motion,roomOpen);
 const visibleRoomOpen=(room:Room)=>this.shutters.openFront(room)&&roomOpen(room);
 this.queueActors.update(now,this.motion,visibleRoomOpen,alphaAt,id=>this.visitorWalkers.isVisible(id));
 this.updateRoomLife(now,h,visibleRoomOpen,roomActive);
 for(const w of this.walkers){const {journey:j,sprite,character}=w;const sidewalkEnd=w.street&&this.motion?(w.side<0?(visitor?-1.8:LEFT_TRANSIT_EDGE-1.8):b.land+1.8):undefined;const p=sampleEntryJourney(j,this.motion?now+w.offset:j.travel,sidewalkEnd);const x=(p.x+.5)*CELL,y=yFor(p.f)+CELL-9+p.streetOffset;const dx=p.direction|| (p.leg?(p.leg.b.x-p.leg.a.x)*(p.back?-1:1):0);const lift=p.kind==='lift'&&!!p.leg;const d=lift?doorMotion(p.p):undefined;const stationary=p.standing||p.kind==='escalator'||lift;const pose=p.door?(p.back?'front':'back'):stationary?(lift&&!p.back?'back':'front'):(dx<0?'left':'right');const group=p.outside?this.outsideWalkers:this.people;if(sprite.parentContainer!==group)group.add(sprite);const queued=!w.worker&&p.arrived&&displayQueue(w.target);sprite.setPosition(x,y).setFrame(npcFrame(character,pose,Math.floor((now+w.offset)/(p.kind==='stairs'?210:140)))).setAlpha(p.alpha*floorAlpha(p.f)).setVisible(floorVisible(p.f)&&!d?.hidden&&!queued);
 w.returning=p.back||p.atOrigin;w.arrived=p.arrived||p.atOrigin;
 if(lift&&d&&p.leg){for(const [cell,value] of [[p.leg.a,d.source],[p.leg.b,d.destination]] as const){const k=key(cell.x,cell.f);doors.set(k,Math.max(doors.get(k)??0,value));}}}
 visitorInspection.update();
 if(mode!=='view')this.npcBubbles.begin();
 this.npcBubbles.render(this.unitMarkers.occupied(),(x,y)=>x<0||x>=b.land*CELL||this.roomOnView(fAt(y+41)));
 const lift=roomType('lift')!;
 for(const [k,{image,role}] of this.liftImages){
  const frame=doors.get(k)??0;
  const requested=this.roomArtworkTexture(lift,role,frame);
  let texture=requested;
  if(this.failed.has(texture))texture=this.roomArtworkTexture(lift,'public',frame);
  if(this.failed.has(texture))texture='lift';
  if(image.texture.key!==texture)image.setTexture(texture);
 }
 }

}
let pending:{target:Target;expectedLocal:number;expectedGlobal:number;expectedSeconds:number}|undefined;
const transitDialog=$<HTMLDialogElement>('transitUnlock');
const transitConfirm=$<HTMLButtonElement>('transitUnlockConfirm');
let pendingTransit:ReturnType<typeof transitPlot>;
function showTransitUnlock(type:string){
 const plot=transitPlot(type);
 if(!plot||visitor||blocked||economy.bankrupt)return;
 tick();
 if(economy.bankrupt)return;
 pendingTransit=plot;
 const room=roomType(type)!;
 $('transitUnlockTitle').textContent='Buka '+room.name;
 $<HTMLImageElement>('transitUnlockArt').src=asset(room.asset);
 $('transitUnlockBenefit').textContent=`+${externalRate(type,1)}% dari kapasitas layanan toko sebagai kuota pembeli eksternal, maksimal ${externalCapacity(type,1)} orang per hari virtual saat fasilitas beroperasi.`;
 setMoneyText($('transitUnlockPrice'),localMoney(plot.cost));
 setMoneyText($('transitUnlockBalance'),localMoney(game.local));
 const check=checkTransitUnlock(game,type);
 $('transitUnlockStatus').textContent=check.ok?'Fasilitas terbuka langsung setelah dibayar. Sambungkan ke lobi dan penuhi kebutuhan utilitas agar beroperasi.':check.reason;
 transitConfirm.disabled=!check.ok;
 if(!transitDialog.open)transitDialog.showModal();
}
$('transitUnlockClose').onclick=$('transitUnlockCancel').onclick=()=>transitDialog.close();
transitDialog.addEventListener('close',()=>{pendingTransit=undefined;});
transitConfirm.onclick=async()=>{
 const plot=pendingTransit;
 if(!plot||transitConfirm.disabled||visitor||blocked)return;
 transitConfirm.disabled=true;
 tick();
 if(economy.bankrupt){transitDialog.close();return;}
 if(onlineMode()){
  if(await remote({action:'unlockTransit',type:plot.type,expectedCost:plot.cost}))transitDialog.close();
  else if(transitDialog.open)showTransitUnlock(plot.type);
  return;
 }
 const result=unlockTransit(game,plot.type,plot.cost);
 if(result.ok){
  transitDialog.close();
  changed(`${roomType(plot.type)!.name} telah dibuka.`);
 }else $('transitUnlockStatus').textContent=result.reason;
};
function rangePlan(a:Cell,z:Cell){
 const member=onlineMode()?onlineView()?.me:undefined;
 return blocked||economy.bankrupt||(onlineMode()&&member?.status!=='active')
  ?{ok:false as const,reason:'Gedung tidak dapat membangun.'}
  :planStructureBatch(game,a,z,Date.now(),currentPolicy().constructionCost,member?.research.technology);
}
let rangePending:{first:Cell;last:Cell;expectedLocal:number;expectedSeconds:number}|undefined;
function showRangeOrder(first:Cell,last:Cell){
 if(!floorVisible(last.f))return;
 tick();
 const plan=rangePlan(first,last);
 if(!plan.ok){message(plan.reason,true);return;}
 rangePending={first,last,expectedLocal:plan.local,expectedSeconds:plan.seconds};
 $('rangeSummary').textContent=`${floorName(first.f)} · Blok ${Math.min(first.x,last.x)+1}–${Math.max(first.x,last.x)+1} · ${plan.jobs.length} proyek`;
 $('rangeCost').replaceChildren(
  economyTile('money','Biaya total',`${ownCurrency().code} ${fmt(plan.local)}`),
  economyTile('clock','Durasi',constructionDuration(plan.seconds))
 );
 $<HTMLDialogElement>('rangeOrder').showModal();
}
$('rangeCancel').onclick=()=>$<HTMLDialogElement>('rangeOrder').close();
$<HTMLDialogElement>('rangeOrder').addEventListener('close',()=>{rangePending=undefined;});
$('rangeConfirm').onclick=()=>{
 const order=rangePending;rangePending=undefined;$<HTMLDialogElement>('rangeOrder').close();
 if(!order)return;
 tick();
 if(blocked||economy.bankrupt)return;
 if(onlineMode()){void remote({action:'startBatch',...order});return;}
 const plan=rangePlan(order.first,order.last);
 if(!plan.ok){message(plan.reason,true);return;}
 if(plan.local!==order.expectedLocal||plan.seconds!==order.expectedSeconds){message('Perkiraan berubah. Pilih ulang rentang.',true);return;}
 commitStructureBatch(game,plan);
 world?.finish({ok:true},`${plan.jobs.length} proyek konstruksi dimulai.`);
};
function showOrder(t:Target,q:ReturnType<typeof quote>){
 pending={target:t,expectedLocal:q.cost,expectedGlobal:q.global,expectedSeconds:q.seconds};
 const type=t.kind==='room'?roomType(t.type):undefined;
 $<HTMLImageElement>('orderPreview').src=asset(unitArt(type?.asset??STRUCTURE_ASSET));
 $('orderFootprint').textContent=`${type?.width??1} blok × ${type?.height??1} lantai${type&&isFrontTransport(type.id)?' · Lapis transportasi':''}`;
 $('orderBenefits').replaceChildren(...(type?[buildingEffects(type,1,!!management.resources,false),utilityPreview(type,1,!!management.resources)]:[]));
 $('orderEffect').textContent=type?roomEffect(type):'Petak lantai untuk jalur akses atau ruangan.';
 if(type?.kind==='business'&&onlineView()?.me?.buildingPermit==='mall'&&t.kind==='room'){
  const policy=mallPolicyAt(management.mallPolicy,economy.day+2,management.agencyOptOut);
  const job=profile(type);
  if(ownerCounter(b,policy)&&job.staff&&!job.office){
   const rules=mallUnitPolicy(policy,roomKey(t),job.group);
   const cost=Math.round(Math.ceil(residentWage(type)*1.35)*mallOpening(rules.shift,job).hours/job.hours);
   $('orderEffect').textContent+=' Pemilik tetap di kedai. '+(rules.agency?'Jika staf kurang, agensi sekitar '+localMoney(cost)+' per petugas per hari.':'Tanpa pekerja distrik, gerai ini tidak bisa melayani. Agensi nonaktif.');
  }
 }
 $('orderTitle').textContent=`${nameFor(t)} · ${t.kind==='room'?roomLocation(t):`${floorName(t.f)} · Blok ${t.x+1}`}`;
 $('orderDetail').replaceChildren(
  economyTile('money',q.global?'Biaya konstruksi (Global)':'Biaya total',buildPaymentText(q.cost,q.global),
   q.support?`Bantuan jenama ${ownCurrency().code} ${fmt(q.support)} sudah dipotong`:undefined),
  economyTile('clock','Durasi',constructionDuration(q.seconds))
 );
 configureTransportOrder(t,type);
 $<HTMLDialogElement>('order').showModal();
}
const roleHelp:Record<TransportRole,string>={
 public:'Dapat dipakai pengunjung, penghuni, dan staf.',
 service:'Khusus petugas operasional dan logistik.',
 priority:'Akses umum. Penalti kenyamanan 1 poin per lantai, dibanding 2 poin pada eskalator umum.',
};
function fillTransportRoles(select:HTMLSelectElement,roles:readonly TransportRole[],selected:TransportRole){
 select.replaceChildren(...roles.map(role=>new Option(roleLabel[role],role,role===selected,role===selected)));
}
function configureTransportOrder(t:Target,type:ReturnType<typeof roomType>){
 const panel=$('orderTransport'),confirm=$<HTMLButtonElement>('orderConfirm');
 panel.hidden=t.kind!=='room'||!transportRoles(t.type).length;
 confirm.disabled=false;
 if(panel.hidden||t.kind!=='room'||!type)return;
 const select=$<HTMLSelectElement>('orderTransportRole'),hint=$('orderTransportHint');
 const shaft=t.type==='lift'?liftShaft(game,t):[],fixed=shaft[0]?transportRole(shaft[0]):undefined;
 fillTransportRoles(select,transportRoles(t.type),fixed??transportRole(t));
 select.disabled=!!fixed;
 const update=()=>{
  const role=select.value as TransportRole,next={...t,role};
  if(pending)pending.target=next;
  const check=checkTransportBuild(game,next);
  confirm.disabled=!check.ok;
  hint.textContent=check.ok?(fixed?'Mengikuti fungsi rangkaian lift yang tersambung. ':'')+roleHelp[role]:check.reason;
  $<HTMLImageElement>('orderPreview').src=asset(unitTransportArt(type,role));
 };
 select.onchange=update;
 update();
}
$('orderCancel').onclick=()=>{pending=undefined;$<HTMLDialogElement>('order').close();};
$<HTMLDialogElement>('order').addEventListener('close',()=>{pending=undefined;});
$('orderConfirm').onclick=()=>{const order=pending;pending=undefined;$<HTMLDialogElement>('order').close();if(!order||blocked)return;tick();if(economy.bankrupt)return;if(onlineMode()){void remote({action:'start',...order});return;}world?.finish(start(game,order.target,Date.now()),'Konstruksi dimulai. Biaya dibayar di muka.');};
let landOrder:{count:number;first:number;local:number;global:number}|undefined;
function showLandOrder(count:number){
 if(visitor||blocked||economy.bankrupt||viewScale()!=='tower'||(onlineMode()&&onlineView()?.me?.status!=='active'))return;
 tick();
 if(economy.bankrupt)return;
 const cost=currentLandQuote(count);
 if(cost===null){message('Jumlah blok perluasan tidak valid.',true);return;}
 const first=b.land+1;
 landOrder={count,first,...cost};
 $('landOrderPlots').textContent=count===1?`Blok ${first} di sebelah kanan gedung.`:`Blok ${first}–${first+count-1} di sebelah kanan gedung.`;
 const enoughLocal=game.local>=cost.local,enoughGlobal=economy.global>=cost.global;
 setMoneyText($('landOrderPrice'),localMoney(cost.local));
 $('landOrderPermit').hidden=cost.global===0;
 setMoneyText($('landOrderGlobal'),formatCurrency(cost.global,GLOBAL_CURRENCY));
 setMoneyText($('landOrderBalance'),enoughLocal&&enoughGlobal?[
  localMoney(game.local-cost.local),
  ...(cost.global?[formatCurrency(economy.global-cost.global,GLOBAL_CURRENCY)]:[]),
 ].join(' · '):'—');
 const warning=$('landOrderWarning');
 warning.hidden=enoughLocal&&enoughGlobal;
 warning.textContent=!enoughLocal&&!enoughGlobal?'Saldo Lokal dan Global belum cukup.':
  !enoughLocal?'Saldo Lokal belum cukup.':'Saldo Global belum cukup untuk izin perluasan.';
 $<HTMLButtonElement>('landOrderConfirm').disabled=!enoughLocal||!enoughGlobal;
 $<HTMLDialogElement>('landOrder').showModal();
}
const landDialog=$<HTMLDialogElement>('landOrder');
const closeLandOrder=()=>landDialog.close();
$('landCount').addEventListener('input',stats);
$('expand').onclick=()=>showLandOrder(Number($<HTMLInputElement>('landCount').value));
$('landShortcut').onclick=()=>showLandOrder(1);
$('landOrderClose').onclick=closeLandOrder;
$('landOrderCancel').onclick=closeLandOrder;
landDialog.addEventListener('close',()=>{if(!landDialog.open)landOrder=undefined;});
$('landOrderConfirm').onclick=()=>{
 const order=landOrder;
 landOrder=undefined;
 closeLandOrder();
 if(!order||visitor||blocked)return;
 tick();
 if(economy.bankrupt)return;
 const fresh=currentLandQuote(order.count);
 if(order.first!==b.land+1||fresh?.local!==order.local||fresh.global!==order.global){message('Batas atau harga lahan berubah. Pilih ulang bloknya.',true);return;}
 if(game.local<order.local){message('Saldo Lokal belum cukup.',true);return;}
 if(economy.global<order.global){message('Saldo Global belum cukup untuk izin perluasan.',true);return;}
 if(onlineMode())void remote({action:'land',count:order.count,expectedLand:order.first-1,expectedLocal:order.local,expectedGlobal:order.global});
 else world?.finish(buyLand(game,order.count),'Lahan bertambah ke kanan. Petak baru siap dibangun.');
};
$('reset').onclick=()=>{if(onlineMode())return;if(confirm('Hapus seluruh gedung uji lokal? Tindakan ini tidak dapat dibatalkan.')){recapSeen.delete('plaza-recap-local');try{localStorage.removeItem('plaza-recap-local');}catch{}game=newGame();b=game.building;management=newManagement();enableResources(management,b);economy=newEconomy(Date.now());achievements={};blocked=false;saveWarning='';world?.home();world?.finish({ok:true},'Gedung uji direset.');}};
$('loadDismiss').onclick=()=>{$('loadingScreen').hidden=true;};
function openFloorMap(){const {b,game,management}=visualState();const root=$('floorMapBody');root.replaceChildren();const counts=new Map<number,number>(),occupied=new Set<string>();for(const c of b.cells){counts.set(c.f,(counts.get(c.f)??0)+1);occupied.add(key(c.x,c.f));}const reserved=new Set(game.jobs.flatMap(j=>footprint(j.target).map(c=>c.f)));for(let f=MAX_FLOOR;f>=MIN_FLOOR;f--){const count=counts.get(f)??0;const button=document.createElement('button');button.type='button';button.className='floor-map-row';button.dataset.built=String(count>0);const title=document.createElement('strong');title.textContent=floorName(f)+(management.floorNames[String(f)]?' · '+management.floorNames[String(f)]:'');const meter=document.createElement('span');meter.className='floor-map-meter';for(let x=0;x<b.land;x++){const block=document.createElement('i');block.className=occupied.has(key(x,f))?'built':'';meter.append(block);}meter.setAttribute('aria-hidden','true');const text=document.createElement('small');text.textContent=`${count}/${b.land}${reserved.has(f)?' · Proyek':''}`;button.setAttribute('aria-label',`${floorName(f)}, ${count} dari ${b.land} blok${reserved.has(f)?', proyek aktif':''}`);button.append(title,meter,text);button.onclick=()=>{$<HTMLDialogElement>('floorMap').close();if(viewScale()!=='tower')changeScale('tower');world?.jumpFloor(f);};root.append(button);}$<HTMLDialogElement>('floorMap').showModal();const first=root.querySelector<HTMLElement>('[data-built="true"]');(first??root.querySelector<HTMLElement>('.floor-map-row:nth-last-child(6)'))?.scrollIntoView({block:'center'});}
$('floorJump').onclick=openFloorMap;$('floorMapClose').onclick=()=>$<HTMLDialogElement>('floorMap').close();
$('zoomIn').onclick=()=>world?.zoomBy(1.2);$('zoomOut').onclick=()=>world?.zoomBy(1/1.2);$('home').onclick=()=>world?.home();$('up').onclick=()=>world?.moveFloor(1);$('down').onclick=()=>world?.moveFloor(-1);
$('focusTower').onclick=()=>{closeViewTools(true);world?.focusTower();};
const categoryLabels={housing:'Hunian',business:'Usaha',relaxation:'Relaksasi',utility:'Pendukung'};
function row(label:string,value:string){const node=el('div',undefined,'info-row');node.append(el('span',label),el('strong',value));return node;}
function action(label:string,fn:()=>void,disabled=false){const b=document.createElement('button');setMoneyText(b,label);b.disabled=disabled||blocked||economy.bankrupt;b.onclick=fn;return b;}
let inspected:Room|undefined;
function refreshManagement(){prune(management,b);pruneEconomy(economy,b);snapshot=simulate(b,management,economy.activity);renderContext();refreshUnitDiagnosis();exteriorEditor.refresh();refreshFacadeFinish();if($<HTMLDialogElement>('economyDialog').open)renderEconomy();shopHub.refresh();inventory.refresh();if($<HTMLDialogElement>('manage').open){if(!$('manageBody').hidden)renderManagement();else if(!$('manageTeam').hidden)updateManagerRoster?.();}renderStatistics();if($<HTMLDialogElement>('roomInfo').open&&inspected){const current=exactRoom(b,inspected.x,inspected.f,inspected.type);if(current){inspected=current;ownerInspector.update(ownUnitSummary(current),section=>renderRoom(current,section));}else $<HTMLDialogElement>('roomInfo').close();}}
function changed(text:string){refreshManagement();world?.draw();stats();if(save())message(text);}
function supplyMeter(value:number,max:number){const bar=document.createElement('progress');bar.className='supply-meter';bar.max=Math.max(1,max);bar.value=Math.min(max,value);bar.setAttribute('aria-label','Keterisian stok');return bar;}
function ownLiveDay(){return economy.liveDay;}
type StockStorage=ReturnType<typeof resourceLayout>['storage'];
function shopStockOutlook(room:Room){
 const stock=shopStockDetail(b,management,snapshot,room);
 if(!stock)return;
 const remaining=stock.starter+stock.shelf+stock.available;
 if(!remaining)return 'Cadangan siap jual habis';
 const recent=economy.roomHistory?.[roomKey(room)]?.slice(-3)??[];
 const sold=recent.reduce((sum,day)=>sum+day.sold,0);
 if(!sold)return 'Belum cukup riwayat penjualan';
 const days=remaining*recent.length/sold;
 const estimate=days<1?'kurang dari 1':new Intl.NumberFormat('id-ID',{maximumFractionDigits:1}).format(days);
 return `≈ ${estimate} hari virtual · laju ${recent.length} hari terakhir`;
}
function ownStockout(r:Room,storage?:StockStorage){
 if(management.resources){
  return !!merchandise(r.type)&&starterLeft(management,r)+reserveLeft(management,storage??resourceLayout(b,management,snapshot).storage,r)===0;
 }
 const key=roomKey(r);
 return economy.liveDay?liveStore(economy,key)?.outOfStock===true:economy.report?.supply?.stores[key]?.outOfStock===true;
}
function queueFull(q:QueueStats){
 return q.queueLimit>0&&q.waiting>=q.queueLimit;
}
const UNIT_EVENT_MS=24000;
function unitIssueContext(now=Date.now()){
 const resources=management.resources;
 const layout=resources?resourceLayout(b,management,snapshot):undefined;
 const inTransit=resources?.orders.filter(order=>order.arrives>now);
 const applications=onlineView()?.me?.buildingPermit==='housing'?visibleHousingApplications(economy,now):[];
 const offers=new Set(applications.filter(offer=>!offer.accepted).map(offer=>offer.lease.home));
 const committed=new Set(applications.filter(offer=>offer.accepted).map(offer=>offer.lease.home));
 const patrol=layout?patrolAlerts(b,management,snapshot,layout.wasteCapacity):undefined;
 return {now,resources,layout,patrol,offers,committed,inbound:inTransit?.length?incomingStock(inTransit):undefined,
  hour:hourAt(economy.nextAt,now,economy.dayLengthMs??LEGACY_DAY)};
}
const recentUnitEvent=(at:number|undefined,now:number)=>at!==undefined&&now>=at&&now-at<UNIT_EVENT_MS;
function scheduledRoomOpen(room:Room,hour:number){
 const sale=economy.liveDay?.sales[roomKey(room)];
 const hours=buildingHoursAt(management.buildingHours,economy.day+1);
 const opening=mallRoomOpening(room)??profile(roomType(room.type)!);
 return buildingOpenAt(hours,hour)&&(sale?.windows?opensAt(sale.windows,hour):((hour-opening.start+24)%24)<opening.hours);
}
function unitIssues(r:Room,context=unitIssueContext()):IssueKind[]{
 const {now,resources,layout,inbound,hour,offers,committed}=context;
 const id=roomKey(r),type=roomType(r.type)!;
 if(licensedStore(r.type)&&!hasBrandLicense(management.brandLicenses,r.type,now))return [];
 const state=snapshot.rooms.get(id),queue=liveQueue(economy,id);
 const stock=!!state?.active||hasAccessIssue(state);
 const housing=recentUnitEvent(economy.report?.at,now)?economy.report?.rooms[id]?.housing:undefined;
 const issues=unitBubbleIssues({state,disabled:setting(management,r).off,
  stock:stock&&ownStockout(r,layout?.storage),
  queue:!!state?.active&&!!queue&&queueFull(queue),
  closed:!!state?.active&&type.kind==='business'&&!scheduledRoomOpen(r,hour),
  patrol:context.patrol?.get(id)?.map(alert=>alert.kind),
  waste:r.type===DEPOT&&!!state?.active&&!!layout?.wasteCapacity&&(resources?.waste??0)>=layout.wasteCapacity,
  shipment:stock&&!!inbound&&incomingForRoom(r.type,inbound)>0,
  unload:resources?.lastUnload?.dock===id&&recentUnitEvent(resources.lastUnload.at,now),
  departed:!!housing?.departures,renewed:!!housing?.retention?.renewed,
 });
 if(type.kind==='housing'&&onlineView()?.me?.buildingPermit==='housing'){
  if(offers.has(id))issues.unshift('contract');
  else if(!issues.length&&!committed.has(id)&&!economy.residents[id]?.some(Boolean))issues.push('vacant');
 }
 return issues;
}
function visitedUnitIssues(r:Room,now:number):IssueKind[]{
 const room=visitor&&visitRoom(visitor,r);
 if(!room||room.licenseExpired)return [];
 if(!room.active)return ['inactive'];
 const issues:IssueKind[]=[];
 if(room.stockout)issues.push('stock');
 if(room.customerQueue&&queueFull(room.customerQueue))issues.push('queue');
 const clock=visitor?.publicHours,hour=clock&&publicHourAt(clock,now);
 if(roomType(r.type)?.kind==='business'&&clock&&hour!==undefined
  &&(!buildingOpenAt(clock.hours,hour)||room.serviceHours&&!room.serviceHours.standby&&!opensAt(room.serviceHours.windows,hour)))issues.push('hours');
 return issues;
}
const diagnosisDialog=$<HTMLDialogElement>('unitDiagnosis');
const unitDiagnosis=mountUnitDiagnosis(diagnosisDialog);
const visitorInspection=mountVisitorInspection($<HTMLDialogElement>('visitorInspection'),()=>world?.inspectablePeople()??{scope:'local',cards:[]});
$('visitorInspectOpen').onclick=()=>{closeViewTools(true);visitorInspection.open();};
let diagnosedUnit:string|undefined,recapDiagnosis=false;
const diagnosisUnitDetail=$<HTMLButtonElement>('diagnosisUnitDetail');
diagnosisUnitDetail.onclick=()=>{
 const room=b.rooms.find(room=>roomKey(room)===diagnosedUnit);
 if(!room||visitor)return;
 if(recapDiagnosis){
  openLinkedPanel(diagnosisDialog,$<HTMLDialogElement>('roomInfo'),()=>showRoom(room),'Diagnosis gerai');
  return;
 }
 unitDiagnosis.close();
 focusRoom=room;
 choices=candidates(room.x,room.f);
 renderContext();
 world?.draw();
 showRoom(room);
};

function refreshUnitDiagnosis(){
 if(diagnosisDialog.open)renderUnitDiagnosis();
}
function openUnitDiagnosis(key:string){
 if(mode!=='view'||viewScale()!=='tower'||document.querySelector('dialog[open]'))return;
 if(visitor){
  const room=displayBuilding().rooms.find(r=>roomKey(r)===key);
  if(room)showVisitorRoom(room);
  return;
 }
 if(blocked||economy.bankrupt)return;
 tick();
 const room=b.rooms.find(room=>roomKey(room)===key);
 if(!room)return;
 const context=unitIssueContext();
 const kinds=unitIssues(room,context),[primary]=kinds;
 if(primary==='contract'){openHousingApplications(room);return;}
 if(primary==='vacant'){showRoom(room);return;}
 const patrol=context.patrol?.get(key)?.find(alert=>alert.kind===primary);
 if(kinds.length===1&&patrol){openPatrolAlert(patrol);return;}
 if(kinds.length===1&&primary==='waste'&&room.type===DEPOT){openWasteControl(room);return;}
 recapDiagnosis=false;
 diagnosedUnit=key;
 if(renderUnitDiagnosis())unitDiagnosis.open();
}
function recapStockRoom(report=economy.report){
 const layout=management.resources?resourceLayout(b,management,snapshot):undefined;
 return b.rooms.filter(room=>merchandise(room.type)&&snapshot.rooms.get(roomKey(room))?.active&&ownStockout(room,layout?.storage))
  .sort((a,c)=>(report?.rooms[roomKey(c)]?.mall?.agencyCost??0)-(report?.rooms[roomKey(a)]?.mall?.agencyCost??0))[0];
}
function openRecapStockDiagnosis(source:HTMLDialogElement,label:string,key?:string){
 const room=key?b.rooms.find(room=>roomKey(room)===key&&merchandise(room.type)):recapStockRoom();
 if(!room||visitor||blocked||economy.bankrupt){
  openLinkedPanel(source,$<HTMLDialogElement>('inventoryDialog'),()=>inventory.open('shops'),label);
  return;
 }
 openLinkedPanel(source,diagnosisDialog,()=>{
  recapDiagnosis=true;
  diagnosedUnit=roomKey(room);
  if(renderUnitDiagnosis())unitDiagnosis.open();
 },label);
}
function renderUnitDiagnosis(){
 const key=diagnosedUnit;
 const r=b.rooms.find(room=>roomKey(room)===key);
 if(!r||visitor||blocked||economy.bankrupt||!recapDiagnosis&&!floorVisible(r.f)){
  unitDiagnosis.close();
  return false;
 }
 const type=roomType(r.type)!;
 const issues:UnitIssue[]=[];
 const current=unitIssueContext();
 const kinds=unitIssues(r,current);
 if(recapDiagnosis&&!kinds.includes('stock')&&ownStockout(r,current.layout?.storage))kinds.unshift('stock');
 const inventoryPage=(page:'orders'|'warehouses')=>openLinkedPanel(diagnosisDialog,$<HTMLDialogElement>('inventoryDialog'),
  ()=>inventory.open(page),'Diagnosis gerai');
 const next=(label:string,kind:IssueKind,go:(room:Room)=>void,keepOpen=false)=>({label,run:()=>{
  tick();
  const fresh=exactRoom(b,r.x,r.f,r.type);
  if(!diagnosisDialog.open||!fresh||!unitIssues(fresh).includes(kind)&&!(recapDiagnosis&&kind==='stock'&&ownStockout(fresh))){
   refreshUnitDiagnosis();
   return;
  }
  if(!keepOpen)unitDiagnosis.close();
  go(fresh);
 }});
 if(kinds.includes('repair')){
  const position=automaticRepairQueue(b,management,snapshot,currentMaintenancePolicy()).indexOf(r);
  issues.push({kind:'repair',detail:position>=0?`Menunggu teknisi · antrean ke-${position+1}.`:'Kondisi 0%. Unit berhenti beroperasi sampai perbaikan selesai.',
   actions:[next('Buka perbaikan','repair',openMaintenance)]});
 }
 if(kinds.includes('access')){
  const problem=diagnoseUnitAccess(b,snapshot,r);
  const route='route'in problem?problem.route:undefined;
  const cell=route??('cell'in problem?problem.cell:r);
  const highlight=next('Sorot jalur','access',()=>world?.focusAccess(cell));
  const build=(label:string,type?:string)=>next(label,'access',()=>{
   setPanel(true);
   if(type)selectBuildRoom(type);
   else setMode('structure');
   world?.focusAccess(cell);
  });
  const inspect=next('Lihat pengaturan jalur','access',()=>{
   if(!route)return;
   world?.jumpRoom(route);
   showRoom(route,'Operasional');
  });
  if(problem.kind==='staff'){
   issues.push({kind:'access',detail:`${roomType(problem.route.type)?.name??'Jalur'} di ${floorName(problem.route.f)} · Blok ${problem.route.x+1} khusus staf. Pengunjung dan penghuni perlu jalur umum.`,actions:[inspect,highlight]});
  }else if(problem.kind==='transport'){
   const state=snapshot.rooms.get(roomKey(problem.route));
   issues.push({kind:'access',detail:`${roomType(problem.route.type)?.name??'Jalur'} di ${floorName(problem.route.f)} · Blok ${problem.route.x+1} belum aktif.`,note:state?.reason,actions:[inspect,highlight]});
  }else if(problem.kind==='gap'){
   issues.push({kind:'access',detail:`Lorong dari lobi terputus di ${floorName(cell.f)} · Blok ${cell.x+1}.`,actions:[highlight,build('Bangun struktur')]});
  }else if(problem.kind==='lobby'){
   issues.push({kind:'access',detail:'Unit ini memerlukan lobi aktif yang terhubung ke petaknya.',
    actions:route?[inspect,highlight]:[build('Pilih lobi','entry')]});
  }else{
   issues.push({kind:'access',detail:`${floorName(cell.f)} belum terhubung ke lobi. Sambungkan dengan tangga, eskalator, atau lift umum.`,
    actions:[build('Bangun jalur','stairs_kanan'),highlight]});
  }
 }
 if(recapDiagnosis&&!kinds.includes('stock')){
  issues.push({kind:'stock',heading:'Status stok terbaru',detail:'Stok gerai sekarang tersedia.',
   actions:[{label:'Lihat stok gerai',run:()=>openLinkedPanel(diagnosisDialog,$<HTMLDialogElement>('roomInfo'),()=>showRoom(r,'Stok'),'Diagnosis gerai')}]});
 }
 if(kinds.includes('stock')){
  const stock=shopStockDetail(b,management,snapshot,r),state=management.resources;
  const inspect=next('Lihat stok gerai','stock',room=>openLinkedPanel(diagnosisDialog,$<HTMLDialogElement>('roomInfo'),
   ()=>showRoom(room,'Stok'),'Diagnosis gerai'),true);
  let issue:UnitIssue={kind:'stock',detail:'Gerai tutup. Stok dasar terisi pada pergantian hari virtual.',actions:[inspect]};
  if(stock&&state){
   const incoming=stock.items.reduce((total,item)=>total+item.incoming,0);
   const unavailable=stock.items.reduce((total,item)=>total+item.unavailable,0);
   const plan=stockOrderPlan(b,management,snapshot,game.local,false,{allows:room=>roomKey(room)===key});
   const docks=current.layout?.docks.length??0;
   const arrives=incoming?Math.min(...stock.items.map(item=>current.inbound?.get(item.sku)?.arrives??Infinity)):Infinity;
   const detail='Gerai tutup. Stok dasar terisi saat hari virtual berganti.';
   if(incoming&&Number.isFinite(arrives)){
    const timing=arrives>current.now?` · Perkiraan tiba ${new Date(arrives).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}`:' · Menunggu bongkar';
    issue={kind:'stock',detail,note:`${fmt(incoming)} unit cocok dalam kiriman${timing}.`,
     actions:[next('Pantau kiriman','stock',()=>inventoryPage('orders'),true)]};
   }else if(unavailable){
    issue={kind:'stock',detail,note:`${fmt(unavailable)} unit cocok ada di gudang nonaktif.`,
     actions:[next('Periksa gudang','stock',()=>inventoryPage('warehouses'),true)]};
   }else if(!stock.activeWarehouses||!docks){
    const type=!stock.activeWarehouses?'toko1_gudang':'util_loading_dock';
    const label=!stock.activeWarehouses?'gudang':'loading dock';
    const existing=b.rooms.find(room=>room.type===type);
    issue={kind:'stock',detail,note:`Kiriman perlu ${label} aktif.`,
     actions:[next(existing?`Periksa ${label}`:`Bangun ${label}`,'stock',()=>{
      if(existing)openLinkedPanel(diagnosisDialog,$<HTMLDialogElement>('roomInfo'),()=>showRoom(existing,'Operasional'),'Diagnosis gerai');
      else{
       closeLinkedPanels(diagnosisDialog);
       if(viewScale()!=='tower')changeScale('tower');
       showTutorialBuild(type);
      }
     },true)]};
   }else if(plan.units){
    issue={kind:'stock',detail,note:`${fmt(plan.units)} unit · ${localMoney(plan.cost)} · Truk tiba sekitar ${DELIVERY_MS/1000} dtk setelah dipesan.`,
     actions:[next('Pesan stok','stock',room=>openRoomSupplier(room,true),true)]};
   }else{
    const note=!plan.slots?'Slot truk penuh.':!plan.free?'Ruang kiriman di gudang habis.':'Saldo belum cukup untuk pesanan ini.';
    issue={kind:'stock',detail,note,actions:[!plan.slots?next('Pantau kiriman','stock',()=>inventoryPage('orders'),true)
     :!plan.free?next('Periksa gudang','stock',()=>inventoryPage('warehouses'),true):inspect]};
   }
  }
  issues.push(issue);
 }
 const queue=liveQueue(economy,roomKey(r));
 if(kinds.includes('queue')&&queue){
  const actions:UnitIssue['actions']=[];
  if(queue.staffShort)actions.push(next('Kelola pegawai','queue',room=>{
   openPeoplePage(peopleViewer(),'shops',room);
   openManagement('business');
  }));
  const group=serviceGroup(type);
  if(group)actions.push(next('Kupon Layanan Kilat','queue',()=>{
   shopHub.open('effects');
   openServiceCoupon?.(group.id);
  }));
  if(!actions.length)actions.push(next('Lihat pelayanan','queue',room=>{
   showRoom(room,'Pelayanan');
  }));
  const notes=[
   queue.overflow?`${fmt(queue.overflow)} orang mengantre di koridor.`:'',
   queue.staffShort?'Ada posisi pegawai yang belum terisi.':'',
  ].filter(Boolean);
  issues.push({kind:'queue',
   detail:`${fmt(queue.waiting)} dari ${fmt(queue.queueLimit)} tempat antre terisi. ${fmt(queue.serving)} dari ${fmt(queue.slots)} slot layanan sedang dipakai.`,
   note:notes.join(' '),actions});
 }
 const state=snapshot.rooms.get(roomKey(r));
 const operations=()=>showRoom(r,'Operasional');
 const noteFor:Partial<Record<IssueKind,()=>UnitIssue>>={
  power:()=>({kind:'power',detail:`${fmt(state?.used.power??0)} / ${fmt(state?.need.power??0)} listrik. ${state?.reason??''}`,actions:[next('Lihat utilitas','power',room=>showRoom(room,'Utilitas')),next('Kantor Operasional','power',openOperationsOffice)]}),
  water:()=>({kind:'water',detail:`${fmt(state?.used.water??0)} / ${fmt(state?.need.water??0)} air.`,actions:[next('Lihat utilitas','water',room=>showRoom(room,'Utilitas'))]}),
  technician:()=>{
   const job=current.resources&&repairOf(current.resources,r);
   const post=job?.posts&&b.rooms.find(room=>roomKey(room)===job.posts?.[0]);
   const actions=[next('Pantau perbaikan','technician',openMaintenance)];
   if(post)actions.push(next(`Lihat ${roomType(post.type)!.name}`,'technician',()=>openStaffRoom(post)));
   return {kind:'technician',detail:post?`Teknisi dari ${roomType(post.type)!.name}.`:'Perbaikan sedang berlangsung.',repair:job,actions};
  },
  operator:()=>({kind:'operator',detail:staffPost(OPERATIONS_OFFICE)?'Posisi operator belum terisi.':staffRequirement(OPERATIONS_OFFICE),actions:[next('Kantor Operasional','operator',openOperationsOffice)]}),
  hours:()=>({kind:'hours',detail:'Unit berada di luar jam buka yang dijadwalkan.',actions:[next('Lihat jam operasi','hours',operations)]}),
  disabled:()=>({kind:'disabled',detail:'Unit dinonaktifkan secara manual.',actions:[next('Aktifkan kembali','disabled',room=>changeResourceRoom(room,'toggle'))]}),
  inactive:()=>({kind:'inactive',detail:state?.reason??'Unit belum beroperasi.',actions:[next('Lihat pengaturan unit','inactive',operations)]}),
  shipment:()=>({kind:'shipment',detail:`${fmt(current.inbound?incomingForRoom(r.type,current.inbound):0)} unit stok yang cocok masih dalam pengiriman.`,actions:[next('Pantau kiriman','shipment',openShipmentTracker)]}),
  unload:()=>({kind:'unload',detail:`${fmt(current.resources?.lastUnload?.quantity??0)} unit baru selesai dibongkar.`,actions:[next('Pantau kiriman','unload',openShipmentTracker)]}),
  renewed:()=>({kind:'renewed',detail:`${fmt(economy.report?.rooms[roomKey(r)]?.housing?.retention?.renewed??0)} penghuni memperpanjang sewa.`,actions:[next('Lihat penghuni','renewed',room=>openUnitPeople(room,'residents'))]}),
  departed:()=>({kind:'departed',detail:`${fmt(economy.report?.rooms[roomKey(r)]?.housing?.departures??0)} penghuni pindah. Alasan tercatat di rincian hunian.`,actions:[next('Lihat rincian hunian','departed',room=>showRoom(room,'Pelayanan'))]}),
 };
 for(const kind of kinds){
  const patrol=current.patrol?.get(roomKey(r))?.find(alert=>alert.kind===kind);
  if(patrol){
   issues.push({kind,detail:patrol.detail,actions:[next(patrol.kind==='waste'?'Lihat depo':patrol.target?'Lihat pos':'Lihat layanan lantai',kind,()=>openPatrolAlert(patrol))]});
   continue;
  }
  if(kind==='shipment'&&kinds.includes('stock'))continue;
  if(kind==='waste'){
   issues.push({kind,detail:`${fmt(current.resources?.waste??0)} / ${fmt(current.layout?.wasteCapacity??0)} kapasitas depo aktif terisi.`,actions:[next('Lihat depo','waste',openWasteControl)]});
   continue;
  }
  const describe=noteFor[kind];
  if(describe)issues.push(describe());
 }
 issues.sort((a,b)=>recapDiagnosis&&a.kind!==b.kind&&(a.kind==='stock'||b.kind==='stock')
  ?(a.kind==='stock'?-1:1):kinds.indexOf(a.kind)-kinds.indexOf(b.kind));
 unitDiagnosis.render({name:type.name,location:roomLocation(r)},issues);
 return diagnosisDialog.open||issues.length>0;
}
function displayQueue(r:Room){return visitor?visitRoom(visitor,r)?.customerQueue:liveQueue(economy,roomKey(r));}
function renderCustomerStats(root:HTMLElement,q:QueueStats|undefined,live:boolean){if(!q)return;const panel=el('section',undefined,'supply-panel customer-panel');const resolved=q.served+q.left;panel.append(el('h3','Pelayanan pelanggan'),el('small',live?'Hari ini · sinkronisasi server':'Hari virtual terakhir'),row('Pelanggan datang',fmt(q.arrived)),row('Berhasil dilayani',fmt(q.served)),row('Sedang dilayani',`${q.serving}/${q.slots}`),row('Antrean',`${fmt(q.waiting)} / ${fmt(q.queueLimit)}`),row('Meluber ke koridor',fmt(q.overflow)),row('Pelanggan pergi',fmt(q.left)),row('Dialihkan ke usaha lain',fmt(q.redirected)),row('Datang dari antrean usaha lain',fmt(q.incoming)),row('Tingkat keberhasilan',resolved?Math.round(q.served/resolved*100)+'%':'—'),row('Rata-rata tunggu pelanggan yang mulai dilayani',q.started?Math.round(q.waitTotal/q.started)+' dtk':'—'),row('Durasi pelayanan',q.duration+' dtk'),row('Puncak antrean koridor',fmt(q.peakOverflow)));if(q.staffShort||q.slow||q.overflow)panel.append(el('p',[q.staffShort?'Pegawai kurang.':'',q.slow?'Pelanggan mulai tidak sabar.':'',q.overflow?'Koridor menjadi ramai.':''].filter(Boolean).join(' '),'manage-note'));root.append(panel);}
function renderSupplySummary(root:HTMLElement){const panel=el('section',undefined,'supply-panel');const report=economy.liveDay?.supply??economy.report?.supply;const cap=warehouseCapacity(snapshot.facilities.storage);const stock=b.rooms.filter(r=>facility(roomType(r.type)!)?.kind==='storage').reduce((n,r)=>n+stockTotal(economy.inventory?.[roomKey(r)]),0);panel.append(el('h3','Rantai pasokan'),row('Stok tersimpan / kapasitas aktif',`${fmt(stock)} / ${fmt(cap)} unit`),supplyMeter(stock,cap),row('Bonus penerimaan loading dock / hari',`${fmt(loadingBonus(snapshot.facilities.loading))} unit`));if(report){panel.append(el('small',economy.liveDay?'Hari ini · stok berjalan':'Catatan hari virtual terakhir'),row('Barang diterima gudang',fmt(report.received)+' unit'),row('Cadangan digunakan toko',fmt(report.issued)+' unit'),row('Cadangan dialokasikan',fmt(report.reserved)+' unit'),row('Kapasitas pelayanan belum terpasok',fmt(report.uncovered)+' unit'));if(report.returned)panel.append(row('Stok dikembalikan',fmt(report.returned)+' unit'));for(const k of GOODS){const n=b.rooms.reduce((v,r)=>v+(economy.inventory?.[roomKey(r)]?.[k]??0),0);if(n)panel.append(row(GOODS_LABEL[k],fmt(n)+' unit'));}}else panel.append(el('p','Belum ada laporan pasokan, atau fitur sedang dinonaktifkan.','manage-note'));panel.append(el('p','Toko menerima stok awal setiap hari. Gudang aktif mengisi ulang stok ketika dibutuhkan; tanpa stok cadangan, penjualan berhenti sampai pasokan harian berikutnya. Jika hari berjalan belum memiliki rencana pasokan, catatan menampilkan hari terakhir.','manage-note'));root.append(panel);}
let supplierDraft:ReturnType<typeof newSupplierDraft>|undefined,supplierScope:string|object='';
function currentSupplierDraft(){
 const member=onlineMode()?onlineView()?.me:undefined;
 const scope=member?`${member.id}:${member.joinedAt??0}`:game;
 if(!supplierDraft||supplierScope!==scope){supplierDraft=newSupplierDraft();supplierScope=scope;}
 return supplierDraft;
}
function openSupplierMarket(){
 const target=$<HTMLDialogElement>('shopDialog');
 const source=document.activeElement?.closest('dialog');
 const labels:Record<string,string>={unitDiagnosis:'Diagnosis gerai',dailyRecap:'Rekap harian',inventoryDialog:'Inventaris',roomInfo:'Detail unit',manage:'Kelola gedung'};
 const label=source&&labels[source.id];
 if(source&&label)openLinkedPanel(source,target,()=>shopHub.open('supplier'),label);
 else shopHub.open('supplier');
}
function openSupplier(items?:StockCartItem[]){
 const draft=currentSupplierDraft();
 if(items?.length){
  if(draft.pending)return;
  for(const {sku,quantity} of items)draft.items.set(sku,Math.max(quantity,draft.items.get(sku)??0));
  draft.search='';draft.filter='';draft.open=true;
  draft.section=items.some(item=>restaurantDish(item.sku))?'dishes':'general';
  draft.country=draft.category='';
  draft.message='Rekomendasi ditambahkan. Sesuaikan jumlah sebelum konfirmasi.';
 }
 if(draft.roomKey){
  delete draft.roomKey;
  draft.search=draft.filter=draft.country=draft.category='';
 }
 openSupplierMarket();
 if(items?.length)$('shopBody').querySelector<HTMLElement>('.supplier-cart summary')?.focus();
}
function openRoomSupplier(room:Room,recommend=false){
 const stock=merchandise(room.type);
 if(!stock||visitor||blocked||economy.bankrupt||!exactRoom(b,room.x,room.f,room.type))return;
 const draft=currentSupplierDraft();
 if(draft.pending)return;
 draft.roomKey=roomKey(room);
 if(recommend&&management.resources){
  const plan=stockOrderPlan(b,management,snapshot,game.local,false,{allows:item=>roomKey(item)===roomKey(room)});
  if(plan.units){
   for(const {sku,quantity} of plan.cargo)draft.items.set(sku,Math.max(quantity,draft.items.get(sku)??0));
   draft.open=true;
   draft.message='Rekomendasi ditambahkan. Periksa jumlah sebelum konfirmasi.';
  }
 }
 draft.section=stock.dishMenu?'dishes':'general';
 draft.search=draft.filter=draft.country=draft.category='';
 openSupplierMarket();
}
function openStockOrder(sku:string){
 const draft=currentSupplierDraft();
 delete draft.roomKey;
 const dish=restaurantDish(sku);
 draft.search=stockedProductName(sku)??'';
 draft.filter='';
 draft.section=dish?'dishes':'general';
 draft.country=dish?.country??'';
 draft.category='';
 openSupplierMarket();
}
function openShipmentTracker(){
 shopHub.close();
 if($<HTMLDialogElement>('inventoryDialog').open){inventory.open('orders');return;}
 const source=$<HTMLDialogElement>('roomInfo');
 if(source.open)openLinkedPanel(source,$<HTMLDialogElement>('inventoryDialog'),()=>inventory.open('orders'),'Detail unit');
 else openManagementInventory('orders');
}
function openStockInventory(){
 openManagementInventory(management.resources?'shops':'goods');
}
function openManagementInventory(page:'goods'|'warehouses'|'shops'|'orders',key?:string){
 openLinkedPanel($<HTMLDialogElement>('manage'),$<HTMLDialogElement>('inventoryDialog'),()=>inventory.open(page,key),'Kelola gedung');
}
function mallStockPolicyShortcut(){
 if(!onlineMode()||onlineView()?.me?.buildingPermit!=='mall')return;
 return ()=>{
  $<HTMLDialogElement>('roomInfo').close();shopHub.close();inventory.close();
  focusMallStock();openManagement('housingPolicy');
 };
}
const latestWarehouses=()=>inventoryWarehouses(b,management,snapshot);
function renderRoomSupply(root:HTMLElement,r:Room){if(management.resources){
 const canOrder=!blocked&&!economy.bankrupt;
 const outlook=onlineView()?.me?.buildingPermit==='mall'?shopStockOutlook(r):undefined;
 if(outlook){
  root.append(row('Perkiraan cadangan',outlook));
  if(outlook.startsWith('≈'))root.append(el('p','Cadangan gudang dipakai bersama oleh gerai yang cocok.','manage-note'));
 }
 const sale=economy.liveDay?.sales[roomKey(r)],mall=economy.liveDay?.report.rooms[roomKey(r)]?.mall;
 if(sale?.stockoutShift?.standby&&mall)root.append(row('Biaya tetap hari ini saat siaga',localMoney(Math.max(0,sale.fixed-mall.agencyCost))));
 renderManagedStock(root,r,{building:b,management,snapshot,liveStores:ownLiveDay()?.supply?.stores,latestWarehouses,
  dispatch:canOrder?editResources:undefined,
  openRoomSupplier:canOrder?openRoomSupplier:undefined,openOrders:canOrder?openShipmentTracker:undefined,
  openSupplier:canOrder?()=>openSupplier():undefined});return;
}const t=roomType(r.type)!,f=facility(t),k=roomKey(r),report=economy.liveDay?.supply??economy.report?.supply;const store=report?.stores[k];if(f?.kind!=='storage'&&f?.kind!=='loading'&&!(t.kind==='business'&&stockCommodity(t.id,profile(t).key,profile(t).group)))return;const panel=el('section',undefined,'supply-panel');panel.append(el('h3',f?.kind==='storage'?'Persediaan gudang':f?.kind==='loading'?'Penerimaan barang':'Pasokan toko'));if(f?.kind==='storage'){const capacity=warehouseCapacity(facilityUnits(f,setting(management,r).level)),stock=economy.inventory?.[k],day=report?.warehouses[k];panel.append(row('Stok / kapasitas fisik',`${fmt(stockTotal(stock))} / ${fmt(capacity)} unit`),supplyMeter(stockTotal(stock),capacity));for(const commodity of GOODS)panel.append(row(GOODS_LABEL[commodity],fmt(stock?.[commodity]??0)+' unit'));if(day)panel.append(el('small',economy.liveDay?'Hari ini · berjalan':'Hari virtual terakhir'),row('Barang diterima',fmt(day.received)+' unit'),row('Disalurkan ke toko',fmt(day.issued)+' unit'),row('Dikembalikan ke pemasok',fmt(day.returned)+' unit'));panel.append(el('p','Stok adalah barang titipan pemasok. Biaya barang tetap dihitung saat terjual. Gudang nonaktif tidak menyalurkan stok.','manage-note'));}else if(f?.kind==='loading'){panel.append(row('Bonus penerimaan aktif / hari',`${snapshot.rooms.get(k)?.active?loadingBonus(facilityUnits(f,setting(management,r).level)):0} unit`));if(report)panel.append(row('Bonus terpakai seluruh gedung',`${fmt(report.loadingUsed??0)} / ${fmt(report.loadingBonus)} unit`));panel.append(el('p','Loading dock mempercepat pengisian gudang bersama, tanpa menghasilkan uang langsung.','manage-note'));}else if(store){panel.append(el('small',economy.liveDay?'Hari ini · berjalan':'Hari virtual terakhir'),row('Jenis barang',GOODS_LABEL[store.commodity]),row('Stok awal harian',fmt(store.direct)+' unit'),row('Cadangan gudang dialokasikan',fmt(store.reserved)+' unit'),row('Cadangan masih tersedia',fmt(store.availableReserve??Math.max(0,store.reserved-store.used))+' unit'),row('Isi ulang dari gudang',fmt(store.used)+' unit'),row('Barang terjual',fmt(store.sold)+' unit'),row('Sisa stok toko',fmt(store.remaining??Math.max(0,store.direct-store.sold))+' unit'),row('Kapasitas layanan',`${fmt(store.direct+store.reserved)} / ${fmt(store.target)}`));panel.append(el('p',store.outOfStock?(store.serviceLimitReached?'Stok toko dan batas pelayanan telah habis.':'Stok habis. Penjualan berhenti hingga pasokan berikutnya.') :store.serviceLimitReached?'Batas pelayanan tercapai.':'Cadangan yang tidak terjual tetap berada di gudang.','manage-note'));}else panel.append(el('p','Belum ada laporan stok ruangan ini. Pasokan dihitung pada hari virtual berikutnya.','manage-note'));root.append(panel);}
async function changeResourceRoom(r:Room,operation:'toggle'|'upgrade',expectedLevel?:number){
 if(blocked||visitor||economy.bankrupt)return;
 const online=onlineMode();
 if(!online)tick();
 const current=exactRoom(b,r.x,r.f,r.type);
 if(economy.bankrupt||!current||expectedLevel!==undefined&&setting(management,current).level!==expectedLevel)return;
 if(online){await remote({action:operation,x:current.x,f:current.f,type:current.type});return;}
 if(operation==='toggle')toggle(management,current);
 else {const result=upgrade(game,management,current);if(!result.ok){message(result.reason,true);return;}}
 changed('Status fasilitas diperbarui.');
}
function resourceFeedback(text:string){
 const note=$('resourceFeedback');
 note.textContent=text;
 note.hidden=!text;
 if($<HTMLDialogElement>('inventoryDialog').open){
  const feedback=$('inventoryFeedback');
  feedback.textContent=text;
  feedback.hidden=!text;
 }
}
async function editResources(op:Record<string,unknown>){
 if(visitor||blocked||economy.bankrupt)return false;
 if(onlineMode()){
  const accepted=await remote(op);
  resourceFeedback(accepted?'Perubahan tersimpan.':'Perubahan belum tersimpan. Periksa koneksi atau syarat fasilitas.');
  return accepted;
 }
 tick();
 if(economy.bankrupt)return false;
 const result=resourceCommand(game,management,snapshot,op,Date.now());
 if(!result.ok){message(result.reason,true);resourceFeedback(result.reason);return false;}
 changed('Manajemen sumber daya diperbarui.');
 resourceFeedback('Perubahan tersimpan.');
 return true;
}
function staffPost(type:StaffRoom){
 const posts=b.rooms.filter(room=>room.type===type);
 return posts.find(room=>snapshot.rooms.get(roomKey(room))?.active)??posts[0];
}
function openStaffRoom(r:Room){
 $<HTMLDialogElement>('manage').close();
 locatePeopleRoom(peopleViewer(),r);
 showRoom(r,'Operasional');
}
function openOperationsOffice(){
 $<HTMLDialogElement>('roomInfo').close();
 const office=staffPost(OPERATIONS_OFFICE);
 if(office)openStaffRoom(office);
 else prepareStaffConstruction(OPERATIONS_OFFICE);
}
function openTechnicianWorkshop(r=staffPost(TECHNICIAN_WORKSHOP)){
 if(r)openStaffRoom(r);
 else prepareStaffConstruction(TECHNICIAN_WORKSHOP);
}
function openWasteControl(room?:Room){
 $<HTMLDialogElement>('roomInfo').close();
 const depot=room??b.rooms.find(r=>r.type===DEPOT);
 if(!depot){prepareStaffConstruction(DEPOT);return;}
 openManagement('waste');
 const card=$('manageBody').querySelector(`[data-room-key="${CSS.escape(roomKey(depot))}"]`);
 card?.scrollIntoView({block:'nearest'});
}
function openPatrolAlert(alert:PatrolAlert){
 if(alert.kind==='waste'){openWasteControl(alert.target);return;}
 if(alert.target)openStaffRoom(alert.target);
 else openManagement(alert.kind);
}
function currentMaintenancePolicy(){
 return onlineView()?.me?.buildingPermit?housingPolicyAt(management.housingPolicy,economy.day+1).maintenance:undefined;
}
function staffRoomControls(){
 return {building:b,management,snapshot,editable:!blocked&&!economy.bankrupt,policy:currentMaintenancePolicy(),
  dispatch:editResources,openRoom:openStaffRoom,openIssue:openMaintenance,openMaintenance:()=>openMaintenance()};
}
function drawOperationsOffice(root:HTMLElement){
 const office=staffPost(OPERATIONS_OFFICE);
 if(!office){
  root.append(el('p',staffRequirement(OPERATIONS_OFFICE),'manage-note'));
  if(!blocked)root.append(staffBuildButton(OPERATIONS_OFFICE));
  return;
 }
 renderStaffRoom(root,office,staffRoomControls());
 const locations=el('div',undefined,'staff-controls');
 for(const buildingOffice of b.rooms.filter(room=>room.type===OPERATIONS_OFFICE)){
  locations.append(staffButton('access',`Kantor · ${roomLocation(buildingOffice)}`,()=>openStaffRoom(buildingOffice)));
 }
 root.append(locations);
}
function appendUnitOperations(root:HTMLElement,r:Room){
 if(!management.resources||blocked||economy.bankrupt||visitor)return;
 const type=roomType(r.type);
 if(!type)return;
 const stock=merchandise(r.type),tab=managementTab(type)??(stock?'stock':undefined);
 const status=snapshot.rooms.get(roomKey(r));
 if(isPlant(r)){
  const controls={management,dispatch:editResources};
  root.append(operatorAction(r,controls));
  const post=b.rooms.find(room=>roomKey(room)===status?.operatorPost);
  if(post)root.append(staffButton('operator',`Operator dari ${roomType(post.type)!.name}`,()=>openStaffRoom(post)));
  else root.append(staffButton('operator','Kantor Operasional',openOperationsOffice));
 }
 const maintenance=maintenanceStatus(management,r);
 if(maintenance)root.append(maintenance);
 const job=repairOf(management.resources,r);
 if(job?.started!==undefined)root.append(repairProgress(job.started,job.ends));
 const repairPost=job?.posts&&b.rooms.find(room=>roomKey(room)===job.posts?.[0]);
 if(repairPost)root.append(staffButton('technician',`Teknisi dari ${roomType(repairPost.type)!.name}`,()=>openStaffRoom(repairPost)));
 const interrupted=status&&!status.active&&(status.shortages?.length||/akses/i.test(status.reason));
 if(maintenance||interrupted||canRepair(r)){
  const control=action('Perbaikan',()=>openMaintenance(r));
  control.prepend(gameIcon('technician'));
  root.append(control);
 }
 if(!tab)return;
 const support=facility(type);
 if(stock||support?.kind==='loading')return;
 const label=r.type==='clean'||r.type==='security'?'Atur jangkauan'
  :support?.kind==='storage'?'Lihat gudang':tab==='waste'?'Kelola sampah':'Kelola fasilitas';
 root.append(action(label,()=>{
  $<HTMLDialogElement>('roomInfo').close();
  if(support?.kind==='storage'){inventory.open('warehouses',roomKey(r));return;}
  openManagement(tab);
  const card=[...$('manageBody').querySelectorAll<HTMLElement>('[data-room-key]')].find(el=>el.dataset.roomKey===roomKey(r));
  card?.scrollIntoView({block:'nearest'});
 }));
}
function openMaintenance(r?:Room){
 if(visitor||blocked||economy.bankrupt)return;
 $<HTMLDialogElement>('roomInfo').close();
 focusMaintenance(b,r);
 openManagement('technician');
 if(!r)$('manageMaintenance').focus({preventScroll:true});
}
function openRepair(r:Room){
 if(visitor||blocked||economy.bankrupt)return;
 const quote=repairQuote(b,management,snapshot,r);
 if(!quote)return;
 const dialog=$<HTMLDialogElement>('repairDialog');
 const confirm=$<HTMLButtonElement>('repairConfirm');
 const feedback=$('repairFeedback');
 const capacity=crewCapacity(b,management,room=>snapshot.rooms.get(roomKey(room))?.active===true).technician;
 const available=Math.max(0,capacity-techniciansBusy(management.resources!));
 const origins=[...new Set(quote.posts)].flatMap(key=>{
  const post=b.rooms.find(room=>roomKey(room)===key);
  return post?[roomType(post.type)!.name]:[];
 });
 $('repairTitle').textContent=`Perbaiki ${roomType(r.type)!.name} · ${floorName(r.f)}`;
 $('repairQuote').replaceChildren(
  economyTile('technician','Teknisi',String(quote.technicians),`${available} tersedia`),
  economyTile('money','Biaya',`${ownCurrency().code} ${fmt(quote.cost)}`,quote.materials?`Termasuk ${quote.materials} unit bahan daur ulang`:undefined),
  economyTile('clock','Durasi',`${quote.seconds} detik`,origins.join(' + ')||undefined),
 );
 const reachable=repairReachable(b,management,r);
 const disabled=!reachable||available<quote.technicians||game.local<quote.cost;
 confirm.disabled=disabled;
 feedback.textContent=!reachable?'Teknisi belum bisa menjangkau unit ini dari lobi.':available<quote.technicians?'Teknisi belum cukup. Periksa Bengkel Teknisi atau tunggu perbaikan lain selesai.':game.local<quote.cost?'Saldo tidak cukup.':'';
 confirm.onclick=async()=>{
  if(confirm.disabled)return;
  confirm.disabled=true;
  try{
   if(await editResources({action:'repairUnit',key:roomKey(r),expectedCost:quote.cost,expectedTechnicians:quote.technicians,expectedMaterials:quote.materials,expectedSeconds:quote.seconds}))dialog.close();
   else feedback.textContent='Perbaikan belum dimulai. Tutup lalu buka kembali untuk mengecek biaya, akses unit, dan ketersediaan teknisi terbaru.';
  }finally{confirm.disabled=disabled;}
 };
 if(!dialog.open)dialog.showModal();
}
$('repairClose').onclick=()=>$<HTMLDialogElement>('repairDialog').close();
function peopleViewer(){return onlineMode()?onlineView()?.me?.id??'local':'local';}
function locatePeopleRoom(building:string,target:Room|string){
 if(building!==peopleViewer()){
  const view=onlineView(),tower=view?.competition?.towers.find(t=>t.id===building);
  if(!tower||typeof target==='string')return;
  enterVisitor(tower);
  if(visitor?.id===building){visitorFocus=visitRoom(visitor,target);choices=visitorFocus?[visitorFocus]:[];renderContext();world?.jumpRoom(target);world?.draw();}
  return;
 }
 const room=typeof target==='string'?b.rooms.find(r=>roomKey(r)===target):exactRoom(b,target.x,target.f,target.type);
 if(!room)return;
 $<HTMLDialogElement>('manage').close();
 if(viewScale()!=='tower')changeScale('tower');
 setMode('view');focusRoom=room;choices=[room];renderContext();world?.jumpRoom(room);world?.draw();
}
function ownPeople(){return onlineMode()?onlineView()?.people:peopleView([{game,management,economy}],peopleViewer());}
function drawPeople(root:HTMLElement,section?:'residents'|'shops'){
 const viewer=peopleViewer();
 const view=ownPeople();
 if(!view){root.append(el('p','Daftar penduduk online tersedia setelah server diperbarui.','resource-empty'));return;}
 const resources=management.resources;
 const wasteCapacity=resources?resourceLayout(b,management,snapshot).wasteCapacity:0;
 const operations=resources?b.rooms.flatMap(room=>{
  const status=snapshot.rooms.get(roomKey(room))!;
  if(room.type==='clean'||room.type==='security'){
   const duty=patrolStatus(b,management,snapshot,room,wasteCapacity);
   return [{room,label:room.type==='clean'?'Petugas kebersihan':'Satpam',status:duty.status}];
  }
  const posts:{room:Room;label:string;status:string}[]=[];
  if(room.type===OPERATIONS_OFFICE||room.type===TECHNICIAN_WORKSHOP){
   const operator=room.type===OPERATIONS_OFFICE;
   return [{room,label:roomType(room.type)!.name,status:status.active?`${status.level*(operator?2:1)} slot ${operator?'operator':'teknisi'}`:status.reason}];
  }
  if(isPlant(room))posts.push({room,label:'Operator',status:resources.crew[roomKey(room)]?.operator?(status.active?'Bertugas':status.reason):'Belum ditugaskan'});
  const repair=repairOf(resources,room);
  if(repair)posts.push({room,label:`${repair.technicians} teknisi`,status:'Sedang memperbaiki'});
  return posts;
 }):[];
 renderPeople(root,{view,viewer,day:economy.day+1,online:onlineMode(),editable:!blocked&&!economy.bankrupt,
  locate:locatePeopleRoom,operations,
  career:onlineView()?.jobMarket?{market:onlineView()!.jobMarket!,monitoring:!!onlineView()?.me?.research.housingMonitoring,
   openResident:(id,source)=>openLinkedPanel(source,$<HTMLDialogElement>('serviceDialog'),()=>openDistrictJobs({resident:id}),'Profil penghuni'),
   openShop:room=>openLinkedPanel($<HTMLDialogElement>('manage'),$<HTMLDialogElement>('serviceDialog'),()=>openDistrictJobs({unit:roomKey(room)}),'Pegawai per toko'),
  }:undefined,
  section,
  openShopStock:management.resources?room=>openManagementInventory('shops',roomKey(room)):undefined,
  openShopPrice:showQuickPrice,
  openShopSchedule:onlineView()?.me?.buildingPermit==='mall'?room=>{focusMallPolicy(room);openManagement('housingPolicy');}:undefined,
  orderShopStock:room=>openRoomSupplier(room,true),
  shopStock:management.resources?room=>{
   const stock=shopStockDetail(b,management,snapshot,room);
   if(stock)return {label:`${fmt(stock.starter+stock.shelf)} siap jual · ${fmt(stock.available)} di gudang`,empty:stock.starter+stock.shelf+stock.available===0};
  }:undefined,
  openFlows:onlineMode()&&onlineView()?.mobilityPolicy?.enabled?()=>{
   $<HTMLDialogElement>('manage').close();openDistrictFlows();
  }:undefined,
  edit:async(r,action,resident)=>{
   if(visitor||blocked||economy.bankrupt)return false;
   const op={action,type:r.type,x:r.x,f:r.f,resident};
   if(onlineMode()){
    if(!await remote(op)){resourceFeedback('Kepegawaian belum diperbarui. Periksa ketersediaan pegawai.');return false;}
   }else{
    tick();
    const result=peopleCommand([{game,management,economy}],{game,management,economy},exactRoom(b,r.x,r.f,r.type),op);
    if(!result.ok){resourceFeedback(result.reason);return false;}
    changed('Pilihan pegawai tersimpan.');
   }
   resourceFeedback('Pilihan tersimpan untuk hari virtual berikutnya.');
   return true;
  }});
}
function renderManagement(tab?:GameIcon){
 const root=$('manageBody');
 if(!tab&&root.contains(document.activeElement)&&document.activeElement?.matches('input, select'))return;
 if(economy.bankrupt){root.replaceChildren(el('p','Gedung bangkrut. Utilitas dan operasional telah dihentikan.','debt-notice'));return;}
 const member=onlineView()?.me;
 const permit=onlineMode()?member?.buildingPermit:undefined;
 const policies=permit&&member?{
  building:b,management,economy,research:member.research,operatingCost:currentPolicy().operatingCost,
  editable:!blocked&&member.status==='active',available:(id:string)=>unlocked(member,id),
  dispatch:editResources,openMaintenance:()=>openMaintenance(),
  openWaste:()=>openManagement('waste'),
 }:undefined;
 renderResources(root,{building:b,management,snapshot,balance:game.local,dispatch:editResources,editable:!blocked&&!economy.bankrupt,permit,
  openInventory:openStockInventory,openShipments:openShipmentTracker,
  openManagers:()=>openManagement('managers'),
  toggleRoom:r=>void changeResourceRoom(r,'toggle'),upgradeRoom:(r,level)=>changeResourceRoom(r,'upgrade',level),
  editLayout:renderManagementSettings,openRepair,drawPeople:panel=>drawPeople(panel,permit==='housing'?'residents':undefined),
  drawShops:panel=>{
   drawPeople(panel,'shops');
   if(permit==='mall'&&!blocked){
    const links=el('div',undefined,'resource-actions');
    links.setAttribute('role','group');links.setAttribute('aria-label','Tindakan Mal');
    const open=(page:ShopPage)=>openLinkedPanel($<HTMLDialogElement>('manage'),$<HTMLDialogElement>('shopDialog'),()=>shopHub.open(page),'Gerai');
    links.append(iconControl(action('',()=>{focusMallAgency();openManagement('housingPolicy');}),'policy','Kebijakan agensi'),
     iconControl(action('',()=>open('effects')),'campaign','Promosi'),
     iconControl(action('',()=>open('licenses')),'brandLicense','Lisensi jenama'));
    panel.append(links);
   }
  },drawOperationsOffice,openWaste:openWasteControl,buildFacility:showFacilityConstruction,
  drawApplications:permit==='housing'?panel=>{
   const controls=ownHousingApplications();
   if(!controls)return;
   const content=el('div',undefined,'people-panel');
   panel.append(content);
   renderHousingApplications(content,b.rooms.filter(room=>roomType(room.type)?.kind==='housing'),controls,!economy.bankrupt,applicationRoom);
  }:undefined,
  drawPolicy:policies?panel=>{
   renderBuildingHours(panel,{...policies,hour:hourAt(economy.nextAt,Date.now(),economy.dayLengthMs??LEGACY_DAY)});
   if(permit==='mall'){
    renderMallPolicies(panel,{...policies,snapshot,balance:game.local,
     openSupplier:()=>openSupplier(),openOrders:openShipmentTracker,
     openWarehouses:()=>openManagementInventory('warehouses'),openShops:()=>openManagementInventory('shops'),
     openManagers:()=>openManagement('managers'),
    });
   }
   else renderHousingPolicy(panel,policies);
   renderHousingPolicy(panel,policies,'shared');
  }:undefined,
  drawHousingRents:policies&&permit==='housing'?panel=>renderHousingRents(panel,policies):undefined,
  drawMaintenance:panel=>renderMaintenance(panel,{
   building:b,management,snapshot,balance:game.local,activity:economy.activity,editable:!blocked&&!economy.bankrupt,
   openRepair,dispatch:editResources,locate:r=>locatePeopleRoom(peopleViewer(),r),
   maintenance:currentMaintenancePolicy(),workshop:staffPost(TECHNICIAN_WORKSHOP),openWorkshop:openTechnicianWorkshop,openOffice:openOperationsOffice,
   openPolicy:policies?openMaintenancePolicy:undefined,
   openUtility:(service,r)=>{
    openManagement(service);
    if(r)$('manageBody').querySelector(`[data-room-key="${CSS.escape(roomKey(r))}"]`)?.scrollIntoView({block:'nearest'});
   },
  })},tab);
}
function showFacilityConstruction(id:string){
 if(blocked||visitor||economy.bankrupt)return;
 $<HTMLDialogElement>('manage').close();
 showTutorialBuild(id);
}
function renderManagementSettings(root:HTMLElement){ root.append(el('h3','Prioritas distribusi'));root.append(el('p','Saat listrik atau air terbatas, kategori paling atas dilayani lebih dulu. Pompa, lift, dan eskalator mengambil bagian listrik untuk menjalankan infrastruktur.','manage-note'));management.priority.forEach((k,i)=>{const line=el('div',undefined,'priority-row');line.append(el('strong',`${i+1}. ${categoryLabels[k]}`),action('↑',()=>movePriority(i,-1),i===0),action('↓',()=>movePriority(i,1),i===3));root.append(line);});root.append(el('h3','Konsumsi dinamis'),el('p','Aktivitas dihitung otomatis dari tingkat hunian dan transaksi harian.','manage-note'),el('h3','Tema lantai'));for(const [f,v] of [...snapshot.floors].sort((a,c)=>c[0]-a[0])){const node=el('div',undefined,'floor-row');node.append(el('strong',`${floorName(f)} · ${v.theme} · +${v.bonus}%`));const field=document.createElement('input');field.maxLength=40;field.placeholder='Nama lantai opsional';field.value=management.floorNames[String(f)]??'';field.setAttribute('aria-label',`Nama ${floorName(f)}`);field.disabled=blocked||economy.bankrupt;field.onchange=()=>{if(onlineMode()){void remote({action:'floor',f,value:field.value.trim()});return;}management.floorNames[String(f)]=field.value.trim();save();};node.append(field);root.append(node);}if(!snapshot.floors.size)root.append(el('p','Belum ada ruangan fungsional.'));}
function movePriority(i:number,delta:number){tick();const j=i+delta;if(j<0||j>=management.priority.length||blocked||economy.bankrupt)return;if(onlineMode()){const value=[...management.priority];[value[i],value[j]]=[value[j],value[i]];void remote({action:'priority',value});return;}[management.priority[i],management.priority[j]]=[management.priority[j],management.priority[i]];changed('Prioritas distribusi diperbarui.');}
function appendTransportRole(root:HTMLElement,r:Room,image:HTMLImageElement,type:NonNullable<ReturnType<typeof roomType>>){
 const roles=transportRoles(r.type);
 if(!roles.length)return;
 const current=transportRole(r),section=el('section',undefined,'transport-role-control');
 const select=document.createElement('select');
 select.id='unitTransportRole';
 const label=document.createElement('label');
 label.textContent='Fungsi jalur';
 label.htmlFor=select.id;
 fillTransportRoles(select,roles,current);
 select.disabled=blocked||economy.bankrupt;
 const hint=el('p'),impact=el('div',undefined,'transport-impact');
 impact.setAttribute('aria-live','polite');
 let plan:ReturnType<typeof transportRolePlan>;
 const saveRole=action('Simpan fungsi',async()=>{
  const role=select.value as TransportRole,expected=plan.stamp;
  saveRole.disabled=true;
  if(onlineMode()){
   const accepted=await remote({action:'setTransportRole',x:r.x,f:r.f,type:r.type,role,expected});
   if(!accepted&&saveRole.isConnected)saveRole.disabled=false;
  }else{
   const result=setTransportRole(game,management,economy.activity,r,role,expected);
   if(result.ok)changed('Fungsi transportasi diperbarui.');
   else{message(result.reason,true);update();}
  }
 },true);
 const update=()=>{
  const role=select.value as TransportRole;
  image.src=asset(unitTransportArt(type,role));
  hint.textContent=roleHelp[role];
  saveRole.disabled=role===current||blocked||economy.bankrupt;
  impact.replaceChildren();
  if(role===current)return;
  plan=transportRolePlan(game,management,economy.activity,r,role);
  if(r.type==='lift')impact.append(el('p',`Perubahan berlaku untuk ${plan.units.length} unit lift yang tersambung, termasuk konstruksi.`));
  if(!plan.lost.length){impact.append(el('p','Tidak ada ruangan yang kehilangan akses umum.'));return;}
  impact.append(el('strong','Ruangan yang akan kehilangan akses umum'));
  const list=el('ul');
  for(const room of plan.lost.slice(0,5))list.append(el('li',`${roomType(room.type)?.name} · ${floorName(room.f)}`));
  if(plan.lost.length>5)list.append(el('li',`dan ${plan.lost.length-5} ruangan lainnya`));
  impact.append(list);
 };
 select.onchange=update;
 section.append(label,select,hint,impact,saveRole);
 root.append(section);
 update();
}
type UnitStatus={status:UnitCue;issues:UnitCue[];primary?:UnitAction};
type VisitedUnit=NonNullable<ReturnType<typeof visitRoom>>;
const unitAction=(icon:GameIcon,label:string,run:()=>void):UnitAction=>({icon,label,run});
const unitMetric=(icon:GameIcon,label:string,value:string,money=false):UnitMetric=>({icon,label,value,money});
const activeCue:UnitCue={icon:'access',label:'Aktif'};
function queueCue(queue:QueueStats){
 return {...UNIT_ISSUES.queue,tone:'warn' as const,detail:`${fmt(queue.waiting)} / ${fmt(queue.queueLimit)} tempat antre terisi`};
}
function publicUnitStatus(room:VisitedUnit):UnitStatus{
 const issues:UnitCue[]=[];
 if(room.licenseExpired)issues.push({icon:'brand',label:'Lisensi Habis',tone:'warn'});
 else if(!room.active)issues.push({icon:'access',label:'Nonaktif',tone:'warn'});
 else if(roomType(room.type)?.kind==='business'&&visitor?.publicHours){
  const clock=visitor.publicHours,hour=publicHourAt(clock,Date.now());
  if(hour!==undefined){
   if(!buildingOpenAt(clock.hours,hour))issues.push({icon:'closedDoor',label:'Gedung tutup',tone:'warn'});
   else if(room.serviceHours?.standby)issues.push({icon:'standby',label:'Tutup · stok habis',tone:'bad'});
   else if(room.serviceHours&&!opensAt(room.serviceHours.windows,hour))issues.push({icon:'closedDoor',label:'Toko tutup',tone:'warn'});
  }
 }
 if(room.stockout&&!issues.some(issue=>issue.icon==='standby'))issues.push({...UNIT_ISSUES.stock,tone:'bad',label:room.stockLive?'Stok habis':'Stok habis · H-1'});
 if(room.customerQueue&&queueFull(room.customerQueue))issues.push(queueCue(room.customerQueue));
 return {status:issues[0]??activeCue,issues};
}
function ownUnitStatus(room:Room):UnitStatus{
 const key=roomKey(room),type=roomType(room.type)!;
 const state=snapshot.rooms.get(key);
 const shortage=state?.shortages;
 const sale=economy.liveDay?.sales[key];
 const queue=liveQueue(economy,key);
 const issues:UnitCue[]=[];
 let primary:UnitAction|undefined;
 const close=()=>$<HTMLDialogElement>('roomInfo').close();
 const add=(cue:UnitCue,next?:UnitAction)=>{
  if(!issues.length)primary=next;
  issues.push(cue);
 };
 if(economy.bankrupt)add({icon:'money',label:'Gedung bangkrut',tone:'bad'});
 else if(licensedStore(room.type)&&!hasBrandLicense(management.brandLicenses,room.type,Date.now()))
  add({icon:'brand',label:'Lisensi Habis',tone:'warn'},unitAction('brand','Lihat kontrak',()=>{close();openLicensePage(room.type);}));
 else if(state?.repairing)add({icon:'technician',label:'Sedang diperbaiki',tone:'warn'},unitAction('technician','Lihat perbaikan',()=>openMaintenance(room)));
 else if(state?.condition===0)add({...UNIT_ISSUES.repair,tone:'bad',detail:'Kondisi 0%. Unit menunggu perbaikan.'},unitAction('technician','Perbaikan',()=>openMaintenance(room)));
 else if(shortage?.length||state?.reason==='Butuh listrik untuk pompa'){
  const usesWater=shortage?.includes('water');
  const label=usesWater?(shortage?.includes('power')?'Listrik & air kurang':'Air kurang'):'Listrik kurang';
  add({icon:usesWater&&!shortage?.includes('power')?'water':'power',label,tone:'bad'},
   unitAction('power','Lihat utilitas',()=>showRoom(room,'Utilitas')));
 }else if(hasAccessIssue(state)){
  add({...UNIT_ISSUES.access,tone:'warn'},unitAction('access','Lihat diagnosis akses',()=>{close();openUnitDiagnosis(key);}));
 }else if(!state?.active){
  add({icon:state?.reason==='Butuh operator'?'operator':'access',label:state?.reason??'Nonaktif',tone:'warn'},
   unitAction('policy','Lihat aturan',()=>showRoom(room,'Operasional')));
 }else if(type.kind==='business'&&!profile(type).office){
  const now=hourAt(economy.nextAt,Date.now(),economy.dayLengthMs??LEGACY_DAY);
  const publicHours=buildingHoursAt(management.buildingHours,economy.day+1);
  const opening=mallRoomOpening(room)??profile(type);
  if(!buildingOpenAt(publicHours,now)){
   const editHours=onlineView()?.me?.buildingPermit?unitAction('operatingSchedule','Jam gedung',()=>{close();focusBuildingHours();openManagement('housingPolicy');}):undefined;
   add({icon:'closedDoor',label:'Gedung tutup',detail:hoursLabel(publicHours),tone:'warn'},editHours);
  }else if(((now-opening.start+24)%24)>=opening.hours){
   const editShop=mallRoomOpening(room)?unitAction('operatingSchedule','Jadwal gerai',()=>{close();focusMallPolicy(room);openManagement('housingPolicy');}):undefined;
   add({icon:'closedDoor',label:'Toko tutup',tone:'warn'},editShop);
  }
 }
 if(!economy.bankrupt&&(sale?.stockoutShift?.standby||ownStockout(room))){
  const current=!!(sale?.stockoutShift?.standby||management.resources||economy.liveDay);
  const standby=!!sale?.stockoutShift?.standby;
  const fixed=standby&&sale?Math.max(0,sale.fixed-(economy.liveDay?.report.rooms[key]?.mall?.agencyCost??0)):0;
  add({...UNIT_ISSUES.stock,icon:standby?'standby':'stock',label:standby?'Tutup · stok habis':current?'Stok habis':'Stok habis · H-1',tone:'bad',
   detail:fixed?`Biaya tetap gerai ${localMoney(fixed)} untuk hari virtual ini.`:undefined},
   merchandise(room.type)&&management.resources?unitAction('orderStock','Pesan stok',()=>openRoomSupplier(room)):
    unitAction('shelfStock','Lihat pasokan',()=>{close();inventory.open('goods');}));
 }
 if(queue&&queueFull(queue)&&!economy.bankrupt){
  add(queueCue(queue),queue.staffShort?unitAction('operator','Kelola pegawai',()=>openUnitPeople(room,'shops')):
   unitAction('operator','Lihat antrean',()=>showRoom(room,'Pelayanan')));
 }
 if(state?.active&&!economy.bankrupt&&state.condition!==undefined&&state.condition<=REPAIR_WARNING){
  add({icon:'technician',label:'Perlu perawatan',detail:'Kondisi '+fmt(state.condition)+'%',tone:'warn'},unitAction('technician','Perawatan',()=>openMaintenance(room)));
 }
 if(!issues.length){
  if(type.kind==='business'||type.kind==='housing'){
   primary=unitAction(type.kind==='housing'?'setRent':'setPrice',type.kind==='housing'?'Atur sewa':'Atur harga',()=>{close();showQuickPrice(room);});
  }else if(facility(type)?.kind==='loading')primary=unitAction('dock','Pantau kiriman',openShipmentTracker);
  else if(facility(type)?.kind==='storage')primary=unitAction('warehouse','Lihat gudang',()=>{close();inventory.open('warehouses',key);});
 }
 return {status:issues[0]??activeCue,issues,primary:blocked||economy.bankrupt?undefined:primary};
}
function openUnitPeople(room:Room,page:'residents'|'shops'){
 $<HTMLDialogElement>('roomInfo').close();
 openPeoplePage(peopleViewer(),page,room);
 openManagement(page==='shops'?'business':'housing');
}
const ownUnitSections:UnitSection[]=[
 {icon:'settings',label:'Operasional'},
 {icon:'power',label:'Utilitas'},
 {icon:'business',label:'Pelayanan'},
 {icon:'shelfStock',label:'Stok'},
 {icon:'ledger',label:'Ekonomi'},
];
const publicUnitSections=ownUnitSections.filter(({label})=>label==='Operasional'||label==='Pelayanan');
function unitBase(room:Room){
 const type=roomType(room.type)!;
 return {image:asset(unitTransportArt(type,transportRole(room))),name:type.name,location:roomLocation(room)};
}
function ownUnitSummary(room:Room):UnitSummary{
 const type=roomType(room.type)!,key=roomKey(room),state=snapshot.rooms.get(key)!;
 const live=economy.liveDay;
 const report=(live?.report??economy.report)?.rooms[key];
 const queue=liveQueue(economy,key);
 const stats:UnitMetric[]=[];
 let roster:UnitRoster|undefined;
 const status=ownUnitStatus(room);
 if(type.kind==='housing'){
  const view=ownPeople();
  const residents=view?.residents.filter(person=>person.home===key);
  const occupied=residents?.length??(economy.residents[key]??[]).reduce((sum,count)=>sum+count,0);
  const capacity=housingCapacity(type,state.level);
  const people=(residents??[]).map(person=>{
   const role=(person.job?roomType(person.job.room.type)?.name:person.life&&RESIDENT_PROFILES[person.life.profile]?.label)??'Penghuni';
   const facts:UnitMetric[]=[];
   if(person.finance)facts.push(unitMetric('salary','Gaji harian',localMoney(person.finance.salary),true),
    unitMetric('money','Tunai',localMoney(person.finance.cash),true),unitMetric('bank','Rekening',localMoney(person.finance.bank),true));
   if(person.life)facts.push(unitMetric('relax','Kepuasan',fmt(person.life.satisfaction)+'/100'));
   return {id:person.id,name:residentName(person.id),role,facts,lease:residentLeaseSummary(person)};
  });
  roster={title:'Penghuni',count:`${fmt(occupied)} / ${fmt(capacity)}`,people,
   empty:occupied?'Daftar penghuni belum tersedia.':'Belum ada penghuni.'};
  stats.push(unitMetric('setRent','Tarif sewa',localMoney(price(economy,management,room)),true),
   unitMetric('relax','Kenyamanan',fmt(state.comfort)));
  if(report?.housing?.satisfaction)stats.push(unitMetric('relax','Kepuasan',fmt(report.housing.satisfaction)+'/100'));
 }else if(type.kind==='business'){
  const view=ownPeople(),shop=view?.shops.find(shop=>shop.key===key);
  const agency=state.active?(report?.mall?.staffAgency??0):0;
  const people:UnitPerson[]=(shop?.staff??[]).map(person=>({id:person.id,name:residentName(person.id),
   role:view?.district.find(site=>site.id===person.building)?.name??'Pegawai distrik',facts:[]}));
  const standby=!!(report?.mall?.standby||live?.sales[key]?.stockoutShift?.standby);
  for(let slot=0;slot<agency;slot++){
   people.push({id:'agency/'+key+'/'+slot,name:'Pegawai agensi '+(slot+1),role:standby?'Agensi · siaga':'Agensi',facts:[],agency:true});
  }
  const assigned=(view?(shop?.staff.length??0):(report?.staff??0))+agency;
  const owner=report?.mall?.owner===true;
  const jobs=owner?0:report?.jobs??shop?.need;
  roster={title:'Pekerja',count:jobs===undefined?fmt(assigned):`${fmt(assigned)} / ${fmt(jobs)}`,people,
   empty:owner?'Kedai dijaga sendiri oleh pemilik.':assigned?'Daftar pekerja belum tersedia.':'Belum ada pekerja.'};
  const stock=liveStore(economy,key);
  if(management.resources&&merchandise(room.type)){
   const onShelf=starterLeft(management,room)+(management.resources.shelf[key]??0);
   const reserve=reserveLeft(management,resourceLayout(b,management,snapshot).storage,room);
   stats.push(unitMetric('shelfStock','Stok & cadangan',fmt(onShelf+reserve)));
  }else if(stock)stats.push(unitMetric('shelfStock','Stok siap jual',fmt(stock.remaining)));
  if(queue)stats.push(unitMetric('operator','Antrean',`${fmt(queue.waiting)} / ${fmt(queue.queueLimit)}`));
  if(report)stats.push(unitMetric('business','Transaksi',fmt(report.sold)));
  stats.push(unitMetric('setPrice','Harga',localMoney(price(economy,management,room)),true));
 }else{
  const storage=facility(type);
  if(storage?.kind==='storage'){
   const count=management.resources?Object.values(management.resources.inventory[key]??{}).reduce((sum,value)=>sum+value,0):stockTotal(economy.inventory?.[key]);
   stats.push(unitMetric('stock','Kapasitas stok',fmt(count)+' / '+fmt(warehouseCapacity(facilityUnits(storage,state.level)))));
  }
  if(state.condition!==undefined)stats.push(unitMetric('technician','Kondisi',fmt(state.condition)+'%'));
  if(state.need.power>0)stats.push(unitMetric('power','Listrik',fmt(state.need.power)));
  if(state.need.water>0)stats.push(unitMetric('water','Air',fmt(state.need.water)));
 }
 const offer=unitUpgrade(room,management,game.local,!blocked&&!economy.bankrupt);
 return {...unitBase(room),...status,metrics:stats,roster,upgrade:offer&&{...offer,run:level=>changeResourceRoom(room,'upgrade',level)},details:ownUnitSections.filter(section=>
  (section.label!=='Pelayanan'||canLinkWaitingRoom(room.type)||!!(queue??economy.report?.rooms[key]?.customerQueue))&&
  (section.label!=='Ekonomi'||type.kind==='housing'||type.kind==='business')&&
  (section.label!=='Stok'||type.kind==='business'||facility(type)?.kind==='storage'||facility(type)?.kind==='loading'))};
}
function publicUnitSummary(room:VisitedUnit,tower:PublicTower):UnitSummary{
 const type=roomType(room.type)!,stats:UnitMetric[]=[];
 if(type.kind==='housing')stats.push(unitMetric('housing','Penghuni',`${fmt(room.occupants)} / ${fmt(room.capacity)}`));
 else if(type.kind==='business'){
  if(room.staff!==undefined)stats.push(unitMetric('operator','Pekerja',fmt(room.staff)));
  stats.push(unitMetric('business','Transaksi',`${fmt(room.activity)} / ${fmt(room.capacity)}`));
  if(room.customerQueue)stats.push(unitMetric('access','Antrean',`${fmt(room.customerQueue.waiting)} / ${fmt(room.customerQueue.queueLimit)}`));
 }
 if(room.price!==null)stats.push(unitMetric('money',type.kind==='housing'?'Tarif sewa':'Harga',formatCurrency(room.price,districtCurrency(tower.district)),true));
 if(stats.length<4&&room.stock)stats.push(unitMetric('shelfStock','Stok siap jual',fmt(room.stock.remaining)));
 if(stats.length<4)stats.push(unitMetric('items','Level',fmt(room.level)));
 return {...unitBase(room),...publicUnitStatus(room),metrics:stats,visitor:tower.identity.name,
  details:publicUnitSections.filter(section=>section.label!=='Pelayanan'||!!room.customerQueue)};
}

function renderWaitingRoom(root:HTMLElement,r:Room,q:QueueStats|undefined){
 if(!canLinkWaitingRoom(r.type))return;
 const choices=waitingRoomChoices(b,r),preferred=setting(management,r).waitingRoom;
 const linked=linkedWaitingRoom(choices,preferred,site=>snapshot.rooms.get(roomKey(site))?.active===true);
 const panel=el('section',undefined,'waiting-room-panel');
 const title=el('h3','Ruang tunggu');title.prepend(gameIcon('relax'));panel.append(title);
 if(linked){
  const status=snapshot.rooms.get(roomKey(linked))!;
  const count=waitingSeats(linked,status.level);
  const free=q?.waitingRoom?.room===roomKey(linked)?q.waitingRoom.available:undefined;
  panel.append(el('strong',`${roomType(linked.type)!.name} · Blok ${linked.x+1}`),
   el('small',free===undefined?`${count} kursi bersama`:`${free}/${count} kursi kosong · ${q?.seated??0} dari antrean ini`));
 }else panel.append(el('small',choices.length?'Ruang tunggu sekitar sedang nonaktif.':'Bangun ruang tunggu aktif di lantai ini, hingga 4 blok dari unit.'));
 if(choices.length>1||preferred){
  const form=el('label',undefined,'waiting-room-link');
  const select=document.createElement('select');
  const automatic=new Option('Otomatis · Ruang aktif terdekat','');
  select.append(automatic);
  for(const site of choices){
   const active=snapshot.rooms.get(roomKey(site))?.active;
   select.append(new Option(`${roomType(site.type)!.name} · Blok ${site.x+1}${active?'':' · Nonaktif'}`,roomKey(site)));
  }
  select.value=choices.some(site=>roomKey(site)===preferred)?preferred!:'';
  select.disabled=blocked||economy.bankrupt;
  select.onchange=async()=>{
   const value=select.value||null;
   select.disabled=true;
   if(onlineMode()){
    const ok=await remote({action:'waitingRoom',type:r.type,x:r.x,f:r.f,value});
    if(!ok){select.value=preferred??'';select.disabled=false;return;}
   }else{
    tick();
    const current=exactRoom(b,r.x,r.f,r.type);
    if(!current){select.disabled=false;return;}
    const result=setWaitingRoom(b,management,current,value);
    if(!result.ok){select.disabled=false;message(result.reason,true);return;}
    changed('Tautan ruang tunggu tersimpan.');
   }
   select.blur();
   const current=inspected;
   if(current&&roomKey(current)===roomKey(r))ownerInspector.update(ownUnitSummary(current),section=>renderRoom(current,section));
  };
  form.append(el('span','Tautan'),select);panel.append(form);
 }
 root.append(panel);
}

function renderRoom(r:Room,section:string){
 const root=$('roomBody'),room=roomKey(r);
 const openShipments=new Set(root.dataset.stockRoom===room
  ?[...root.querySelectorAll<HTMLDetailsElement>('.resource-shipment[open]')].map(card=>card.dataset.disclosure):[]);
 root.dataset.stockRoom=room;
 root.replaceChildren();
 const t=roomType(r.type)!,st=snapshot.rooms.get(room)!,s=setting(management,r);
 if(section==='Utilitas'){
  const utility=renderUnitUtilities(r,st,management,economy.activity[room]??0,economy.bankrupt);
  if(utility)root.append(utility);
  else root.append(el('p','Unit ini tidak membutuhkan pasokan utilitas.','unit-empty'));
  return;
 }
 if(section==='Pelayanan'){
  const queue=liveQueue(economy,room);
  renderWaitingRoom(root,r,queue);
  renderCustomerStats(root,queue??economy.report?.rooms[room]?.customerQueue,!!queue);
  return;
 }
 if(section==='Ekonomi'){
  appendRoomEconomy(root,r);
  return;
 }
 if(section==='Stok'){
  renderRoomSupply(root,r);
  for(const card of root.querySelectorAll<HTMLDetailsElement>('.resource-shipment'))card.open=openShipments.has(card.dataset.disclosure);
  return;
 }
 const upgrade=unitUpgrade(r,management,game.local,!blocked&&!economy.bankrupt);
 if(upgrade)root.append(renderUnitUpgrade(upgrade,level=>changeResourceRoom(r,'upgrade',level)));
 root.append(row('Status',economy.bankrupt?'Bangkrut · tidak beroperasi':st.reason));
 if(transportRoles(r.type).length){
  const image=document.createElement('img');
  image.className='room-preview';
  image.alt='';
  image.src=asset(unitTransportArt(t,transportRole(r)));
  root.append(image);
  appendTransportRole(root,r,image,t);
 }
 const locate=action('',()=>{
  $<HTMLDialogElement>('roomInfo').close();
  if(viewScale()!=='tower')changeScale('tower');
  focusRoom=r;choices=[r];renderContext();world?.jumpRoom(r);world?.draw();
 });
 root.append(buildingEffects(t,s.level,!!management.resources),el('p',roomEffect(t),'decision-note'));
 const nextStep=st.reason==='Butuh operator'?'Tempatkan operator pada fasilitas ini lewat Kelola.'
 :st.reason==='Butuh listrik untuk pompa'?'Nyalakan genset yang sudah memiliki operator agar pompa menerima daya.'
 :st.reason==='Peralatan rusak'?'Buka Perawatan untuk mengirim teknisi yang tersedia.'
 :st.reason==='Listrik atau air tidak cukup'?'Bandingkan pasokan dan permintaan di Kelola. Pastikan genset dan pompa aktif.'
 :st.reason==='Tidak ada akses umum'?'Hubungkan lantai ini ke lobi lewat jalur umum.'
 :st.reason==='Belum mendapat akses'||st.reason==='Tidak ada akses pemeliharaan'?'Periksa jalur petak lantai yang tersambung dari lobi. Untuk beda lantai, cek tangga atau lift.'
 :'';
 if(!economy.bankrupt&&nextStep)root.append(el('p',nextStep,'manage-note'));
 if(r.type===OPERATIONS_OFFICE||r.type===TECHNICIAN_WORKSHOP)renderStaffRoom(root,r,staffRoomControls());
 if(management.resources&&isPatrolPost(r))renderPatrolDuty(root,r,{building:b,management,snapshot,
  editable:!blocked&&!economy.bankrupt,dispatch:editResources,openWaste:openWasteControl});
 root.append(iconControl(locate,'locate','Lihat lokasi di gedung'));
 const operations=el('div',undefined,'unit-operations');
 appendUnitOperations(operations,r);
 if(operations.childElementCount)root.append(operations);
 if(r.type===TICKET_OFFICE)root.append(action('Lihat Stasiun Induk',()=>{
  $<HTMLDialogElement>('roomInfo').close();
  openDistrictStation();
 },!st.active||economy.bankrupt));
 const outsideSales=economy.report?.rooms[roomKey(r)]?.externalSales;
 if(outsideSales)root.append(row('Pembelian eksternal · hari terakhir',fmt(outsideSales)));
 if(externalCapacity(r.type,s.level))root.append(row('Kuota pembeli eksternal',st.active?`+${externalRate(r.type,s.level)}% · maks. ${externalCapacity(r.type,s.level)}/hari`:'0 · fasilitas belum aktif'));
 if(r.x>=0&&transitWingSlot(r.type)!==undefined)root.append(el('p','Lokasi lama · Petak sayap kiri tersedia untuk konstruksi baru.','manage-note'));

 const support=facility(t);if(support){root.append(row('Fungsi',support.label));if(!(management.resources&&support.kind==='loading'))root.append(row(support.kind==='transit'?'Poin akses potensial':support.kind==='storage'?'Kapasitas stok':'Bonus penerimaan / hari',String(support.kind==='storage'?warehouseCapacity(facilityUnits(support,s.level)):support.kind==='loading'?loadingBonus(facilityUnits(support,s.level)):facilityUnits(support,s.level))));root.append(row('Biaya tetap / hari',`${ownCurrency().code} ${fmt(support.daily)}`));if(support.groundOnly)root.append(el('p','Fasilitas beroperasi di lantai 1.','manage-note'));}const k=st.provider;if(!k&&(t.kind==='business'||t.kind==='housing')){root.append(row('Kenyamanan operasional',t.kind==='housing'?`♥ ${st.comfort} poin`:`${st.comfort}%`),row('Pengurangan karena transportasi',`−${st.transportPenalty??0} poin`),row('Bonus relaksasi',`+${st.relax.toFixed(1)}%`),row('Bonus tema lantai',`+${st.synergy}%`));if(t.kind==='housing'){root.append(row('Kenyamanan dari upgrade',`+${housingComfortBonus(s.level)} poin`),row('Penghematan daya sebelum pembulatan',`${Math.round((1-housingPowerFactor(s.level))*100)}%`));}else root.append(row('Faktor kapasitas',`${Math.round(st.capacityFactor*100)}%`),row('Faktor kualitas',`${Math.round(st.qualityFactor*100)}%`),row('Faktor batas harga',`${Math.round(st.priceFactor*100)}%`),row('Faktor biaya usaha',`${Math.round(st.operatingFactor*100)}%`));}else if(t.kind==='relaxation'){root.append(row('Radius pengaruh',`${BALANCE.radius[s.level-1]} blok`),row('Bonus dasar',`${t.width*BALANCE.relaxPerBlock}%`));}const controls=el('div',undefined,'actions');if(canToggle(r))controls.append(action(s.off?'Aktifkan':'Nonaktifkan',()=>{tick();if(economy.bankrupt||!b.rooms.includes(r))return;if(onlineMode()){void remote({action:'toggle',x:r.x,f:r.f,type:r.type});return;}toggle(management,r);changed('Status ruangan diperbarui.');}));
 if(t.kind==='housing'||t.kind==='business'){
  controls.append(action(t.kind==='housing'?'Kelola penghuni':'Kelola pegawai',()=>openUnitPeople(r,t.kind==='housing'?'residents':'shops')));
 }
 controls.append(action('Bongkar unit',()=>{
  $<HTMLDialogElement>('roomInfo').close();
  openDemolition([{...r,kind:isFrontTransport(r.type)?'layer':'room'}]);
 }));
 root.append(controls);
}
function openUnitRent(r:Room){
 $<HTMLDialogElement>('roomInfo').close();
 focusHousingRent(r);
 openManagement('housingRents');
}
function usesGroupedRent(type:string){
 return roomType(type)?.kind==='housing'&&onlineView()?.me?.buildingPermit==='housing';
}
function showQuickPrice(targetRoom:Room){if(visitor||blocked||economy.bankrupt)return;const r=exactRoom(b,targetRoom.x,targetRoom.f,targetRoom.type);if(!r)return;const t=roomType(r.type)!;if(!['business','housing'].includes(t.kind))return;
 if(usesGroupedRent(r.type)){openUnitRent(r);return;}
 const dialog=$<HTMLDialogElement>('quickPriceDialog'),root=$('quickPriceBody'),q=priceBounds(t,setting(management,r).level),current=price(economy,management,r);$('quickPriceTitle').textContent=(t.kind==='housing'?'Atur sewa · ':'Atur harga · ')+t.name;root.replaceChildren(row('Lokasi',`${floorName(r.f)} · Blok ${r.x+1}`),row('Saat ini',`${localMoney(current)}`),row('Harga dasar',`${ownCurrency().code} ${fmt(q.base)}`));const form=document.createElement('form');form.className='quick-price-form';const label=el('label',`${t.kind==='housing'?'Sewa per penghuni per hari':'Harga per transaksi'} · ${ownCurrency().code} ${fmt(q.min)}–${fmt(q.max)}`);const input=document.createElement('input');input.type='number';input.min=String(q.min);input.max=String(q.max);input.step='1';input.required=true;input.value=String(current);input.setAttribute('aria-label','Harga dalam '+ownCurrency().code);const error=el('p','','manage-note');error.setAttribute('role','status');const submit=document.createElement('button');submit.type='submit';submit.textContent='Simpan';form.append(label,input,error,submit);form.onsubmit=async e=>{e.preventDefault();if(visitor||blocked||economy.bankrupt||submit.disabled)return;tick();const fresh=exactRoom(b,r.x,r.f,r.type);if(!fresh){error.textContent='Ruangan sudah tidak tersedia.';return;}const val=Number(input.value),bounds=priceBounds(t,setting(management,fresh).level);if(!Number.isSafeInteger(val)||val<bounds.min||val>bounds.max){error.textContent=`Harga harus ${ownCurrency().code} ${fmt(bounds.min)}–${fmt(bounds.max)}.`;return;}submit.disabled=true;try{if(onlineMode()){if(await remote({action:'price',x:fresh.x,f:fresh.f,type:fresh.type,value:val}))dialog.close();else error.textContent='Belum tersimpan. Periksa pesan server dan coba kembali.';}else{const result=setPrice(economy,management,fresh,val,ownCurrency());if(result.ok){changed('Harga diperbarui untuk periode selanjutnya.');dialog.close();}else error.textContent=result.reason;}}finally{submit.disabled=false;}};if(economy.liveDay)root.append(el('p','Perubahan harga atau sewa berlaku pada hari virtual berikutnya. Transaksi yang sudah dijadwalkan memakai harga awal hari.','manage-note'));root.append(form);dialog.showModal();input.focus();input.select();}
$('quickPriceClose').onclick=()=>$<HTMLDialogElement>('quickPriceDialog').close();
const ownerInspector=mountUnitInspector($('roomInfo'),$('roomBody'),$('roomTitle'),$('roomBack'));
const visitorInspector=mountUnitInspector($('visitorRoomDialog'),$('visitorRoomBody'),$('visitorRoomTitle'),$('visitorRoomBack'));
let visitedUnit:Room|undefined;
let unitClock='';
function refreshUnitClock(){
 const clock=visitor?.publicHours??economy;
 const hour=Math.floor(hourAt(clock.nextAt,Date.now(),clock.dayLengthMs??LEGACY_DAY));
 const key=[visitor?.id,economy.day,clock.nextAt,hour].join('/');
 if(unitClock===key)return;
 unitClock=key;
 if(!$('contextStrip').hidden)renderContext();
 if(visitorInspector.showingSummary())refreshVisitorRoom();
 if(ownerInspector.showingSummary()&&inspected&&b.rooms.includes(inspected)){
  const room=inspected;
  ownerInspector.update(ownUnitSummary(room),tab=>renderRoom(room,tab));
 }
}
function renderVisitedUnit(room:VisitedUnit,section:string){
 const root=$('visitorRoomBody'),type=roomType(room.type)!;
 root.replaceChildren();
 if(section==='Pelayanan'){
  renderCustomerStats(root,room.customerQueue,true);
  return;
 }
 root.append(row('Kategori',facilityCatalogPath(facilityCatalogPlacement(type)).join(' › ')),
  row('Lokasi',roomLocation(room)),row('Level',fmt(room.level)));
 if(transportRoles(room.type).length)root.append(row('Fungsi jalur',roleLabel[transportRole(room)]));
 if(room.stock)root.append(row('Stok siap jual',`${fmt(room.stock.remaining)} / ${fmt(room.stock.direct)}`),row('Cadangan gudang',fmt(room.stock.reserve)));
 if(type.kind==='business')root.append(row('Produktivitas',fmt(room.productivity)+'%'));
}
function refreshVisitorRoom(){
 if(!$<HTMLDialogElement>('visitorRoomDialog').open||!visitor||!visitedUnit)return;
 const room=visitRoom(visitor,visitedUnit);
 if(room)visitorInspector.update(publicUnitSummary(room,visitor),section=>renderVisitedUnit(room,section));
 else $<HTMLDialogElement>('visitorRoomDialog').close();
}
function showVisitorRoom(room:Room){
 const current=visitor&&visitRoom(visitor,room);
 if(!visitor||!current)return;
 visitedUnit=room;
 visitorInspector.open(publicUnitSummary(current,visitor),section=>renderVisitedUnit(current,section));
}
$('visitorRoomClose').onclick=()=>$<HTMLDialogElement>('visitorRoomDialog').close();
function showRoom(room:Room,section?:string){
 if(visitor)return;
 const current=exactRoom(b,room.x,room.f,room.type);
 if(!current)return;
 inspected=current;
 ownerInspector.open(ownUnitSummary(current),tab=>renderRoom(current,tab),section);
}
$('buildGuide').onclick=()=>openGuide('build');
$('manageGuide').onclick=()=>openGuide($('manageBody').querySelector<HTMLElement>('#resource-panel')?.dataset.panel==='waste'?'waste':'utilities');
$('marketGuide').onclick=()=>openGuide('economy');
let updateManagerRoster:ReturnType<typeof mountManagerCatalog>|undefined;
function managerCatalogState(){
 const view=onlineView(),active=onlineMode()&&view?.me?.status==='active'&&!blocked&&!economy.bankrupt;
 return {prices:onlineMode()?view?.marketPricing?.managers:undefined,roster:management.managers,global:economy.global,enabled:active&&view?.progressionVersion===1,
  unavailable:active?'Bursa Manajer menunggu pembaruan server':'Perlu gedung online aktif'};
}
function openManagement(tab?:GameIcon|'managers'){
 const dialog=$<HTMLDialogElement>('manage');
 if(tab==='stock'){openStockInventory();return;}
 const policies=tab==='housingPolicy';
 const maintenance=tab==='technician';
 const owner=onlineView()?.me;
 const buildingPermit=owner?.buildingPermit;
 const use=buildingPermit==='housing'&&(tab==='housing'||tab==='housingRents'||tab==='lease')||buildingPermit==='mall'&&tab==='business';
 $('manageOverviewName').textContent=owner?.identity.name??'Gedung saya';
 const permit=$('manageOverviewPermit');
 permit.hidden=!owner?.buildingPermit;
 permit.textContent=owner?.buildingPermit?BUILDING_PERMITS[owner.buildingPermit]:'';
 updateManagementHours();
 if(!tab){
  renderStaffReminders();
  updateApplicationShortcut();
  $('manageDaily').hidden=!economy.report;
 }
 const managers=tab==='managers';
 const operations=tab!==undefined&&!managers&&!policies&&!maintenance&&!use;
 const showResources=operations||policies||maintenance||use;
 const catalog=$('managerCatalog');
 $('manageOverview').hidden=showResources||managers;
 $('manageBody').hidden=!showResources;
 $('manageTeam').hidden=!managers;
 $('manageGuide').hidden=managers;
 $('managePolicies').hidden=!onlineMode()||!owner?.buildingPermit;
 const useButton=$('manageUse');
 useButton.hidden=!buildingPermit;
 $('manageUseLabel').textContent=buildingPermit==='mall'?'Gerai':'Hunian';
 setGameIcon(useButton,buildingPermit==='mall'?'business':'housing');
 const selectedTab=maintenance?'manageMaintenance':policies?'managePolicies':use?'manageUse':operations||managers?'manageOperations':'manageSummary';
 markNavigation($('manageTabs').querySelectorAll('button'),button=>button.id===selectedTab);
 resourceFeedback('');
 if(managers){
  if(!updateManagerRoster)updateManagerRoster=mountManagerCatalog(catalog,{
   mode:'manage',state:managerCatalogState,submit:remote,
   openMarket:()=>openLinkedPanel(dialog,$<HTMLDialogElement>('shopDialog'),()=>shopHub.open('managers'),'Manajer'),
  });
  else updateManagerRoster();
 }
 else if(showResources)renderManagement(tab);
 if(!dialog.open)dialog.showModal();
}
function focusHousingPolicy(section:'maintenance'|'arrears'){
 openManagement('housingPolicy');
 const policy=$('manageBody').querySelector<HTMLDetailsElement>(`[data-disclosure="housing-policy:${section}"]`);
 if(!policy)return;
 policy.open=true;
 policy.querySelector('summary')?.focus({preventScroll:true});
 policy.scrollIntoView({block:'nearest'});
}
function openMaintenancePolicy(){focusHousingPolicy('maintenance');}
$('manageOpen').onclick=()=>openManagement();
$('manageSummary').onclick=()=>openManagement();
$('manageOperations').onclick=()=>openManagement('overview');
$('manageUse').onclick=()=>openManagement(onlineView()?.me?.buildingPermit==='mall'?'business':'housing');
$('manageTeamBack').onclick=()=>{
 openManagement('overview');
 $('manageBody').querySelector<HTMLElement>('[data-focus-key="operational:neighbors"]')?.focus({preventScroll:true});
};
$('manageMaintenance').onclick=()=>openMaintenance();
$('manageIssue').onclick=()=>openMaintenance();
function ownHousingApplications():HousingApplicationControls|undefined{
 if(onlineView()?.me?.buildingPermit!=='housing'||visitor||blocked)return;
 const now=Date.now();
 return {
  entries:visibleHousingApplications(economy,now),deadline:entry=>housingApplicationDeadline(entry,economy),
  active:room=>snapshot.rooms.get(roomKey(room))?.active===true,
  canAcceptAll:!economy.bankrupt&&acceptableHousingApplications({game,economy},snapshot,now).length>0,
  acceptAll:async()=>{
   if(visitor||blocked||economy.bankrupt)return;
   const saved=await remote({action:'acceptHousingApplications'},true);
   resourceFeedback(saved?'Kontrak yang memenuhi syarat diterima. Penghuni masuk pada awal hari berikutnya.'
    :$('onlineStatus').textContent||'Kontrak belum diperbarui.');
  },
  respond:async(room,id,decision)=>{
   if(visitor||blocked||economy.bankrupt)return;
   const accepted=await remote({action:'housingApplication',id,decision,x:room.x,f:room.f,type:room.type},true);
   const feedback=accepted?(decision==='accept'?'Kontrak diterima. Penghuni masuk pada awal hari berikutnya.':'Penawaran dilewati.')
    :$('onlineStatus').textContent||'Kontrak belum diperbarui.';
   resourceFeedback(feedback);
  },
 };
}
let applicationRoom:string|undefined;
function openHousingApplications(room?:Room){
 if(!ownHousingApplications())return;
 applicationRoom=room&&roomKey(room);
 openManagement('lease');
 if(applicationRoom){
  const card=$('manageBody').querySelector<HTMLElement>(`[data-application-home="${CSS.escape(applicationRoom)}"]`);
  card?.scrollIntoView({block:'nearest'});
  (card?.querySelector<HTMLElement>('button:not(:disabled)')??card?.querySelector('summary'))?.focus({preventScroll:true});
 }
}
$('manageApplications').onclick=()=>openHousingApplications();
$('noticeApplications').onclick=()=>openLinkedPanel($<HTMLDialogElement>('noticeDialog'),$<HTMLDialogElement>('manage'),openHousingApplications,'Notifikasi');
$('managePolicies').onclick=()=>openManagement('housingPolicy');
$('manageStatistics').onclick=()=>openStatistics('building',undefined,false,false,'overview');
$('manageDaily').onclick=()=>openLinkedPanel($<HTMLDialogElement>('manage'),$<HTMLDialogElement>('dailyRecap'),openDailyRecap,'Ringkasan gedung');
$('manageClose').onclick=()=>$<HTMLDialogElement>('manage').close();
$('manage').addEventListener('cancel',event=>{
 const back=$('manage').querySelector<HTMLButtonElement>(':scope > :not([hidden]) .resource-subpage button');
 if(back){event.preventDefault();back.click();}
});
$('roomClose').onclick=()=>$<HTMLDialogElement>('roomInfo').close();
let salePulseTimer:ReturnType<typeof setTimeout>|undefined;
function openTowerDailyAction(action:TowerDailyAction,source:HTMLDialogElement,label:string){
 const link=(target:string,open:()=>void)=>openLinkedPanel(source,$<HTMLDialogElement>(target),open,label);
 switch(action){
  case 'housing':
   if(visibleHousingApplications(economy).some(offer=>!offer.accepted))link('manage',openHousingApplications);
   else link('manage',()=>{openPeoplePage(peopleViewer(),'residents');openManagement('housing');});
   break;
  case 'applications':link('manage',openHousingApplications);break;
  case 'rent':link('manage',()=>{focusHousingRent();openManagement('housingRents');});break;
  case 'maintenance':link('manage',openMaintenance);break;
  case 'stock':openRecapStockDiagnosis(source,label);break;
  case 'agency':link('manage',()=>{focusMallAgency();openManagement('housingPolicy');});break;
  case 'finance':link('economyDialog',()=>openEconomy('finance'));break;
  case 'staff':link('manage',()=>{openPeoplePage(peopleViewer(),'shops');openManagement('business');});break;
  case 'campaign':link('shopDialog',()=>shopHub.open('effects'));break;
  case 'buyers':openMallBuyerAccess(source,label);break;
  case 'market':link('economyDialog',()=>openDistrictAnalysis());break;
 }
}
function openRecapAction(action:RecapAction,source:HTMLDialogElement){
 const link=(target:string,open:()=>void)=>openLinkedPanel(source,$<HTMLDialogElement>(target),open,'Rekap harian');
 switch(action.kind){
  case 'visits':case 'residents':{
   const section=action.kind;
   link('statisticsDialog',()=>openStatistics('building',undefined,false,false,section));
   break;
  }
  case 'stock':openRecapStockDiagnosis(source,'Rekap harian',action.room);break;
  case 'queue':{
   const room=b.rooms.find(room=>roomKey(room)===action.room);
   if(room)link('roomInfo',()=>{locatePeopleRoom(peopleViewer(),room);showRoom(room,'Pelayanan');});
   else link('statisticsDialog',()=>openStatistics('building',undefined,false,false,'visits'));
   break;
  }
  case 'rent':link('manage',()=>{
   focusHousingRent(b.rooms.find(room=>roomKey(room)===action.room));
   openManagement('housingRents');
  });break;
  case 'maintenance':link('manage',openMaintenance);break;
  case 'arrears':link('manage',()=>focusHousingPolicy('arrears'));break;
 }
}
const recapSeen=new Map<string,number>();
function recapScope(){
 const me=onlineView()?.me;
 return me?`plaza-recap-${me.id}-${me.joinedAt??0}`:'plaza-recap-local';
}
function lastRecapDay(){
 const scope=recapScope();
 const inMemory=recapSeen.get(scope);
 if(inMemory!==undefined)return inMemory;
 let saved: number|undefined;
 try{
  const value=localStorage.getItem(scope);
  if(value!==null&&Number.isSafeInteger(Number(value)))saved=Number(value);
 }catch{}
 const last=saved!==undefined&&saved<=economy.day?saved:Math.max(0,(economy.report?.day??economy.day)-1);
 recapSeen.set(scope,last);
 return last;
}
function unreadRecapDays(){
 return economy.history.filter(day=>day.day>lastRecapDay());
}
function updateDailyShortcut(){
 const report=economy.report,shortcut=$('dailyRecapShortcut');
 const unread=!blocked&&!!report&&!visitor&&lastRecapDay()<report.day;
 shortcut.hidden=!unread;
 setDailyNotice(unread);
 if(!unread)return;
 const days=unreadRecapDays();
 const label=days.length>1?`Kabar gedung · ${days.length} hari`
  :`H${report.day} · ${report.net<0?'Rugi':'Laba'} ${localMoney(Math.abs(report.net))}`;
 setMoneyText(shortcut,label);
 $('noticeDaily').hidden=false;
}
function markRecapSeen(day:number){
 const scope=recapScope();
 recapSeen.set(scope,day);
 try{localStorage.setItem(scope,String(day));}catch{}
 updateDailyShortcut();
}
function housingImpas(){
 const member=onlineView()?.me,report=economy.report;
 return report?housingBreakEven(report,economy,management,b.rooms,snapshot,
  onlineView()?.economicPolicy?.operatingCost,!!member?.research.housingMonitoring):undefined;
}
function recapOpportunity(permit:BuildingPermit,dialog:HTMLDialogElement,label:string,hideStockAction=false){
 const breakEven=permit==='housing'?housingImpas():undefined;
 const contracts=permit==='housing'?visibleHousingApplications(economy)
  .filter(offer=>!offer.accepted&&snapshot.rooms.get(offer.lease.home)?.active).length:0;
 return renderTowerDaily(permit,economy,action=>openTowerDailyAction(action,dialog,label),{breakEven,contracts,hideStockAction});
}
function recapStandby(){
 if(!onlineMode()||onlineView()?.me?.buildingPermit!=='mall'||blocked||economy.bankrupt)return;
 const room=recapStockRoom();
 if(!room)return;
 const panel=el('section',undefined,'recap-response');
 panel.append(gameIcon('standby'),el('span',`${roomType(room.type)!.name} tutup karena stok habis.`));
 return panel;
}
function refreshRecapBalance(){
 const values=$('dailyRecapBody').querySelectorAll<HTMLElement>('[data-recap-balance]');
 for(const value of values){
  const kind=value.dataset.recapBalance;
  const change=kind==='balance'?game.local:game.local-Number(kind);
  const label=localMoney(change);
  if(value.textContent!==label)setMoneyText(value,label);
 }
}
function openDailyRecap(){
 const r=economy.report;
 if(!r)return;
 const body=$('dailyRecapBody'),closed=economy.history.find(day=>day.day===r.day);
 $('dailyRecapTitle').textContent=`Hari ${r.day} selesai`;
 const cashSummary=el('div',undefined,'recap-cash-summary');
 const operating=el('div',undefined,'recap-cash-tile'),balance=el('div',undefined,'recap-cash-tile');
 const net=el('strong'),cash=el('strong');
 setMoneyText(net,localMoney(r.net));
 setMoneyText(cash,localMoney(game.local));
 cash.dataset.recapBalance='balance';
 const result=el('span',r.net<0?'Rugi operasi':r.net>0?'Laba operasi':'Impas','panel-icon-text');
 result.prepend(gameIcon(r.net<0?'operatingLoss':r.net>0?'operatingProfit':'breakEven'));
 operating.append(result,net);
 balance.append(el('span','Saldo saat ini'),cash);
 if(closed){
  const change=el('small');
  change.dataset.recapBalance=String(closed.balance);
  setMoneyText(change,localMoney(game.local-closed.balance));
  const sinceClose=el('small',`Sejak tutup H${r.day} · `,'recap-cash-change');
  sinceClose.append(change);
  balance.append(sinceClose);
 }
 cashSummary.append(operating,balance);
 const finance=el('details',undefined,'recap-finance-details');
 finance.append(el('summary',`Rincian keuangan H${r.day}`),row('Pendapatan kotor',localMoney(r.income)),
  row('Biaya operasional & utilitas',localMoney(r.expenses)),row('Pajak',localMoney(r.tax)));
 if(closed)finance.append(row('Saldo penutupan',localMoney(closed.balance)));
 const cashChange=closedCashMovement(economy.history,r.day,r.day);
 if(cashChange!==undefined)finance.append(row('Perubahan saldo hari itu',localMoney(cashChange)));
 finance.append(el('p','Saldo mencakup belanja stok, konstruksi, dan transaksi lain di luar laba-rugi operasional.','manage-note'));
 body.replaceChildren(finance);
 const c=onlineView()?.me?.community;
 if(c){
  const entry=action('★ '+c.stars+' · '+(c.stories.find(s=>s.day===r.day)?.text??c.next),()=>openNeighborhood('dailyRecap','Rekap harian'));
  entry.className='secondary neighborhood-recap';
  body.append(entry);
 }
 const permit=onlineView()?.me?.buildingPermit;
 const dialog=$<HTMLDialogElement>('dailyRecap');
 const unread=unreadRecapDays();
 if(permit&&!blocked){
  const findings=renderDailyRecapFindings(permit,economy,new Set(b.rooms.map(roomKey)),action=>openRecapAction(action,dialog));
  const opportunity=recapOpportunity(permit,dialog,'Rekap harian',!!findings?.querySelector('[data-action="stock"]'));
  body.prepend(opportunity);
  if(permit==='mall'){
   const standby=recapStandby();
   if(standby)body.prepend(standby);
  }
  if(findings)body.prepend(findings);
  if(permit==='housing'&&!opportunity.querySelector('[data-action="applications"]')){
   const offers=visibleHousingApplications(economy).filter(offer=>!offer.accepted);
   if(offers.length){
    const contracts=action(`Kontrak masuk · ${offers.length}`,()=>openLinkedPanel(dialog,$<HTMLDialogElement>('manage'),openHousingApplications,'Rekap harian'));
    contracts.prepend(gameIcon('lease'));
    body.prepend(contracts);
   }
  }
 }
 if(unread.length>1){
  const timeline=el('section',undefined,'recap-return');
  timeline.append(el('h3',`Sejak rekap terakhir · ${unread.length} hari tercatat`));
  const net=unread.reduce((sum,day)=>sum+day.net,0);
  timeline.append(row(net<0?'Rugi operasional':'Laba operasional',localMoney(Math.abs(net))));
  const movement=closedCashMovement(economy.history,unread[0].day,unread.at(-1)!.day);
  if(movement!==undefined)timeline.append(row('Perubahan saldo',localMoney(movement)));
  if(permit==='housing'){
   const turnover=unread.filter(day=>day.housingTurnover);
   if(turnover.length)timeline.append(row('Penghuni masuk / keluar',
    `${turnover.reduce((n,day)=>n+day.housingTurnover!.arrivals,0)} / ${turnover.reduce((n,day)=>n+day.housingTurnover!.departures,0)}`));
  }
  body.prepend(timeline);
 }
 const completed=(management.resources?.completedRepairs??[])
  .filter(job=>job.at>r.at-(economy.dayLengthMs??LEGACY_DAY)&&job.at<=r.at).length;
 const needsRepair=b.rooms.filter(room=>{
  const s=snapshot.rooms.get(roomKey(room));
  return !setting(management,room).off&&(s?.repairing||s?.condition!==undefined&&s.condition<=REPAIR_WARNING);
 }).length;
 if(management.resources&&(completed||needsRepair)){
  const repairs=action(`Perbaikan · ${completed} selesai · ${needsRepair} terbuka`,()=>openRecapAction({kind:'maintenance'},dialog),blocked||economy.bankrupt);
  repairs.prepend(gameIcon('technician'));
  body.append(repairs);
 }
 body.prepend(cashSummary);
 markRecapSeen(r.day);
 if(!dialog.open)dialog.showModal();
}
function dailyFeedback(previousDay:number,previousAt:number|undefined,previousCredit:number){
 if(economy.day>previousDay)updateDailyShortcut();
 const live=economy.liveDay,delta=live&&live.at===previousAt?live.credited-previousCredit:0;
 if(delta>0&&!visitor){
  const pulse=$('salePulse');
  saleIndicator(pulse,delta);pulse.hidden=false;
  clearTimeout(salePulseTimer);salePulseTimer=setTimeout(()=>pulse.hidden=true,2800);
 }
}
$('dailyRecapShortcut').onclick=openDailyRecap;
$('noticeJobs').onclick=()=>openLinkedPanel($<HTMLDialogElement>('noticeDialog'),$<HTMLDialogElement>('serviceDialog'),()=>openDistrictJobs(),'Notifikasi');
$('noticeDaily').onclick=()=>openLinkedPanel($<HTMLDialogElement>('noticeDialog'),$<HTMLDialogElement>('dailyRecap'),openDailyRecap,'Notifikasi');
$('noticeMaintenance').onclick=()=>openLinkedPanel($<HTMLDialogElement>('noticeDialog'),$<HTMLDialogElement>('manage'),openMaintenance,'Notifikasi');
$('dailyRecapFinance').onclick=()=>openLinkedPanel($<HTMLDialogElement>('dailyRecap'),$<HTMLDialogElement>('economyDialog'),()=>openEconomy('finance'),'Rekap harian');
$('dailyRecapClose').onclick=$('dailyRecapOk').onclick=()=>$<HTMLDialogElement>('dailyRecap').close();
function updateManagementHours(){
 const status=$('manageOverviewHours');
 status.hidden=!onlineView()?.me?.buildingPermit;
 const hours=buildingHoursAt(management.buildingHours,economy.day+1);
 const open=buildingOpenAt(hours,hourAt(economy.nextAt,Date.now(),economy.dayLengthMs??LEGACY_DAY));
 status.dataset.open=String(open&&!economy.bankrupt);
 const text=economy.bankrupt?'Operasi berhenti':open?hoursLabel(hours):'Tutup untuk umum';
 if(status.textContent!==text)status.textContent=text;
}
function updateEconomyHud(){
 const now=Date.now(),hour=hourAt(economy.nextAt,now,economy.dayLengthMs??LEGACY_DAY);
 if($<HTMLDialogElement>('manage').open)updateManagementHours();
 const guestHours=$('visitorHours');
 if(visitor&&guestHours)updatePublicHoursBadge(guestHours,visitor.publicHours,now);
 const time=`${String(Math.floor(hour)).padStart(2,'0')}:${String(Math.floor(hour%1*60)).padStart(2,'0')}`;
 const seconds=Math.max(0,Math.ceil((economy.nextAt-now)/1000));
 const countdown=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
 setHudMoney($('globalStat'),economy.global,GLOBAL_CURRENCY);
 $('populationStat').textContent=`${fmt(economy.bankrupt?0:economy.liveDay?.report.population??economy.report?.population??0)} jiwa`;
 const day=$('dayStat');
 const publicHours=buildingHoursAt(management.buildingHours,economy.day+1);
 const closed=!buildingOpenAt(publicHours,hour)&&!economy.bankrupt;
 day.replaceChildren(gameIcon('clock'),document.createTextNode(`H${economy.day+1} · `),el('span',phase(hour)+' ','hud-day-phase'),time);
 if(closed)day.append(el('span','Tutup','hud-closed'));
 day.setAttribute('aria-label',`Hari ${economy.day+1}, ${phase(hour)} ${time}${closed?', gedung tutup untuk umum':''}. Buka rincian waktu`);
 $('noticeDaily').hidden=!economy.report;
 if($<HTMLDialogElement>('timeDialog').open){
  $('timeBody').replaceChildren(
   row('Jam virtual',`Hari ${economy.day+1} · ${phase(hour)} ${time}`),
   row('Akses publik',economy.bankrupt?'Operasi berhenti':closed?'Tutup untuk umum':'Buka untuk umum'),
   row('Jadwal gedung',hoursLabel(publicHours)),
   row('Penutupan hari',economy.bankrupt?'Operasi berhenti':`${countdown} lagi`));
  $('timePolicyOpen').hidden=!onlineView()?.me?.buildingPermit||blocked||economy.bankrupt;
 }
 $('debtStat').hidden=!(economy.bankrupt||economy.negativeSince!==null);
 $('debtStat').textContent=economy.bankrupt?'Bangkrut':`Defisit · ${Math.max(0,Math.ceil((INSOLVENCY-(now-(economy.negativeSince??now)))/3600000))} jam tersisa`;
}
function mallRoomOpening(room:Room){
 const type=roomType(room.type)!;
 if(visitor||type.kind!=='business'||onlineView()?.me?.buildingPermit!=='mall')return;
 const base=profile(type);
 if(base.office)return;
 const sale=economy.liveDay?.sales[roomKey(room)];
 if(sale)return {start:sale.start,hours:sale.hours};
 const policy=mallPolicyAt(management.mallPolicy,economy.day+1,management.agencyOptOut);
 return mallOpening(mallUnitPolicy(policy,roomKey(room),base.group).shift,base);
}
function openAt(room:Room,hour:number){
 const type=roomType(room.type)!;
 if(type.kind!=='business')return true;
 if(visitor){
  const clock=visitor.publicHours;
  const serviceHour=clock?publicHourAt(clock,Date.now()):hour;
  if(serviceHour===undefined||clock&&!buildingOpenAt(clock.hours,serviceHour))return false;
  if(visitRoom(visitor,room)?.stockout)return false;
  const service=visitorData?.snapshot.rooms.get(roomKey(room))?.serviceHours;
  return service?!service.standby&&opensAt(service.windows,serviceHour):defaultOpenAt(room,serviceHour);
 }
 const sale=economy.liveDay?.sales[roomKey(room)];
 const liveStock=liveStore(economy,roomKey(room));
 if((liveStock?.outOfStock??ownStockout(room))||!management.resources&&sale?.stockoutShift?.standby)return false;
 if(sale?.windows)return opensAt(sale.windows,hour);
 const publicHours=buildingHoursAt(management.buildingHours,economy.day+1);
 const opening=mallRoomOpening(room)??profile(type);
 return buildingOpenAt(publicHours,hour)&&((hour-opening.start+24)%24)<opening.hours;
}
function appendRoomOperations(root:HTMLElement,r:Room){
 if(usesGroupedRent(r.type)&&!blocked){
  const tariff=action('Atur tarif sewa',()=>openUnitRent(r));
  tariff.prepend(gameIcon('housingRents'));root.append(tariff);
 }
 const opening=mallRoomOpening(r);
 if(opening&&!blocked){
  const shortcut=action('Kebijakan toko',()=>{
   $<HTMLDialogElement>('roomInfo').close();
   focusMallPolicy(r);openManagement('housingPolicy');
  });
  shortcut.prepend(gameIcon('housingPolicy'));root.append(shortcut);
  if(economy.liveDay?.sales[roomKey(r)]?.stockoutShift?.standby)root.append(row('Operasional','Tutup · stok habis'));
 }
 const d=(economy.liveDay?.report??economy.report)?.rooms[roomKey(r)];
 if(d?.housing){
  const home=d.housing;
  root.append(el('h3','Pengalaman penyewa'),
   row('Minat sewa dari layanan distrik',`+${home.interest}%`),
   row('Kepuasan penghuni',home.satisfaction?`♥ ${home.satisfaction}/100`:'—'),
   row('Penghuni dengan keluhan',fmt(home.complaints)),
   row('Pindah saat perpanjangan',fmt(home.departures)));
  if(home.departuresByReason){
   for(const reason of Object.keys(HOUSING_DEPARTURE_REASONS) as HousingDepartureReason[]){
    const count=home.departuresByReason[reason];
    if(count)root.append(row(HOUSING_DEPARTURE_REASONS[reason],fmt(count)));
   }
  }
  if(home.issues.length)root.append(el('p',home.issues.map(issue=>HOUSING_ISSUES[issue]).join(' · '),'manage-note'));
  if(home.billing){
   root.append(row('Iuran dibayar',localMoney(home.billing.feesPaid)),row('Tunggakan penghuni',localMoney(home.billing.arrears)));
   if(home.billing.arrearsPaid)root.append(row('Tunggakan dibayar',localMoney(home.billing.arrearsPaid)));
  }
 }
 if(d?.mall){
  const mall=d.mall;
  root.append(el('h3','Operasional mal'),row('Sinergi food court',`+${mall.zoning}%`),
   row('Peluang dari rute bioskop atau arkade',`+${mall.passing}%`),
   row('Dampak kepadatan pada kapasitas',`−${Math.min(18,mall.crowd)}%`),
   row('Pegawai agensi / biaya dasar',`${mall.staffAgency} · ${ownCurrency().code} ${fmt(mall.agencyCost)}`),
   row('Kunjungan acara teralokasi',fmt(mall.eventVisits)),
   row('Kiriman menunggu bongkar',fmt(mall.deliveryQueue)));
 }
}
function appendRoomEconomy(root:HTMLElement,r:Room){const t=roomType(r.type)!;const q=priceBounds(t,setting(management,r).level);const d=economy.report?.rooms[roomKey(r)],opening=mallRoomOpening(r)??profile(t);
 const windows=economy.liveDay?.sales[roomKey(r)]?.windows??overlappingHours(buildingHoursAt(management.buildingHours,economy.day+1),opening);
 roomAdvice(root,t,snapshot.rooms.get(roomKey(r)),d,economy);if(t.kind==='business'&&!profile(t).office){root.append(action('Lihat persaingan kategori ini',()=>{$<HTMLDialogElement>('roomInfo').close();openDistrictAnalysis(undefined,profile(t).group);}));}root.append(el('h3','Ekonomi ruangan'),row('Jam operasional',t.kind==='housing'?'Akses penghuni 24 jam':windows.length?windows.map(([start,end])=>start===0&&end===24?'Buka 24 jam':clockHour(start)+'–'+(end===24?'24.00':clockHour(end))).join(' · '):'Tutup untuk umum'),row('Profil operasional',t.kind==='housing'?'Sewa hunian':profile(t).label),row('Pekerja dasar',String(t.kind==='housing'?0:profile(t).staff*t.width)));const pr=profile(t);if(t.kind==='housing'){root.append(row('Kapasitas saat ini',`${housingCapacity(t,setting(management,r).level)} orang`),row('Kapasitas dasar',`${housingCapacity(t,1)} orang`),row('Peluang penghuni baru (dasar/menengah/premium)',housingMix(t).map(chance=>chance+'%').join(' / ')));}else{root.append(row('Kapasitas nominal sebelum penyesuaian',String(pr.capacity*t.width)),row('Harga dasar layanan',`${ownCurrency().code} ${fmt(pr.price)}`),row('Biaya tetap dasar/hari',`${ownCurrency().code} ${fmt(pr.fixed*t.width)}`),row('Biaya variabel',`${Math.round(pr.variable*100)}% pendapatan`),row('Listrik / air dasar',`${pr.power*t.width} / ${pr.water*t.width}`));}if(d){root.append(row(t.kind==='housing'?'Penghuni / kapasitas hari terakhir':'Transaksi / kapasitas efektif',t.kind==='housing'?`${d.occupants} / ${d.capacity}`:`${d.sold} / ${d.capacity}`),row('Pekerja / lowongan',`${d.staff} / ${d.jobs}`),row('Produktivitas',`${d.productivity}%`),row('Pendapatan hari terakhir',`${ownCurrency().code} ${fmt(d.revenue)}`),row('Biaya langsung hari terakhir',`${ownCurrency().code} ${fmt(d.expense)}`));}else root.append(el('p','Belum ada laporan hari virtual untuk ruangan ini.','manage-note'));
 if(d?.payroll)root.append(row('Gaji kontrak hari terakhir',localMoney(d.payroll)));
 if(usesGroupedRent(r.type))root.append(row('Tarif saat ini untuk penyewa baru',localMoney(price(economy,management,r))));
 else{
  const wrap=el('div',undefined,'price-form');const input=document.createElement('input');input.type='number';input.min=String(q.min);input.max=String(q.max);input.step='1';input.value=String(price(economy,management,r));input.setAttribute('aria-label','Harga dalam '+ownCurrency().code);input.disabled=blocked||economy.bankrupt;wrap.append(el('label',`${t.kind==='housing'?'Sewa per penghuni / hari':'Harga per transaksi'} · ${q.min}–${q.max} ${ownCurrency().code}`),input,action('Simpan harga',()=>{const val=Number(input.value);tick();if(!b.rooms.includes(r))return;if(onlineMode()){void remote({action:'price',x:r.x,f:r.f,type:r.type,value:val});return;}const result=setPrice(economy,management,r,val,ownCurrency());if(result.ok)changed('Harga diperbarui untuk periode selanjutnya.');else message(result.reason,true);}));root.append(wrap);
 }
 const history=economy.roomHistory?.[roomKey(r)]??[];if(history.length){root.append(el('h3','Riwayat 7 hari virtual'),el('p','Margin langsung; belum termasuk utilitas bersama dan pajak.','manage-note'));for(const h of [...history].reverse())root.append(row(`Hari ${h.day} · ${h.sold} transaksi`,`${h.revenue-h.expense>=0?'+':''}${fmt(h.revenue-h.expense)} ${ownCurrency().code}`));}}
let selectedLicenseLine:BrandLine='computers';
const researchFilters:Record<'mall'|'housing'|'shared',ResearchFilters>={
 mall:{search:'',group:'all',method:'all',done:false},
 housing:{search:'',group:'all',method:'all',done:false},
 shared:{search:'',group:'all',method:'all',done:false},
};
function effectShopState(){
 const now=Date.now();
 const permit=onlineView()?.me?.buildingPermit;
 const mall=!onlineMode()||permit==='mall';
 const fever=mall?feverReadiness(game,management,economy,snapshot,now):undefined;
 return {
  prices:onlineMode()?onlineView()?.marketPricing?.effects:undefined,balance:game.local,day:economy.day,effects:management.effects,
  enabled:!blocked&&!economy.bankrupt&&(!onlineMode()||onlineView()?.me?.status==='active'),
  housing:permit==='housing',mall,fever:{active:fever?.active,reason:fever?.reason},
  transit:b.rooms.some(room=>transitWingRoom(room)&&snapshot.rooms.get(roomKey(room))?.active),
  estimate:effectVisitEstimate(game,snapshot,economy),
  targets:{
   discount:effectTargets(game,management,snapshot,'discount',now),
   floor:effectTargets(game,management,snapshot,'floor',now),
   service:effectTargets(game,management,snapshot,'service',now),
   repair:effectTargets(game,management,snapshot,'repair',now),
   expo:effectTargets(game,management,snapshot,'expo',now),
   concert:effectTargets(game,management,snapshot,'concert',now),
  },
 };
}
async function editBuildingEffect(op:Record<string,unknown>){
 if(visitor||blocked||economy.bankrupt)return false;
 if(onlineMode())return remote(op);
 tick();
 const result=buildingEffectCommand(game,management,economy,snapshot,op,Date.now());
 if(!result.ok){message(result.reason,true);return false;}
 changed('Efek gedung diperbarui.');return true;
}
const stockSearch={value:''};
const inventory=initInventory($<HTMLDialogElement>('inventoryDialog'),{
 hasStockPages:()=>!!management.resources,
 defaultStockPage:()=>b.rooms.some(room=>merchandise(room.type))?'shops':'goods',
 renderItems:root=>{
  const items=mountBuildingEffectShop(root,effectShopState,editBuildingEffect,openSupplier,()=>{
   openLinkedPanel($<HTMLDialogElement>('inventoryDialog'),$<HTMLDialogElement>('shopDialog'),()=>shopHub.open('effects'),'Item');
  });
  return items.refresh;
 },
 renderBlueprints:root=>mountInventoryBlueprints(root,()=>onlineView()?.me?.blueprints,()=>
  openLinkedPanel($<HTMLDialogElement>('inventoryDialog'),$<HTMLDialogElement>('shopDialog'),()=>shopHub.open('research'),'Cetak Biru')),
 renderStock:(root,page,watchProduct)=>renderInventoryStock(root,{
  building:b,management,snapshot,balance:game.local,dispatch:editResources,openSupplier,openStockOrder,openRoomSupplier,
  editable:!blocked&&!economy.bankrupt,
  openOrders:openShipmentTracker,latestWarehouses,liveStores:ownLiveDay()?.supply?.stores,
  openStockPolicies:mallStockPolicyShortcut(),
  toggleRoom:r=>void changeResourceRoom(r,'toggle'),upgradeRoom:(r,level)=>changeResourceRoom(r,'upgrade',level),
  openRepair,legacyStock:renderSupplySummary,stockSearch,watchProduct,
 },page),
 stockSignature:page=>{
  const stock=management.resources;
  return JSON.stringify([b.rooms,game.local,blocked,economy.bankrupt,ownCurrency().code,unitArtStyle(),management.settings,
   stock?.inventory,stock?.relocationStock,stock?.orders,stock?.starter,stock?.shelf,stock?.condition,stock?.repairs,onlineView()?.me?.buildingPermit,
   [...snapshot.rooms].map(([key,state])=>[key,state.active,state.reason]),
   page==='shops'?ownLiveDay()?.supply?.stores:undefined,stock?undefined:economy.report?.supply]);
 },
});
$('inventoryOpen').onclick=()=>{if(!visitor)inventory.open();};
let openServiceCoupon:((target:string)=>void)|undefined;
function mountShopPage(root:HTMLElement,page:ShopPage){
 if(page==='effects'){
  const effects=mountBuildingEffectShop(root,effectShopState,editBuildingEffect,openSupplier);
  openServiceCoupon=effects.openService;
  return effects.refresh;
 }
 openServiceCoupon=undefined;
 if(page==='managers')return mountManagerCatalog(root,{mode:'market',state:managerCatalogState,submit:remote});
 if(page==='packs')return mountPackMarket(root,()=>{
   const view=onlineView(),active=onlineMode()&&view?.me?.status==='active';
   return {
    housing:view?.me?.buildingPermit==='housing',prices:active?view?.marketPricing?.packs:undefined,balance:economy.global,packs:active?view?.packs:undefined,
    scope:view?.me?`${view.me.id}:${view.me.joinedAt??0}`:undefined,
    enabled:active&&!blocked&&!economy.bankrupt,
    warehouseFree:management.resources?orderSpace(management.resources,resourceLayout(b,management,snapshot).storage):0,
   };
  },remote);
 if(page==='licenses'&&onlineView()?.me?.buildingPermit==='housing'){
  const note=document.createElement('p');
  note.className='manage-note';
  note.textContent='Lisensi jenama tersedia untuk Menara Mall.';
  root.append(note);
  return ()=>{};
 }
 if(page==='licenses')return mountBrandLicenses(root,()=>{
   const view=onlineView(),member=view?.me;
   return {
    offers:view?.brandLicenses,
    district:member?(view?.districts.find(district=>district.id===member.district)?.name??districtName(member.district)):undefined,
    built:brandedOutlets(),balance:economy.global,transit:b.rooms.some(room=>transitWingRoom(room)&&snapshot.rooms.get(roomKey(room))?.active),
    operating:b.rooms.filter(room=>licensedStore(room.type)&&snapshot.rooms.get(roomKey(room))?.active).map(room=>room.type),
    enabled:onlineMode()&&member?.status==='active'&&!blocked&&!economy.bankrupt,
   };
  },selectedLicenseLine,line=>{selectedLicenseLine=line;},remote,id=>{
   shopHub.close();
   if(visitor)leaveVisitor();
   if(viewScale()!=='tower')changeScale('tower');
   setPanel(true);
   selectBuildRoom(id);
  });
 if(page==='premium'){
  let publicPrices:Awaited<ReturnType<typeof readPremiumStorePrices>>;
  let previous='';
  const render=()=>{
   const snapshot=onlineMode()?onlineView()?.marketPricing?.premium:undefined;
   const current=snapshot??publicPrices;
   const onlyListed=!snapshot&&publicPrices!==undefined;
   const next=JSON.stringify([current,onlyListed]);
   if(next===previous)return;
   previous=next;
   renderTopUp(root,current,onlyListed);
  };
  render();
  if(!onlineMode()||!onlineView()?.marketPricing?.premium)void readPremiumStorePrices().then(prices=>{
   publicPrices=prices;
   if(root.isConnected)render();
  }).catch(()=>{});
  return render;
 }
 if(page==='supplier'){
  let previous:unknown[]=[];
  const render=(force=false)=>{
   if(!root.isConnected||!force&&root.contains(document.activeElement)&&document.activeElement?.matches('input,select'))return;
   const current=[b,management,snapshot,game.local,blocked,economy.bankrupt,ownCurrency().code];
   if(!force&&current.every((value,index)=>value===previous[index]))return;
   previous=current;
   const focused=root.querySelector<HTMLElement>(':focus')?.dataset.focusKey;
   root.replaceChildren();
   if(blocked||economy.bankrupt){
    root.append(el('p','Pemesanan tersedia untuk gedung aktif.','manage-note'));
    return;
   }
   renderSupplierStore(root,{building:b,management,snapshot,balance:game.local,draft:currentSupplierDraft(),
    dispatch:editResources,refreshCart:()=>render(true),
    openOrders:openShipmentTracker,openStockPolicies:mallStockPolicyShortcut(),
   });
   if(focused)root.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
  };
  render();
  return render;
 }
 if(page==='research'){
  let previous='',previousAccess='';
  const render=()=>{
   const view=onlineView(),member=view?.me,active=!!view&&member?.status==='active';
   const access=JSON.stringify([member?.id,active,member?.buildingPermit,view?.permitCase?.kind]);
   const signature=JSON.stringify([access,member?.research,member?.unitUnlocks,member?.economy.report?.day,member?.researchJob,member?.blueprints,member?.game.local,member?.economy.global,view?.projects,view?.progressionVersion,view?.marketPricing?.research,view?.marketPricing?.researchUnits]);
   if(signature===previous||access===previousAccess&&root.contains(document.activeElement)&&document.activeElement?.matches('input,select'))return;
   if(access!==previousAccess)document.querySelector<HTMLDialogElement>('.research-unit-detail[open]')?.close();
   previous=signature;
   previousAccess=access;
   root.replaceChildren();
   if(view?.permitCase)root.append(el('p','Selesaikan penetapan izin gedung untuk membuka Pasar Riset.','manage-note'));
   else if(active){
    const exhibit=el('section',undefined,'shop-market-research');
    renderResearch(exhibit,member,view.now,remote,{projects:view.projects},view.progressionVersion===1,researchFilters[member.buildingPermit??'shared'],()=>onlineView()?.marketPricing);
    root.append(exhibit);
   }else root.append(el('p','Riset tersedia untuk gedung online aktif.','manage-note'),action('Buka akun online',()=>$('onlineOpen').click()));
  };
  render();
  return render;
 }
}
const shopHub=initShopHub($<HTMLDialogElement>('shopDialog'),$<HTMLButtonElement>('shopOpen'),mountShopPage,page=>
 page!=='licenses'||onlineView()?.me?.buildingPermit!=='housing');
const activityHud=mountBuildingActivity($('buildingActivityShortcuts'),$<HTMLDialogElement>('buildingActivityDialog'),({destination})=>{
 switch(destination.kind){
  case 'license':openLicensePage(destination.id);break;
  case 'shipment':openShipmentTracker();break;
  case 'research':shopHub.open('research');break;
  case 'repair':openMaintenance(b.rooms.find(room=>roomKey(room)===destination.id));break;
  case 'effect':
   shopHub.open('effects');
   $('shopBody').querySelector<HTMLButtonElement>(`[data-effect="${CSS.escape(destination.id)}"] button`)?.click();
   break;
 }
});
let serverClock:{server:number;received:number}|undefined;
function environmentNow(now:number){
 return onlineMode()&&serverClock?serverClock.server+performance.now()-serverClock.received:now;
}
function refreshEnvironment(now:number){
 const scale=viewScale();
 const map=scale==='district'?districtEnvironment():undefined;
 const clock=map?.clock??visualState().economy;
 const district=map?.district??visitor?.district??onlineView()?.me?.district??0;
 const serverNow=environmentNow(now);
 const hour=hourAt(clock.nextAt,serverNow,clock.dayLengthMs??LEGACY_DAY);
 const ambient=atmosphere(hour,districtWeather(district,serverNow));
 const app=$('app');
 app.dataset.ambient=phase(hour);
 app.dataset.weather=ambient.weather.rain>.12?'rain':ambient.weather.wetness>.18?'wet':'clear';
 applyAtmosphere(app,ambient);
 setStreetAmbience(scale!=='globe'&&!$<HTMLDialogElement>('homeDialog').open?ambient:undefined);
}
function refreshActivity(){
 const isOnline=onlineMode();
 const member=isOnline?onlineView()?.me:undefined;
 const now=environmentNow(Date.now());
 const visible=!blocked&&!visitor&&!economy.bankrupt&&(!isOnline||member?.status==='active');
 const job=member?.researchJob;
 activityHud(visible?buildingActivities(game,management,economy,now,job?{...job,name:researchName(job.id)}:undefined):[],now);
}

type EconomyPage='market'|'competition'|'finance'|'wallet'|'exchange';
const economyTitles:Record<EconomyPage,string>={
 market:'Pasar Distrik',competition:'Analisis Pasar Distrik',finance:'Keuangan',wallet:'Dompet',exchange:'Bursa mata uang',
};
const economyDialog=$<HTMLDialogElement>('economyDialog');
let economyPage:EconomyPage='finance';
let marketDistrict:number|undefined;
let marketSignature='';
let exchangeDraft:{amount?:string;direction?:string;comparison?:ComparisonDraft}={};
let updateExchange:ReturnType<typeof renderCurrencyExchange>|undefined;
const economyScroll:Partial<Record<EconomyPage,number>>={};

function openEconomy(page:EconomyPage,restore?:string){
 const body=$('economyBody');
 const wasOpen=economyDialog.open;
 const changed=economyPage!==page;
 if(wasOpen&&changed){
  economyScroll[economyPage]=body.scrollTop;
 }
 economyPage=page;
 tick();renderEconomy(true);
 if(!wasOpen)economyDialog.showModal();
 if(changed||!wasOpen)body.scrollTop=restore?(economyScroll[page]??0):0;
 if(restore){
  (body.querySelector<HTMLElement>(restore)??$('economyTitle')).focus({preventScroll:true});
 }else if(!wasOpen||(changed&&['competition','exchange'].includes(page))){
  $('economyTitle').focus({preventScroll:true});
 }
}
function openDistrictAnalysis(district?:number,group?:Group){
 marketDistrict=district;
 if(group)selectMarketGroup(group);
 openEconomy('competition');
}
function backEconomy(){
 if(economyPage==='competition'&&marketDistrict===undefined)openEconomy('market','[data-market-competition]');
 else if(economyPage==='exchange')openEconomy('wallet','[data-wallet-action="exchange"]');
 else return false;
 return true;
}

async function convertCurrency(direction:Direction,amount:number,expectedRate:number,expectedOutput:number){
 tick();
 if(onlineMode()){
  const currency=ownCurrency(),from=direction==='LG'?currency:GLOBAL_CURRENCY,to=direction==='LG'?GLOBAL_CURRENCY:currency;
  if(!await confirmMoneyAction('Tukar saldo',`Tukar ${formatCurrency(amount,from)} menjadi ${formatCurrency(expectedOutput,to)}?`,'Tukar saldo'))return;
  if(!await remote({action:'exchange',direction,amount,expectedRate,expectedOutput}))
   return $('onlineStatus').textContent||'Penukaran belum berhasil. Periksa kurs dan saldo.';
 }else{
  if(economy.rate!==expectedRate||exchangeQuote(economy,direction,amount)!==expectedOutput)
   return 'Kurs telah berubah. Periksa hasil penukaran terbaru.';
  const result=exchange(game,economy,direction,amount,Date.now());
  if(!result.ok)return result.reason;
  changed('Konversi selesai.');
 }
 return 'Penukaran selesai.';
}
function renderEconomy(force=false){
 const root=$('economyBody');
 const currency=ownCurrency().code;
 const view=onlineView(),online=onlineMode(),report=economy.report;
 const exchangeState={economy,localBalance:game.local,view:view??undefined,disabled:blocked||economy.bankrupt};
 const samePage=economyDialog.dataset.page===economyPage;
 const district=marketDistrict??view?.me?.district;
 const ownDistrict=!online||district===view?.me?.district;
 const districtReport=economyPage!=='competition'?null:online
  ?(ownDistrict?view?.districtMarket:view?.visitDistrict?.id===district?view?.visitDistrict?.marketAnalysis:null)??null
  :localDistrictMarket(report,'local',{name:'Gedung uji',color:'#849b75',emblem:'◆'},DEFAULT_PLAYER);
 const marketActions=!online||view?.me?.status==='active'&&!blocked&&!economy.bankrupt;
 if(economyPage==='competition'){
  const signature=JSON.stringify([district,districtReport,marketActions,view?.me?.buildingPermit,view?.me?.id]);
  if(!force&&samePage&&signature===marketSignature)return;
  marketSignature=signature;
 }
 if(!force&&samePage&&economyPage==='exchange'&&root.dataset.currency===currency&&updateExchange){
  updateExchange(exchangeState);
  return;
 }
 const focused=document.activeElement instanceof HTMLElement&&root.contains(document.activeElement)?document.activeElement:null;
 if(!force&&samePage&&root.dataset.currency===currency&&focused?.matches('input, select, textarea'))return;
 const exchangeInput=root.querySelector<HTMLInputElement>('.exchange-form input');
 if(exchangeInput){
  const comparison=root.querySelector<HTMLFormElement>('.currency-comparison-form');
  const fields=comparison?new FormData(comparison):null;
  exchangeDraft={
   amount:exchangeInput.value,
   direction:root.querySelector<HTMLSelectElement>('.exchange-form select')?.value,
   comparison:fields?{amount:String(fields.get('comparisonAmount')),from:String(fields.get('comparisonSource')),to:String(fields.get('comparisonTarget'))}:undefined,
  };
 }
 const activeTab=economyPage==='competition'?'market':economyPage==='exchange'?'wallet':economyPage;
 const nested=activeTab!==economyPage;
 $('economyTitle').textContent=nested?economyTitles[economyPage]:'Ekonomi';
 economyDialog.dataset.page=economyPage;
 setInterfacePath(economyDialog,nested?['Ekonomi',economyTitles[activeTab]]:[]);
 $('economyTabs').hidden=nested;
 $('economyBack').hidden=!nested||economyPage==='competition'&&marketDistrict!==undefined;
 $('marketGuide').hidden=economyPage!=='market';
 root.dataset.currency=currency;
 markNavigation(document.querySelectorAll<HTMLButtonElement>('[data-economy]'),button=>button.dataset.economy===activeTab);
 updateExchange=undefined;
 if(economyPage==='finance'){
  renderFinance(root,economy);
  return;
 }
 root.replaceChildren();
 if(economyPage==='wallet'){
  renderWallet(root,game.local,economy.global,{
   exchange:()=>openEconomy('exchange'),
   transfer:()=>openService('transfer'),
   topUp:()=>openLinkedPanel(economyDialog,$<HTMLDialogElement>('shopDialog'),()=>shopHub.open('premium'),'Dompet'),
   transferStatus:view?.me?.status==='active'?'Kirim saldo dalam distrik':'Perlu gedung online aktif',
  });
  if(samePage&&focused?.dataset.walletAction)
   root.querySelector<HTMLElement>(`[data-wallet-action="${focused.dataset.walletAction}"]`)?.focus({preventScroll:true});
  return;
 }
 if(economyPage==='competition'){
  renderDistrictMarket(root,districtReport,online?view?.me?.id??'':'local',{
   district:online?districtName(district??0):undefined,ownDistrict,permit:view?.me?.buildingPermit,
   stock:marketActions?()=>openLinkedPanel(economyDialog,$<HTMLDialogElement>('inventoryDialog'),()=>inventory.open('shops'),'Analisis Pasar'):undefined,
   hours:marketActions&&view?.me?.buildingPermit?()=>openLinkedPanel(economyDialog,$<HTMLDialogElement>('manage'),()=>{focusBuildingHours();openManagement('housingPolicy');},'Analisis Pasar'):undefined,
  });
  return;
 }
 if(economyPage==='exchange'){
  updateExchange=renderCurrencyExchange(root,{...exchangeState,previousAmount:exchangeDraft.amount,previousDirection:exchangeDraft.direction,previousComparison:exchangeDraft.comparison,
   convert:convertCurrency,topUp:()=>openLinkedPanel(economyDialog,$<HTMLDialogElement>('shopDialog'),()=>shopHub.open('premium'),'Bursa mata uang')});
  return;
 }
 if(economy.bankrupt)root.append(el('p','Gedung bangkrut. Seluruh aktivitas dan proyek dihentikan. Buka Pengaturan → Mode uji untuk memulai kembali.','debt-notice'));
 else if(economy.negativeSince!==null)root.append(el('p','Saldo negatif. Konstruksi, perluasan dan peningkatan diblokir. Pulihkan saldo sebelum 24 jam waktu nyata.','debt-notice'));
 root.prepend(el('p',online?'Ekonomi online · permintaan dan pekerjaan dibagi oleh seluruh gedung dalam distrik.':'Ekonomi uji lokal · seluruh permintaan berasal dari penghuni gedung ini. Belum terhubung ke pasar distrik.','manage-note'));
 if(economy.skippedMs)root.append(el('p',`Jeda offline melebihi 7 hari: ${Math.round(economy.skippedMs/3600000)} jam tidak disimulasikan. Batas ini hanya untuk mode uji lokal.`,'manage-note'));
 const competition=document.createElement('button');
 competition.type='button';competition.append(gameIcon('overview'),' Analisis Pasar Distrik');
 competition.onclick=()=>openDistrictAnalysis();
 competition.dataset.marketCompetition='';root.append(competition);
 if(!report){
  const mall=view?.me?.buildingPermit==='mall';
  root.append(el('h3','Belum ada transaksi harian'),el('p',mall?'Buka gerai dengan akses dan utilitas yang siap. Data transaksi tampil setelah penutupan hari virtual.':'Siapkan akses dan utilitas hunian. Data penghuni tampil setelah penutupan hari virtual.','manage-note'));
  return;
 }
 root.append(el('h3',`Laporan hari ${report.day}`));
 renderMarketOverview(root,report,online,group=>openDistrictAnalysis(undefined,group));
}
$('cashStat').onclick=()=>openEconomy('wallet');
$('globalStat').onclick=()=>openEconomy('wallet');
$('premiumStat').onclick=()=>shopHub.open('premium');
$('economyOpen').onclick=()=>openEconomy('finance');
document.addEventListener('plaza:district-market',e=>openDistrictAnalysis((e as CustomEvent<number>).detail));
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-economy]'))
 button.onclick=()=>button.dataset.economy==='competition'?openDistrictAnalysis():openEconomy(button.dataset.economy as EconomyPage);
$('economyBack').onclick=()=>backEconomy();
$('economyClose').onclick=()=>economyDialog.close();
economyDialog.addEventListener('cancel',event=>{if(backEconomy())event.preventDefault();});

type StatisticsPage='building'|'district'|'compare';
const statisticsPages=[['building','Gedung Saya','housing'],['district','Distrik','district'],['compare','Antardistrik','globe']] as const;
let statisticsPage:StatisticsPage='building',statisticsDistrict=0,statisticsSignature='',statisticsMapScroll=0;
let buildingStatisticsSection:BuildingStatisticsSection='overview';
const statisticsDialog=$<HTMLDialogElement>('statisticsDialog');
const buildingStatisticsTabs=$('buildingStatisticsTabs');
function statsAction(run:()=>void){
 statisticsDialog.close();
 const manage=$<HTMLDialogElement>('manage');
 if(manage.open)manage.close();
 run();
}
function buildingStatisticsSignature(v:Projection|null){
 switch(buildingStatisticsSection){
  case 'finance':
   return [v?.me?.buildingPermit,blocked,b.rooms,economy.report,economy.history.slice(-7),economy.liveDay?.sales];
  case 'visits':
   return [onlineMode(),v?.me?.id,v?.me?.status,v?.me?.buildingPermit,v?.mobilityPolicy?.enabled,v?.mobility,
    v?.people?.district.map(({id,name})=>[id,name]),economy.report?.day,economy.report?.at,economy.dayLengthMs,
    economy.liveDay?.report.mallAttendance,economy.history.map(day=>day.mallAttendance)];
  case 'workers':{
   const roster=onlineMode()?v?.people:[b.rooms,economy.residents,economy.people,economy.bankrupt,
    [...snapshot.rooms].map(([key,room])=>[key,room.active,room.capacityFactor])];
   return [roster,economy.liveDay&&Object.entries(economy.liveDay.report.rooms).flatMap(([key,room])=>
    room.mall?.staffAgency?[[key,room.mall.staffAgency]]:[])];
  }
  case 'residents':
   return [v?.me?.buildingPermit,v?.people?.residents,b.rooms,economy.residents,economy.people,economy.bankrupt,
    [...snapshot.rooms].map(([key,room])=>[key,room.active,room.level]),economy.history.map(day=>day.housingTurnover)];
  case 'overview':
   return [v?.me?.buildingPermit,blocked,b.rooms,snapshot.used,snapshot.capacity,[...snapshot.rooms],management.resources?.inventory,
    management.resources?.waste,management.resources?.recycled,management.resources?.starter,management.resources?.shelf,
    economy.liveDay?.report.day,economy.liveDay?.supply?.stores,economy.report?.day,economy.bankrupt,game.local,v?.people];
 }
}
function renderStatistics(force=false){
 if(!statisticsDialog.open&&!force)return;
 const v=onlineView(),own=v?.me?.district??0;
 const root=$('statisticsBody'),flow=$('statisticsFlows');
 const market=statisticsDistrict===own?v?.districtMarket
  :v?.visitDistrict?.id===statisticsDistrict?v.visitDistrict.marketAnalysis:undefined;
 const canShowFlows=statisticsPage==='district'&&statisticsDistrict===own&&v?.me?.status==='active'&&v.mobilityPolicy.enabled;
 flow.hidden=!canShowFlows;
 buildingStatisticsTabs.hidden=statisticsPage!=='building';
 const signature=JSON.stringify(statisticsPage==='building'
  ?[statisticsPage,buildingStatisticsSection,buildingStatisticsSignature(v)]
  :[statisticsPage,statisticsDistrict,v?.districts[statisticsDistrict],v?.people?.district,v?.visitDistrict?.id,v?.visitDistrict?.towers,market,
    statisticsPage==='compare'?v?.competition?.history:undefined,v?.competition?.districts]);
 if(!force&&statisticsSignature===signature)return;
 if(!force&&statisticsPage==='compare'&&root.contains(document.activeElement))return;
 statisticsSignature=signature;
 const focused=document.activeElement as HTMLElement|null;
 const selection=focused?.dataset.globeControl;
 const disclosures=new Set([...root.querySelectorAll('details[open] > summary')].map(s=>s.textContent));
 if(statisticsPage==='building'){
  const viewer=peopleViewer();
  const permit=v?.me?.buildingPermit;
  const people=buildingStatisticsSection==='visits'||buildingStatisticsSection==='finance'?undefined:ownPeople();
  const link=(target:string,open:()=>void)=>openLinkedPanel(statisticsDialog,$<HTMLDialogElement>(target),open,'Statistik gedung');
  const openRoster=(page:'shops'|'residents')=>link('manage',()=>{openPeoplePage(viewer,page);openManagement(page==='shops'?'business':'housing');});
  for(const tab of buildingStatisticsTabs.querySelectorAll<HTMLButtonElement>('button')){
   const page=tab.dataset.buildingStatistics;
   tab.hidden=page!==buildingStatisticsSection&&(page==='residents'&&permit==='mall'
    ||page==='visits'&&permit==='housing'&&!b.rooms.some(room=>roomType(room.type)?.kind==='business'));
  }
  if(buildingStatisticsSection!=='overview'){
   renderBuildingStatisticsCharts(root,buildingStatisticsSection,{building:b,economy,snapshot,viewer,people,
    online:onlineMode()?v:null,
    openPeople:openRoster,
    openAction:action=>openTowerDailyAction(action,statisticsDialog,'Statistik gedung'),
    openVisits:()=>showBuildingStatisticsSection('visits'),
    openUnit:key=>{
     const room=b.rooms.find(room=>roomKey(room)===key);
     return room?()=>link('roomInfo',()=>{locatePeopleRoom(viewer,room);showRoom(room);}):undefined;
    },
   });
  }else{
   renderBuildingStatistics(root,{building:b,economy,management,snapshot,viewer,balance:game.local,people,
    outOfStock:r=>ownStockout(r),
    inspect:r=>statsAction(()=>{locatePeopleRoom(viewer,r);showRoom(r);}),
    openPeople:()=>openRoster('shops'),
    openStock:()=>link('inventoryDialog',()=>inventory.open('warehouses')),
    openUtilities:k=>link('manage',()=>openManagement(k)),
    openFinance:()=>showBuildingStatisticsSection('finance'),
   });
   if(permit&&!blocked){
    root.prepend(recapOpportunity(permit,statisticsDialog,'Statistik gedung'));
   }
  }
 }else if(statisticsPage==='district'){
  renderDistrictStatistics(root,v,statisticsDistrict,!!canShowFlows,market,group=>
   openLinkedPanel(statisticsDialog,economyDialog,()=>openDistrictAnalysis(statisticsDistrict,group),'Statistik distrik'));
  if(canShowFlows)prepareDistrictFlows(statisticsDistrict);
 }else{
  renderComparisonStatistics(root,v,statisticsDistrict,id=>{openDistrict(id);openStatistics('district',id);});
  if(v?.competition){
   const ranks=el('details',undefined,'statistics-card statistics-detail');
   ranks.append(el('summary','Peringkat lengkap'));
   const table=el('div',undefined,'statistics-ranks');renderWorldRanks(table,v);ranks.append(table);root.append(ranks);
  }
 }
 if(!force)for(const details of root.querySelectorAll('details')){
  if(disclosures.has(details.querySelector('summary')?.textContent??''))details.open=true;
 }
 if(selection&&!force)root.querySelector<HTMLElement>(`[data-globe-control="${selection}"]`)?.focus({preventScroll:true});
 markNavigation($('statisticsTabs').querySelectorAll('button'),tab=>tab.dataset.page===statisticsPage);
 markNavigation(buildingStatisticsTabs.querySelectorAll('button'),tab=>tab.dataset.buildingStatistics===buildingStatisticsSection);
}
function openStatistics(page:StatisticsPage='building',district=onlineView()?.me?.district??0,focusFlows=false,resume=false,section?:BuildingStatisticsSection){
 const fromManage=$('manage').contains(document.activeElement);
 if(section)buildingStatisticsSection=section;
 else if(!statisticsDialog.open){
  const permit=onlineMode()?onlineView()?.me?.buildingPermit:undefined;
  buildingStatisticsSection=permit==='mall'?'visits':permit==='housing'?'residents':'overview';
 }
 statisticsPage=page;statisticsDistrict=district;
 delete statisticsDialog.dataset.resumeDistrict;
 const mapButton=$('districtStatisticsOpen');
 if(mapButton?.dataset.resume==='true'){
  delete mapButton.dataset.resume;
  mapButton.setAttribute('aria-label','Statistik distrik');
  mapButton.querySelector('span')!.textContent='Statistik';
 }
 renderStatistics(!resume);
 $('statisticsBack').hidden=!fromManage;
 $('statisticsTabs').hidden=fromManage;
 $('statisticsLabel').textContent=fromManage?'Statistik Gedung':'Statistik';
 if(!statisticsDialog.open)statisticsDialog.showModal();
 const scroll=$('statisticsScroll');
 scroll.scrollTop=resume?statisticsMapScroll:0;
 if(focusFlows){
  requestAnimationFrame(()=>$('statisticsFlows').scrollIntoView({block:'nearest'}));
 }
}
function showBuildingStatisticsSection(section:BuildingStatisticsSection){
 buildingStatisticsSection=section;
 renderStatistics(true);
 $('statisticsScroll').scrollTop=0;
}
for(const tab of buildingStatisticsTabs.querySelectorAll('button'))tab.onclick=()=>
 showBuildingStatisticsSection(tab.dataset.buildingStatistics as BuildingStatisticsSection);
for(const [page,label,icon] of statisticsPages){
 const tab=document.createElement('button');tab.type='button';tab.textContent=label;
 tab.onclick=()=>openStatistics(page,page==='building'?onlineView()?.me?.district:statisticsDistrict);
 tab.dataset.page=page;tab.prepend(gameIcon(icon));$('statisticsTabs').append(tab);
}
$('statisticsTitle').prepend(gameIcon('overview'));
$('statisticsBack').onclick=()=>statisticsDialog.close();
$('statisticsClose').onclick=()=>statisticsDialog.close();
document.addEventListener('plaza:statistics',event=>{
 const {page,district,flows,resume}=(event as CustomEvent<{page:StatisticsPage;district:number;flows?:boolean;resume?:boolean}>).detail;
 openStatistics(page,district,flows,resume);
});
document.addEventListener('plaza:statistics-map',()=>{
 if(!statisticsDialog.open)return;
 statisticsMapScroll=$('statisticsScroll').scrollTop;
 statisticsDialog.dataset.resumeDistrict=String(statisticsDistrict);
 statisticsDialog.close();
 const back=$('districtStatisticsOpen');
 if(!back)return;
 const options=back.closest('details');
 if(options)options.open=true;
 back.focus({preventScroll:true});
 back.dataset.resume='true';
 back.setAttribute('aria-label','Kembali ke Statistik');
 back.querySelector('span')!.textContent='Kembali ke Statistik';
});
document.addEventListener('plaza:show-flows',()=>openStatistics('district',onlineView()?.me?.district,true,true));
let rendererStarted=false;
function startWorld(){if(rendererStarted)return;new Phaser.Game({type:Phaser.AUTO,parent:'world',backgroundColor:'#c7e2e5',pixelArt:true,roundPixels:true,scale:{mode:Phaser.Scale.RESIZE,width:800,height:600},scene:[Tower],input:{touch:{capture:true}}});rendererStarted=true;}

const viewToolsToggle=$('viewToolsToggle'),viewTools=$('layerTools');
$('buildOpen').onclick=()=>{
 if(visitor)return;
 if(viewScale()!=='tower')changeScale('tower');
 $('collapse').click();
 if(!$('tools').hidden){setInspection('none');setMode('view');showBuildPage('room');}
};
document.addEventListener('keydown',event=>{
 if(onlinePermitPending()||event.ctrlKey||event.altKey||event.metaKey||document.querySelector('dialog[open]'))return;
 if(event.key==='Escape'){
  if(!viewTools.hidden){closeViewTools(true);}
  else if(!$('catalogWrap').hidden&&buildCategory)showBuildCategory();
  else if(!$('catalogWrap').hidden){showBuildCatalog(false);$('toggleCatalog').focus();}
  else if(!$('tools').hidden){setPanel(false);setMode('view');$('buildOpen').focus();}
  return;
 }
 if((event.target as HTMLElement|null)?.closest('input,select,textarea,button,[contenteditable]'))return;
 if(event.key.toLowerCase()==='b'){if($('tools').hidden)$('buildOpen').click();else openFacilityCatalog();}
 else if(event.key.toLowerCase()==='v'){setPanel(false);setMode('view');}
});
for(const id of ['projectOpen','buildProjects'])$(id).onclick=()=>{refreshJobs();$<HTMLDialogElement>('projectDialog').showModal();};
$('projectClose').onclick=()=>$<HTMLDialogElement>('projectDialog').close();
$('dayStat').onclick=()=>{$<HTMLDialogElement>('timeDialog').showModal();updateEconomyHud();};
$('playerNotices').onclick=()=>openLinkedPanel($<HTMLDialogElement>('playerMenu'),$<HTMLDialogElement>('noticeDialog'),()=>$('noticeOpen').click(),'Menu pemain');
$('playerTime').onclick=()=>{
 $<HTMLDialogElement>('playerMenu').close();
 $('dayStat').click();
};
$('timeClose').onclick=()=>$<HTMLDialogElement>('timeDialog').close();
$('timePolicyOpen').onclick=()=>{
 $('timeClose').click();focusBuildingHours();openManagement('housingPolicy');
};

function closeViewTools(restoreFocus=false){
 viewTools.hidden=true;
 viewToolsToggle.setAttribute('aria-expanded','false');
 if(restoreFocus)viewToolsToggle.focus({preventScroll:true});
}
viewToolsToggle.onclick=()=>{
 if(!viewTools.hidden){closeViewTools();return;}
 viewTools.hidden=false;
 viewToolsToggle.setAttribute('aria-expanded','true');
};
$('viewToolsClose').onclick=()=>closeViewTools(true);
document.addEventListener('pointerdown',event=>{
 if(!viewTools.hidden&&event.target instanceof Node&&!viewTools.contains(event.target)&&!viewToolsToggle.contains(event.target))closeViewTools();
});
for(const nav of document.querySelectorAll<HTMLButtonElement>('.world-nav button[data-scale]'))nav.addEventListener('click',()=>closeViewTools());
const hud=document.querySelector<HTMLElement>('.hud')!;
new ResizeObserver(()=>document.documentElement.style.setProperty('--hud-height',Math.ceil(hud.getBoundingClientRect().height)+'px')).observe(hud);
window.setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});

let serverFingerprint='',serverScope='';
function applyOnline(v:Projection){
 serverClock={server:v.now,received:performance.now()};
 const p=v.me,permitPending=onlinePermitPending();
 if(p?.management.facade)p.management.facade=readFacadePackage(p.management.facade);
 if(permitPending){leaveVisitor();changeScale('tower');}
 if(visitor){const next=findVisitableTower(v,visitor);if(p?.status!=='active'){leaveVisitor();openDistrict(0);}else if(!next){returnToDistrict(visitor);}else if(refreshVisitor(next)){world?.draw();}}if(!p||p.status!=='active'){
 if(v.relocation&&serverScope!=='relocation'){
  serverScope='relocation';serverFingerprint='';
  setMode('view');setPanel(false);
  game=newGame();game.local=v.relocation.local;b=game.building;
  management=newManagement();economy=newEconomy(v.now);economy.global=v.relocation.global;
  blocked=true;inspected=undefined;
  world?.home();world?.draw();stats();
 }
 return;
 }setCurrencyDistrict(p.district);refreshNoticeScope('online:'+p.id);const first=!serverFingerprint||serverScope!==p.id;serverScope=p.id;if(first){$('dailyRecapShortcut').hidden=true;setDailyNotice(false);$('salePulse').hidden=true;}const fingerprint=JSON.stringify([permitPending,p.district,p.buildingPermit,p.game,p.management,p.economy,p.community?.request,v.neighborhood?.jobs,p.achievements,p.research,p.researchJob,p.blueprints,p.packUnlocks,v.packs,v.rate,v.economicPolicy,v.people,v.jobMarket,v.brandLicenses]);if(!first&&serverFingerprint===fingerprint){if((economyPage==='exchange'||economyPage==='competition')&&economyDialog.open)renderEconomy();shopHub.refresh();refreshWorld();renderStatistics();return;}serverFingerprint=fingerprint;$('noticeJobs').hidden=!v.jobMarket||p.status!=='active'||permitPending;const old=inspected,previousDay=first?p.economy.day:economy.day,previousAt=first?undefined:economy.liveDay?.at,previousCredit=first?0:economy.liveDay?.credited??0;game=p.game;b=game.building;management=p.management;economy=p.economy;economy.rate=v.rate;const enteringPermitView=permitPending&&!blocked;blocked=permitPending;saveWarning='';inspected=old?(exactRoom(b,old.x,old.f,old.type)??(old.type===BUS_TERMINAL?exactRoom(b,old.x,old.f,LARGE_TERMINAL):undefined)):undefined;document.querySelector('.devtag')!.textContent='ONLINE · '+p.identity.name;$('reset').hidden=true;if(first){world?.focusTower();setMode('view');}
 if(enteringPermitView){
  setMode('view');setPanel(false);setInspection('none');closeViewTools();
  focusRoom=undefined;focusStructure=undefined;choices=[];
 }
 if(catalogResearchSignature!==catalogSignature(v))renderCatalog();renderContext();refreshManagement();world?.draw();stats();dailyFeedback(previousDay,previousAt,previousCredit);updateDailyShortcut();refreshWorld();if($<HTMLDialogElement>('achievementDialog').open)showAchievements();}
initOnline(applyOnline,message,enterVisitor,openDistrictFlows);
function localTower():PublicTower{const p=onlineView()?.me;return {buildingPermit:p?.buildingPermit,reputation:onlineView()?.competition?.towers.find(t=>t.id===p?.id)?.reputation,facadeFinish:management.facade?.finish,facadeLayout:management.facade?.layout,id:p?.id??'local',slot:p?.slot??0,identity:p?.identity??{name:'Gedung uji',emblem:'◆',color:'#849b75'},land:b.land,cells:b.cells,rooms:b.rooms.map(r=>{const d=economy.report?.rooms[roomKey(r)],t=roomType(r.type)!;return {...r,customerQueue:liveQueue(economy,roomKey(r)),stockout:ownStockout(r),stockLive:!!economy.liveDay,stock:liveStore(economy,roomKey(r))?{remaining:liveStore(economy,roomKey(r))!.remaining,direct:liveStore(economy,roomKey(r))!.direct,reserve:liveStore(economy,roomKey(r))!.availableReserve??0}:undefined,active:!!snapshot.rooms.get(roomKey(r))?.active&&!economy.bankrupt,level:setting(management,r).level,price:['business','housing'].includes(t.kind)?price(economy,management,r):null,capacity:d?.capacity??0,activity:d?.sold??0,occupants:d?.occupants??0,productivity:d?.productivity??0};}),population:economy.bankrupt?0:economy.report?.population??0,height:Math.max(0,...b.cells.map(c=>c.f+1))};}
initWorldview(onlineView,localTower,()=>world?.resumeView(),enterVisitor,()=>{
 unitDiagnosis.close();
 visitorInspection.close();
 if(!$('tools').hidden){setPanel(false);setMode('view');}
 leaveVisitor();
},leaveVisitor);

function showAchievements(){const p=onlineView()?.me;if(onlineMode()&&p?.status!=='active'){renderAchievements([],()=>{},'Gedung online belum aktif.');return;}const owner=p??{game,management,economy};const state=p?decodeAchievements(p.achievements):observeAchievements(owner,achievements);const entries=ACHIEVEMENTS.map(a=>({...a,progress:Math.min(a.target,a.value(owner)),earned:!!state[a.id]?.earned,claimed:!!state[a.id]?.claimed,available:!!state[a.id]?.earned&&!state[a.id]?.claimed&&!economy.bankrupt&&!blocked}));renderAchievements(entries,async id=>{if(onlineMode()){await remote({action:'claimAchievement',id});showAchievements();return;}const r=claimAchievement(owner,achievements,id);if(r.ok){changed('Hadiah pencapaian diklaim.');}else message(r.reason,true);showAchievements();},onlineMode()&&!p?.achievements?'Backend belum mengirim pencapaian; deploy ulang fungsi Paket 06 jika klaim gagal.':onlineMode()?'Pencapaian tersimpan di server.':'Hadiah uji lokal tidak berlaku di dunia online.');}
initPolish(showAchievements,()=>world?.home(),()=>onlineMode());

initExperience();

initInterface({
 view:onlineView,brandStory:event=>{
  const partnership=onlineView()?.me?.management.brandLicenses?.[event.room]?.partnership;
  const canBuild=event.stage==='warning'&&partnership&&Date.now()<partnership.buildBy
   &&!partnership.openedAt&&!brandedOutlets().includes(event.room);
  showBrandStory(event,canBuild?{label:'Bangun gerai',run:()=>{
   closeLinkedPanels($<HTMLDialogElement>('noticeDialog'));
   if(visitor)leaveVisitor();
   if(viewScale()!=='tower')changeScale('tower');
   setPanel(true);selectBuildRoom(event.room);
  }}:{label:'Lihat kontrak',run:()=>{closeLinkedPanels($<HTMLDialogElement>('noticeDialog'));openLicensePage(event.room);}});
 },markRead:ids=>remote({action:'readNotices',ids}),
 warnings:()=>{
  const list:{message:string;icon?:GameIcon;open?:()=>void}[]=[];
  if(economy.bankrupt)list.push({message:'Gedung bangkrut. Operasi dihentikan.'});
  else if(economy.negativeSince!==null)list.push({message:'Saldo negatif. Pulihkan saldo sebelum batas 24 jam.',open:()=>openEconomy('wallet')});
  for(const key of ['power','water'] as const)if(snapshot.requested[key]>snapshot.capacity[key]){
   list.push({message:utilityLabels[key]+' kurang · '+fmt(snapshot.capacity[key])+' / '+fmt(snapshot.requested[key]),icon:key,open:()=>openManagement(key)});
  }
  const patrol=unitIssueContext().patrol;
  if(patrol)for(const alert of [...patrol.values()].flat())list.push({message:alert.detail,icon:alert.kind,open:()=>openPatrolAlert(alert)});
  if(game.jobs.length)list.push({message:game.jobs.length+' proyek konstruksi sedang berjalan.',icon:'build',open:()=>$('projectOpen').click()});
  list.push(...staffReminders().map(staffAction));
  return list;
 },
 identity:()=>{const p=onlineView()?.me;return {name:p?.identity.name??'Gedung uji lokal',subtitle:p?'Dunia online · Lahan '+(p.slot+1):'Mode uji lokal',emblem:p?.identity.emblem??'◆',color:p?.identity.color??'#9aaa77'};}
});

initHome(startWorld,()=>{
 world?.refreshUnitArtwork();
 renderCatalog();
 renderContext();
 refreshJobs();
 shopHub.refresh();
 inventory.refresh();
});

for(const control of document.querySelectorAll<HTMLElement>('[data-game-icon]')){
 const icon=control.dataset.gameIcon as GameIcon;
 if(!control.querySelector(':scope > .game-icon'))setGameIcon(control,icon);
}
