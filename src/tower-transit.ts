import {licensedStore} from './specialty-stores';
import {STREET_WING_OFFSET} from './building-shell';
import type * as Phaser from 'phaser';
import {roomType} from './catalog';
import type {Building,Room} from './building';
import {CITY_STOP,LARGE_TERMINAL,LEFT_TRANSIT_EDGE,TICKET_OFFICE,isBusTerminal,transitWingRoom} from './facilities';
import {civilianNpc,npcFrame,NPC_TEXTURE} from './npc';

type Pose='left'|'right'|'front'|'back';
export const streetFleet={
 angkot:{frameWidth:160,frameHeight:88,width:107,height:59},
 tram:{frameWidth:320,frameHeight:192,width:156,height:94},
 bus:{frameWidth:320,frameHeight:192,width:148,height:89},
} as const;
const billboardSkins={
 single:{key:'billboard-single',frame:[215,22,594,1495],width:78,height:196,labelY:-128,labelWidth:48},
 wide:{key:'billboard-wide',frame:[16,60,1054,1345],width:154,height:196,labelY:-118,labelWidth:118},
} as const;
const billboardSkin=(count:number)=>count>1?billboardSkins.wide:billboardSkins.single;
export function billboardLeft(b:Building,cell:number,owner:boolean,count:number){
 const wing=b.rooms.filter(transitWingRoom).map(r=>r.x);
 const left=owner?LEFT_TRANSIT_EDGE:Math.min(0,...wing);
 // The locked terminal price stays readable at low zoom and can extend beyond its plot.
 const gap=owner&&!wing.includes(LEFT_TRANSIT_EDGE)?106:10;
 return left*cell-(left<0?STREET_WING_OFFSET:0)-gap-billboardSkin(count).width;
}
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
 private vehicles:Phaser.GameObjects.Container;
 private insidePeople:Phaser.GameObjects.Container;
 private pedestrians:Phaser.GameObjects.Container;
 private billboard:Phaser.GameObjects.Container;
 private billboardArt:Phaser.GameObjects.Image;
 private billboardName:Phaser.GameObjects.Text;
 private billboardSignature='';
 private signature='';
 private trips=new Map<string,StreetTrip>();
 private ticket?:{person:Phaser.GameObjects.Image;x:number;character:number};
 private door=0;
 private right=0;
 constructor(private scene:Phaser.Scene,private cell:number){
  this.paving=scene.add.graphics().setDepth(.16);
  this.vehicles=scene.add.container().setDepth(4.92);
  this.glass=scene.add.graphics().setDepth(4.7);
  this.insidePeople=scene.add.container().setDepth(4.6);
  this.pedestrians=scene.add.container().setDepth(4.88);
  for(const {key,frame:[x,y,width,height]} of Object.values(billboardSkins)){
   if(scene.textures.exists(key))scene.textures.get(key).add('sign',0,x,y,width,height);
  }
  this.billboardArt=scene.add.image(0,0,'billboard-single','sign').setOrigin(.5,1);
  this.billboardName=scene.add.text(0,0,'',{align:'center',fontFamily:'system-ui',fontSize:'17px',color:'#392c3a',fontStyle:'bold'}).setOrigin(.5);
  this.billboard=scene.add.container(0,0,[this.billboardArt,this.billboardName]).setDepth(4.96).setVisible(false);
 }
 private person(character:number){
  return this.scene.add.image(0,0,NPC_TEXTURE,npcFrame(character,'front')).setOrigin(.5,1).setDisplaySize(48,48).setVisible(false);
 }
 draw(b:Building,active:(r:Room)=>boolean,owner:boolean,glassOn:boolean,hasTravelers:boolean,ads:readonly string[]=[]){
  const {cell}=this;
  this.drawBillboard(b,owner,ads);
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
  const left=LEFT_TRANSIT_EDGE*cell-STREET_WING_OFFSET-30-8*cell,roadEnd=(b.land+8)*cell;
  this.paving.clear();
  if(owner){
   const roadStart=left;
   this.paving.fillStyle(0xaa9480).fillRect(roadStart,0,roadEnd-roadStart,24);
   this.paving.fillStyle(0xe2c5a1).fillRect(roadStart,2,roadEnd-roadStart,17);
   for(let x=roadStart;x<roadEnd;x+=32)this.paving.lineStyle(1,0x8d7566,.48).lineBetween(x,2,x,18);
   this.paving.lineStyle(2,0x796958).lineBetween(roadStart,21,roadEnd,21);
   this.paving.fillStyle(0x494953).fillRect(roadStart,24,roadEnd-roadStart,112);
   this.paving.lineStyle(2,0x67616a).lineBetween(roadStart,135,roadEnd,135);
   for(let x=roadStart;x<roadEnd;x+=48)this.paving.fillStyle(0xe6d1a0,.7).fillRect(x,73,26,2);
   if(wings.some(r=>r.type===CITY_STOP)){
    for(const y of [99,113]){
     this.paving.lineStyle(3,0xa5a0a1).lineBetween(roadStart,y,roadEnd,y);
     this.paving.lineStyle(1,0x392e38).lineBetween(roadStart,y+2,roadEnd,y+2);
    }
   }
   if(glassOn){
    this.paving.fillStyle(0xb4a58f).fillRect(roadStart,136,roadEnd-roadStart,110);
    this.paving.fillStyle(0x9d9f7c).fillRect(roadStart,246,roadEnd-roadStart,2500);
    this.paving.lineStyle(2,0xe2c8a8).lineBetween(roadStart,140,roadEnd,140);
   }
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
 private drawBillboard(b:Building,owner:boolean,ads:readonly string[]){
  const names=ads.flatMap(id=>{const store=licensedStore(id);return store?[store.brand]:[];});
  const {key,width,height,labelY,labelWidth}=billboardSkin(names.length);
  const visible=names.length>0&&this.scene.textures.exists(key);
  this.billboard.setVisible(visible);
  if(!visible)return;
  this.billboard.setPosition(billboardLeft(b,this.cell,owner,names.length)+width/2,12);
  const label=names.join('\n');
  if(label===this.billboardSignature)return;
  this.billboardSignature=label;
  this.billboardArt.setTexture(key,'sign').setDisplaySize(width,height);
  this.billboardName.setY(labelY).setScale(1).setWordWrapWidth(labelWidth).setText(label);
  this.billboardName.setScale(Math.min(1,labelWidth/this.billboardName.width,58/this.billboardName.height));
 }
 update(now:number,motion:boolean){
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
