import Phaser from 'phaser';
import {key,type Building,type Room} from './building';
import {roomType} from './catalog';
import {isDutyPost,planDutyRounds,sampleDuty,type DutyRound} from './duty-motion';
import {dutyNpc,NPC_TEXTURE,npcFrame,npcSeed} from './npc';
import {DEPOT,patrolOf,resourceKey,type Resources} from './resources';
import {doorMotion} from './tower-motion';
import type {FloorService} from './floor-services';
import {drawDust,drawPatrolLight} from './staff-effects';
import {GAME_ICONS} from './ui-icon-catalog';

const BROOM_TEXTURE='duty-broom';
const DROP_CONTACT=.6;
export function preloadDutyEffects(scene:Phaser.Scene,asset:(path:string)=>string){
 scene.load.image(BROOM_TEXTURE,asset(GAME_ICONS.clean));
}

type DutyWorker={
 round:DutyRound; started:number; signature:string; character:number;
 sprite:Phaser.GameObjects.Image; bag?:Phaser.GameObjects.Graphics; broom?:Phaser.GameObjects.Image; facing:number;
 sample?:ReturnType<typeof sampleDuty>;
};

export class TowerDuty {
 private readonly layer:Phaser.GameObjects.Container;
 private readonly particles:Phaser.GameObjects.Graphics;
 private readonly workers=new Map<string,DutyWorker>();
 private signature='';

 constructor(private scene:Phaser.Scene,private cell:number){
  this.layer=scene.add.container().setDepth(4.65);
  this.particles=scene.add.graphics().setDepth(4.64).setName('staff-action-particles');
 }

 people(){return this.workers.entries();}

 sync(building:Building,resources:Resources|undefined,active:(room:Room)=>boolean,canCollect:boolean,scope:string,day:number,floorServices:ReadonlyMap<number,FloorService>){
  const relevant=building.rooms.filter(room=>isDutyPost(room)||room.type===DEPOT||room.type==='lift'||roomType(room.type)?.height===2);
  const posts=relevant.filter(room=>isDutyPost(room)&&active(room));
  if(!resources||!posts.length||!this.scene.textures.exists(NPC_TEXTURE)){
   this.signature='';
   this.layer.removeAll(true);
   this.particles.clear();
   this.workers.clear();
   return;
  }
  const dirty=Object.keys(resources.floorWaste).filter(f=>resources.floorWaste[f]>0).sort((a,b)=>resources.floorWaste[b]-resources.floorWaste[a]||Number(a)-Number(b));
  const busy=[...floorServices].filter(([,service])=>service.crowd>0).sort(([a,x],[b,y])=>y.crowd-x.crowd||a-b).map(([floor])=>floor);
  const waste=[dirty,canCollect,canCollect?resources.lastCollected:undefined,day];
  const signature=JSON.stringify([scope,building.cells,relevant.map(room=>[room,active(room)]),posts.map(room=>patrolOf(resources,room)),waste,busy]);
  if(signature===this.signature)return;
  this.signature=signature;
  const rounds=planDutyRounds(building,resources,active,canCollect,busy);
  const next=new Set<string>(), now=Date.now();
  for(const round of rounds){
   const {post}=round,id=scope+':'+resourceKey(post);
   const signature=JSON.stringify([round.steps,round.repeat||round.steps.length===1?null:day]);
   next.add(id);
   const existing=this.workers.get(id);
   if(existing){
    if(signature!==existing.signature)Object.assign(existing,{round,signature,started:now});
    continue;
   }
   const cleaner=post.type==='clean',character=dutyNpc(cleaner?'cleaner':'guard',npcSeed(post));
   const sprite=this.scene.add.image(0,0,NPC_TEXTURE,npcFrame(character,'front'))
    .setOrigin(.5,1).setDisplaySize(49,49).setName(cleaner?'petugas-kebersihan':'satpam');
   this.layer.add(sprite);
   const bag=cleaner?this.scene.add.graphics().setName('kantong-sampah').setVisible(false):undefined;
   if(bag){
    bag.fillStyle(0x202627).fillEllipse(0,-6,15,12).fillTriangle(-5,-9,5,-9,0,-16);
    bag.lineStyle(1,0x84908a,.8).strokeEllipse(0,-6,15,12).lineBetween(-3,-11,3,-11);
    bag.fillStyle(0x5d7966).fillEllipse(-3,-6,4,6).fillRect(-1,-15,3,3);
    this.layer.add(bag);
   }
   const broom=cleaner&&this.scene.textures.exists(BROOM_TEXTURE)?
    this.scene.add.image(0,0,BROOM_TEXTURE).setDisplaySize(21,21).setName('sweep-broom').setVisible(false):undefined;
   if(broom)this.layer.add(broom);
   this.workers.set(id,{round,signature,started:now+((next.size-1)%4)*430,character,sprite,bag,broom,facing:1});
  }
  for(const [id,worker] of this.workers){
   if(next.has(id))continue;
   worker.sprite.destroy();
   worker.bag?.destroy();
   worker.broom?.destroy();
   this.workers.delete(id);
  }
 }

