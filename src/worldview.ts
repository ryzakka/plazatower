import {districtCurrency,GLOBAL_CURRENCY} from './currency';
import {formatIndicativeCurrency,indicativeExchange,publishedDistrictRate} from './exchange-rates';
import {currencyIcon,setMoneyText} from './currency-ui';
import {landmarkImage} from './district-projects-ui';
import {describeDesign,projectDesign} from './district-projects';
import {gameIcon,iconControl,type GameIcon} from './building-ui';
import {transitWingRoom} from './facilities';
import {focusDistrictFlows,mountDistrictTraffic} from './district-traffic';
import {districtPlatform,mountDistrictTransit} from './district-transit';
import {openSeason,seasonButton} from './competitive-season-ui';
import {districtWon} from './competition';
import {memberShares,rankedDistricts} from './rivalry-ui-model';
import './rivalry-globe.css';
import {presenceBadge} from './player-presence-ui';
import {avatar,showPublicProfile} from './player-identity-ui';
import {setOnlineBrowseDistrict,remote,openDistrictProject} from './online';
import {reputationBadge,districtNameplate,buildingSignKind,buildingSignLabel,buildingTypeBadge,loveBoard} from './building-sign';
import {DISTRICT_POINTS,HOME_CAMERA,PLOT_ZOOM,plotPoint,type GlobePoint} from './globe-geometry';
import {mountGlobe,type GlobeMotion} from './globe-surface';
import {DISTRICT_SHEET_MEDIA,mountDistrictSheet,type DistrictSheetState} from './globe-district-sheet';
import {immersionPath,regionKey} from './immersion';
import {districtImage} from './immersion-ui';
import {streetFacilityInset,streetWingOffset,STREET_WING_OFFSET,paintBuildingShell,SHELL_PADDING,SHELL_UNIT,roofBanner} from './building-shell';
import {ARUNIKA_ROOF_CLEARANCE,ARUNIKA_SIDE_DEPTH,loadArunikaFacade,loadArunikaInteriors,loadArunikaMaterials,paintDistrictFacade,type FacadeRoom} from './district-facade';
import {facadeLayers} from './facade-view';
import {DISTRICTS,PROJECTS,districtCapacity,type Projection} from './world';
import {SAVANA_DISTRICT,savanaBuildingSlot} from './savana-buildings';
import {WORLD_REGIONS,cosmeticStage,drawStreetProp,drawLandmark,drawSkyline} from './world-art';
import {METRICS,type Metric,type RankRow,type PublicTower} from './competition';
import {roomType,STRUCTURE_ASSET} from './catalog';
import {transportAsset} from './transport-style';
import {transportRole} from './transport-role';
import type {Building,Room} from './building';
import {floorName} from './building';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const make=(tag:string,text?:string,cls?:string)=>{const e=document.createElement(tag);if(text!==undefined)setMoneyText(e,text);if(cls)e.className=cls;return e;};
const button=(text:string,fn:()=>void)=>{const e=document.createElement('button');e.type='button';e.textContent=text;e.onclick=fn;return e;};
function worldControl<T extends HTMLElement>(element:T,key:string){
 element.dataset.worldControl=key;
 return element;
}
const asset=(p:string)=>`${import.meta.env.BASE_URL}assets/${p}`;
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const labels:Record<Metric,string>={height:'Ketinggian',population:'Populasi',economy:'Transaksi harian',development:'Pengembangan',prestige:'Proyek selesai',tax:'Pajak (ekuiv. G)',research:'Penelitian',contribution:'Kontribusi (ekuiv. G)'};
export type Scale='tower'|'district'|'globe';
let districtFocusPending=true, districtScope='',districtScroll={x:0,y:0,page:0};
let stopDistrictTransit:(()=>void)|undefined;
let districtOptionsOpen=false,districtPanAt=-Infinity;
const DISTRICT_NORMAL_ZOOM=30;
let current:Scale='tower',getView:()=>Projection|null=()=>null,getLocal:()=>PublicTower=()=>({id:'local',slot:0,identity:{name:'Gedung uji',emblem:'◆',color:'#849b75'},land:6,cells:[],rooms:[],population:0,height:0}),onTower=()=>{},lastSignature='',selectedDistrict=0,globeSelected=0,districtZoom=DISTRICT_NORMAL_ZOOM,rankScope='district',rankPeriod='overall',rankMetric='overall';
export const viewScale=()=>current;
let onVisit:(t:PublicTower)=>void=()=>{},onLeaveTower=()=>{},onOwnTower=()=>{};
let districtTarget:string|undefined;
let districtRetryFailed=false;
let globeSection:'summary'|'players'|'rivals'='summary';
const globeMotion:GlobeMotion={camera:{...HOME_CAMERA}};
const globeCamera=globeMotion.camera;
let globeFocus:number|undefined,globePlayer:string|undefined,failedGlobeDistrict:number|undefined;
let globeSurface:ReturnType<typeof mountGlobe>|undefined;
let globeSheetControls:ReturnType<typeof mountDistrictSheet>|undefined;
const globeSheet={state:'closed' as DistrictSheetState};
function stopGlobe(){
 globeSurface?.stop();globeSurface=undefined;
 globeSheetControls?.stop();globeSheetControls=undefined;
}
const globeInteracting=()=>globeSurface?.interacting()||globeSheetControls?.interacting();
function globeTowers(view:Projection|null,district:number):ProfileTower[]|undefined{
 if(view?.me?.district===district)return view.competition?.towers;
 if(view?.visitDistrict?.id===district)return view.visitDistrict.towers;
}
const ownDistrict=()=>getView()?.me?.district??0;
export const districtName=(id:number)=>DISTRICTS[id]?.name??'Distrik';
export function districtEnvironment(){
 const view=getView();
 const {me,visitDistrict}=view??{};
 const clock=me?.district===selectedDistrict?me.economy:
  visitDistrict?.id===selectedDistrict?visitDistrict.towers.find(tower=>tower.publicHours)?.publicHours:undefined;
 return {district:selectedDistrict,clock};
}

function updateScaleControls(){
 for(const control of document.querySelectorAll<HTMLButtonElement>('.world-nav button[data-scale]')){
  const selected=control.dataset.scale===current&&(current!=='district'||ownDistrict()===selectedDistrict);
  control.setAttribute('aria-pressed',String(selected));
 }
}
function syncDistrictScope(){
 const id=ownDistrict(),scope=getLocal().id+':'+id;
 if(scope===districtScope)return;
 districtScope=scope;
 selectedDistrict=globeSelected=id;
 districtFocusPending=true;
 districtOptionsOpen=false;
 districtTarget=undefined;
 districtRetryFailed=false;
 districtScroll={x:0,y:0,page:0};
 globeSection='summary';globeSheet.state='closed';
 globeFocus=globePlayer=failedGlobeDistrict=undefined;
 globeMotion.transition=undefined;
 Object.assign(globeCamera,HOME_CAMERA);
 setOnlineBrowseDistrict(undefined);
}
export function changeScale(next:Scale){
 const prev=current;
 if(prev===next)return;
 if(prev==='tower')onLeaveTower();
 if(prev==='globe'){stopGlobe();globeMotion.transition=undefined;globeSheet.state='closed';}
 const overlay=$('worldOverlay'),strip=overlay.querySelector('.district-strip');
 if(prev==='district'){
  stopDistrictTransit?.();stopDistrictTransit=undefined;
  if(strip)districtScroll={x:strip.scrollLeft,y:strip.scrollTop,page:overlay.scrollTop};
  if(next==='globe'){
   if(globeFocus!==selectedDistrict)globePlayer=undefined;
   globeSelected=globeFocus=selectedDistrict;
   globeSheet.state='closed';
   Object.assign(globeCamera,{...DISTRICT_POINTS[selectedDistrict],zoom:matchMedia(DISTRICT_SHEET_MEDIA).matches?1:2.8});
  }
 }
 current=next;
 overlay.hidden=next==='tower';
 $('app').classList.toggle('world-expanded',next!=='tower');
 $('app').dataset.scale=next;
 updateScaleControls();
 if(next==='tower'){
  onTower();
  animateView('world','in');
  return;
 }
 overlay.scrollTop=0;
 refreshWorld(true);
 animateView('worldContent',next==='globe'||prev==='tower'?'out':'in');
}
function focusWorldControl(key:string){
 const target=$('worldContent').querySelector<HTMLElement>(`[data-world-control="${CSS.escape(key)}"]`);
 target?.focus({preventScroll:true});
 return target;
}
function focusDistrictTarget(){
 if(!districtTarget)return;
 const root=$('worldContent'),strip=root.querySelector<HTMLElement>('.district-strip');
 if(!strip)return;
 const target=root.querySelector<HTMLElement>(`[data-world-building="${CSS.escape(districtTarget)}"]`);
 target?.focus({preventScroll:true});
 if(target){
  centerDistrict(strip,target.closest('.district-plot')??target);
 }else{
  $('districtVisitStatus').textContent='Gedung pemain ini tidak tersedia untuk dikunjungi.';
  focusWorldControl('district-heading');
 }
 districtTarget=undefined;
}
export function openDistrict(district:number,building?:string){
 const view=getView();
 if(!DISTRICTS[district]||(district!==ownDistrict()&&view?.me?.status!=='active'))return;
 syncDistrictScope();
 selectedDistrict=district;
 districtFocusPending=true;
 districtOptionsOpen=false;
 districtRetryFailed=false;
 districtScroll={x:0,y:0,page:0};
 districtTarget=building;
 if(current==='district'){
  $('worldOverlay').scrollTop=0;
  refreshWorld(true);
 }else changeScale('district');
 if(!building||districtTarget)focusWorldControl('district-heading');
 setOnlineBrowseDistrict(district!==ownDistrict()?district:undefined);
}
export function returnToDistrict(tower:PublicTower){
 const district=tower.district??ownDistrict();
 if(district!==selectedDistrict){
  openDistrict(district,tower.identity.name);
  return;
 }
 changeScale('district');
 $('worldOverlay').scrollTop=districtScroll.page;
 if(!focusWorldControl('tower-'+tower.id))focusWorldControl('district-heading');
}
function returnToWorld(){
 changeScale('globe');
 focusWorldControl('globe-district-'+globeSelected)?.scrollIntoView({block:'nearest',inline:'nearest'});
}
export function openDistrictFlows(){
 const id=getView()?.me?.district??0;
 document.dispatchEvent(new CustomEvent('plaza:statistics',{detail:{page:'district',district:id,flows:true}}));
}
export function prepareDistrictFlows(id:number){
 const me=getView()?.me;
 if(me?.status!=='active'||me.district!==id)return;
 focusDistrictFlows(me.id+':'+id,me.id);
 if(current!=='district'||selectedDistrict!==id)openDistrict(id);
 else if($('districtTrafficPanel')?.dataset.mode==='normal'||!$('districtTrafficPanel'))refreshWorld(true);
}

