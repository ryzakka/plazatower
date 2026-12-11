import Phaser from 'phaser';
import {key,type Building,type Room} from './building';
import {roomType} from './catalog';
import {isDutyPost,planDutyRounds,sampleDuty,type DutyRound} from './duty-motion';
import {dutyNpc,NPC_TEXTURE,npcFrame,npcSeed} from './npc';
import {DEPOT,patrolOf,resourceKey,type Resources} from './resources';
import {doorMotion} from './tower-motion';
import type {FloorService} from './floor-services';

type DutyWorker={
 round:DutyRound; started:number; signature:string; character:number;
 sprite:Phaser.GameObjects.Image; bag?:Phaser.GameObjects.Graphics;sample?:ReturnType<typeof sampleDuty>;
};

export class TowerDuty {
 private readonly layer:Phaser.GameObjects.Container;
 private readonly workers=new Map<string,DutyWorker>();
 private signature='';

 constructor(private scene:Phaser.Scene,private cell:number){
  this.layer=scene.add.container().setDepth(4.65);
 }

 people(){return this.workers.entries();}

 sync(building:Building,resources:Resources|undefined,active:(room:Room)=>boolean,canCollect:boolean,scope:string,day:number,floorServices:ReadonlyMap<number,FloorService>){
  const relevant=building.rooms.filter(room=>isDutyPost(room)||room.type===DEPOT||room.type==='lift'||roomType(room.type)?.height===2);
  const posts=relevant.filter(room=>isDutyPost(room)&&active(room));
  if(!resources||!posts.length||!this.scene.textures.exists(NPC_TEXTURE)){
   this.signature='';
   this.layer.removeAll(true);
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
    bag.fillStyle(0x252e31).fillEllipse(0,-6,14,12).fillTriangle(-4,-9,4,-9,0,-16);
    bag.lineStyle(1,0x9bada0,.8).strokeEllipse(0,-6,14,12).lineBetween(-3,-11,3,-11);
    bag.fillStyle(0x71887b).fillEllipse(-2,-7,4,6);
    this.layer.add(bag);
   }
   this.workers.set(id,{round,signature,started:now+((next.size-1)%4)*430,character,sprite,bag});
  }
  for(const [id,worker] of this.workers){
   if(next.has(id))continue;
   worker.sprite.destroy();
   worker.bag?.destroy();
   this.workers.delete(id);
  }
 }

 update(now:number,motion:boolean,floorVisible:(floor:number)=>boolean,doors:Map<string,number>,floorAlpha:(floor:number)=>number){
  for(const worker of this.workers.values()){
   const {round,started,character,sprite,bag}=worker;
   const p=sampleDuty(round,motion?now-started:0);
   worker.sample=p;
   const direction=p.leg?p.leg.b.x-p.leg.a.x:0;
   const lift=p.kind==='lift'&&p.leg?doorMotion(p.p):undefined;
   if(lift&&p.leg){
    for(const [cell,opening] of [[p.leg.a,lift.source],[p.leg.b,lift.destination]] as const){
     const id=key(cell.x,cell.f);
     doors.set(id,Math.max(doors.get(id)??0,opening));
    }
   }
   const picking=p.action==='pickup',dropping=p.action==='drop';
   const works=picking||dropping||p.action==='sweep';
   const lean=works?Math.sin(p.progress*Math.PI):0;
   const x=(p.x+.5)*this.cell,y=-p.f*this.cell-5;
   const pose=direction<0?'left':direction>0?'right':lift||p.action==='check'&&p.progress<.7?'back':works?'right':'front';
   const visible=floorVisible(p.f)&&!lift?.hidden;
   sprite.setAlpha(floorAlpha(p.f)).setPosition(x,y+lean*3).setFrame(npcFrame(character,pose,p.leg?Math.floor(now/150):0)).setVisible(visible);
   if(bag){
    bag.setAlpha(floorAlpha(p.litterAt?.f??p.f));
    const height=picking?p.progress*15:dropping?(1-p.progress)*15:p.carrying?15:0;
    if(p.litterAt)bag.setPosition((p.litterAt.x+.5)*this.cell+12,-p.litterAt.f*this.cell-5).setVisible(floorVisible(p.litterAt.f));
    else bag.setPosition(x+(direction<0?-12:12),y-height).setVisible(visible&&(picking||dropping||p.carrying));
   }
  }
 }
}
