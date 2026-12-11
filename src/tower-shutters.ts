import type * as Phaser from 'phaser';
import type {Room} from './building';
import {roomType} from './catalog';
import {roomKey} from './management';
import {roomProfile} from './room-profile';

export const SHUTTER_FRAME_HEIGHT=128;
export const SHUTTER_COLUMNS=5;
export const SHUTTER_ROWS=2;
export const SHUTTER_LAST_FRAME=SHUTTER_COLUMNS*SHUTTER_ROWS-1;
export const SHUTTER_TRAVEL_MS=500;

export const SHUTTER_SHEETS=[1,2,3,4].map(width=>({
 key:`rolling-door-1x${width}`,path:`exterior/shutters/rolling-door-1x${width}-spritesheet.png`,frameWidth:128*width,
}));

type Motion={from:number;target:number;startedAt:number};
function shutterPosition(motion:Motion,now:number){
 const elapsed=Math.max(0,now-motion.startedAt);
 const distance=elapsed*SHUTTER_LAST_FRAME/SHUTTER_TRAVEL_MS;
 return motion.target>motion.from?Math.min(motion.target,motion.from+distance):Math.max(motion.target,motion.from-distance);
}
export function moveShutter(previous:Motion|undefined,closed:boolean,now:number,animate:boolean):Motion{
 const target=closed?SHUTTER_LAST_FRAME:0;
 if(!previous||!animate)return {from:target,target,startedAt:now};
 if(previous.target===target)return previous;
 return {from:shutterPosition(previous,now),target,startedAt:now};
}
export function shutterFrame(motion:Motion,now:number){
 return Math.round(shutterPosition(motion,now));
}

export function preloadShutters(scene:Phaser.Scene,asset:(path:string)=>string){
 for(const sheet of SHUTTER_SHEETS)scene.load.spritesheet(sheet.key,asset(sheet.path),{
  frameWidth:sheet.frameWidth,frameHeight:SHUTTER_FRAME_HEIGHT,endFrame:SHUTTER_LAST_FRAME,
 });
}

type Shutter={room:Room;image:Phaser.GameObjects.Image;motion:Motion;frame:number};
export class TowerShutters{
 private readonly layer:Phaser.GameObjects.Container;
 private readonly doors=new Map<string,Shutter>();
 private scope='';
 private nextCheck=0;
 private animated=true;

 constructor(private readonly scene:Phaser.Scene,private readonly cell:number,private readonly yFor:(floor:number)=>number){
  // The shutter covers the shop art. Stairs, corridors, and diagnosis icons stay in front.
  this.layer=scene.add.container().setDepth(2.8);
 }

 sync(scope:string,rooms:readonly Room[],now:number,open:(room:Room)=>boolean,floorAlpha:(floor:number)=>number){
  if(scope!==this.scope){
   this.layer.removeAll(true);
   this.doors.clear();
   this.scope=scope;
  }
  const visible=new Set<string>();
  for(const room of rooms){
   const type=roomType(room.type);
   if(!type||type.kind!=='business'||(type.height??1)!==1||roomProfile(type).office)continue;
   const sheet=SHUTTER_SHEETS[type.width-1];
   if(!sheet||!this.scene.textures.exists(sheet.key))continue;
   const id=roomKey(room);
   visible.add(id);
   const existing=this.doors.get(id);
   if(existing){
    existing.room=room;
    existing.image.setAlpha(floorAlpha(room.f));
    continue;
   }
   const motion=moveShutter(undefined,!open(room),now,false);
   const frame=motion.target;
   const image=this.scene.add.image(room.x*this.cell,this.yFor(room.f),sheet.key,frame)
    .setOrigin(0).setDisplaySize(type.width*this.cell,this.cell).setAlpha(floorAlpha(room.f));
   this.layer.add(image);
   this.doors.set(id,{room,image,motion,frame});
  }
  for(const [id,door] of this.doors)if(!visible.has(id)){
   door.image.destroy();
   this.doors.delete(id);
  }
  // A fresh snapshot can change the schedule or the standby state mid-animation.
  this.nextCheck=0;
 }

 update(now:number,animate:boolean,open:(room:Room)=>boolean){
  const check=now>=this.nextCheck||animate!==this.animated;
  if(check){
   this.animated=animate;
   this.nextCheck=now+80;
  }
  for(const door of this.doors.values()){
   if(check)door.motion=moveShutter(door.motion,!open(door.room),now,animate);
   const frame=shutterFrame(door.motion,now);
   if(frame!==door.frame){
    door.frame=frame;
    door.image.setFrame(frame);
   }
  }
 }

 openFront(room:Room){
  return (this.doors.get(roomKey(room))?.frame??0)===0;
 }
}