export const setMallLike=(tower:PublicTower,liked:boolean)=>remote({action:'setTowerLike',to:tower.id,liked});
export function findVisitableTower(v:Projection,tower:PublicTower){
 return [...(v.competition?.towers??[]),...(v.visitDistrict?.towers??[])].find(t=>t.id===tower.id);
}
function animateView(id:string,direction:'in'|'out'){if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const el=$(id);el.getAnimations().forEach(a=>a.cancel());const origin=id==='worldContent'&&current==='district'?'50% 75%':'50% 50%';el.animate([{opacity:.15,transform:`scale(${direction==='out'?1.10:.92})`,transformOrigin:origin},{opacity:1,transform:'scale(1)',transformOrigin:origin}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'});}
export function openDistrictStation(){
 openDistrict(getView()?.me?.district??0);
 const strip=document.querySelector<HTMLElement>('.district-strip');
 const station=strip?.querySelector('.district-rail-platform');
 if(strip&&station){
  districtFocusPending=false;
  centerDistrict(strip,station);
 }
}
const imageCache=new Map<string,Promise<HTMLImageElement|null>>();
function imageFor(path:string){let promise=imageCache.get(path);if(!promise){promise=new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=asset(path);});imageCache.set(path,promise);}return promise;}
type ProfileTower=PublicTower & {seasonChampion?:boolean;playerProfile?:import('./player-identity').PlayerIdentity};
function districtTowerInset(t:ProfileTower,block:number){
 const scale=block/SHELL_UNIT;
 return Math.ceil(SHELL_PADDING.left*scale)+Math.max(0,...t.rooms.filter(transitWingRoom).map(r=>-r.x*block+STREET_WING_OFFSET*scale));
}
function visualTower(t:ProfileTower,streetFacade:boolean,signBand:number){
 const block=districtZoom,scale=block/SHELL_UNIT;
 const padL=districtTowerInset(t,block);
 const padR=Math.ceil(streetFacade?block*ARUNIKA_SIDE_DEPTH+1:SHELL_PADDING.right*scale);
 const padB=Math.ceil(SHELL_PADDING.bottom*scale);
 const padT=streetFacade?Math.ceil(block*ARUNIKA_ROOF_CLEARANCE):Math.ceil(SHELL_PADDING.top*scale);
 const ground=padT+Math.max(1,t.height)*block+signBand;
 const grid=document.createElement('canvas');
 grid.className='district-building';
 grid.width=t.land*block+padL+padR;
 grid.height=ground+padB;
 grid.style.width=`${grid.width}px`;
 grid.style.height=`${grid.height}px`;
 grid.dataset.shellOffset=String(padL);
 grid.dataset.ground=String(ground);
 grid.setAttribute('aria-label',`Tampak gedung ${t.identity.name}`);
 const ctx=grid.getContext('2d');
 if(!ctx)return grid;
 ctx.imageSmoothingEnabled=false;
 const cells=t.cells.filter(c=>c.f>=0);
 paintBuildingShell(ctx,cells,block,padL,ground);

 let art:HTMLElement=grid,lights:CanvasRenderingContext2D|null=null;
 if(streetFacade){
  const facade=make('div',undefined,'district-facade');
  const glow=document.createElement('canvas');
  glow.className='district-facade-lights';
  glow.setAttribute('aria-hidden','true');
  glow.width=Math.ceil(grid.width/2);
  glow.height=Math.ceil(grid.height/2);
  lights=glow.getContext('2d');
  if(lights){
   lights.imageSmoothingEnabled=false;
   lights.scale(glow.width/grid.width,glow.height/grid.height);
  }
  facade.append(grid,glow);
  art=facade;
 }
 const tiles:{x:number;f:number;w:number;h:number;path:string;dim?:boolean;room?:FacadeRoom}[]=
  cells.map(c=>({...c,w:1,h:1,path:STRUCTURE_ASSET}));
 const rooms=t.rooms.filter(r=>r.f>=0)
  .sort((a,b)=>Number(roomType(a.type)?.height===2)-Number(roomType(b.type)?.height===2)||a.f-b.f);
 for(const room of rooms){
  const type=roomType(room.type);
  if(!type)continue;
  const inset=streetFacilityInset(room);
  tiles.push({room,x:room.x+(inset.x-streetWingOffset(room))/SHELL_UNIT,f:room.f,w:type.width-2*inset.x/SHELL_UNIT,
   h:(type.height??1)-inset.y/SHELL_UNIT,path:transportAsset(type,transportRole(room)),dim:!room.active});
 }
 const custom=facadeLayers(t.facade??[]).map(({placement,module})=>
  ({...placement,w:module.width,h:module.height,path:module.asset}));
 const atlas=streetFacade?loadArunikaFacade(asset):Promise.resolve(null);
 const illustrations=streetFacade?loadArunikaInteriors(asset):Promise.resolve(null);
 const materials=streetFacade?loadArunikaMaterials(asset):Promise.resolve(null);
 const flag=roofBanner(cells);
 const flagIcon=flag?imageFor(immersionPath('icon',selectedDistrict)):Promise.resolve(null);
 const stamp=(target:CanvasRenderingContext2D,tile:typeof tiles[number],image:HTMLImageElement,band=0)=>{
  const x=padL+tile.x*block,y=ground-(tile.f+tile.h)*block,w=tile.w*block,h=tile.h*block;
  if(band&&tile.f===0&&tile.h>1){
   const cut=(tile.h-1)/tile.h*image.naturalHeight;
   target.drawImage(image,0,0,image.naturalWidth,cut,x,y-band,w,h-block);
   target.drawImage(image,0,cut,image.naturalWidth,image.naturalHeight-cut,x,y+h-block,w,block);
  }else target.drawImage(image,x,y-(tile.f>0?band:0),w,h);
 };
 void Promise.all([Promise.all(tiles.map(tile=>imageFor(tile.path))),Promise.all(custom.map(tile=>imageFor(tile.path))),atlas,flagIcon,illustrations,materials])
  .then(([images,customImages,facade,icon,interiorArt,wallArt])=>{
   if(!grid.isConnected)return;
   if(facade)ctx.clearRect(0,0,grid.width,grid.height);
   const interiors:FacadeRoom[]=[];
   tiles.forEach((tile,i)=>{
    const image=images[i];
    if(facade&&(!tile.room||!transitWingRoom(tile.room))){
     if(tile.room)interiors.push({...tile.room,interior:image});
     return;
    }
    if(!image)return;
    ctx.filter=tile.dim?'brightness(55%)':'none';
    stamp(ctx,tile,image);
   });
   ctx.filter='none';
   if(facade)paintDistrictFacade(ctx,lights,facade,cells,interiors,block,padL,ground,t.facadeFinish,
    {illustrations:interiorArt??undefined,materials:wallArt??undefined,signBand});
   custom.forEach((tile,i)=>{
    const image=customImages[i];
    if(!image)return;
    stamp(ctx,tile,image,facade?signBand:0);
    if(lights){
     lights.globalCompositeOperation='destination-out';
     stamp(lights,tile,image,facade?signBand:0);
    }
   });
   if(lights)lights.globalCompositeOperation='source-over';
   if(!facade&&icon&&flag){
    const size=20*scale;
    ctx.drawImage(icon,padL+(flag.x+16)*scale-size/2,ground+(flag.y+10)*scale-size/2,size,size);
   }
  });
 return art;
}

function districtPlaque(t:ProfileTower,entry:Room|undefined,block:number){
 if(!entry)return;
 const built=new Set(t.cells.filter(c=>c.f===0).map(c=>c.x));
 let left=entry.x,right=entry.x;
 while(built.has(left-1))left--;
 while(built.has(right))right++;
 const available=(right-left)*block;
 if(available<112)return;
 const band=Math.max(27,Math.round(block*.58));
 return {band,width:Math.min(294,available-block*.24),x:districtTowerInset(t,block)+(left+right)*block/2,
  y:Math.ceil(SHELL_PADDING.bottom*block/SHELL_UNIT)+block+band/2};
}

function inspect(t:ProfileTower){onVisit(t);}
function silhouette(height:number,land:number){const el=make('div',undefined,'inactive-building');el.style.width=`${Math.max(60,land*districtZoom)}px`;el.style.height=`${Math.max(24,height*districtZoom)}px`;return el;}
function emblemImage(path:string){const img=document.createElement('img');img.src=asset(path);img.alt='';img.className='world-emblem';return img;}
const ICON_ROOT='paket_ui_apartemen_jilid4/ikon/';
function artCanvas(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void,cls:string){const c=document.createElement('canvas');c.width=w;c.height=h;c.className=cls;c.setAttribute('aria-hidden','true');const ctx=c.getContext('2d');if(ctx){ctx.imageSmoothingEnabled=false;draw(ctx);}return c;}
function iconButton(text:string,icon:string,fn:()=>void){const b=button(text,fn);const img=emblemImage(ICON_ROOT+icon+'.png');img.className='world-tool-icon';b.prepend(img);return b;}
function pageButton(label:string,icon:GameIcon,run:()=>void){
 const control=button('',run);
 control.className='game-page-button';
 control.append(gameIcon(icon),make('span',label));
 return control;
}
function districtDrag(strip:HTMLElement){
 let pointer:{id:number;x:number;y:number;left:number;top:number;dragging:boolean}|undefined;
 let suppressClick=false;
 strip.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='mouse'||event.button!==0||!event.isPrimary||(event.target as Element).closest('button, a, select, summary'))return;
  suppressClick=false;
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,left:strip.scrollLeft,top:strip.scrollTop,dragging:false};
 });
 strip.addEventListener('pointermove',event=>{
  if(!pointer||pointer.id!==event.pointerId)return;
  const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
  if(!pointer.dragging&&Math.hypot(dx,dy)<5)return;
  if(!pointer.dragging){
   strip.setPointerCapture(event.pointerId);
   pointer.dragging=true;
   strip.classList.add('is-panning');
   suppressClick=true;
  }
  strip.scrollLeft=pointer.left-dx;
  strip.scrollTop=pointer.top-dy;
  districtPanAt=performance.now();
 });
 const release=(event:PointerEvent)=>{
  if(pointer?.id!==event.pointerId)return;
  if(event.type==='pointerleave'&&pointer.dragging)return;
  pointer=undefined;
  strip.classList.remove('is-panning');
  if(suppressClick)setTimeout(()=>{suppressClick=false;},0);
 };
 for(const name of ['pointerup','pointercancel','pointerleave','lostpointercapture'] as const)strip.addEventListener(name,release);
 strip.addEventListener('click',event=>{
  if(!suppressClick)return;
  event.preventDefault();
  event.stopPropagation();
 },true);
}
function zoomDistrict(delta:number,strip:HTMLElement){
 const old=districtZoom,next=Math.max(16,Math.min(60,old+delta));
 if(next===old)return;
 const oldPlaza=strip.querySelector<HTMLElement>('.district-plaza')!;
 districtOptionsOpen=!!$('worldContent').querySelector('.district-options[open]');
 const offset=strip.scrollLeft+strip.clientWidth/2-oldPlaza.offsetLeft-oldPlaza.offsetWidth/2;
 districtZoom=next;
 refreshWorld(true);
 const fresh=$('worldContent').querySelector<HTMLElement>('.district-strip')!;
 const plaza=fresh.querySelector<HTMLElement>('.district-plaza')!;
 fresh.scrollLeft=plaza.offsetLeft+plaza.offsetWidth/2+offset*next/old-fresh.clientWidth/2;
}
function centerDistrict(strip:HTMLElement,target:Element){
 const bounds=target.getBoundingClientRect(),viewport=strip.getBoundingClientRect();
 strip.scrollLeft+=bounds.left+bounds.width/2-viewport.left-strip.clientWidth/2;
 strip.scrollTop=strip.scrollHeight;
}
function centerDistrictSquare(strip:HTMLElement){
 const plaza=strip.querySelector<HTMLElement>('.district-plaza');
 if(!plaza)return;
 const tower=plaza.querySelector('.district-clock-tower');
 centerDistrict(strip,tower&&plaza.offsetWidth>strip.clientWidth?tower:plaza);
 if(tower){
  const top=tower.getBoundingClientRect().top-strip.getBoundingClientRect().top;
  if(top<8)strip.scrollTop+=top-8;
 }
}
function district(root:HTMLElement,v:Projection|null){
 const online=!!v?.me,competition=v?.competition,local=getLocal(),region=DISTRICTS[selectedDistrict],s=competition?.skyline.find(x=>x.district===selectedDistrict);
 const capacity=districtCapacity(selectedDistrict);
 const home=!online||selectedDistrict===v?.me?.district;
 const visit=!home&&v?.visitDistrict?.id===selectedDistrict?v.visitDistrict:undefined;
 const districtView=home?competition:visit;
 const towers:ProfileTower[]=districtView?.towers??(online?[]:[local]);const pop=towers.reduce((n,t)=>n+t.population,0),totalHeight=towers.reduce((n,t)=>n+t.height,0),stage=cosmeticStage(towers.length,totalHeight,s?.completed.length??0);
 const toolbar=make('header',undefined,'district-toolbar map-caption');
 const title=make('div',undefined,'district-identity game-page-identity');
 const identity=make('div');
 const name=worldControl(make('h2',online?`Distrik ${region.name}`:'Distrik uji lokal'),'district-heading');
 name.tabIndex=-1;
 identity.append(name);
 if(home||visit){
  const meta=make('small',undefined,'district-identity-stats');
  const buildings=make('span',`${towers.length}/${capacity} gedung`);
  buildings.prepend(gameIcon('district'));
  const residents=make('span',`${fmt(pop)} jiwa`);
  residents.prepend(gameIcon('operator'));
  meta.append(buildings,residents);
  identity.append(meta);
 }
 const marker=districtImage('icon',selectedDistrict);
 marker.classList.add('world-emblem');
 title.append(marker,identity);
 if(districtWon(competition?.lastAward,selectedDistrict)){
  const trophy=emblemImage(ICON_ROOT+'piala.png');
  trophy.title='Pemenang musim lalu';
  trophy.alt='Juara musim lalu';
  title.append(trophy);
 }
 const actions=make('nav',undefined,'district-toolbar-actions game-page-actions');
 actions.setAttribute('aria-label','Halaman distrik');
 const resume=$('statisticsDialog')?.dataset.resumeDistrict===String(selectedDistrict);
 const statistics=worldControl(pageButton(resume?'Kembali ke Statistik':'Statistik','overview',()=>document.dispatchEvent(new CustomEvent('plaza:statistics',{
  detail:{page:'district',district:selectedDistrict,resume:statistics.dataset.resume==='true'},
 }))),'district-statistics');
 if(resume)statistics.dataset.resume='true';
 statistics.id='districtStatisticsOpen';
 statistics.setAttribute('aria-label',resume?'Kembali ke Statistik':'Statistik distrik');
 actions.append(statistics);
 if(home||visit){
  const market=worldControl(pageButton('Pasar','market',()=>document.dispatchEvent(new CustomEvent('plaza:district-market',{detail:selectedDistrict}))),'district-market');
  market.setAttribute('aria-label','Pasar distrik');
  actions.append(market);
  if(home&&v?.me?.status==='active'){
   const projects=worldControl(pageButton('Proyek','build',()=>openDistrictProject()),'district-projects');
   projects.setAttribute('aria-label','Proyek distrik');
   actions.append(projects);
  }
 }
 toolbar.append(title,actions);
 root.append(toolbar);
 const feedback=make('p',undefined,'district-visit-status');
 feedback.id='districtVisitStatus';
 feedback.setAttribute('role','status');
 root.append(feedback);
 if(!home&&!visit){
  feedback.textContent=districtRetryFailed?'Peta distrik belum dapat dimuat.':'Memuat peta distrik…';
  const reload=worldControl(button('Muat ulang peta',async()=>{
   reload.disabled=true;feedback.textContent='Memuat peta distrik…';
   const requested=selectedDistrict;
   await remote({action:'snapshot'},true);
   if(current!=='district'||requested!==selectedDistrict||!reload.isConnected)return;
   districtRetryFailed=true;
   feedback.textContent='Peta distrik belum dapat dimuat.';
   reload.disabled=false;
  }),'district-reload');
  reload.classList.add('district-reload');
  root.append(reload);
  return;
 }
 const map=make('div',undefined,'district-map');
 const strip=make('div',undefined,'district-strip district-scene');
 strip.tabIndex=0;
 strip.setAttribute('role','region');
 strip.setAttribute('aria-label','Peta '+region.name+' · Geser untuk menjelajah');
 districtDrag(strip);
 strip.style.setProperty('--district-color',region.color);
 strip.style.setProperty('--grass',WORLD_REGIONS[selectedDistrict].grass);
 const mapTools=make('div',undefined,'district-map-tools');
 const jump=(selector:string)=>{
  const target=strip.querySelector(selector);
  if(target)centerDistrict(strip,target);
 };
 const places=make('nav',undefined,'district-map-places');
 places.setAttribute('aria-label','Lokasi pada peta');
 const options=document.createElement('details');
 options.className='district-options';
 options.open=districtOptionsOpen;
 options.ontoggle=()=>{if(options.isConnected)districtOptionsOpen=options.open;};
 const mapControl=worldControl(make('summary',undefined,'game-page-button'),'district-tools');
 mapControl.append(gameIcon('settings'),make('span','Alat peta'));
 options.append(mapControl);
 const menu=make('div',undefined,'district-options-content map-popover');
 const choosePlace=(move:()=>void)=>{
  move();
  options.open=false;
  mapControl.focus({preventScroll:true});
 };
 places.append(worldControl(pageButton('Alun-alun','district',()=>choosePlace(()=>centerDistrictSquare(strip))),'district-square'));
 if(home&&towers.some(tower=>tower.id===local.id))
  places.append(worldControl(pageButton('Lahan saya','housing',()=>choosePlace(()=>jump(`[data-slot="${local.slot}"]`))),'district-own-plot'));
 menu.append(places);
 const zoom=make('div',undefined,'district-map-navigation');
 const mapButton=(text:string,label:string,action:()=>void,key:string)=>{
  const control=worldControl(button(text,action),key);
  control.setAttribute('aria-label',label);
  return control;
 };
 const scroll=(direction:number)=>strip.scrollBy({
  left:direction*Math.max(140,strip.clientWidth*.7),
  behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',
 });
 zoom.append(
  mapButton('‹','Geser ke kiri',()=>scroll(-1),'district-pan-left'),
  mapButton('›','Geser ke kanan',()=>scroll(1),'district-pan-right'),
  mapButton('−','Perkecil peta',()=>zoomDistrict(-6,strip),'district-zoom-out'),
  make('span',`${Math.round(districtZoom/DISTRICT_NORMAL_ZOOM*100)}%`,'world-zoom'),
  mapButton('+','Perbesar peta',()=>zoomDistrict(6,strip),'district-zoom-in'),
 );
 menu.append(zoom);
 if(towers.length){
  const plots=worldControl(document.createElement('select'),'district-buildings');
  plots.setAttribute('aria-label','Temukan gedung pemain');
  plots.append(new Option('Temukan gedung pemain',''));
  for(const tower of [...towers].sort((a,b)=>a.slot-b.slot)){
   plots.append(new Option(`${tower.slot+1}. ${tower.identity.name} · ${buildingSignLabel(tower)}`,String(tower.slot)));
  }
  plots.onchange=()=>{
   if(!plots.value)return;
   jump(`[data-slot="${plots.value}"]`);
   plots.value='';
   options.open=false;
   mapControl.focus({preventScroll:true});
  };
  menu.append(plots);
 }
 options.append(menu);
 options.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!options.open)return;
  options.open=false;
  mapControl.focus({preventScroll:true});
 });
 strip.addEventListener('pointerdown',()=>{options.open=false;});
 mapTools.append(options);
 map.append(strip,mapTools);
 root.append(map);
 const scene=make('div',undefined,'district-scene-inner');
 scene.dataset.region=regionKey(selectedDistrict);
 const streetFacade=scene.dataset.region==='arunika';
 if(streetFacade)scene.dataset.facade='street';
 scene.style.setProperty('--district-scale',String(districtZoom/36));
 const land=make('div',undefined,'district-land');
 for(let i=0;i<capacity;i++){
  const tower=towers.find(t=>t.slot===i);
  const plot=make('div',undefined,'district-plot');
  plot.dataset.slot=String(i);
  if(tower){
   const own=tower.id===local.id;
   const visit=()=>own?changeScale('tower'):inspect(tower);
   const entry=tower.rooms.find(r=>r.f===0&&roomType(r.type)?.kind==='entry');
   const plaque=streetFacade?districtPlaque(tower,entry,districtZoom):undefined;
   if(entry?.active){
    plot.classList.add('has-entry');
    const x=districtTowerInset(tower,districtZoom)+(entry.x+(roomType(entry.type)?.width??1)/2)*districtZoom;
    plot.style.setProperty('--district-door-x',x+'px');
   }
   plot.style.minWidth=`${Math.max(tower.reputation?254:216,tower.land*districtZoom)}px`;
   const artButton=make('div',undefined,'tower-art-button');
   artButton.setAttribute('aria-hidden','true');
   artButton.onclick=visit;
   artButton.append(visualTower(tower,streetFacade,plaque?.band??0));
   if(tower.seasonChampion){
    const medal=emblemImage(ICON_ROOT+'piala.png');
    medal.className='season-roof-trophy';
    medal.alt='Juara gedung musim lalu';
    artButton.append(medal);
   }
   const signButton=worldControl(button('',visit),'tower-'+tower.id);
   signButton.className='district-building-sign';
   const towerStats=fmt(tower.population)+' jiwa · '+tower.height+' lantai';
   signButton.title=tower.identity.name+' · '+towerStats;
   signButton.dataset.worldBuilding=tower.identity.name;
   signButton.setAttribute('aria-label',own?`Buka ${tower.identity.name}`:`Kunjungi ${tower.identity.name}`);
   const signDetails=`district-nameplate-details-${i}`;
   signButton.setAttribute('aria-describedby',signDetails);
   signButton.append(districtNameplate(tower,signDetails,buildingSignLabel(tower)+' · Lahan '+(i+1)+' · '+towerStats));
   const signs=make('div',undefined,'district-plot-signs');
   if(plaque){
    const building=make('div',undefined,'district-street-building');
    const mount=make('div',undefined,'district-plot-signs district-plaque');
    mount.style.setProperty('--district-plaque-x',plaque.x+'px');
    mount.style.setProperty('--district-plaque-y',plaque.y+'px');
    mount.style.setProperty('--district-plaque-width',plaque.width+'px');
    mount.append(signButton);
    building.append(artButton,mount);
    plot.append(building);
    signs.classList.add('district-plot-actions');
   }else{
    plot.append(artButton);
    signs.append(signButton);
   }
   const reputation=reputationBadge(tower);
   if(reputation)signs.append(worldControl(reputation,'tower-reputation-'+tower.id));
   if(tower.likes!==undefined)signs.append(worldControl(loveBoard(tower,setMallLike),'tower-like-'+tower.id));
   if(signs.childElementCount)plot.append(signs);
   if(own)plot.classList.add('own-plot');
  }else{
   const inactive=districtView?.inactive?.find(p=>p.slot===i);
   const meta=make('div',undefined,'plot-meta');
   if(inactive){
    const state=inactive.status==='dormant'?'Dorman':'Terbengkalai';
    meta.append(make('span',`Lahan ${i+1} · ${state}`,'plot-state'));
    plot.append(silhouette(inactive.height,inactive.land),meta);
   }else{
    const empty=make('div',undefined,'immersion-empty-lot');
    empty.setAttribute('aria-hidden','true');
    plot.style.minWidth=`${Math.max(90,districtZoom*6)}px`;
    meta.append(make('span',`Lahan ${i+1}`,'plot-state'));
    plot.append(empty,meta);
   }
  }
  land.append(plot);
  if(i%2===1&&i<9){
   const prop=make('div',undefined,'street-prop');
   prop.append(artCanvas(64,52,c=>drawStreetProp(c,stage,selectedDistrict),'street-prop-art'));
   land.append(prop);
  }
 }
 const plaza=make('aside',undefined,'district-plaza');
 const platform=districtPlatform();
 const square=make('section',undefined,'district-square');
 const squareHeading=make('div',undefined,'district-square-heading');
 squareHeading.append(make('h3','Alun-alun distrik'));
 if(districtWon(competition?.lastAward,selectedDistrict))squareHeading.append(make('small',`Juara musim ${competition!.lastAward!.season}`,'district-square-champion'));
 const row=make('div',undefined,'district-project-row');
 for(const def of PROJECTS){
  const project=(home?v?.projects:visit?.projects)?.find(p=>p.id===def.id);
  if(!project?.complete)continue;
  const design=projectDesign(def.id,project.variant);
  const tile=make('figure',undefined,'district-standing-landmark');
  tile.dataset.kind=def.id;
  tile.append(design?landmarkImage(def.id,design.id):artCanvas(160,100,c=>drawLandmark(c,def.id,'complete',selectedDistrict),'landmark-scene'));
  const caption=make('figcaption',design?.name??def.name);
  caption.title=design?describeDesign(design):def.description;
  tile.append(caption);
  if(design?.id==='05_menara_waktu'){
   plaza.classList.add('district-plaza--clock');
   tile.classList.add('district-clock-tower');
   plaza.append(tile);
  }else row.append(tile);
 }
 square.append(squareHeading,row);
 plaza.append(platform,square);
 land.append(make('div',undefined,'district-frontage'));
 land.querySelector('[data-slot="4"]')!.after(plaza);
 const street=make('div',undefined,'district-street');
 const weather=make('div',undefined,'district-weather');
 weather.setAttribute('aria-hidden','true');
 const roadLight=make('div',undefined,'district-road-light');
 roadLight.setAttribute('aria-hidden','true');
 street.append(roadLight);
 scene.append(land,street,weather);strip.append(scene);const updateSky=()=>{scene.style.setProperty('--sky-offset',strip.scrollLeft+'px');scene.style.setProperty('--sky-width',strip.clientWidth+'px');};strip.addEventListener('scroll',()=>{districtPanAt=performance.now();updateSky();},{passive:true});
 requestAnimationFrame(()=>{if(!strip.isConnected)return;updateSky();});
 const roomPoint=(t:PublicTower,r:Room)=>{
  const plot=land.querySelector<HTMLElement>(`[data-slot="${t.slot}"]`),canvas=plot?.querySelector<HTMLCanvasElement>('canvas');
  if(!canvas)return null;
  const rect=canvas.getBoundingClientRect(),base=scene.getBoundingClientRect();
  const sx=scene.offsetWidth/(base.width||1),sy=scene.offsetHeight/(base.height||1);
  return {
   x:(rect.left-base.left)*sx+Number(canvas.dataset.shellOffset)+(r.x+(roomType(r.type)?.width??1)/2-streetWingOffset(r)/SHELL_UNIT)*districtZoom,
   y:(rect.top-base.top)*sy+Number(canvas.dataset.ground),
  };
 };
 const door=(t:PublicTower)=>{const entry=t.rooms.find(r=>r.active&&r.f===0&&roomType(r.type)?.kind==='entry');return entry?roomPoint(t,entry):null;};
 const transit=mountDistrictTransit({scene,land,plaza,street,platform,towers,roomPoint,door,zoom:districtZoom/36,destination:selectedDistrict});
 stopDistrictTransit=transit.stop;
 transit.start();
 const ambient=selectedDistrict===SAVANA_DISTRICT?v?.savanaTraffic:undefined;
 const host=home?$('statisticsFlows'):make('div');
 if(online&&(home||ambient?.length))mountDistrictTraffic({host,scene,street,strip,spriteSize:Math.round(32*districtZoom/36),towers,
  history:home?v?.mobility??[]:[],ambient,policy:v?.mobilityPolicy,people:home?v?.people:undefined,own:local.id,scope:local.id+':'+selectedDistrict,now:v?.now??Date.now(),nextAt:v?.me?.economy.nextAt,dayLengthMs:v?.me?.economy.dayLengthMs,door,showMap:()=>document.dispatchEvent(new Event('plaza:statistics-map')),
  inspect:t=>{document.dispatchEvent(new Event('plaza:statistics-map'));if(t.id===local.id)changeScale('tower');else inspect(t);},online});
}
function globe(root:HTMLElement,v:Projection|null){
 const comp=v?.competition, ranks=rankedDistricts(comp?.districts??[]), seasonal=rankedDistricts(comp?.districts??[],'seasonal');
 const pct=(n:number|null)=>n===null?'—':fmt(n)+'%';
 const signed=(n:number)=>`${n>0?'+':''}${fmt(n)}`;
 const players=(i:number)=>memberShares(comp?.players??[],comp?.districts??[],i);
 const banner=make('header',undefined,'rival-globe-head map-caption');
 const title=make('div',undefined,'rival-globe-title game-page-identity');
 const worldTitle=make('div');
 worldTitle.append(make('h2','Peta Dunia'));
 title.append(emblemImage(ICON_ROOT+'globe.png'),worldTitle);
 banner.append(title);
 const secondary=make('nav',undefined,'world-ranking-actions game-page-actions');
 secondary.setAttribute('aria-label','Kompetisi dunia');
 if(comp){
  worldTitle.append(make('small',`Musim ${comp.season} · ${new Date(comp.ends).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}`,'rival-season'));
  const seasons=worldControl(pageButton('Musim','trophy',()=>openSeason(comp)),'world-season');
  seasons.setAttribute('aria-label','Musim kompetisi');
  secondary.append(seasons);
 }
 const layout=make('div',undefined,'planet-layout rival-world');
 const useSheet=matchMedia(DISTRICT_SHEET_MEDIA);
 const stage=make('div',undefined,'rival-map-stage');
 const viewport=worldControl(make('div',undefined,'globe-viewport'),'globe-viewport');
 viewport.tabIndex=0;
 viewport.setAttribute('role','region');
 viewport.setAttribute('aria-label','Globe interaktif. Seret atau gunakan tombol panah untuk memutar.');
 const markerLayer=make('div',undefined,'globe-markers');
 const islandsLayer=make('div'),playersLayer=make('div');
 markerLayer.append(islandsLayer,playersLayer);viewport.append(markerLayer);
 const picker=make('nav',undefined,'globe-district-picker');
 picker.setAttribute('aria-label','Pilih distrik di globe');
 const toolbar=make('div',undefined,'globe-toolbar');
 const competitionMenu=document.createElement('details');
 competitionMenu.className='globe-competition';
 const playerCard=make('section',undefined,'globe-player-card');
 playerCard.hidden=true;
 const playerMessage=make('p',undefined,'globe-player-message');
 playerMessage.setAttribute('role','status');
 playerMessage.hidden=true;
 const info=make('section',undefined,'planet-profile rival-details globe-district-sheet');
 info.id='rivalDetail';
 info.setAttribute('aria-labelledby','worldDistrictHeading');
 const grip=worldControl(button('',()=>{}),'district-sheet-grip');
 grip.className='globe-sheet-grip';
 grip.setAttribute('aria-controls','globeDistrictBody');
 const closeSheet=worldControl(button('×',()=>{}),'district-sheet-close');
 closeSheet.className='globe-sheet-close';
 closeSheet.setAttribute('aria-label','Tutup rincian distrik');
 const overview=make('div',undefined,'globe-district-overview');
 const detailsBody=make('div',undefined,'globe-district-body');
 detailsBody.id='globeDistrictBody';
 const detailScroll=make('div',undefined,'globe-district-scroll');
 const desktopPlayers=make('div',undefined,'globe-player-strip');
 const sheetPlayers=make('div',undefined,'globe-sheet-players');
 let revealPlayers=()=>{};
 info.append(grip,overview,detailsBody);
 const districtButtons:HTMLButtonElement[]=[];
 const mapMarkers:{point:GlobePoint;element:HTMLElement;close?:boolean;hideWhenNear?:boolean}[]=[];
 const statistics=pageButton('Peringkat','overview',()=>document.dispatchEvent(new CustomEvent('plaza:statistics',{detail:{page:'compare',district:globeSelected}})));
 statistics.setAttribute('aria-label','Peringkat antardistrik');
 if(comp)secondary.append(worldControl(statistics,'world-rankings'));

 const zoomOut=worldControl(button('−',()=>surface.zoom(globeCamera.zoom/1.26)),'globe-zoom-out');
 zoomOut.setAttribute('aria-label','Perkecil globe');
 const zoomIn=worldControl(button('+',()=>surface.zoom(globeCamera.zoom*1.26)),'globe-zoom-in');
 zoomIn.setAttribute('aria-label','Perbesar globe');
 const reset=worldControl(button('',()=>{
  globeFocus=undefined;globePlayer=undefined;
  sheet.close();
  renderPlayers();
  setOnlineBrowseDistrict(undefined);
  surface.moveTo({...HOME_CAMERA});
 }),'globe-reset');
 reset.setAttribute('aria-label','Tampilan dunia');
 reset.title='Tampilan dunia';
 reset.append(gameIcon('globe'));
 toolbar.append(reset,zoomOut,zoomIn);
 if(comp){
  const summary=worldControl(make('summary',undefined,'game-page-button'),'globe-tools');
  summary.setAttribute('aria-label','Kompetisi dunia');
  summary.title='Kompetisi dunia';
  summary.append(gameIcon('trophy'));
  secondary.classList.add('map-popover');
  competitionMenu.append(summary,secondary);
  competitionMenu.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&competitionMenu.open){competitionMenu.open=false;summary.focus({preventScroll:true});}
  });
  secondary.addEventListener('click',()=>{
   competitionMenu.open=false;
   summary.focus({preventScroll:true});
  },true);
  viewport.addEventListener('pointerdown',()=>{competitionMenu.open=false;});
  toolbar.append(competitionMenu);
 }
 stage.append(viewport,banner,toolbar,picker,desktopPlayers);

 const surface=mountGlobe(viewport,globeMotion,zoom=>{
  zoomOut.disabled=zoom<=1;
  zoomIn.disabled=zoom>=3.5;
  const near=zoom>=PLOT_ZOOM;
  playerMessage.hidden=!near||!playerMessage.textContent;
 },()=>refreshWorld());
 globeSurface=surface;
 let wasMobile=useSheet.matches;
 const sheet=mountDistrictSheet({
  media:useSheet,model:globeSheet,layout,panel:info,grip,close:closeSheet,
  onLayout:mobile=>{
   (mobile?sheetPlayers:desktopPlayers).append(playerCard,playerMessage);
   if(mobile&&!wasMobile&&globeFocus!==undefined)surface.zoom(1);
   wasMobile=mobile;
  },
  onClose:()=>{if(info.contains(document.activeElement))focusWorldControl('globe-district-'+globeSelected);},
  onRelease:()=>refreshWorld(),
 });
 globeSheetControls=sheet;

 function status(i:number){
  const district=v?.districts.find(row=>row.id===i);
  const count=district?.plotCount??district?.count??0;
  const capacity=districtCapacity(i);
  const text=!district?'Uji lokal':count>=capacity?'Penuh':district.registrationOpen===false?'Ditutup':'Terbuka';
  return {count,text,capacity};
 }
 function renderPlayers(){
  const markers:typeof mapMarkers=mapMarkers.map((marker,i)=>({...marker,hideWhenNear:i===globeFocus}));
  playersLayer.replaceChildren();
  playerCard.replaceChildren();
  playerCard.hidden=true;
  playerMessage.textContent='';
  const id=globeFocus;
  if(id===undefined||v?.me?.status!=='active'){surface.markers(markers);return;}
  const towers=globeTowers(v,id);
  if(!towers){
   playerMessage.textContent=failedGlobeDistrict===id?'Pemain distrik belum dapat dimuat.':'Memuat pemain distrik…';
  }else if(!towers.length){
   playerMessage.textContent='Belum ada gedung pemain di distrik ini.';
  }
  for(const tower of towers??[]){
   const key='globe-player-'+tower.id;
   const label=tower.identity.name;
   const control=worldControl(button('',()=>{
    globePlayer=tower.id;
    // Keep the avatar attached to its plot so keyboard focus remains on this control.
    showGlobePlayer(tower,id,key,true);
   }),key);
   control.className='globe-player-marker';
   control.dataset.globeSlot=String(tower.slot);
   control.setAttribute('aria-label',label+', lahan '+(tower.slot+1));
   control.setAttribute('aria-pressed',String(tower.id===globePlayer));
   control.append(avatar(tower.playerProfile),make('span',String(tower.slot+1),'globe-slot-number'));
   playersLayer.append(control);
   markers.push({point:plotPoint(DISTRICT_POINTS[id],tower.slot),element:control,close:true});
   if(tower.id===globePlayer)showGlobePlayer(tower,id,key,false);
  }
  surface.markers(markers);
 }
 function showGlobePlayer(tower:ProfileTower,district:number,key:string,userAction:boolean){
  playerCard.replaceChildren();
  const heading=make('strong',tower.identity.name);
  heading.tabIndex=-1;
  worldControl(heading,'globe-player-heading');
  const detail=make('div',undefined,'globe-player-identity');
  detail.append(heading,buildingTypeBadge(tower),make('small',districtName(district)+' · Lahan '+(tower.slot+1)));
  const own=tower.id===v?.me?.id;
  const visit=worldControl(button(own?'Gedung saya':'Kunjungi gedung',()=>{
   if(own){onOwnTower();changeScale('tower');}
   else inspect(tower);
  }),'globe-visit-player');
  visit.classList.add('labelled-action');
  visit.prepend(gameIcon(own?'housing':'visitTower'));
  const close=worldControl(button('×',()=>{
   globePlayer=undefined;
   playerCard.hidden=true;
   playersLayer.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
   focusWorldControl(key);
  }),'globe-close-player');
  close.setAttribute('aria-label','Tutup kartu pemain');
  detail.append(presenceBadge(tower.id,true));
  playerCard.append(avatar(tower.playerProfile),detail,visit,close);
  playerCard.hidden=false;
  for(const marker of playersLayer.querySelectorAll('button'))marker.setAttribute('aria-pressed',String(marker.dataset.worldControl===key));
  if(userAction){
   if(useSheet.matches){revealPlayers();sheet.expand();detailScroll.scrollTop=0;}
   heading.focus({preventScroll:true});
   if(!useSheet.matches)playerCard.scrollIntoView({block:'nearest'});
  }
 }
 function focusIsland(i:number){
  if(globeFocus!==i)globePlayer=undefined;
  globeFocus=i;
  failedGlobeDistrict=undefined;
  select(i);
  sheet.open();
  renderPlayers();
  if(v?.me?.status==='active')setOnlineBrowseDistrict(i===v.me.district?undefined:i);
  surface.moveTo({...DISTRICT_POINTS[i],zoom:useSheet.matches?1:2.8});
 }

 function openMember(player:RankRow,i:number,percent:number|null){showPublicProfile(player.playerProfile,player.name,`${DISTRICTS[i].name} · ${player.values.height} lantai · ${fmt(player.values.population)} jiwa · Skor ${fmt(player.overall)} · Musim ${signed(player.seasonal)} · Kontribusi anggota ${pct(percent)}`,undefined,globeTowers(v,i)?.find(tower=>tower.identity.name===player.name)?.id);}
 function select(i:number,rebuild=false){
  if(!rebuild&&i!==globeSelected)globeSection='summary';
  globeSelected=i;
  for(const control of districtButtons)control.setAttribute('aria-pressed',String(Number(control.dataset.district)===i));
  overview.replaceChildren();detailsBody.replaceChildren();detailScroll.replaceChildren();
  detailScroll.scrollTop=0;info.scrollTop=0;
  const d=DISTRICTS[i],s=comp?.skyline.find(x=>x.district===i),rank=ranks.find(x=>x.row.district===i);
  info.style.setProperty('--district-color',d.color);
  const header=make('header',undefined,'rival-detail-title');
  const heading=make('div'),name=worldControl(make('h3',d.name),'world-district-heading');
  name.id='worldDistrictHeading';name.tabIndex=-1;
  const {text,count,capacity}=status(i);
  heading.append(name,make('small',`${count}/${capacity} lahan terisi · ${text}${rank?` · Peringkat #${rank.rank}`:''}`));
  header.append(districtImage('icon',i),heading);
  if(districtWon(comp?.lastAward,i)){
   const trophy=emblemImage(ICON_ROOT+'piala.png');trophy.title='Pemenang musim terakhir';header.append(trophy);
  }
  const visit=iconButton('Buka distrik','distrik',()=>openDistrict(i));
  visit.classList.add('district-visit-action');
  visit.setAttribute('aria-label','Buka distrik '+d.name);
  visit.disabled=v?.me?.status!=='active'&&i!==ownDistrict();
  overview.append(header,worldControl(visit,'world-visit'),closeSheet);
  const nav=make('nav',undefined,'rival-detail-nav');
 nav.setAttribute('aria-label','Rincian distrik');
 const sections={
  summary:make('section',undefined,'rival-summary'),
  players:make('div',undefined,'rival-players'),
  rivals:make('div',undefined,'rival-rivals'),
 };
 const controls:HTMLButtonElement[]=[];
 function showSection(section:typeof globeSection){
  globeSection=section;
  for(const [name,panel] of Object.entries(sections))panel.hidden=name!==section;
  for(const control of controls)control.setAttribute('aria-pressed',String(control.dataset.section===section));
 }
 const tabs=[['summary','Ringkasan'],['players','Pemain'],['rivals','Persaingan']] as const;
 for(const [section,label] of tabs){
  if(section==='rivals'&&(!rank||!s))continue;
  const control=worldControl(button(label,()=>{showSection(section);detailScroll.scrollTop=0;}),'world-detail-'+section);
  const panel=sections[section];panel.id='world-detail-'+section;
  control.dataset.section=section;control.setAttribute('aria-controls',panel.id);
  controls.push(control);nav.append(control);
 }
 detailScroll.append(...Object.values(sections));
 detailsBody.append(nav,detailScroll);
 sections.players.append(sheetPlayers);
 revealPlayers=()=>showSection('players');
 showSection(globeSection==='rivals'&&(!rank||!s)?'summary':globeSection);
 if(!s||!rank){
  sections.summary.append(make('p','Statistik distrik tersedia saat terhubung ke dunia online.','world-note'));
  sections.players.append(make('p','Masuk ke dunia online untuk melihat pemain distrik.','world-note'));
  return;
 }
 const r=rank.row,stats=make('div',undefined,'rival-stat-grid');
 for(const [label,value] of [['Skor distrik',fmt(r.overall)],['Skor musim',signed(r.seasonal)],['Lahan terisi',`${count}/${capacity}`],['Peringkat musim',`#${seasonal.find(x=>x.row.district===i)?.rank??'—'}`]]){
  const box=make('div');box.append(make('small',label),make('strong',value));stats.append(box);
 }
 sections.summary.append(stats);
 const rates=make('section',undefined,'rival-rate');
 const currency=districtCurrency(i);
 const currencyTitle=make('h4',currency.name+' · '+currency.code,'currency-exchange-heading');
 currencyTitle.prepend(currencyIcon(currency));
 rates.append(currencyTitle);
 const rate=v?publishedDistrictRate(v,i):undefined;
 if(rate!==undefined){
  rates.append(make('strong',`1 G = ${formatIndicativeCurrency(rate,currency)}`),
   make('p',`100 ${currency.code} ≈ ${formatIndicativeCurrency(100/rate,GLOBAL_CURRENCY)} sebelum biaya.`));
  const own=v?.me?.district;
  if(v&&own!==undefined&&own!==i){
   const estimate=indicativeExchange(100,rate,publishedDistrictRate(v,own));
   if(estimate!==undefined)
    rates.append(make('small',`100 ${currency.code} ≈ ${formatIndicativeCurrency(estimate,districtCurrency(own))} di distrik saya.`));
  }
 }else rates.append(make('p','Kurs belum tersedia dari server.'));
 sections.summary.append(rates);
 const rival=make('section',undefined,'rival-comparison');rival.append(make('h4','Persaingan distrik'));const near=ranks.filter(x=>x.row.district!==i).sort((a,b)=>Math.abs(a.row.overall-r.overall)-Math.abs(b.row.overall-r.overall)||a.rank-b.rank);const ownRival=near.find(x=>x.row.district===v?.me?.district);const others=ownRival?[ownRival,...near.filter(x=>x!==ownRival).slice(0,1)]:near.slice(0,2);
 for(const other of others){const delta=r.overall-other.row.overall,b=button('',()=>{focusIsland(other.row.district);focusWorldControl('world-district-heading');});b.className='rival-compare-row';const desc=make('span');desc.append(make('strong',DISTRICTS[other.row.district].name),make('small',`#${other.rank} · ${fmt(other.row.overall)} poin${other.row.district===v?.me?.district?' · Anda':''}`));const gap=make('span',Math.abs(delta)<1e-8?'Setara':`${delta>0?'Unggul':'Tertinggal'} ${fmt(Math.abs(delta))}`);gap.className=delta>0?'rival-positive':delta<0?'rival-negative':'';b.append(districtImage('icon',other.row.district),desc,gap);rival.append(b);}
 const roster=make('section',undefined,'rival-roster'),members=players(i);
 const otherBuildings=(globeTowers(v,i)??[]).filter(t=>savanaBuildingSlot(t.id)!==undefined);
 roster.append(make('h4',`Pemain aktif · ${members.length+otherBuildings.length}/${capacity}`));
 if(members.length)roster.append(make('p','Persentase menunjukkan bagian skor yang dihasilkan pemain. Prestise proyek distrik dihitung terpisah.','rival-explain'));
 const bar=make('div',undefined,'rival-share-bar');const palette=['#d29d49','#6899bc','#80a56e','#a57eb8','#c88578','#83bcb0','#b9a06e','#7890bd','#b982a0','#98a66a'];for(const [j,m] of members.entries()){if(m.percent===null||m.percent<=0)continue;const part=make('span');part.style.width=`${m.percent}%`;part.style.background=palette[j%palette.length];part.title=`${m.player.name}: ${pct(m.percent)}`;bar.append(part);}if(bar.childElementCount){bar.setAttribute('aria-label','Distribusi kontribusi pemain');roster.append(bar);}
 const head=make('div',undefined,'rival-row rival-heading');head.append(make('span','Pemain'),make('span','Skor'),make('span','Kontrib.'));if(members.length||otherBuildings.length)roster.append(head);
 const appendRosterActions=(row:HTMLElement,label:string,tower?:ProfileTower)=>{
  const locate=button('',()=>openDistrict(i,label));
  locate.className='world-find-building';iconControl(locate,'locate','Temukan gedung '+label);
  if(tower){
   locate.classList.add('globe-locate-with-visit');
   const visit=button('',()=>inspect(tower));
   visit.className='globe-sheet-visit';iconControl(visit,'visitTower','Kunjungi '+label);
   row.append(worldControl(visit,'visit-'+tower.id));
  }
  row.append(worldControl(locate,'find-'+label));
 };
 for(const [j,m] of members.entries()){const player=m.player,row=make('div',undefined,'rival-row');const who=button('',()=>openMember(player,i,m.percent));who.className='rival-member';who.setAttribute('aria-label','Lihat profil '+player.name);const identity=make('span');identity.append(make('strong',player.name),make('small',`Global #${1+comp!.players.filter(x=>x.overall>player.overall).length} · Musim ${signed(player.seasonal)}`));const photo=avatar(player.playerProfile);photo.style.setProperty('--avatar-ring',palette[j%palette.length]);who.append(photo,identity);row.append(worldControl(who,'profile-'+player.name),make('strong',fmt(player.overall)),make('strong',pct(m.percent)));
 if(v?.me?.status==='active'&&player.name!==v.me.identity.name){
  const tower=globeTowers(v,i)?.find(item=>item.identity.name===player.name);
  appendRosterActions(row,player.name,tower);
 }
 roster.append(row);}
 for(const tower of otherBuildings){
  const label=tower.identity.name,row=make('div',undefined,'rival-row');
  const profile=button('',()=>showPublicProfile(tower.playerProfile,label,
   `${d.name} · ${tower.height} lantai · ${fmt(tower.population)} jiwa`,undefined,tower.id));
  profile.className='rival-member';
  profile.setAttribute('aria-label','Lihat profil '+label);
  const identity=make('span');
  identity.append(make('strong',label),buildingTypeBadge(tower));
  profile.append(avatar(tower.playerProfile,'small',tower.id),identity);
  row.append(worldControl(profile,'profile-'+tower.id),make('strong','—'),make('strong','—'));
  appendRosterActions(row,label,tower);
  roster.append(row);
 }
 if(!members.length&&!otherBuildings.length)roster.append(make('p','Belum ada anggota aktif.'));
 else if(!otherBuildings.length&&members.every(m=>m.percent===null))roster.append(make('p','Belum ada aktivitas yang menghasilkan kontribusi.'));
 sections.players.append(roster);sections.rivals.append(rival);
 const visibleTowers=i===SAVANA_DISTRICT?globeTowers(v,i):undefined;
 const visiblePopulation=visibleTowers?.reduce((n,t)=>n+t.population,0)??r.values.population;
 const visibleHeight=s.buildings.reduce((n,t)=>n+t.height,0);
 const visibleSales=visibleTowers?.reduce((n,t)=>n+t.rooms.reduce((sum,room)=>sum+room.activity,0),0)??r.values.economy;
 const details=make('details',undefined,'rival-more');details.append(make('summary','Statistik & landmark'),artCanvas(280,126,c=>drawSkyline(c,s.buildings,i,s.completed),'public-skyline'));const stats2=make('div',undefined,'rival-stat-grid');for(const [l,val] of [['Penduduk',fmt(visiblePopulation)],['Tinggi total',`${fmt(visibleHeight)} lt.`],['Transaksi harian',fmt(visibleSales)],['Prestise',`${s.completed.length}/3`]]){const box=make('div');box.append(make('small',l),make('strong',val));stats2.append(box);}details.append(stats2);const projects=make('div',undefined,'planet-projects');for(const def of PROJECTS)if(s.completed.includes(def.id)){const item=make('span',undefined,'globe-landmark');item.append(artCanvas(160,100,c=>drawLandmark(c,def.id,'complete',i),'landmark-scene'),make('small',def.name));projects.append(item);}if(!projects.childElementCount)projects.append(make('span','Belum ada landmark selesai'));details.append(projects);sections.summary.append(details);
 }
 for(const [i,d] of DISTRICTS.entries()){
  const {count,text,capacity}=status(i);
  const label=`${d.name}, ${count} dari ${capacity} lahan terisi, ${text}`;
  const marker=worldControl(button(d.name,()=>focusIsland(i)),'island-'+i);
  marker.className='globe-district-marker';
  marker.dataset.district=String(i);
  marker.style.setProperty('--island-color',d.color);
  marker.setAttribute('aria-label',label);
  marker.append(make('small',`${count}/${capacity}`));
  districtButtons.push(marker);
  islandsLayer.append(marker);
  mapMarkers.push({point:DISTRICT_POINTS[i],element:marker});
  const choice=worldControl(button('',()=>focusIsland(i)),'globe-district-'+i);
  choice.dataset.district=String(i);
  choice.setAttribute('aria-label',label);
  choice.append(districtImage('icon',i),make('strong',d.name),make('small',text));
  districtButtons.push(choice);
  picker.append(choice);
 }
 layout.append(stage,info);root.append(layout);
 select(globeSelected,true);renderPlayers();
}

export function renderWorldRanks(root:HTMLElement,v:Projection|null){root.replaceChildren();const c=v?.competition;root.append(make('h2','Kompetisi & peringkat'));if(!c){root.append(make('p','Peringkat hanya tersedia dalam dunia online dengan backend Paket 05.'));return;}root.append(make('p',`Musim ${c.season} · berakhir ${new Date(c.ends).toLocaleString('id-ID')} · baseline ${new Date(c.baselineAt).toLocaleString('id-ID')}`,'world-note'));root.append(seasonButton(c));const filters=make('div',undefined,'rank-filters');const select=(opts:[string,string][],value:string,fn:(v:string)=>void)=>{const e=document.createElement('select');for(const [v,l] of opts){const o=document.createElement('option');o.value=v;o.textContent=l;e.append(o);}e.value=value;e.onchange=()=>fn(e.value);return e;};filters.append(select([['district','Antardistrik'],['local','Gedung satu distrik'],['global','Gedung global']],rankScope,x=>{rankScope=x;rankMetric='overall';renderWorldRanks(root,v);}),select([['overall','Permanen'],['seasonal','Pertumbuhan musim']],rankPeriod,x=>{rankPeriod=x;renderWorldRanks(root,v);}),select([['overall','Gabungan'],...METRICS.filter(k=>rankScope==='district'?['height','population','economy','development','prestige'].includes(k):k!=='prestige').map(k=>[k,labels[k]] as [string,string])],rankMetric,x=>{rankMetric=x;renderWorldRanks(root,v);}));root.append(filters);const rows=(rankScope==='district'?c.districts:c.players.filter(r=>rankScope==='global'||r.district===v?.me?.district)).slice();const val=(r:RankRow)=>rankMetric==='overall'?(rankPeriod==='overall'?r.overall:r.seasonal):((rankPeriod==='overall'?r.values:r.growth)[rankMetric as Metric]??0);rows.sort((a,b)=>val(b)-val(a)||a.name.localeCompare(b.name));const table=document.createElement('table');table.className='market-table';const tr=table.createTHead().insertRow();for(const h of ['#','Nama','Nilai']){const e=document.createElement('th');e.textContent=h;tr.append(e);}const body=table.createTBody();for(const [i,r] of rows.entries()){const tr=body.insertRow();tr.className=i<3?'rank-medal rank-'+(i+1):'rank-regular';tr.insertCell().textContent=String(i+1);const nameCell=tr.insertCell();if(rankScope!=='district'&&r.playerProfile){const b=button('',()=>showPublicProfile(r.playerProfile,r.name,`${DISTRICTS[r.district].name} · ${r.values.height} lantai · ${r.values.population} jiwa`,undefined,globeTowers(v,r.district)?.find(tower=>tower.identity.name===r.name)?.id));b.className='profile-link';b.setAttribute('aria-label','Lihat profil '+r.name);b.append(avatar(r.playerProfile));nameCell.append(b);}nameCell.append(document.createTextNode(rankScope==='district'?DISTRICTS[r.district].name:r.name));tr.insertCell().textContent=fmt(val(r));}root.append(table,make('p','Skor gabungan dan baseline musim adalah parameter beta; penghargaan hanya prestise, tanpa bonus uang.','world-note'));}
export function refreshWorld(force=false){
 if(current==='tower'||!force&&(current==='globe'?globeInteracting():performance.now()-districtPanAt<180))return;
 syncDistrictScope();
 const view=getView(),competition=view?.competition;
 const signature=JSON.stringify(current==='globe'
  ?[current,competition?.districts,competition?.players,competition?.history,competition?.skyline,competition?.season,competition?.lastAward,competition?.archive,view?.me?.district,view?.districts,view?.visitDistrict?.id,
     globeFocus===undefined?null:globeTowers(view,globeFocus)?.map(t=>[t.id,t.slot,t.identity.name,t.playerProfile,buildingSignKind(t)])]
  :[current,selectedDistrict,view?.visitDistrict,competition,view?.me?.district,view?.projects,view?.savanaTraffic,view?.mobility,view?.mobilityPolicy,view?.people?.shops,view?.me?.economy.nextAt,view?.me?.economy.dayLengthMs,getLocal(),districtZoom]);
 if(!force&&lastSignature===signature)return;
 lastSignature=signature;
 updateScaleControls();
 const root=$('worldContent'),overlay=$('worldOverlay'),active=document.activeElement;
 const activeControl=active instanceof HTMLElement&&root.contains(active)?active.dataset.worldControl:undefined;
 const oldStrip=root.querySelector<HTMLElement>('.district-strip');
 const x=oldStrip?.scrollLeft??districtScroll.x,y=oldStrip?.scrollTop??districtScroll.y;
 const atBottom=oldStrip&&oldStrip.scrollHeight-oldStrip.clientHeight-y<12;
 const oldRival=root.querySelector<HTMLElement>('.rival-details');
 const rivalY=oldRival?.scrollTop??0,pageY=overlay.scrollTop;
 const sheetY=oldRival?.querySelector('.globe-district-scroll')?.scrollTop??0;
 const oldMore=oldRival?.querySelector<HTMLDetailsElement>('.rival-more');
 stopDistrictTransit?.();stopDistrictTransit=undefined;
 stopGlobe();
 root.replaceChildren();
 if(current==='district'){
  district(root,view);
  const strip=root.querySelector<HTMLElement>('.district-strip');
  if(strip){
   if(districtFocusPending){
    districtFocusPending=false;
    if(!districtTarget){
     const firstPlot=strip.clientWidth<700?strip.querySelector('.own-plot')??strip.querySelector('.district-plot:has(.district-plot-signs)'):null;
     if(firstPlot)centerDistrict(strip,firstPlot);
     else centerDistrictSquare(strip);
    }
   }else{
    strip.scrollLeft=x;
    strip.scrollTop=atBottom?strip.scrollHeight:y;
   }
  }
 }else{
  globe(root,view);
  const rival=root.querySelector<HTMLElement>('.rival-details');
  const more=rival?.querySelector<HTMLDetailsElement>('.rival-more');
  if(more&&oldMore)more.open=oldMore.open;
  if(rival)rival.scrollTop=rivalY;
  const sheetScroll=rival?.querySelector('.globe-district-scroll');
  if(sheetScroll)sheetScroll.scrollTop=sheetY;
 }
 overlay.scrollTop=pageY;
 if(activeControl)focusWorldControl(activeControl);
 if(current==='district')focusDistrictTarget();
}

export function initWorldview(view:()=>Projection|null,local:()=>PublicTower,home:()=>void,visit:(t:PublicTower)=>void,leave:()=>void,own:()=>void){
 getView=view;getLocal=local;onTower=home;onVisit=visit;onLeaveTower=leave;onOwnTower=own;
 for(const control of document.querySelectorAll<HTMLButtonElement>('.world-nav button[data-scale]')){
  control.onclick=()=>{
   const next=control.dataset.scale as Scale;
   if(next==='district'){
    if(current!=='district'||selectedDistrict!==ownDistrict())openDistrict(ownDistrict());
    return;
   }
   if(next==='tower')onOwnTower();
   changeScale(next);
  };
 }
 document.addEventListener('plaza:district-snapshot',event=>{
  const {district,available}=(event as CustomEvent<{district:number;available:boolean}>).detail;
  if(current==='globe'&&district===globeFocus&&!available&&failedGlobeDistrict!==district){
   failedGlobeDistrict=district;
   if(!globeInteracting())refreshWorld(true);
  }
  if(available||current!=='district'||district!==selectedDistrict||district===ownDistrict())return;
  districtRetryFailed=true;
  const feedback=$('districtVisitStatus');
  if(feedback)feedback.textContent='Peta distrik belum dapat dimuat.';
 });
 $('worldOverlay').addEventListener('wheel',event=>{
  if(!event.ctrlKey)return;
  event.preventDefault();
  if(event.deltaY<0){
   if(current==='globe')openDistrict(globeSelected);
   else changeScale('tower');
  }else if(current==='district')returnToWorld();
 },{passive:false});
}
