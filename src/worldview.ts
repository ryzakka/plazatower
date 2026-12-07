import {districtCurrency,formatCurrency} from './currency';
import {currencyIcon,setMoneyText} from './currency-ui';
import {landmarkImage} from './district-projects-ui';
import {describeDesign,projectDesign} from './district-projects';
import {gameIcon} from './building-ui';
import {transitWingRoom} from './facilities';
import {focusDistrictFlows,mountDistrictTraffic} from './district-traffic';
import {districtPlatform,mountDistrictTransit} from './district-transit';
import {seasonButton} from './competitive-season-ui';
import {districtWon} from './competition';
import {memberShares,rankedDistricts} from './rivalry-ui-model';
import './rivalry-globe.css';
import './district-view.css';
import {avatar,showPublicProfile} from './player-identity-ui';
import {setOnlineBrowseDistrict,remote} from './online';
import {buildingSign,loveBoard} from './building-sign';
import {globeComposition,globeOcean,miniatureLayout} from './immersion-globe';
import {immersionPath,regionKey} from './immersion';
import {districtImage} from './immersion-ui';
import {streetFacilityInset,streetWingOffset,STREET_WING_OFFSET,paintBuildingShell,SHELL_PADDING,SHELL_UNIT,roofBanner} from './building-shell';
import {DISTRICTS,PROJECTS,type Projection} from './world';
import {WORLD_REGIONS,cosmeticStage,drawStreetProp,drawLandmark,drawSkyline,drawWorldMap} from './world-art';
import {METRICS,type Metric,type RankRow,type PublicTower} from './competition';
import {roomType,STRUCTURE_ASSET} from './catalog';
import {transportAsset} from './transport-style';
import {transportRole} from './transport-role';
import type {Building,Room} from './building';
import {floorName} from './building';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const make=(tag:string,text?:string,cls?:string)=>{const e=document.createElement(tag);if(text!==undefined)setMoneyText(e,text);if(cls)e.className=cls;return e;};
const button=(text:string,fn:()=>void)=>{const e=document.createElement('button');e.textContent=text;e.onclick=fn;return e;};
const asset=(p:string)=>`${import.meta.env.BASE_URL}assets/${p}`;
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const labels:Record<Metric,string>={height:'Ketinggian',population:'Populasi',economy:'Transaksi harian',development:'Pengembangan',prestige:'Proyek selesai',tax:'Pajak (ekuiv. G)',research:'Penelitian',contribution:'Kontribusi (ekuiv. G)'};
export type Scale='tower'|'district'|'globe';
let districtFocusPending=true, districtScope='',districtScroll={x:0,y:0};
let stopDistrictTransit:(()=>void)|undefined;
let districtOptionsOpen=false;
let current:Scale='tower',getView:()=>Projection|null=()=>null,getLocal:()=>PublicTower=()=>({id:'local',slot:0,identity:{name:'Gedung uji',emblem:'◆',color:'#849b75'},land:6,cells:[],rooms:[],population:0,height:0}),onTower=()=>{},lastSignature='',selectedDistrict=0,globeSelected=0,districtZoom=36,rankScope='district',rankPeriod='overall',rankMetric='overall';
export const viewScale=()=>current;
let onVisit:(t:PublicTower)=>void=()=>{},onLeaveTower=()=>{},onOwnTower=()=>{};
export function changeScale(next:Scale){const prev=current;if(prev===next)return;if(prev==='tower')onLeaveTower();const overlay=$('worldOverlay');const old=overlay.querySelector('.district-strip');if(prev==='district'){stopDistrictTransit?.();stopDistrictTransit=undefined;if(old)districtScroll={x:old.scrollLeft,y:old.scrollTop};}current=next;overlay.hidden=next==='tower';$('app').classList.toggle('world-expanded',next!=='tower');$('app').dataset.scale=next;for(const btn of document.querySelectorAll<HTMLButtonElement>('.world-nav button[data-scale]'))btn.setAttribute('aria-pressed',String(btn.dataset.scale===next));if(next==='tower'){onTower();animateView('world',prev==='globe'?'in':'in');return;}if(next==='globe'&&prev!=='globe')globeSelected=districtScope?selectedDistrict:(getView()?.me?.district??0);refreshWorld(true);overlay.scrollTop=0;animateView('worldContent',next==='globe'||prev==='tower'?'out':'in');}
export function openDistrict(district:number){
 const v=getView();
 if(!DISTRICTS[district]||(!v?.me&&district!==0))return;
 districtScope=getLocal().id+':'+(v?.me?.district??0);
 districtFocusPending=true;
 districtOptionsOpen=false;
 districtScroll={x:0,y:0};
 selectedDistrict=district;
 setOnlineBrowseDistrict(v?.me&&district!==v.me.district?district:undefined);
 if(current==='district')refreshWorld(true);
 else changeScale('district');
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
 const station=strip?.querySelector('.district-plaza');
 if(strip&&station){
  districtFocusPending=false;
  centerDistrict(strip,station);
 }
}
const imageCache=new Map<string,Promise<HTMLImageElement|null>>();
function imageFor(path:string){let promise=imageCache.get(path);if(!promise){promise=new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=asset(path);});imageCache.set(path,promise);}return promise;}
type ProfileTower=PublicTower & {seasonChampion?:boolean;playerProfile?:import('./player-identity').PlayerIdentity};
function visualTower(t:ProfileTower,detail=false){
 const block=detail?64:districtZoom,scale=block/SHELL_UNIT,height=Math.max(1,t.height),basement=detail?Math.max(0,...t.cells.map(c=>-c.f)):0;
 const padL=Math.ceil(SHELL_PADDING.left*scale)+Math.max(0,...t.rooms.filter(transitWingRoom).map(r=>-r.x*block+STREET_WING_OFFSET*scale)),padR=Math.ceil(SHELL_PADDING.right*scale),padT=Math.ceil(SHELL_PADDING.top*scale),padB=Math.ceil(SHELL_PADDING.bottom*scale),ground=padT+height*block;
 const grid=document.createElement('canvas');grid.className='district-building';grid.width=t.land*block+padL+padR;grid.height=ground+basement*block+padB;grid.style.width=`${grid.width}px`;grid.style.height=`${grid.height}px`;grid.dataset.shellOffset=String(padL);grid.setAttribute('aria-label',`Tampak gedung ${t.identity.name}`);const ctx=grid.getContext('2d');if(!ctx)return grid;ctx.imageSmoothingEnabled=false;
 const cells=t.cells.filter(c=>detail||c.f>=0);if(detail&&basement){ctx.fillStyle='#81796a';ctx.fillRect(0,ground,grid.width,basement*block+padB);}
 paintBuildingShell(ctx,cells,block,padL,ground);
 const tiles:{x:number;f:number;w:number;h:number;path:string;dim:boolean}[]=[];for(const c of cells)tiles.push({...c,w:1,h:1,path:STRUCTURE_ASSET,dim:false});for(const r of [...t.rooms].sort((a,b)=>Number(roomType(a.type)?.height===2)-Number(roomType(b.type)?.height===2)||a.f-b.f)){const type=roomType(r.type);if(type&&(detail||r.f>=0)){const inset=streetFacilityInset(r);tiles.push({...r,x:r.x+(inset.x-streetWingOffset(r))/SHELL_UNIT,w:type.width-2*inset.x/SHELL_UNIT,h:(type.height??1)-inset.y/SHELL_UNIT,path:transportAsset(type,transportRole(r)),dim:!r.active});}}
 void Promise.all(tiles.map(t=>imageFor(t.path))).then(images=>{if(!grid.isConnected)return;for(let i=0;i<tiles.length;i++){const tile=tiles[i],image=images[i];if(!image)continue;ctx.filter=tile.dim?'brightness(55%)':'none';ctx.drawImage(image,padL+tile.x*block,ground-(tile.f+tile.h)*block,tile.w*block,tile.h*block);}ctx.filter='none';const flag=roofBanner(cells);if(flag)void imageFor(immersionPath('icon',selectedDistrict)).then(im=>{if(im&&grid.isConnected){const size=20*scale;ctx.drawImage(im,padL+(flag.x+16)*scale-size/2,ground+(flag.y+10)*scale-size/2,size,size);}});});return grid;}

