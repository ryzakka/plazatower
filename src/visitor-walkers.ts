import type Phaser from 'phaser';
import {personSeed} from './people';
import {civilianNpc,npcFrame,NPC_TEXTURE,residentNpc} from './npc';
import {doorMotion,journey,sampleJourney} from './tower-motion';
import {key} from './building';
import {VISITOR_REPLAY_SECONDS,type VisitorMovement} from './visitor-needs';

export const VISITOR_ICONS={
 toilet:'visitor-needs/toilet.png',
 rest:'visitor-needs/rest.png',
 cash:'visitor-needs/cash.png',
};
export const visitingNpc=(id:string,resident?:string)=>resident?residentNpc(resident):civilianNpc(personSeed(id));
const MAX_WALKERS=28;
type Track={move:VisitorMovement;route:ReturnType<typeof journey>};
type Sprite={person:Phaser.GameObjects.Image;icon:Phaser.GameObjects.Image};
type WalkingVisitor={move:VisitorMovement;second:number;x:number;y:number;hittable:boolean;iconY?:number};

export class VisitorWalkers{
 private readonly layer:Phaser.GameObjects.Container;
 private readonly sprites=new Map<string,Sprite>();
 private readonly visible=new Set<string>();
 readonly inspectable=new Map<string,WalkingVisitor>();
 private tracks:Track[]=[];
 private dayStart=0;
 private lastSecond=-Infinity;
 private latestServer?:{time:number;received:number};
 private currentMoves?:VisitorMovement[];
 constructor(private readonly scene:Phaser.Scene,private readonly cell:number,private readonly yFor:(floor:number)=>number){
  this.layer=scene.add.container(0,0).setDepth(4.4);
 }
 setMoves(start:number,moves:VisitorMovement[]|undefined){
  if(this.currentMoves===moves&&this.dayStart===start)return;
  if(this.dayStart!==start)this.lastSecond=-Infinity;
  this.currentMoves=moves;
  this.dayStart=start;
  this.tracks=(moves??[]).map(move=>{
   let i=0;
   return {move,route:journey(move.path,()=>move.kinds[i++]??'walk',0)};
  });
 }
 isVisible(id:string){return this.visible.has(id);}
 update(now:number,server:number|undefined,motion:boolean,alphaAt:(floor:number)=>number,doors:Map<string,number>){
  if(server===undefined)this.latestServer=undefined;
  else if(this.latestServer?.time!==server)this.latestServer={time:server,received:now};
  const clock=this.latestServer;
  const effective=clock?Math.min(clock.time,clock.time+now-clock.received-VISITOR_REPLAY_SECONDS*1000):now;
  const second=Math.max(this.lastSecond,(effective-this.dayStart)/1000);
  this.lastSecond=second;
  this.visible.clear();
  this.inspectable.clear();
  for(let i=this.tracks.length-1;i>=0&&this.visible.size<MAX_WALKERS;i--){
   const {move,route}=this.tracks[i];
   if(second<move.from||second>=move.until||this.visible.has(move.id))continue;
   const progress=(second-move.from)/(move.until-move.from);
   const p=sampleJourney(route,route.travel*(motion?progress:0));
   const floor=Math.round(p.f),alpha=alphaAt(floor);
   if(alpha<=0)continue;
   const lift=motion&&p.leg&&p.kind==='lift'?doorMotion(p.p):undefined;
   if(lift&&p.leg){
    for(const [cell,value] of [[p.leg.a,lift.source],[p.leg.b,lift.destination]] as const){
     const id=key(cell.x,cell.f);
     doors.set(id,Math.max(doors.get(id)??0,value));
    }
   }
   this.visible.add(move.id);
   const character=visitingNpc(move.id,move.inspection?.resident);
   let sprite=this.sprites.get(move.id);
   if(!sprite){
    const person=this.scene.add.image(0,0,NPC_TEXTURE,npcFrame(character,'front')).setOrigin(.5,1).setDisplaySize(46,46);
    const icon=this.scene.add.image(0,0,'visitor-toilet').setOrigin(.5,1);
    this.layer.add([person,icon]);
    sprite={person,icon};
    this.sprites.set(move.id,sprite);
   }
   const resting=move.goal==='rest'&&move.phase==='use';
   const x=(p.x+.5)*this.cell,y=this.yFor(p.f)+this.cell-9-(resting?8:0);
   const pose=move.phase==='use'?'back':motion&&p.leg&&p.kind!=='lift'?(p.leg.b.x<p.leg.a.x?'left':'right'):'front';
   sprite.person.setPosition(x,y).setFrame(npcFrame(character,pose,Math.floor(now/150))).setVisible(!lift?.hidden).setAlpha(alpha);
   const zoom=this.scene.cameras.main.zoom,iconSize=Math.min(76,Math.max(22,15/zoom));
   const texture='visitor-'+move.goal;
   const showIcon=!lift?.hidden&&move.goal!=='shop'&&this.scene.textures.exists(texture);
   sprite.icon.setVisible(showIcon);
   if(showIcon){
    if(sprite.icon.texture.key!==texture)sprite.icon.setTexture(texture);
    sprite.icon.setPosition(x,y-38).setDisplaySize(iconSize,iconSize).setAlpha(alpha);
   }
   this.inspectable.set(move.id,{move,second,x,y:y-22,hittable:!lift?.hidden,iconY:showIcon?y-38-iconSize/2:undefined});
  }
  for(const [id,sprite] of this.sprites){
   if(this.visible.has(id))continue;
   sprite.person.destroy();
   sprite.icon.destroy();
   this.sprites.delete(id);
  }
 }
}