 update(now:number,motion:boolean,alphaAt:(floor:number)=>number,doors:Map<string,number>,night:number){
  this.particles.clear();
  const camera=this.scene.cameras.main;
  for(const worker of this.workers.values()){
   const {round,started,character,sprite,bag,broom}=worker;
   const p=sampleDuty(round,motion?now-started:0);
   worker.sample=p;
   const direction=p.leg?p.leg.b.x-p.leg.a.x:0;
   if(direction)worker.facing=Math.sign(direction);
   const facing=worker.facing,side=facing<0?'left':'right';
   const lift=p.kind==='lift'&&p.leg?doorMotion(p.p):undefined;
   if(lift&&p.leg){
    for(const [cell,opening] of [[p.leg.a,lift.source],[p.leg.b,lift.destination]] as const){
     const id=key(cell.x,cell.f);
     doors.set(id,Math.max(doors.get(id)??0,opening));
    }
   }
   const picking=p.action==='pickup',dropping=p.action==='drop',sweeping=p.action==='sweep';
   const works=picking||dropping||sweeping;
   const lean=works?Math.sin(p.progress*Math.PI):0;
   const x=(p.x+.5)*this.cell,y=-p.f*this.cell-5;
   const checking=p.action==='check';
   const pose=direction||works||checking&&night>.5?side:lift||checking&&p.progress<.7?'back':'front';
   const alpha=alphaAt(p.f),visible=alpha>0&&!lift?.hidden;
   sprite.setAlpha(alpha).setPosition(x,y+lean*3).setFrame(npcFrame(character,pose,p.leg?Math.floor(now/150):0)).setVisible(visible);
   const bagX=x+facing*12;
   if(bag){
    const bagAlpha=alphaAt(p.litterAt?.f??p.f);
    bag.setAlpha(bagAlpha);
    const height=picking?p.progress*15:dropping?Math.max(0,1-p.progress/DROP_CONTACT)*15:p.carrying?15+Math.sin(now/85)*1.5:0;
    if(p.litterAt)bag.setPosition((p.litterAt.x+.5)*this.cell+facing*12,-p.litterAt.f*this.cell-5).setVisible(bagAlpha>0);
    else bag.setPosition(bagX,y-height).setVisible(visible&&(picking||dropping||p.carrying));
   }
   const showBroom=visible&&motion&&sweeping;
   const swing=showBroom?Math.sin(p.progress*Math.PI*4):0;
   broom?.setPosition(x+facing*(13+swing*5),y-11).setFlipX(facing>0).setAngle(facing*swing*15).setAlpha(alpha).setVisible(showBroom);
   if(!visible||!motion||!camera.worldView.contains(x,y-16))continue;
   if(sweeping){
    const dust=(p.progress*2+.12)%1;
    if(dust<.55)drawDust(this.particles,x+facing*19,y-2,facing,dust/.55,alpha);
   }
   if(dropping&&p.progress>=DROP_CONTACT)drawDust(this.particles,bagX,y-2,0,(p.progress-DROP_CONTACT)/(1-DROP_CONTACT),alpha);
   if(round.post.type==='security'&&(checking||p.action==='walk'&&p.kind==='walk'&&direction)){
    const tilt=checking?Math.sin(p.progress*Math.PI*2)*9:4;
    drawPatrolLight(this.particles,x,y,facing,tilt,night,camera.zoom,alpha);
   }
  }
 }
}
