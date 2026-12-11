import {ExteriorSigns} from './exterior-signs';
import {exteriorLayout} from './exterior-layout';
import type {ExteriorSettings} from './exterior-catalog';
import {STREET_WING_OFFSET} from './building-shell';
import type * as Phaser from 'phaser';
import {roomType} from './catalog';
import type {Building,Room} from './building';
import {CITY_STOP,LARGE_TERMINAL,LEFT_TRANSIT_EDGE,TICKET_OFFICE,isBusTerminal,transitWingRoom} from './facilities';
import {civilianNpc,npcFrame,NPC_TEXTURE} from './npc';
import {streetLampPower,type Atmosphere} from './atmosphere';
import {cameraBounds} from './tower-atmosphere';

type Pose='left'|'right'|'front'|'back';
export const streetFleet={
 angkot:{frameWidth:160,frameHeight:88,width:107,height:59},
 tram:{frameWidth:320,frameHeight:192,width:156,height:94},
 bus:{frameWidth:320,frameHeight:192,width:148,height:89},
} as const;
type Mode=keyof typeof streetFleet;
type RoadTrip=ReturnType<typeof roadTrip>;
type StreetTrip={mode:Mode;route:RoadTrip;lane:number;started:number;retiring?:number;vehicle:Phaser.GameObjects.Image;person:Phaser.GameObjects.Image;character:number;index:number};
const between=(a:number,b:number,p:number)=>a+(b-a)*p;
const phase=(n:number)=>Math.min(1,Math.max(0,n));
const center=(r:Room,cell:number)=>(r.x+.5)*cell;
const onFoot=16,inside=-9;
const dwell=3900;
const speeds={angkot:190,bus:165,tram:210};
export function roadTrip(left:number,stop:number,right:number,speed:number){
 const arrival=(stop-left)/speed*1000;
 const departure=arrival+dwell;
 const end=departure+(right-stop)/speed*1000;
 return {left,stop,right,arrival,departure,end,cycle:Math.max(end,arrival+26000)+1800};
}
// Cruise through most of the segment and ease to a stop on the final stretch.
const easeToStop=(p:number)=>p<.8?p/.9:1-(1-p)**2/.36;
export function roadVehicle(route:RoadTrip,elapsed:number){
 const remainder=elapsed%route.cycle;
 const t=remainder<0?remainder+route.cycle:remainder;
 const parked=t>=route.arrival&&t<=route.departure;
 // Slow down near the stop and accelerate on leaving. The wrap happens after the vehicle has cleared the road.
 const x=t<route.arrival?between(route.left,route.stop,easeToStop(t/route.arrival))
  :t>route.departure?between(route.right,route.stop,easeToStop(1-phase((t-route.departure)/(route.end-route.departure))))
  :route.stop;
 const alpha=t>=route.end?0:Math.min(phase(t/850),phase((route.end-t)/850));
 return {x,t,parked,alpha};
}
// Move at sidewalk depth first, then cross the door at its own x coordinate.
export function pavementWalker(stop:number,door:number,p:number,outbound=false){
 const at=outbound?1-p:p;
 const across=phase(at/.78),through=phase((at-.78)/(1-.78));
 const pose:Pose=through>0?(outbound?'front':'back'):((stop<door)!==outbound?'right':'left');
 return {x:between(stop,door,across),y:between(onFoot,inside,through),pose,outside:through<.7};
}

