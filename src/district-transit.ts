import type {PublicTower} from './competition';
import {publicGateOpen,type PublicBuildingHours} from './building-hours';
import type {Room} from './building';
import {regionKey} from './immersion';
import {civilianNpc,npcBackgroundPosition,NPC_ASSET} from './npc';
import {DISTRICTS} from './world';
import {CITY_STOP,isBusTerminal} from './facilities';
import {transitImage,transitOrnamentImage,transitProp,transitTrains,type TransitRegion} from './district-transit-art';
import './district-transit.css';

const asset=(file:string)=>`${import.meta.env.BASE_URL}assets/district-transit/${file}.webp`;
const platformModules=['peron-kiri','peron-tengah','peron-tengah','peron-tengah','peron-kanan'] as const;
type TrainPart=keyof typeof transitTrains.komuter.komponen;
const cycleMs=42_000;
const arrival=5_000;
const departure=17_000;
const boarding=15_000;
const stopsAt=26_000;
const leavesStop=30_000;
const flightStart=7_200;
const flightEnd=11_800;
const walkEnds=24_000;
const starts=new Map<number,number>();

interface Point {x:number;y:number}
interface PublicEntrance {point:Point;clock?:PublicBuildingHours}
interface Stop {x:number;entrance?:PublicEntrance;vehicle?:'angkot'|'bus'|'tram'}
interface TransitView {
 scene:HTMLElement;
 land:HTMLElement;
 plaza:HTMLElement;
 street:HTMLElement;
 platform:HTMLElement;
 destination:number;
 zoom:number;
 towers:PublicTower[];
 roomPoint:(tower:PublicTower,room:Room)=>Point|null;
 door:(tower:PublicTower)=>Point|null;
}

const clamp=(value:number)=>Math.max(0,Math.min(1,value));
const progress=(time:number, from:number, to:number)=>clamp((time-from)/(to-from));
const lerp=(from:number,to:number,t:number)=>from+(to-from)*t;

export function districtPlatform(district:number,region:TransitRegion){
 const platform=document.createElement('section');
 platform.className='district-rail-platform';
 const title=document.createElement('h3');
 title.textContent='Stasiun Induk '+DISTRICTS[district].name;
 const bays=document.createElement('div');
 bays.className='district-platform-tiles';
 bays.setAttribute('aria-hidden','true');
 bays.append(...platformModules.map(name=>transitProp(name,region)));
 platform.append(title,bays);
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
 item.style.translate=`${Math.round(x)}px ${Math.round(y)}px`;
}

interface StationStairs {top:Point;middle:Point;lower:Point;foot:Point}
const stairSteps=(from:Point,to:Point,zoom:number)=>Math.max(1,Math.ceil((to.y-from.y)/(7*zoom)));
function stationStairPoint({top,middle,lower,foot}:StationStairs,t:number,zoom:number){
 if(t>=.46&&t<.54)return {x:lerp(middle.x,lower.x,progress(t,.46,.54)),y:middle.y};
 const reverse=t>=.54;
 const from=reverse?lower:top,to=reverse?foot:middle;
 const flight=reverse?progress(t,.54,1):progress(t,0,.46);
 const count=stairSteps(from,to,zoom);
 return {x:lerp(from.x,to.x,flight),y:lerp(from.y,to.y,Math.floor(flight*count)/count)};
}

