import type Phaser from 'phaser';
import type {Room} from './building';
import {NPC_TEXTURE,npcFrame} from './npc';
import type {NpcBubbles} from './status-bubbles';
import type {BubbleIcon} from './status-bubble-assets';

export type QueuePosition={
 key:string;visitor?:string;room:Room;floor:number;x:number;y:number;entryX?:number;seated:boolean;
 character:number;icon:BubbleIcon;
};
type QueueActor={position:QueuePosition;image:Phaser.GameObjects.Image;from:number;changed:number};

export class TowerQueueActors{
 private readonly actors=new Map<string,QueueActor>();
 private scope?:string;
 constructor(private readonly scene:Phaser.Scene,private readonly bubbles:NpcBubbles,
  private readonly layer:Phaser.GameObjects.Container){}
 sync(scope:string,positions:readonly QueuePosition[],now:number){
  const first=this.scope!==scope;
  if(first){
   this.layer.removeAll(true);
   this.actors.clear();
   this.scope=scope;
  }
  const wanted=new Set<string>();
  for(const position of positions){
   wanted.add(position.key);
   const actor=this.actors.get(position.key);
   if(actor){
    if(actor.position.floor!==position.floor||actor.position.x!==position.x){
     actor.from=actor.position.floor===position.floor?actor.image.x:position.x;
     actor.changed=now;
    }
    actor.position=position;
    continue;
   }
   const from=first?position.x:position.entryX??position.x;
   const image=this.scene.add.image(from,position.y,NPC_TEXTURE,npcFrame(position.character,'back')).setOrigin(.5,1).setDisplaySize(42,42);
   this.layer.add(image);
   this.actors.set(position.key,{position,image,from,changed:now});
  }
  for(const [key,actor] of this.actors)if(!wanted.has(key)){
   actor.image.destroy();
   this.actors.delete(key);
  }
 }
 image(key:string){return this.actors.get(key)?.image;}
 update(now:number,motion:boolean,roomOpen:(room:Room)=>boolean,alphaAt:(floor:number)=>number,walking:(id:string)=>boolean){
  for(const {position:p,image,from,changed} of this.actors.values()){
   const alpha=alphaAt(p.floor);
   if(alpha<=0||!roomOpen(p.room)||p.visitor&&walking(p.visitor)){
    image.setVisible(false);
    continue;
   }
   const duration=Math.max(220,Math.min(770,Math.abs(p.x-from)*6));
   const progress=motion?Math.min(1,Math.max(0,(now-changed)/duration)):1;
   const moving=progress<1&&Math.abs(p.x-from)>2;
   const x=moving?from+(p.x-from)*progress:p.x,y=p.y-(p.seated&&!moving?10:0);
   const pose=moving?(from<p.x?'right':'left'):p.seated?'front':'back';
   image.setVisible(true).setAlpha(alpha).setPosition(x,y).setFrame(npcFrame(p.character,pose,Math.floor(now/130)));
   if(!moving)this.bubbles.add(p.icon,x,y-37,p.icon==='tidak-sabar'?4:2,alpha);
  }
 }
}