function inspect(t:ProfileTower){onVisit(t);}
function silhouette(height:number,land:number){const el=make('div',undefined,'inactive-building');el.style.width=`${Math.max(60,land*districtZoom)}px`;el.style.height=`${Math.max(24,height*districtZoom)}px`;return el;}
function emblemImage(path:string){const img=document.createElement('img');img.src=asset(path);img.alt='';img.className='world-emblem';return img;}
const ICON_ROOT='paket_ui_apartemen_jilid4/ikon/';
function artCanvas(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void,cls:string){const c=document.createElement('canvas');c.width=w;c.height=h;c.className=cls;c.setAttribute('aria-hidden','true');const ctx=c.getContext('2d');if(ctx){ctx.imageSmoothingEnabled=false;draw(ctx);}return c;}
function iconButton(text:string,icon:string,fn:()=>void){const b=button(text,fn);const img=emblemImage(ICON_ROOT+icon+'.png');img.className='world-tool-icon';b.prepend(img);return b;}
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
function district(root:HTMLElement,v:Projection|null){
 const online=!!v?.me,competition=v?.competition,local=getLocal(),region=DISTRICTS[selectedDistrict],s=competition?.skyline.find(x=>x.district===selectedDistrict);
 const home=!online||selectedDistrict===v?.me?.district;
 const visit=!home&&v?.visitDistrict?.id===selectedDistrict?v.visitDistrict:undefined;
 const districtView=home?competition:visit;
 const towers:ProfileTower[]=districtView?.towers??(online?[]:[local]);const pop=towers.reduce((n,t)=>n+t.population,0),totalHeight=towers.reduce((n,t)=>n+t.height,0),stage=cosmeticStage(towers.length,totalHeight,s?.completed.length??0);
 const toolbar=make('header',undefined,'district-toolbar');
 const title=make('div',undefined,'district-identity');
 const marker=districtImage('icon',selectedDistrict);
 marker.classList.add('world-emblem');
 const name=make('h2',online?`Distrik ${region.name}`:'Distrik uji lokal');
 const figures=make('small',`${towers.length}/10 gedung · ${fmt(pop)} jiwa`);
 const identity=make('div');
 identity.append(name,figures);
 title.append(marker,identity);
 if(districtWon(competition?.lastAward,selectedDistrict)){
  const trophy=emblemImage(ICON_ROOT+'piala.png');
  trophy.title='Pemenang musim lalu';
  trophy.alt='Juara musim lalu';
  title.append(trophy);
 }
 const strip=make('div',undefined,'district-strip district-scene');
 strip.style.setProperty('--district-color',region.color);
 strip.style.setProperty('--grass',WORLD_REGIONS[selectedDistrict].grass);
 const options=document.createElement('details');
 options.className='district-options';
 options.open=districtOptionsOpen;
 options.ontoggle=()=>{districtOptionsOpen=options.open;};
 options.append(make('summary','Opsi'));
 const menu=make('div',undefined,'district-options-content');
 const zoom=make('div',undefined,'district-map-navigation');
 const mapButton=(text:string,label:string,action:()=>void)=>{
  const control=button(text,action);
  control.setAttribute('aria-label',label);
  return control;
 };
 zoom.append(
  mapButton('‹','Geser ke kiri',()=>strip.scrollBy({left:-Math.max(140,strip.clientWidth*.7),behavior:'smooth'})),
  mapButton('›','Geser ke kanan',()=>strip.scrollBy({left:Math.max(140,strip.clientWidth*.7),behavior:'smooth'})),
  mapButton('−','Perkecil peta',()=>zoomDistrict(-6,strip)),
  make('span',`${Math.round(districtZoom/36*100)}%`,'world-zoom'),
  mapButton('+','Perbesar peta',()=>zoomDistrict(6,strip))
 );
 const market=button('Pasar distrik',()=>{
  options.open=false;
  document.dispatchEvent(new Event('plaza:district-market'));
 });
 menu.append(zoom,...(home?[market]:[]));
 options.append(menu);
 const jump=(selector:string)=>{
  const target=strip.querySelector(selector);
  if(target)centerDistrict(strip,target);
  options.open=false;
 };
 const actions=make('nav',undefined,'district-toolbar-actions');
 actions.setAttribute('aria-label','Navigasi distrik');
 const resume=$('statisticsDialog')?.dataset.resumeDistrict===String(selectedDistrict);
 const statistics=button(resume?'Kembali ke Statistik':'Statistik Distrik',()=>document.dispatchEvent(new CustomEvent('plaza:statistics',
  {detail:{page:'district',district:selectedDistrict,resume:statistics.dataset.resume==='true'}})));
 if(resume)statistics.dataset.resume='true';
 statistics.prepend(gameIcon('overview'));statistics.id='districtStatisticsOpen';actions.append(statistics);
 if(home||visit)actions.append(button('Alun-alun',()=>jump('.district-plaza')));
 actions.append(home?button('Gedung saya',()=>jump(`[data-slot="${local.slot}"]`)):button('Distrik saya',()=>openDistrict(v!.me!.district)));
 if(home||visit)actions.append(options);
 toolbar.append(title,actions);
 root.append(toolbar);
 if(!home&&!visit){
  const loading=make('section',undefined,'district-visit-status');
  loading.append(make('p','Menunggu peta distrik.'),button('Muat ulang peta',()=>void remote({action:'snapshot'})));
  root.append(loading);
  return;
 }
 const scene=make('div',undefined,'district-scene-inner');scene.dataset.region=regionKey(selectedDistrict);scene.style.setProperty('--district-scale',String(districtZoom/36));const land=make('div',undefined,'district-land');
 for(let i=0;i<10;i++){
  const tower=towers.find(t=>t.slot===i);
  const plot=make('div',undefined,'district-plot');
  plot.dataset.slot=String(i);
  if(tower){
   const own=tower.id===local.id;
   const visit=()=>own?changeScale('tower'):inspect(tower);
   const entry=tower.rooms.find(r=>r.active&&r.f===0&&roomType(r.type)?.kind==='entry');
   if(entry){
    plot.classList.add('has-entry');
    const x=Math.ceil(SHELL_PADDING.left*districtZoom/SHELL_UNIT)+Math.max(0,...tower.rooms.filter(transitWingRoom).map(r=>-r.x*districtZoom+STREET_WING_OFFSET*districtZoom/SHELL_UNIT))+(entry.x+(roomType(entry.type)?.width??1)/2)*districtZoom;
    plot.style.setProperty('--district-door-x',x+'px');
   }
   plot.style.minWidth=`${Math.max(136,tower.land*districtZoom)}px`;
   const artButton=button('',visit);
   artButton.className='tower-art-button';
   artButton.setAttribute('aria-label',`Lihat gedung ${tower.identity.name}`);
   artButton.append(visualTower(tower));
   if(tower.seasonChampion){
    const medal=emblemImage(ICON_ROOT+'piala.png');
    medal.className='season-roof-trophy';
    medal.alt='Juara gedung musim lalu';
    artButton.append(medal);
   }
   const signButton=button('',visit);
   signButton.className='district-building-sign';
   signButton.title=tower.identity.name;
   signButton.setAttribute('aria-label',own?`Buka ${tower.identity.name}`:`Kunjungi ${tower.identity.name}`);
   signButton.style.setProperty('--building-sign-color',tower.identity.color);
   signButton.append(buildingSign(tower));
   plot.append(artButton);
   const signs=make('div',undefined,'district-plot-signs');
   signs.append(signButton);
   if(tower.likes!==undefined)signs.append(loveBoard(tower,setMallLike));
   plot.append(signs);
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
  row.append(tile);
 }
 square.append(squareHeading,row);
 plaza.append(platform,square);
 land.append(make('div',undefined,'district-frontage'));
 land.querySelector('[data-slot="4"]')!.after(plaza);
 const street=make('div',undefined,'district-street');scene.append(land,street);strip.append(scene);const updateSky=()=>{scene.style.setProperty('--sky-offset',strip.scrollLeft+'px');scene.style.setProperty('--sky-width',strip.clientWidth+'px');};strip.addEventListener('scroll',updateSky,{passive:true});root.append(strip);
 requestAnimationFrame(()=>{if(!strip.isConnected)return;updateSky();});
 const roomPoint=(t:PublicTower,r:Room)=>{const plot=land.querySelector<HTMLElement>(`[data-slot="${t.slot}"]`),canvas=plot?.querySelector<HTMLCanvasElement>('canvas');if(!canvas)return null;const rect=canvas.getBoundingClientRect(),base=scene.getBoundingClientRect(),scale=districtZoom/SHELL_UNIT,sx=scene.offsetWidth/(base.width||1),sy=scene.offsetHeight/(base.height||1);return {x:(rect.left-base.left)*sx+Number(canvas.dataset.shellOffset??0)+(r.x+(roomType(r.type)?.width??1)/2-streetWingOffset(r)/SHELL_UNIT)*districtZoom,y:(rect.top-base.top)*sy+Math.ceil(SHELL_PADDING.top*scale)+Math.max(1,t.height)*districtZoom};};
 const door=(t:PublicTower)=>{const entry=t.rooms.find(r=>r.active&&r.f===0&&roomType(r.type)?.kind==='entry');return entry?roomPoint(t,entry):null;};
 const transit=mountDistrictTransit({scene,land,plaza,street,platform,towers,roomPoint,door,zoom:districtZoom/36,destination:selectedDistrict});
 stopDistrictTransit=transit.stop;
 transit.start();
 const host=$('statisticsFlows');
 if(home&&online)mountDistrictTraffic({host,scene,street,strip,spriteSize:Math.round(32*districtZoom/36),towers,history:v?.mobility??[],policy:v?.mobilityPolicy,people:v?.people,own:local.id,scope:local.id+':'+selectedDistrict,now:v?.now??Date.now(),nextAt:v?.me?.economy.nextAt,dayLengthMs:v?.me?.economy.dayLengthMs,door,showMap:()=>document.dispatchEvent(new Event('plaza:statistics-map')),
  inspect:t=>{document.dispatchEvent(new Event('plaza:statistics-map'));if(t.id===local.id)changeScale('tower');else inspect(t);},online});
}
function globe(root:HTMLElement,v:Projection|null){
 const comp=v?.competition, ranks=rankedDistricts(comp?.districts??[]), seasonal=rankedDistricts(comp?.districts??[],'seasonal');
 const pct=(n:number|null)=>n===null?'—':fmt(n)+'%';
 const signed=(n:number)=>`${n>0?'+':''}${fmt(n)}`;
 const players=(i:number)=>memberShares(comp?.players??[],comp?.districts??[],i);
 const banner=make('header',undefined,'rival-globe-head');const title=make('div',undefined,'rival-globe-title');title.append(emblemImage(ICON_ROOT+'globe.png'),make('div','Persaingan global · Globe'));banner.append(title);
 if(comp){const season=make('span',`Musim ${comp.season} · berakhir ${new Date(comp.ends).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}`,'rival-season');banner.append(season,seasonButton(comp));}root.append(banner);
 const layout=make('div',undefined,'planet-layout rival-world'),stage=make('div',undefined,'rival-map-stage'),map=make('div',undefined,'planet-map');
 const composition=globeComposition(window.innerWidth<701&&window.innerHeight>window.innerWidth);const {w:mapW,h:mapH,positions,extent}=composition;map.style.setProperty('--globe-ratio',String(mapW/mapH));map.style.aspectRatio=`${mapW}/${mapH}`;const canvas=artCanvas(mapW*2,mapH*2,c=>{c.scale(2,2);globeOcean(c,mapW,mapH);c.resetTransform();},'planet-art');map.append(canvas);const shine=make('div',undefined,'planet-water-shine');shine.setAttribute('aria-hidden','true');map.append(shine);
 const info=make('section',undefined,'planet-profile rival-details');info.id='rivalDetail';const buttons:HTMLButtonElement[]=[], nodes:HTMLElement[]=[];
 const statistics=button('Statistik Antardistrik',()=>document.dispatchEvent(new CustomEvent('plaza:statistics',{detail:{page:'compare',district:globeSelected}})));
 statistics.prepend(gameIcon('overview'));banner.append(statistics);
 const islands=Promise.all(DISTRICTS.map((_,i)=>imageFor(immersionPath('island',i))));
 function repaint(){const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(2,0,0,2,0,0);globeOcean(ctx,mapW,mapH);ctx.resetTransform();void islands.then(images=>{if(!canvas.isConnected)return;ctx.setTransform(2,0,0,2,0,0);for(const [i,pos] of positions.entries()){const im=images[i];const r={x:pos[0],y:pos[1]};const w=extent,h=w*120/144;const x=r.x-w/2,y=r.y-h*.49;if(im)ctx.drawImage(im,x,y,w,h);else{ctx.fillStyle=WORLD_REGIONS[i].grass;ctx.beginPath();ctx.ellipse(r.x,r.y,w*.44,h*.29,0,0,Math.PI*2);ctx.fill();}const s=comp?.skyline.find(k=>k.district===i);const towers=s?.buildings.filter(b=>b.height>0&&b.land>0)??[];const width=Math.min(55,w*.43),ground=r.y+extent*.155;for(const t of miniatureLayout(towers,width)){const tx=r.x-width/2+t.x,bw=t.w,bh=t.h,top=ground-bh;ctx.fillStyle='#685447';ctx.fillRect(Math.round(tx),Math.round(top),bw,bh);ctx.fillStyle='#d5bd96';ctx.fillRect(Math.round(tx)+1,Math.round(top)+1,Math.max(1,bw-2),Math.max(1,bh-1));ctx.fillStyle='#e6d3ad';ctx.fillRect(Math.round(tx)-1,Math.round(top)-1,bw+2,1);ctx.fillStyle='#fbe7ae';for(let yy=top+3;yy<ground-1;yy+=Math.max(2,t.floorStep))for(let xx=tx+2;xx<tx+bw-1;xx+=3)ctx.fillRect(xx,yy,1,1);}if(s?.completed.length){for(const [j,id] of s.completed.entries()){ctx.save();ctx.translate(r.x-w*.16+j*13,r.y-9);ctx.scale(.079,.079);drawLandmark(ctx,id,'complete',i);ctx.restore();}}}ctx.resetTransform();});}

 function openMember(player:RankRow,i:number,percent:number|null){showPublicProfile(player.playerProfile,player.name,`${DISTRICTS[i].name} · ${player.values.height} lantai · ${fmt(player.values.population)} jiwa · Skor ${fmt(player.overall)} · Musim ${signed(player.seasonal)} · Kontribusi anggota ${pct(percent)}`);}
 function select(i:number){globeSelected=i;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));nodes.forEach((n,j)=>n.classList.toggle('is-selected',i===j));info.replaceChildren();info.scrollTop=0;const d=DISTRICTS[i],s=comp?.skyline.find(x=>x.district===i),rank=ranks.find(x=>x.row.district===i);info.style.setProperty('--district-color',d.color);
 const header=make('header',undefined,'rival-detail-title');const logo=districtImage('icon',i);const heading=make('div');heading.append(make('h3',d.name),make('small',rank?`Peringkat #${rank.rank} · ${v?.me?.district===i?'Distrik Anda':'Distrik rival'}`:'Profil distrik'));header.append(logo,heading);if(districtWon(comp?.lastAward,i)){const trophy=emblemImage(ICON_ROOT+'piala.png');trophy.title='Pemenang musim terakhir';header.append(trophy);}info.append(header);
 if(v?.me?.status==='active'){const visit=iconButton(v.me.district===i?'Masuk distrik saya':'Kunjungi distrik '+d.name,'distrik',()=>openDistrict(i));visit.classList.add('district-visit-action');info.append(visit);}
 if(!s||!rank){info.append(make('p','Statistik dan anggota tersedia setelah bergabung ke dunia online.','world-note'));return;}
 const r=rank.row, stats=make('div',undefined,'rival-stat-grid');for(const [l,val] of [['Skor distrik',fmt(r.overall)],['Skor musim',signed(r.seasonal)],['Anggota',`${players(i).length}/10`],['Peringkat musim',`#${seasonal.find(x=>x.row.district===i)?.rank??'—'}`]]){const b=make('div');b.append(make('small',l),make('strong',val));stats.append(b);}const jump=make('nav',undefined,'rival-detail-nav');jump.setAttribute('aria-label','Rincian distrik');for(const [label,target] of [['Ringkasan','.rival-stat-grid'],['Anggota','.rival-roster'],['Rival','.rival-comparison']]){const b=button(label,()=>info.querySelector(target)?.scrollIntoView({block:'start',behavior:'auto'}));jump.append(b);}info.append(jump,stats);
 const rates=make('section',undefined,'rival-rate');const currency=districtCurrency(i);
 const currencyTitle=make('h4',currency.name+' · '+currency.code,'currency-exchange-heading');currencyTitle.prepend(currencyIcon(currency));rates.append(currencyTitle);const rate=s.rate,own=v?.me?comp?.skyline.find(x=>x.district===v.me!.district)?.rate:undefined;
 if(Number.isFinite(rate)&&rate>0){rates.append(make('strong',`1 G = ${formatCurrency(rate,currency)}`),make('p',`100 ${currency.code} = ${(100/rate).toLocaleString('id-ID',{maximumFractionDigits:3})} G · sebelum biaya 7%.`));if(own&&own>0&&i!==v?.me?.district){const diff=(own/rate-1)*100;rates.append(make('small',Math.abs(diff)<.05?'Setara dengan Lokal distrik Anda.':`${fmt(Math.abs(diff))}% ${diff>0?'lebih kuat':'lebih lemah'} dari Lokal distrik Anda.`));}if(!s.buildings.length)rates.append(make('small','Distrik kosong · kurs dasar sistem.'));}else rates.append(make('p','Kurs belum tersedia dari server.'));info.append(rates);
 const rival=make('section',undefined,'rival-comparison');rival.append(make('h4','Persaingan distrik'));const near=ranks.filter(x=>x.row.district!==i).sort((a,b)=>Math.abs(a.row.overall-r.overall)-Math.abs(b.row.overall-r.overall)||a.rank-b.rank);const ownRival=near.find(x=>x.row.district===v?.me?.district);const others=ownRival?[ownRival,...near.filter(x=>x!==ownRival).slice(0,1)]:near.slice(0,2);
 for(const other of others){const delta=r.overall-other.row.overall,b=button('',()=>select(other.row.district));b.className='rival-compare-row';const desc=make('span');desc.append(make('strong',DISTRICTS[other.row.district].name),make('small',`#${other.rank} · ${fmt(other.row.overall)} poin${other.row.district===v?.me?.district?' · Anda':''}`));const gap=make('span',Math.abs(delta)<1e-8?'Setara':`${delta>0?'Unggul':'Tertinggal'} ${fmt(Math.abs(delta))}`);gap.className=delta>0?'rival-positive':delta<0?'rival-negative':'';b.append(districtImage('icon',other.row.district),desc,gap);rival.append(b);}
 const roster=make('section',undefined,'rival-roster'),members=players(i);roster.append(make('h4',`Kontribusi pemain · ${members.length}/10`),make('p','Bagian skor anggota: tinggi, populasi, transaksi dan pengembangan. Prestise proyek bersama tidak dibagi.','rival-explain'));
 const bar=make('div',undefined,'rival-share-bar');const palette=['#d29d49','#6899bc','#80a56e','#a57eb8','#c88578','#83bcb0','#b9a06e','#7890bd','#b982a0','#98a66a'];for(const [j,m] of members.entries()){if(m.percent===null||m.percent<=0)continue;const part=make('span');part.style.width=`${m.percent}%`;part.style.background=palette[j%palette.length];part.title=`${m.player.name}: ${pct(m.percent)}`;bar.append(part);}if(bar.childElementCount){bar.setAttribute('aria-label','Distribusi kontribusi pemain');roster.append(bar);}
 const head=make('div',undefined,'rival-row rival-heading');head.append(make('span','Pemain'),make('span','Skor'),make('span','Kontrib.'));if(members.length)roster.append(head);
 for(const [j,m] of members.entries()){const player=m.player,row=make('div',undefined,'rival-row');const who=button('',()=>openMember(player,i,m.percent));who.className='rival-member';const identity=make('span');identity.append(make('strong',player.name),make('small',`Global #${1+comp!.players.filter(x=>x.overall>player.overall).length} · Musim ${signed(player.seasonal)}`));const photo=avatar(player.playerProfile);photo.style.setProperty('--avatar-ring',palette[j%palette.length]);who.append(photo,identity);row.append(who,make('strong',fmt(player.overall)),make('strong',pct(m.percent)));roster.append(row);}if(!members.length)roster.append(make('p','Belum ada anggota aktif.'));else if(members.every(m=>m.percent===null))roster.append(make('p','Belum ada aktivitas yang menghasilkan kontribusi.'));info.append(roster,rival);
 const details=make('details',undefined,'rival-more');details.append(make('summary','Statistik & landmark'),artCanvas(280,126,c=>drawSkyline(c,s.buildings,i,s.completed),'public-skyline'));const stats2=make('div',undefined,'rival-stat-grid');for(const [l,val] of [['Penduduk',fmt(r.values.population)],['Tinggi total',`${fmt(r.values.height)} lt.`],['Transaksi harian',fmt(r.values.economy)],['Prestise',`${s.completed.length}/3`]]){const box=make('div');box.append(make('small',l),make('strong',val));stats2.append(box);}details.append(stats2);const projects=make('div',undefined,'planet-projects');for(const def of PROJECTS)if(s.completed.includes(def.id)){const item=make('span',undefined,'globe-landmark');item.append(artCanvas(160,100,c=>drawLandmark(c,def.id,'complete',i),'landmark-scene'),make('small',def.name));projects.append(item);}if(!projects.childElementCount)projects.append(make('span','Belum ada landmark selesai'));details.append(projects);info.append(details);
 }
 for(const [i,d] of DISTRICTS.entries()){const pos=positions[i],node=make('div',undefined,'rival-island-node');node.style.left=`${pos[0]/mapW*100}%`;node.style.top=`${pos[1]/mapH*100}%`;node.style.setProperty('--district-color',d.color);nodes.push(node);if(v?.me?.district===i)node.classList.add('is-own');
 const group=make('div',undefined,'rival-island-avatars');const members=players(i);for(const m of members){const b=button('',()=>{select(i);openMember(m.player,i,m.percent);});b.className='rival-avatar-pin';b.setAttribute('aria-label',`${m.player.name} · ${d.name} · kontribusi ${pct(m.percent)}`);b.title=`${m.player.name} · ${pct(m.percent)}`;b.append(avatar(m.player.playerProfile));group.append(b);}node.append(group);
 const b=button('',()=>select(i));b.className='rival-island-label';b.setAttribute('aria-label',`Pilih distrik ${d.name}`);const ranking=ranks.find(x=>x.row.district===i),s=comp?.skyline.find(x=>x.district===i);const line=make('span',undefined,'rival-island-name');line.append(districtImage('icon',i),make('strong',d.name));if(ranking){const leader=ranking.rank===1&&ranking.row.overall>0&&ranks.filter(x=>x.rank===1).length===1;line.append(make('span',`${leader?'♛ ':''}#${ranking.rank}`,'rival-island-rank'));}b.append(line);const meta=make('span',undefined,'rival-island-meta');meta.append(make('span',ranking?`${fmt(ranking.row.overall)} poin`:'—'),make('span',`${members.length}/10`));b.append(meta);if(ranking){const season=make('span',`Musim ${signed(ranking.row.seasonal)}`,'rival-island-season');season.dataset.trend=ranking.row.seasonal<0?'negative':ranking.row.seasonal>0?'positive':'neutral';b.append(season);}if(s&&Number.isFinite(s.rate)&&s.rate>0)b.append(make('span',`1 G = ${formatCurrency(s.rate,districtCurrency(i))}`,'rival-island-rate'));if(members[0]?.percent!=null)b.append(make('span',`Kontrib. teratas ${pct(members[0].percent)}`,'rival-island-top'));node.append(b);buttons.push(b);map.append(node);}
 stage.append(map);const more=button('Lihat rincian distrik ↓',()=>info.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));more.className='rival-mobile-detail';stage.append(more);layout.append(stage,info);root.append(layout);repaint();select(globeSelected);
}