export function mountDistrictTransit({scene,land,plaza,street,platform,destination,zoom,towers,roomPoint,door}:TransitView){
 const region=regionKey(destination);
 const frontage=land.querySelector<HTMLElement>('.district-frontage');
 const trainLayer=document.createElement('div');
 trainLayer.className='district-rail-layer';
 land.append(trainLayer);
 const supports=decoration(trainLayer,'district-rail-supports');
 const rails=decoration(trainLayer,'district-rail-line');
 const consists=Object.entries(transitTrains).map(([kind,design])=>{
  const node=decoration(trainLayer,'district-train');
  node.dataset.train=kind;
  const parts=design.urutanKeKanan as TrainPart[];
  const order=kind==='komuter'?[parts[0],parts[1],parts[1],parts[2]]:parts;
  const cars=order.map(part=>design.komponen[part]);
  node.append(...cars.map(car=>transitImage(car)));
  node.hidden=true;
  return {node,width:cars.reduce((sum,car)=>sum+car.width,0)+(cars.length-1)*3,height:design.garisRelY};
 });
 const longestTrain=Math.max(...consists.map(c=>c.width));

 const layer=document.createElement('div');
 layer.className='district-transfer-layer';
 scene.append(layer);
 const flights=[0,1].map(index=>{
  const panel=decoration(layer,'district-station-stairs district-station-flight');
  panel.append(transitOrnamentImage('segmen-tangga',region));
  if(index===0){
   panel.classList.add('district-station-flight--upper');
   panel.style.scale='-1 1';
  }
  return panel;
 });
 const landing=decoration(layer,'district-station-stairs district-station-landing');
 const npcSize=Math.round(32*zoom);
 const vanWidth=84*zoom,vanHeight=46.2*zoom;
 const shelter=document.createElement('div');
 shelter.className='district-central-stop';
 shelter.setAttribute('aria-hidden','true');
 shelter.append(transitProp('halte',region));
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
 let exits:Partial<Record<-1|1,PublicEntrance>>={};
 let stairs:StationStairs;
 for(const {sprite} of people){
  sprite.style.width=sprite.style.height=`${npcSize}px`;
  sprite.style.backgroundSize=`${20*npcSize}px ${20*npcSize}px`;
 }
 for(const {angkot} of routes){
  angkot.style.width=`${vanWidth}px`;
  angkot.style.height=`${vanHeight}px`;
  angkot.style.backgroundSize=`${vanWidth*5}px ${vanHeight*2}px`;
 }

 const origins=DISTRICTS.map((_,i)=>i).filter(i=>i!==destination);
 const first=starts.get(destination)??performance.now();
 starts.set(destination,first);
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let size={width:0,center:0,stationCenter:0,railY:0,streetY:0,railLeft:0,trainScale:1,shelterCenter:0};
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
  const stationCenter=(station.left+station.width/2-bounds.left)*sx;
  const railY=(station.bottom-landBounds.top)*sy+1;
  const streetY=(ground.top-bounds.top)*sy;
  const trainScale=Math.min(.48*zoom,station.width*sx*.96/longestTrain);
  const shelterCenter=center+plot.width*sx*.12;
  size={width:scene.offsetWidth,center,stationCenter,railY,streetY,trainScale,shelterCenter,railLeft:(landBounds.left-bounds.left)*sx};
  rails.style.top=`${Math.round(railY-6)}px`;
  const foundation=Math.max(1,Math.round((frontage?.offsetTop??land.offsetHeight)-railY-7));
  supports.style.top=`${Math.round(railY+7)}px`;
  supports.style.height=`${foundation}px`;
  const pillarCount=Math.max(1,Math.floor(size.width/Math.max(146*zoom,foundation*1.2)));
  if(supports.childElementCount!==pillarCount){
   supports.replaceChildren(...Array.from({length:pillarCount},()=>transitOrnamentImage('pilar',region)));
  }
  for(const consist of consists){
   consist.node.style.width=consist.width*trainScale+'px';
   consist.node.style.height=consist.height*trainScale+'px';
   consist.node.style.gap=3*trainScale+'px';
  }
  const sidewalk=streetY+13*zoom;
  place(shelter,shelterCenter-shelter.offsetWidth/2,sidewalk-shelter.offsetHeight);
  place(crosswalk,shelterCenter+shelter.offsetWidth/2+12*zoom,streetY+27*zoom);
  const startY=(station.bottom-bounds.top)*sy-7*zoom;
  const groundY=streetY-4*zoom;
  const plazaWidth=plot.width*sx;
  const top={x:(station.right-bounds.left)*sx-plazaWidth*.19,y:startY};
  const middle={x:center+plazaWidth*.465,y:lerp(startY,groundY,.5)};
  const lower={x:center+plazaWidth*.42,y:middle.y};
  const foot={x:center+plazaWidth*.25,y:groundY};
  stairs={top,middle,lower,foot};
  // Place each sprite from its walkable bottom-left and top-right steps.
  for(const [index,left,right] of [[0,top,middle],[1,foot,lower]] as const){
   const width=(right.x-left.x)/.85,height=Math.abs(right.y-left.y)/.62;
   const panel=flights[index];
   panel.style.width=width+'px';
   panel.style.height=height+'px';
   place(panel,left.x-width*.07,Math.min(left.y,right.y)-height*.32);
  }
  landing.style.width=(middle.x-lower.x+4*zoom)+'px';
  place(landing,lower.x-2*zoom,middle.y);
  exits={};
  for(const t of towers){
   const point=door(t);
   if(!point)continue;
   const side=point.x<center?-1:1;
   const previous=exits[side];
   if(!previous||Math.abs(point.x-center)<Math.abs(previous.point.x-center))exits[side]={point,clock:t.publicHours};
  }
  for(const route of routes){
   route.stops=towers.flatMap(t=>t.rooms.flatMap<Stop>(room=>{
    if(!room.active||room.f!==0||(room.type!==CITY_STOP&&!isBusTerminal(room.type)))return [];
    const point=roomPoint(t,room);
    if(!point||(point.x-center)*route.side<50)return [];
    const exit=door(t);
    const stop={x:point.x,entrance:exit?{point:exit,clock:t.publicHours}:undefined};
    return room.type===CITY_STOP?[{...stop,vehicle:'angkot' as const},{...stop,vehicle:'tram' as const}]
     :[{...stop,vehicle:'bus' as const}];
   }));
   if(route.stops.length)continue;
   const plot=land.querySelector<HTMLElement>(`[data-slot="${route.side===-1?1:8}"]`)!.getBoundingClientRect();
   route.stops.push({x:(plot.left+plot.width/2-bounds.left)*sx});
  }
 }

 function drawTrain(time:number,trip:number){
  const {width,stationCenter,railY,railLeft,trainScale}=size;
  const direction=from<destination?1:-1;
  const runIn=progress(time,0,arrival);
  const runOut=progress(time,departure,departure+5_500);
  const margin=longestTrain*trainScale/2+32;
  const start=direction===1?-margin:width+margin;
  const end=direction===1?width+margin:-margin;
  const x=time<arrival?lerp(start,stationCenter,1-(1-runIn)**2):lerp(stationCenter,end,runOut**2);
  const active=consists[trip%consists.length];
  for(const {node} of consists)node.hidden=node!==active.node||time>=departure+5_500;
  active.node.style.scale=direction+' 1';
  place(active.node,x-railLeft-active.width*trainScale/2,railY-active.height*trainScale);
 }

 function drawTransfers(time:number,trip:number,still:boolean,now:number){
  const {center,stationCenter,streetY,shelterCenter}=size;
  const sidewalk=streetY+13*zoom;
  const curb=streetY+27*zoom;
  const walkingFrame=Math.floor(time/145);
  routes.forEach(({side,angkot,sign,stops},index)=>{
   const stop=stops[trip%stops.length];
   const vehicle=stop.vehicle??'angkot';
   const width=vehicle==='angkot'?vanWidth:116*zoom;
   const height=vehicle==='angkot'?vanHeight:70*zoom;
   angkot.style.width=`${width}px`;
   angkot.style.height=`${height}px`;
   angkot.style.backgroundSize=`${width*5}px ${height*2}px`;
   angkot.style.backgroundImage=`url("${asset(vehicle)}")`;
   sign.hidden=vehicle==='bus';
   const halt=shelterCenter+side*49*zoom;
   const park=stop.x;
   const back=progress(time,leavesStop,cycleMs);
   const outbound=progress(time,boarding,stopsAt);
   const x=time<leavesStop?lerp(halt,park,outbound):lerp(park,halt,back);
   const moving=time>boarding&&time<stopsAt||time>leavesStop;
   const direction=back>0?-side:side;
   const roadFrame=moving&&!still?1+Math.floor(time/135)%4:0;
   const tripPart=time<leavesStop?outbound:back;
   const pullingOut=Math.min(1,tripPart*8,(1-tripPart)*8);
   const wheel=streetY+(52+(side===1?8:28)*pullingOut)*zoom;
   place(angkot,x-width/2,wheel-height*.9);
   angkot.style.backgroundPosition=`${-roadFrame*width}px ${direction<0?-height:0}px`;
   place(sign,stop.x-sign.offsetWidth/2,sidewalk-sign.offsetHeight);
   people.slice(index*3,index*3+3).forEach(({sprite,character},i)=>{
    const elapsed=time-(index*3+i)*300;
    const transfer=i===0;
    const entrance=transfer?stop.entrance:exits[side];
    const exit=entrance?.point;
    const mayEnter=!!entrance&&(!entrance.clock||publicGateOpen(entrance.clock,now)===true);
    const endX=exit?.x??(transfer?stop.x+side*42*zoom:center+side*(135+i*36)*zoom);
    const footAt=flightEnd+900;
    const startX=stationCenter+side*(24+i*27)*zoom;
    const stairsAt=progress(elapsed,flightStart,flightEnd);
    let x=lerp(startX,stairs.top.x,progress(elapsed,arrival,flightStart));
    let y=stairs.top.y;
    let pose:'front'|'left'|'right'=startX>stairs.top.x?'left':'right';
    sprite.hidden=elapsed<arrival||elapsed>=(transfer?leavesStop+3200:walkEnds)||(transfer&&time>=boarding&&time<stopsAt);
    if(elapsed>=flightStart&&elapsed<flightEnd){
     const step=stationStairPoint(stairs,stairsAt,zoom);
     x=step.x;
     y=step.y;
     pose=stairsAt<.51?'right':'left';
    }else if(elapsed>=flightEnd){
     if(transfer&&time>=stopsAt){
      const walk=progress(elapsed,stopsAt+850,leavesStop+3200);
      x=lerp(park,endX,walk);
      y=lerp(curb,sidewalk,progress(elapsed,stopsAt,stopsAt+850));
      if(exit&&mayEnter)y=lerp(y,exit.y,progress(elapsed,leavesStop+1100,leavesStop+3200));
      pose=endX<park?'left':'right';
     }else{
      const waitX=halt+side*5*zoom;
      const target=transfer?waitX:endX;
      const walk=progress(elapsed,footAt,transfer?13_700:walkEnds);
      x=lerp(stairs.foot.x,target,walk);
      y=lerp(stairs.foot.y,sidewalk,progress(elapsed,flightEnd,footAt));
      if(transfer)y=lerp(y,curb,progress(time,14_350,boarding));
      else if(exit&&mayEnter)y=lerp(y,exit.y,progress(elapsed,21_000,walkEnds));
      pose=transfer&&elapsed>=13_700?'front':target<stairs.foot.x?'left':'right';
     }
    }
    place(sprite,x-npcSize/2,y-npcSize);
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
   const time=still?13_900:elapsed%cycleMs;
   if(trip!==lastTrip){
    lastTrip=trip;
    from=origins[trip%origins.length];
    towards=origins[(trip+1)%origins.length];
   }
   const text=time<arrival?`Tiba dari ${DISTRICTS[from].name}`:time<departure?`Di peron · dari ${DISTRICTS[from].name}`:`Berangkat ke ${DISTRICTS[towards].name}`;
   if(text!==lastText){service.textContent=text;lastText=text;}
   drawTrain(time,trip);
   drawTransfers(time,trip,still,Date.now());
  }
  raf=requestAnimationFrame(frame);
 }

 const resize=new ResizeObserver(measure);
 resize.observe(scene);
 resize.observe(platform);
 resize.observe(shelter);
 return {
  start(){measure();raf=requestAnimationFrame(frame);},
  stop(){cancelAnimationFrame(raf);resize.disconnect();},
 };
}
