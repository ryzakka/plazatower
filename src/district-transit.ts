import type {PublicTower} from './competition';
import type {Room} from './building';
import {regionKey} from './immersion';
import {civilianNpc,npcBackgroundPosition,NPC_ASSET} from './npc';
import {DISTRICTS} from './world';
import './district-transit.css';

const asset=(file:string)=>`${import.meta.env.BASE_URL}assets/district-transit/${file}.webp`;
const cycleMs=36_000;
const arrival=5_000;
const departure=14_000;
const boarding=11_000;
const stopsAt=20_500;
const leavesStop=24_000;
const npcSize=28;
const starts=new Map<number,number>();

interface Point {x:number;y:number}
interface Stop {x:number;door?:Point}
interface TransitView {
 scene:HTMLElement;
 land:HTMLElement;
 plaza:HTMLElement;
 street:HTMLElement;
 platform:HTMLElement;
 destination:number;
 towers:PublicTower[];
 roomPoint:(tower:PublicTower,room:Room)=>Point|null;
 door:(tower:PublicTower)=>Point|null;
}

const clamp=(value:number)=>Math.max(0,Math.min(1,value));
const progress=(time:number, from:number, to:number)=>clamp((time-from)/(to-from));
const lerp=(from:number,to:number,t:number)=>from+(to-from)*t;

function tiles(name:string,files:string[]){
 const row=document.createElement('div');
 row.className=name;
 row.setAttribute('aria-hidden','true');
 for(const file of files){
  const img=document.createElement('img');
  img.src=asset(file);
  img.alt='';
  img.draggable=false;
  row.append(img);
 }
 return row;
}

export function districtPlatform(){
 const platform=document.createElement('section');
 platform.className='district-rail-platform';
 const title=document.createElement('h3');
 title.textContent='Stasiun Induk';
 platform.append(title,tiles('district-platform-tiles',['peron-kiri','peron-tiket','peron-jadwal','peron-bangku','peron-tunggu','peron-kanan']));
 return platform;
}

function decoration(parent:HTMLElement,className:string){
 const item=document.createElement('span');
 item.className=className;
 item.setAttribute('aria-hidden','true');
 parent.append(item);
 return item;
}

function place(item:HTMLElement,x:number,y:number){
 item.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
}

