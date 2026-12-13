import type Phaser from 'phaser';

import {BUBBLE_ICONS,BUBBLE_FRAMES,bubbleWidth,isBubbleEvent,type BubbleFrame,type BubbleIcon} from './status-bubble-assets';
import {GAME_ICONS} from './ui-icon-catalog';

const ART='status-bubbles/';
const art=(path:string)=>import.meta.env.BASE_URL+'assets/'+ART+path+'.png';
const matchingIcons:Partial<Record<BubbleIcon,string>>={
 'tutup-sesuai-jadwal':GAME_ICONS.closedDoor,
 'jangkauan-kebersihan':GAME_ICONS.clean,
 'jangkauan-satpam':GAME_ICONS.security,
 'sewa-diperpanjang':GAME_ICONS.lease,
 'penghuni-pindah':GAME_ICONS.relocation,
 'bongkar-muatan':GAME_ICONS.dock,
};
const bubbleIconPath=(icon:BubbleIcon)=>matchingIcons[icon]??ART+'icons/'+icon+'.png';
const iconKey=(icon:BubbleIcon)=>'bubble-icon-'+icon;
const frameKey=(frame:BubbleFrame)=>'bubble-frame-'+frame;

export function bubbleIconImage(icon:BubbleIcon){
 const image=document.createElement('img');
 image.alt='';image.className='bubble-icon';image.src=import.meta.env.BASE_URL+'assets/'+bubbleIconPath(icon);
 return image;
}

export function bubbleImage(icon:BubbleIcon,frame:BubbleFrame){
 const bubble=document.createElement('span');
 bubble.className='status-bubble';
 bubble.dataset.icon=icon;
 const rim=document.createElement('img');
 rim.className='bubble-frame';rim.alt='';rim.src=art('frames/'+BUBBLE_FRAMES[frame]);
 bubble.append(rim,bubbleIconImage(icon));
 return bubble;
}

export function preloadStatusBubbles(scene:Phaser.Scene,asset:(path:string)=>string){
 for(const icon of BUBBLE_ICONS)scene.load.image(iconKey(icon),asset(bubbleIconPath(icon)));
 for(const frame of Object.keys(BUBBLE_FRAMES) as BubbleFrame[])
  scene.load.image(frameKey(frame),asset(ART+'frames/'+BUBBLE_FRAMES[frame]+'.png'));
}

type Candidate={icon:BubbleIcon;x:number;y:number;priority:number;alpha:number};
type Sprite={frame:Phaser.GameObjects.Image;icon:Phaser.GameObjects.Image};

export class NpcBubbles{
 private candidates:Candidate[]=[];
 private sprites:Sprite[]=[];
 private readonly layer:Phaser.GameObjects.Container;

 constructor(private scene:Phaser.Scene){
  this.layer=scene.add.container(0,0).setDepth(8.8).setName('npc-status-bubbles');
 }
 begin(){this.candidates.length=0;}
 add(icon:BubbleIcon,x:number,y:number,priority=0,alpha=1){
  this.candidates.push({icon,x,y,priority,alpha});
 }
 render(occupied:readonly {x:number;y:number;size:number}[]=[],visible?:(x:number,y:number)=>boolean){
  const camera=this.scene.cameras.main,zoom=camera.zoom;
  const width=bubbleWidth(zoom);
  const scale=width/(36*zoom),size=36*scale;
  const centerX=camera.scrollX+camera.width/2,centerY=camera.scrollY+camera.height/2;
  const edgeX=camera.width/(2*zoom)+size/2,edgeY=camera.height/(2*zoom)+size/2;
  const shown:{x:number;y:number}[]=[];
  const limit=camera.width<700?4:7;
  this.candidates.sort((a,b)=>b.priority-a.priority);
  for(const {icon,x,y,alpha} of this.candidates){
   if(shown.length>=limit)break;
   if(visible&&!visible(x,y))continue;
   const event=isBubbleEvent(icon),frame=event?'event':'npc';
   const sx=camera.width/2+(x-centerX)*zoom,sy=camera.height/2+(y-centerY)*zoom-width*38/72;
   if(occupied.some(p=>Math.abs(p.x-sx)<(p.size+width)/2+1&&Math.abs(p.y-sy)<(p.size+width)/2+3))continue;
   if(event&&zoom<.62||Math.abs(x-centerX)>edgeX||Math.abs(y-centerY)>edgeY
    ||shown.some(p=>Math.abs(p.x-x)<size*1.45&&Math.abs(p.y-y)<46*scale))continue;
   const ik=iconKey(icon),fk=frameKey(frame);
   if(!this.scene.textures.exists(ik)||!this.scene.textures.exists(fk))continue;
   const n=shown.length;
   let sprite=this.sprites[n];
   if(!sprite){
    sprite={
     frame:this.scene.add.image(0,0,fk).setOrigin(0,0),
     icon:this.scene.add.image(0,0,ik).setOrigin(0,0),
    };
    this.layer.add([sprite.frame,sprite.icon]);this.sprites.push(sprite);
   }
   const left=x-size/2,top=y-38*scale;
   if(sprite.frame.texture.key!==fk)sprite.frame.setTexture(fk);
   if(sprite.icon.texture.key!==ik)sprite.icon.setTexture(ik);
   sprite.frame.setPosition(left,top).setScale(scale).setAlpha(alpha).setVisible(true);
   sprite.icon.setPosition(left+6*scale,top+4*scale).setScale(scale).setAlpha(alpha).setVisible(true);
   shown.push({x,y});
  }
  for(let i=shown.length;i<this.sprites.length;i++){
   this.sprites[i].frame.setVisible(false);this.sprites[i].icon.setVisible(false);
  }
 }
}