export function renderWorldRanks(root:HTMLElement,v:Projection|null){root.replaceChildren();const c=v?.competition;root.append(make('h2','Kompetisi & peringkat'));if(!c){root.append(make('p','Peringkat hanya tersedia dalam dunia online dengan backend Paket 05.'));return;}root.append(make('p',`Musim ${c.season} · berakhir ${new Date(c.ends).toLocaleString('id-ID')} · baseline ${new Date(c.baselineAt).toLocaleString('id-ID')}`,'world-note'));root.append(seasonButton(c));const filters=make('div',undefined,'rank-filters');const select=(opts:[string,string][],value:string,fn:(v:string)=>void)=>{const e=document.createElement('select');for(const [v,l] of opts){const o=document.createElement('option');o.value=v;o.textContent=l;e.append(o);}e.value=value;e.onchange=()=>fn(e.value);return e;};filters.append(select([['district','Antardistrik'],['local','Gedung satu distrik'],['global','Gedung global']],rankScope,x=>{rankScope=x;rankMetric='overall';renderWorldRanks(root,v);}),select([['overall','Permanen'],['seasonal','Pertumbuhan musim']],rankPeriod,x=>{rankPeriod=x;renderWorldRanks(root,v);}),select([['overall','Gabungan'],...METRICS.filter(k=>rankScope==='district'?['height','population','economy','development','prestige'].includes(k):k!=='prestige').map(k=>[k,labels[k]] as [string,string])],rankMetric,x=>{rankMetric=x;renderWorldRanks(root,v);}));root.append(filters);const rows=(rankScope==='district'?c.districts:c.players.filter(r=>rankScope==='global'||r.district===v?.me?.district)).slice();const val=(r:RankRow)=>rankMetric==='overall'?(rankPeriod==='overall'?r.overall:r.seasonal):((rankPeriod==='overall'?r.values:r.growth)[rankMetric as Metric]??0);rows.sort((a,b)=>val(b)-val(a)||a.name.localeCompare(b.name));const table=document.createElement('table');table.className='market-table';const tr=table.createTHead().insertRow();for(const h of ['#','Nama','Nilai']){const e=document.createElement('th');e.textContent=h;tr.append(e);}const body=table.createTBody();for(const [i,r] of rows.entries()){const tr=body.insertRow();tr.className=i<3?'rank-medal rank-'+(i+1):'rank-regular';tr.insertCell().textContent=String(i+1);const nameCell=tr.insertCell();if(rankScope!=='district'&&r.playerProfile){const b=button('',()=>showPublicProfile(r.playerProfile,r.name,`${DISTRICTS[r.district].name} · ${r.values.height} lantai · ${r.values.population} jiwa`));b.className='profile-link';b.setAttribute('aria-label','Lihat profil '+r.name);b.append(avatar(r.playerProfile));nameCell.append(b);}nameCell.append(document.createTextNode(rankScope==='district'?DISTRICTS[r.district].name:r.name));tr.insertCell().textContent=fmt(val(r));}root.append(table,make('p','Skor gabungan dan baseline musim adalah parameter beta; penghargaan hanya prestise, tanpa bonus uang.','world-note'));}
export function refreshWorld(force=false){if(current==='tower')return;const v=getView();if(current==='district'){const next=v?.me?.district??0,scope=getLocal().id+':'+next;if(scope!==districtScope){selectedDistrict=next;districtScope=scope;districtFocusPending=true;districtOptionsOpen=false;setOnlineBrowseDistrict(undefined);}}const signature=JSON.stringify(current==='globe'?[current,v?.competition?.districts,v?.competition?.players,v?.competition?.history,v?.competition?.skyline,v?.competition?.season,v?.competition?.lastAward,v?.competition?.archive,v?.me?.district]
  :[current,selectedDistrict,v?.visitDistrict,v?.competition,v?.me?.district,v?.projects,v?.mobility,v?.mobilityPolicy,v?.people?.shops,v?.me?.economy.nextAt,v?.me?.economy.dayLengthMs,getLocal(),districtZoom]);if(!force&&lastSignature===signature)return;lastSignature=signature;const root=$('worldContent');const activeControl=document.activeElement;
 const control=activeControl instanceof HTMLElement&&root.contains(activeControl)?activeControl.dataset.globeControl:undefined;
 stopDistrictTransit?.();stopDistrictTransit=undefined;const old=root.querySelector('.district-strip');const x=old?.scrollLeft??0,y=old?.scrollTop??0,atBottom=!old||old.scrollHeight-old.clientHeight-y<12;const overlay=$('worldOverlay'),pageY=overlay.scrollTop,oldRival=root.querySelector<HTMLElement>('.rival-details'),rivalY=oldRival?.scrollTop??0,rivalMore=oldRival?.querySelector<HTMLDetailsElement>('.rival-more')?.open??false;root.replaceChildren();if(current==='district')district(root,v);else globe(root,v);const strip=root.querySelector<HTMLElement>('.district-strip');if(strip){if(districtFocusPending){districtFocusPending=false;const plaza=strip.querySelector('.district-plaza');if(plaza)centerDistrict(strip,plaza);}else {strip.scrollLeft=old?x:districtScroll.x;strip.scrollTop=old?(atBottom?strip.scrollHeight:y):districtScroll.y;}}if(current==='globe'){const freshRival=root.querySelector<HTMLElement>('.rival-details');const details=freshRival?.querySelector<HTMLDetailsElement>('.rival-more');if(details)details.open=rivalMore;if(freshRival)freshRival.scrollTop=rivalY;}overlay.scrollTop=pageY;if(control)root.querySelector<HTMLElement>(`[data-globe-control="${control}"]`)?.focus({preventScroll:true});}
let portraitComposition=window.innerWidth<701&&window.innerHeight>window.innerWidth;
export function initWorldview(view:()=>Projection|null,local:()=>PublicTower,home:()=>void,visit:(t:PublicTower)=>void,leave:()=>void,own:()=>void){getView=view;getLocal=local;onTower=home;onVisit=visit;onLeaveTower=leave;onOwnTower=own;window.addEventListener('resize',()=>{const next=window.innerWidth<701&&window.innerHeight>window.innerWidth;if(next!==portraitComposition){portraitComposition=next;if(current==='globe')refreshWorld(true);}});document.querySelectorAll<HTMLButtonElement>('.world-nav button[data-scale]').forEach(b=>b.onclick=()=>{if(b.dataset.scale==='tower')onOwnTower();changeScale(b.dataset.scale as Scale);});$('visitClose').onclick=()=>$<HTMLDialogElement>('visitDialog').close();$('worldOverlay').addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();if(e.deltaY<0){if(current==='globe')openDistrict(globeSelected);else changeScale('tower');}else if(current==='district')changeScale('globe');},{passive:false});}