export function mountDistrictTransit({scene,land,plaza,street,platform,destination,towers,roomPoint,door}:TransitView){
 const trainLayer=document.createElement('div');
 trainLayer.className='district-rail-layer';
 land.append(trainLayer);
 const supports=decoration(trainLayer,'district-rail-supports');
 const rails=decoration(trainLayer,'district-rail-line');
 const train=Array.from({length:3},()=>decoration(trainLayer,'district-train-unit'));

 const layer=document.createElement('div');
 layer.className='district-transfer-layer';
 scene.append(layer);
 const shelter=tiles('district-central-stop',['halte-kiri','halte-peta','halte-kanan']);
 const crosswalk=decoration(layer,'district-crosswalk');
 const labels=document.createElement('div');
 labels.className='district-rail-board';
 platform.prepend(labels);
 const service=document.createElement('span');
 service.className='district-train-service';
 labels.append(service);
 layer.append(shelter);

 const npcAtlas=`url("${import.meta.env.BASE_URL}assets/${NPC_ASSET}")`;
 const people=Array.from({length:6},(_,i)=>{
  const sprite=decoration(layer,'district-transfer-person');
  sprite.style.backgroundImage=npcAtlas;
  return {sprite,character:civilianNpc(i+destination*2)};
 });
 const routes=([-1,1] as const).map(side=>({
  side,
  angkot:decoration(layer,'district-angkot'),
  sign:decoration(layer,'district-stop-sign'),
  stops:[] as Stop[],
 }));
 let exits:Partial<Record<-1|1,Point>>={};

 const origins=DISTRICTS.map((_,i)=>i).filter(i=>i!==destination);
 const first=starts.get(destination)??performance.now();
 starts.set(destination,first);
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let size={width:0,center:0,railY:0,streetY:0,scale:1,railLeft:0};
 let raf=0,lastTick=-Infinity,lastTrip=-1,lastText='';
 let from=origins[0],towards=origins[1];

 function measure(){
  const bounds=scene.getBoundingClientRect();
  const ground=street.getBoundingClientRect();
  const station=platform.querySelector('.district-platform-tiles')!.getBoundingClientRect();
  const plot=plaza.getBoundingClientRect();
  const landBounds=land.getBoundingClientRect();
  const sx=scene.offsetWidth/(bounds.width||1),sy=scene.offsetHeight/(bounds.height||1);
  const center=(plot.left+plot.width/2-bounds.left)*sx;
  const railY=(station.bottom-landBounds.top)*sy+1;
  const streetY=(ground.top-bounds.top)*sy;
  const scale=Math.min(.46,station.width*sx/840);
  size={width:scene.offsetWidth,center,railY,streetY,scale,railLeft:(landBounds.left-bounds.left)*sx};
  rails.style.top=`${Math.round(railY-6)}px`;
  const foundation=Math.max(1,Math.round(land.offsetHeight-railY-30));
  supports.style.top=`${Math.round(railY+7)}px`;
  supports.style.height=`${foundation}px`;
  supports.style.backgroundSize=`${Math.round(foundation*1.14)}px 100%`;
  place(shelter,center-shelter.offsetWidth/2,streetY+11-shelter.offsetHeight);
  place(crosswalk,center+shelter.offsetWidth/2+9,streetY);
  exits={};
  for(const t of towers){
   const point=door(t);
   if(!point)continue;
   const side=point.x<center?-1:1;
   const previous=exits[side];
   if(!previous||Math.abs(point.x-center)<Math.abs(previous.x-center))exits[side]=point;
  }
  for(const route of routes){
   route.stops=towers.flatMap(t=>t.rooms.flatMap(room=>{
    if(!room.active||room.f!==0||room.type!=='util_halte_kota')return [];
    const point=roomPoint(t,room);
    if(!point||(point.x-center)*route.side<50)return [];
    return [{x:point.x,door:door(t)??undefined}];
   }));
   if(route.stops.length)continue;
   const plot=land.querySelector<HTMLElement>(`[data-slot="${route.side===-1?1:8}"]`)!.getBoundingClientRect();
   route.stops.push({x:(plot.left+plot.width/2-bounds.left)*sx});
  }
 }

 function drawTrain(time:number){
  const {width,center,railY,railLeft,scale}=size;
  const direction=from<destination?1:-1;
  const runIn=progress(time,0,arrival);
  const runOut=progress(time,departure,departure+5_500);
  const start=direction===1?-260:width+260;
  const end=direction===1?width+260:-260;
  const x=time<arrival?lerp(start,center,1-(1-runIn)**2):lerp(center,end,runOut**2);
  const moving=time<arrival||time>departure;
  const step=moving?1+Math.floor(time/125)%4:0;
  const frameW=320*scale,frameH=128*scale;
  const y=railY-111*scale;
  train.forEach((unit,index)=>{
   const row=(index?2:0)+(direction===-1?1:0);
   const offset=[290,40,-252][index]*scale*direction;
   unit.style.width=`${frameW}px`;
   unit.style.height=`${frameH}px`;
   unit.style.backgroundSize=`${frameW*5}px ${frameH*4}px`;
   unit.style.backgroundPosition=`${-step*frameW}px ${-row*frameH}px`;
   unit.hidden=time>=departure+5_500;
   place(unit,x+offset-railLeft-frameW/2,y);
  });
 }

 function drawTransfers(time:number,trip:number,still:boolean){
  const {center,streetY,railY}=size;
  const railScreenY=railY+land.offsetTop;
  const sidewalk=streetY+12;
  const walkingFrame=Math.floor(time/145);
  routes.forEach((route,index)=>{
   const {side,angkot,sign,stops}=route;
   const stop=stops[trip%stops.length];
   const halt=center+side*35;
   const lane=streetY+(side===1?49:68);
   const park=stop.x+side*8;
   const leaving=progress(time,leavesStop,cycleMs);
   const outbound=progress(time,boarding,stopsAt);
   const x=time<leavesStop?lerp(halt,park,outbound):lerp(park,halt,leaving);
   const riding=time>boarding&&time<stopsAt||time>leavesStop;
   const direction=leaving>0?-side:side;
   const roadFrame=riding&&!still?1+Math.floor(time/135)%4:0;
   place(angkot,x-32,lane-30);
   angkot.style.backgroundPosition=`${-roadFrame*64}px ${direction<0?-35.2:0}px`;
   place(sign,stop.x-5,sidewalk-26);
   people.slice(index*3,index*3+3).forEach(({sprite,character},i)=>{
    const elapsed=time-i*280;
    const unload=progress(elapsed,arrival,8_000);
    const board=progress(elapsed,8_000,boarding);
    const transfer=i===0;
    const alight=progress(elapsed,stopsAt,leavesStop+900);
    const exit=transfer?stop.door:exits[side];
    const destinationX=exit?.x??(transfer?stop.x+side*42:center+side*(95+i*36));
    const destinationY=exit?Math.min(sidewalk,exit.y+5):sidewalk;
    let px=lerp(center+side*(22+i*9),halt+side*(i*11),unload);
    let py=lerp(railScreenY-3,sidewalk-i*3,unload);
    let pose:'front'|'back'|'left'|'right'=unload<1?'front':side===1?'right':'left';
    sprite.hidden=elapsed<arrival||elapsed>=(transfer?leavesStop+900:19_000)||(transfer&&elapsed>=boarding&&elapsed<stopsAt);
    if(transfer&&elapsed>=stopsAt){
     px=lerp(park,destinationX,alight);
     py=lerp(streetY+27,destinationY,alight);
     pose=destinationX<park?'left':'right';
    }else if(!transfer&&elapsed>=8_000){
     const walk=progress(elapsed,8_000,19_000);
     px=lerp(halt+side*i*11,destinationX,walk);
     py=lerp(sidewalk-i*3,destinationY,walk**3);
    }else if(transfer){
     px=lerp(px,halt,board);
     py=lerp(py,streetY+27,board);
     if(board===1||still)pose='front';
    }
    place(sprite,px-npcSize/2,py-npcSize);
    sprite.style.backgroundPosition=npcBackgroundPosition(character,still?'front':pose,npcSize,walkingFrame);
   });
  });
 }

 function frame(now:number){
  if(!scene.isConnected)return;
  if(now-lastTick>=40&&!document.hidden&&size.width){
   lastTick=now;
   const still=motion.matches;
   const elapsed=Math.max(0,now-first);
   const trip=still?0:Math.floor(elapsed/cycleMs);
   const time=still?9_500:elapsed%cycleMs;
   if(trip!==lastTrip){
    lastTrip=trip;
    from=origins[trip%origins.length];
    towards=origins[(trip+1)%origins.length];
    for(const unit of train)unit.style.backgroundImage=`url("${asset('kereta-'+regionKey(from))}")`;
   }
   const text=time<arrival?`Tiba dari ${DISTRICTS[from].name}`:time<departure?`Di peron · dari ${DISTRICTS[from].name}`:`Berangkat ke ${DISTRICTS[towards].name}`;
   if(text!==lastText){service.textContent=text;lastText=text;}
   drawTrain(time);
   drawTransfers(time,trip,still);
  }
  raf=requestAnimationFrame(frame);
 }

 const resize=new ResizeObserver(measure);
 resize.observe(scene);
 resize.observe(platform);
 return {
  start(){measure();raf=requestAnimationFrame(frame);},
  stop(){cancelAnimationFrame(raf);resize.disconnect();},
 };
}