export class TowerFrontage {
 private paving:Phaser.GameObjects.Graphics;
 private glass:Phaser.GameObjects.Graphics;
 private wetStreet:Phaser.GameObjects.Graphics;
 private headlights:Phaser.GameObjects.Graphics;
 private vehicles:Phaser.GameObjects.Container;
 private insidePeople:Phaser.GameObjects.Container;
 private pedestrians:Phaser.GameObjects.Container;
 private readonly exterior:ExteriorSigns;
 private signature='';
 private trips=new Map<string,StreetTrip>();
 private ticket?:{person:Phaser.GameObjects.Image;x:number;character:number};
 private door=0;
 private right=0;
 private road={left:0,right:0};
 private promenade=false;
 private cityCars:Phaser.GameObjects.Image[]=[];
 constructor(private scene:Phaser.Scene,private cell:number,asset:(file:string)=>string){
  this.paving=scene.add.graphics().setDepth(.16);
  this.wetStreet=scene.add.graphics().setDepth(.171);
  this.headlights=scene.add.graphics().setDepth(.173);
  this.vehicles=scene.add.container().setDepth(4.92);
  this.glass=scene.add.graphics().setDepth(4.7);
  this.insidePeople=scene.add.container().setDepth(4.6);
  this.pedestrians=scene.add.container().setDepth(4.88);
  this.exterior=new ExteriorSigns(scene,asset);
 }
 private person(character:number){
  return this.scene.add.image(0,0,NPC_TEXTURE,npcFrame(character,'front')).setOrigin(.5,1).setDisplaySize(48,48).setVisible(false);
 }
 draw(b:Building,active:(r:Room)=>boolean,owner:boolean,glassOn:boolean,hasTravelers:boolean,ads:readonly string[]=[],exterior?:ExteriorSettings,promotion?:string){
  const {cell}=this;
  this.exterior.draw(exteriorLayout(b,cell,owner,ads,exterior,promotion));
  const wings=owner?b.rooms.filter(transitWingRoom):[];
  const lobby=b.rooms.find(r=>roomType(r.type)?.kind==='entry'&&active(r));
  const entryDoors=new Set(b.rooms.filter(r=>roomType(r.type)?.kind==='entry').map(r=>r.x));
  this.glass.clear();
  if(owner&&glassOn){
   for(const col of b.cells.filter(c=>c.f===0).map(c=>c.x)){
    const x=col*cell,door=entryDoors.has(col);
    const panel=(left:number,width:number)=>{
     this.glass.fillStyle(0x8bdcf0,.14).fillRect(left,-96,width,93);
     this.glass.lineStyle(2,0x7ca4aa,.72).strokeRect(left,-96,width,93);
     this.glass.lineStyle(3,0xe5faff,.32).lineBetween(left+5,-70,left+width-5,-91);
     this.glass.lineStyle(1,0xe5faff,.22).lineBetween(left+5,-63,left+width-5,-84);
    };
    if(door){
     panel(x+3,34);panel(x+cell-37,34);
     this.glass.fillStyle(0x406c75,.92).fillRect(x+37,-97,cell-74,6);
     this.glass.fillStyle(0xddc391,.8).fillRect(x+37,-5,cell-74,4);
    }else{
     panel(x+3,cell-6);
     this.glass.lineStyle(2,0x9ab9b8,.5).lineBetween(x+cell/2,-96,x+cell/2,-3);
    }
   }
  }
  const ticket=owner&&hasTravelers&&lobby?b.rooms.find(r=>{
   if(r.type!==TICKET_OFFICE||r.f!==0||!active(r))return false;
   const start=Math.min(r.x,lobby.x),end=Math.max(r.x,lobby.x);
   return b.cells.filter(c=>c.f===0&&c.x>=start&&c.x<=end).length===end-start+1;
  }):undefined;
  const ramps=wings.filter(active);
  const left=(owner?LEFT_TRANSIT_EDGE:-1)*cell-STREET_WING_OFFSET-30-8*cell,roadEnd=(b.land+8)*cell;
  this.road={left,right:roadEnd};
  this.promenade=owner&&glassOn;
  this.paving.clear();
  this.paving.fillStyle(0xaa9480).fillRect(left,0,roadEnd-left,24);
  this.paving.fillStyle(0xe2c5a1).fillRect(left,2,roadEnd-left,17);
  for(let x=left;x<roadEnd;x+=32)this.paving.lineStyle(1,0x8d7566,.48).lineBetween(x,2,x,18);
  this.paving.lineStyle(2,0x796958).lineBetween(left,21,roadEnd,21);
  this.paving.fillStyle(0x494953).fillRect(left,24,roadEnd-left,112);
  this.paving.lineStyle(2,0x67616a).lineBetween(left,135,roadEnd,135);
  for(let x=left;x<roadEnd;x+=48)this.paving.fillStyle(0xe6d1a0,.7).fillRect(x,73,26,2);
  if(wings.some(r=>r.type===CITY_STOP)){
   for(const y of [99,113]){
    this.paving.lineStyle(3,0xa5a0a1).lineBetween(left,y,roadEnd,y);
    this.paving.lineStyle(1,0x392e38).lineBetween(left,y+2,roadEnd,y+2);
   }
  }
  if(this.promenade){
   this.paving.fillStyle(0xb4a58f).fillRect(left,136,roadEnd-left,110);
   this.paving.fillStyle(0x9d9f7c).fillRect(left,246,roadEnd-left,2500);
   this.paving.lineStyle(2,0xe2c8a8).lineBetween(left,140,roadEnd,140);
  }
  const state=JSON.stringify([owner,b.land,lobby,ticket,ramps]);
  if(state===this.signature)return;
  this.signature=state;
  this.ticket?.person.destroy();
  this.ticket=undefined;
  if(!owner){
   for(const trip of this.trips.values()){trip.vehicle.destroy();trip.person.destroy();}
   this.trips.clear();
   return;
  }
  if(lobby)this.door=center(lobby,cell);
  this.right=(b.land+1.5)*cell;
  const now=Date.now();
  const wanted=new Set<string>();
  const add=(mode:Mode,x:number,lane:number,delay:number,person:number)=>{
   const key=`${mode}:${x}`;
   wanted.add(key);
   const current=this.trips.get(key);
   if(current){current.retiring=undefined;return;}
   const route=roadTrip(left,x,roadEnd,speeds[mode]);
   this.addTrip(key,mode,route,lane,now-route.arrival+delay,person);
  };
  for(const r of ramps){
   const middle=(r.x+1)*cell-STREET_WING_OFFSET;
   if(r.type===CITY_STOP){
    add('angkot',middle-30,58,1800,0);
    add('tram',middle+32,111,4600,1);
   }else if(isBusTerminal(r.type)){
    add('bus',middle+(r.type===LARGE_TERMINAL?78:0),78,2900,2);
    if(r.type===LARGE_TERMINAL)add('bus',middle-78,78,11800,3);
   }
  }
  for(const [key,trip] of this.trips){
   if(wanted.has(key)||trip.retiring!==undefined)continue;
   const elapsed=now-trip.started;
   trip.retiring=elapsed<0?now:trip.started+(Math.floor(elapsed/trip.route.cycle)+1)*trip.route.cycle;
  }
  if(ticket&&this.scene.textures.exists(NPC_TEXTURE)){
   const character=civilianNpc(4),person=this.person(character);
   this.insidePeople.add(person);
   this.ticket={person,x:center(ticket,cell),character};
  }
 }
 light(ambient:Atmosphere,lamps:readonly number[],fever:number,entry:number|undefined){
  const g=this.wetStreet.clear(),{left,right}=this.road;
  const wet=ambient.weather.wetness,night=ambient.night;
  const camera=this.scene.cameras.main,bounds=cameraBounds(camera);
  const from=Math.max(left,bounds.x-80),to=Math.min(right,bounds.x+bounds.width+80);
  this.exterior.light(ambient.light,fever);
  if(from>=to||bounds.y+bounds.height<=1)return;
  if(this.promenade&&bounds.y+bounds.height>136){
   g.fillStyle(0x172b42,night*.68+wet*.11).fillRect(from,136,to-from,Math.min(2610,bounds.y+bounds.height-136));
  }
  if(bounds.y>=136)return;
  g.fillStyle(0x18263b,night*.28+wet*.22).fillRect(from,24,to-from,112);
  g.fillStyle(0x596f94,wet*.28).fillRect(from,19,to-from,5);
  if(wet>.015){
   for(let i=Math.floor(from/91);i<=Math.ceil(to/91);i++){
    const shift=((i*17)%41+41)%41,x=i*91+shift;
    g.fillStyle(0xa8bcd2,wet*.18).fillRect(x,41+shift,24+shift,2).fillRect(x+18,112-shift,32,2);
    g.fillStyle(0x8ea6c4,wet*.1).fillRect(x-12,53+shift,70+shift,4);
   }
  }
  for(const [i,x] of lamps.entries()){
   if(x<from||x>to)continue;
   const power=streetLampPower(ambient.light,i);
   g.fillStyle(0xffd590,power*.19).fillEllipse(x,17,128,25);
   g.fillStyle(0xffe5b3,power*.32).fillEllipse(x,17,60,12);
   if(wet>.02)for(let j=0;j<11;j++){
    const y=27+j*8;
    g.fillStyle(0xffcf90,power*wet*(.31-j*.021)).fillRect(x-13+(j*7)%16,y,(15+j*3)%22+10,2+j%2);
   }
  }
  if(entry!==undefined&&fever>.02)g.fillStyle(0xffbe73,fever*.33).fillEllipse(entry,12,155,22);
 }
 private streetTraffic(now:number,motion:boolean,ambient:Atmosphere){
  const lights=this.headlights.clear(),camera=this.scene.cameras.main;
  const bounds=cameraBounds(camera),{left,right}=this.road;
  if(bounds.y>136||bounds.y+bounds.height<24||right<=left){for(const car of this.cityCars)car?.setVisible(false);return;}
  const wet=ambient.weather.wetness,light=ambient.light;
  const paint=(x:number,y:number,end:number,alpha:number)=>{
   if(alpha<.015||x<bounds.x-140||x>bounds.x+bounds.width+140)return;
   lights.fillStyle(0xffe8bd,alpha*.24).fillTriangle(x,y-14,x+end*70,y-8,x+end*70,y+8);
   lights.fillStyle(0xffe2a5,alpha*.62).fillRect(x-3,y-14,6,3);
   lights.fillStyle(0xf4c896,alpha*wet*.34).fillEllipse(x+end*30,y+6,60,5);
  };
  for(let i=0;i<3;i++){
   const texture='im-car-'+i%2;
   if(!this.scene.textures.exists(texture))continue;
   const car=this.cityCars[i]??=this.scene.add.image(0,0,texture).setOrigin(.5,1).setDisplaySize(82,35).setDepth(4.9);
   const direction=i===1?-1:1,period=31_000+i*6400;
   const t=motion?((now+i*10_400)%period)/period:(i+1)/4;
   const progress=phase(t/.87);
   const alpha=Math.min(phase(progress*14),phase((1-progress)*14))*(i===2?phase((ambient.traffic-.40)*2.1):1);
   const x=direction>0?between(left,right,progress):between(right,left,progress);
   const y=i===1?124:55;
   car.setPosition(x,y).setFlipX(direction<0).setTint(ambient.tint).setVisible(alpha>.02).setAlpha(alpha);
   paint(x+direction*35,y,direction,alpha*light);
  }
  for(const {vehicle} of this.trips.values())if(vehicle.visible)paint(vehicle.x+vehicle.displayWidth*.40,vehicle.y,1,vehicle.alpha*light);
 }
 private addTrip(key:string,mode:Mode,route:RoadTrip,lane:number,started:number,i:number){
  if(!this.scene.textures.exists('wing-'+mode)||!this.scene.textures.exists(NPC_TEXTURE))return;
  const {width,height}=streetFleet[mode],character=civilianNpc(i),person=this.person(character);
  const vehicle=this.scene.add.image(route.stop,lane,'wing-'+mode,0).setOrigin(.5,.85).setDisplaySize(width,height);
  this.vehicles.add(vehicle);this.pedestrians.add(person);
  this.trips.set(key,{mode,route,lane,started,vehicle,person,character,index:i});
 }
 private place(person:Phaser.GameObjects.Image,p:{x:number;y:number;outside:boolean;pose:Pose},character:number,time:number){
  const layer=p.outside?this.pedestrians:this.insidePeople;
  if(person.parentContainer!==layer)layer.add(person);
  person.setPosition(p.x,p.y).setFrame(npcFrame(character,p.pose,Math.floor(time/145))).setVisible(true);
 }
 update(now:number,motion:boolean,ambient:Atmosphere){
  this.exterior.update(now);
  for(const [key,trip] of this.trips){
   if(trip.retiring!==undefined&&(!motion||now>=trip.retiring)){
    trip.vehicle.destroy();trip.person.destroy();this.trips.delete(key);continue;
   }
   const eastEnd=this.right+this.cell*6.5;
   const cycles=Math.floor((now-trip.started)/trip.route.cycle);
   if(cycles>0&&trip.retiring===undefined&&trip.route.right!==eastEnd){
    trip.started+=cycles*trip.route.cycle;
    trip.route=roadTrip(trip.route.left,trip.route.stop,eastEnd,speeds[trip.mode]);
   }
   const {route,lane,started,vehicle,person,character,index}=trip,x=route.stop;
   const sample=roadVehicle(route,motion?now-started:route.arrival+3000);
   const t=(sample.t-route.arrival)/1000+3.4;
   vehicle.setPosition(sample.x,lane).setAlpha(sample.alpha).setVisible(sample.alpha>0)
    .setFrame(sample.parked?0:1+Math.floor(sample.t/125)%4);
   if(t>=3.7&&t<11.6){
    const step=phase((t-3.7)/.85);
    const p=step<1?{x,y:between(lane-10,onFoot,step),outside:true,pose:'back' as const}
     :pavementWalker(x,this.door,phase((t-4.55)/7));
    this.place(person,p,character,now);
   }else if(t>=11.6&&t<15){
    const inLobby=phase((t-11.6)/1.7);
    this.place(person,{x:this.door+32*(inLobby<=.5?inLobby*2:(1-inLobby)*2),y:inside,outside:false,pose:inLobby<.5?'right':'left'},character,now);
   }else if(t>=15&&t<29){
    const exit=index%2===0?LEFT_TRANSIT_EDGE*this.cell-this.cell*1.5:this.right;
    const walk=phase((t-15)/14);
    this.place(person,pavementWalker(exit,this.door,walk,true),character,now);
    person.setAlpha(Math.min(1,(29-t)*3));
   }else person.setVisible(false);
   if(t<15)person.setAlpha(1);
  }
  this.streetTraffic(now,motion,ambient);
  if(this.ticket){
   const {person,x,character}=this.ticket,t=motion?(now%15500)/1000:1.2;
   if(t>=12){person.setVisible(false);return;}
   const walking=t>=2.2;
   const p=t<6?{x:between(x,this.door,phase((t-2.2)/3.8)),y:inside,outside:false,
    pose:walking?(this.door<x?'left' as const:'right' as const):'back' as const}
    :pavementWalker((LEFT_TRANSIT_EDGE-1.5)*this.cell,this.door,phase((t-6)/6),true);
   this.place(person,p,character,now);
  }
 }
}
