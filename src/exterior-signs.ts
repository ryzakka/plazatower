import type * as Phaser from 'phaser';
import {BILLBOARD_DEFAULT,billboardModel,brandBanner,type BillboardModel} from './exterior-catalog';
import {billboardFrame,STREET_SIGN_POSTERS,type exteriorLayout} from './exterior-layout';
import {LICENSED_STORES} from './specialty-stores';

const boardKey=(model:BillboardModel,layer:'blank'|'frame')=>'reklame-'+model.id+'-'+layer;
const posterKey=(path:string)=>'reklame-poster-'+path;

export function preloadExterior(scene:Phaser.Scene,asset:(file:string)=>string){
 const model=billboardModel(BILLBOARD_DEFAULT)!;
 for(const layer of ['blank','frame'] as const)scene.load.image(boardKey(model,layer),asset(model[layer]));
 for(const path of Object.values(STREET_SIGN_POSTERS))scene.load.image(posterKey(path),asset(path));
 for(const {id} of LICENSED_STORES){
  const banner=brandBanner(id);
  if(banner)scene.load.image(posterKey(banner),asset(banner));
 }
}

type Layout=ReturnType<typeof exteriorLayout>;
type Billboard={blank:Phaser.GameObjects.Image;banner:Phaser.GameObjects.Image;frame:Phaser.GameObjects.Image;
 label:Phaser.GameObjects.Text;lastIndex:number};

export class ExteriorSigns{
 private readonly beam:Phaser.GameObjects.Graphics;
 private readonly glow:Phaser.GameObjects.Graphics;
 private readonly group:Phaser.GameObjects.Container;
 private readonly boards:Billboard[]=[];
 private readonly requested=new Set<string>();
 private layout:Layout;
 private signature='';
 private started=0;
 private readonly reduced=matchMedia('(prefers-reduced-motion: reduce)');
 constructor(private scene:Phaser.Scene,private asset:(file:string)=>string){
  this.beam=scene.add.graphics();
  this.glow=scene.add.graphics();
  this.group=scene.add.container(0,0,[this.beam,this.glow]).setDepth(4.96);
 }
 draw(layout:Layout){
  this.layout=layout;
  this.paint();
 }
 private ensure(model:BillboardModel){
  for(const layer of ['blank','frame'] as const){
   const key=boardKey(model,layer);
   if(this.scene.textures.exists(key)||this.requested.has(key))continue;
   this.requested.add(key);
   this.scene.load.once('filecomplete-image-'+key,()=>this.paint());
   this.scene.load.image(key,this.asset(model[layer]));
  }
  if(!this.scene.load.isLoading())this.scene.load.start();
 }
 light(night:number,fever:number){
  this.glow.clear();
  if(!this.layout)return;
  for(const [i,sign] of this.layout.signs.entries()){
   if(!this.boards[i]?.blank.visible)continue;
   const {x,y,width,height,role}=sign;
   const pulse=role==='promotion'?fever:role==='brand'?fever*.48:0;
   const brightness=night*.20+pulse*.55;
   if(brightness<.025)continue;
   const color=pulse>.05?0xffa65e:0xffd6a4;
   this.glow.fillStyle(color,brightness*.20).fillEllipse(x+width/2,y+height*.55,width*1.52,height*1.18);
   this.glow.fillStyle(color,brightness).fillRect(x+width*.26,y+height*.88,width*.48,2);
  }
 }
 update(now:number){
  if(!this.layout||!this.group.visible)return;
  for(const [i,sign] of this.layout.signs.entries()){
   const board=this.boards[i];
   if(sign.slides.length<2&&board.lastIndex===0)continue;
   const {index,alpha}=billboardFrame(sign.slides.length,now-this.started,this.reduced.matches);
   if(board.lastIndex!==index){
    board.lastIndex=index;
    const slide=sign.slides[index],texture=slide?.path&&posterKey(slide.path);
    const visible=!!texture&&this.scene.textures.exists(texture);
    if(visible)board.banner.setTexture(texture).setDisplaySize(256*sign.scale,512*sign.scale);
    board.banner.setVisible(visible);
    board.frame.setVisible(visible);
    const label=visible?(sign.role==='brand'&&slide.upcoming?'SEGERA BUKA':''):sign.label??'';
    board.label.setText(label).setVisible(!!label);
   }
   board.banner.setAlpha(alpha);
  }
 }
 private paint(){
  const layout=this.layout;
  if(!layout){this.signature='';this.group.setVisible(false);return;}
  const {art,signs,main,facade,origin}=layout;
  if(!this.scene.textures.exists(boardKey(art,'blank'))||!this.scene.textures.exists(boardKey(art,'frame'))){
   this.ensure(art);this.group.setVisible(false);this.signature='';return;
  }
  const signature=JSON.stringify([facade,signs]);
  this.group.setVisible(true);
  if(signature===this.signature)return;
  this.signature=signature;
  this.started=Date.now();
  this.beam.clear();
  if(facade){
   const near=Math.min(main.x,origin-4),far=Math.max(main.x+main.width,origin+4),y=main.y+main.height-16;
   this.beam.fillStyle(0x41333c).fillRect(near,y,far-near,9);
   this.beam.fillStyle(0x93725a).fillRect(near,y,far-near,2);
  }
  for(const [i,sign] of signs.entries()){
   const {x,y,width,height,scale,art,role}=sign,blank=boardKey(art,'blank'),frame=boardKey(art,'frame');
   let board=this.boards[i];
   if(!board){
    const image=()=>this.scene.add.image(0,0,blank).setOrigin(0);
    const label=this.scene.add.text(0,0,'',{fontFamily:'system-ui',fontSize:'11px',fontStyle:'bold',
     color:'#fff2c9',backgroundColor:'#493848',padding:{x:3,y:2},align:'center'}).setOrigin(.5);
    board={blank:image(),banner:image(),frame:image(),label,lastIndex:-1};
    this.boards.push(board);this.group.add([board.blank,board.banner,board.frame,label]);
   }
   board.blank.setTexture(blank).setPosition(x,y).setDisplaySize(width,height).setVisible(true);
   board.banner.setPosition(x+art.x*scale,y+art.y*scale).setVisible(false);
   board.frame.setTexture(frame).setPosition(x,y).setDisplaySize(width,height).setVisible(false);
   if(role==='brand')board.label.setPosition(x+width/2,y+height*.55);
   else board.label.setPosition(x+(art.x+128)*scale,y+(art.y+256)*scale).setWordWrapWidth(230*scale,true);
   board.lastIndex=-1;
  }
  for(const {blank,banner,frame,label} of this.boards.slice(signs.length)){
   blank.setVisible(false);banner.setVisible(false);frame.setVisible(false);label.setVisible(false);
  }
  this.update(Date.now());
 }
}
