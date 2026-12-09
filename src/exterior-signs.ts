import type * as Phaser from 'phaser';
import {BILLBOARD_DEFAULT,billboardModel,brandBanner,type BillboardModel} from './exterior-catalog';
import type {exteriorLayout} from './exterior-layout';
import {LICENSED_STORES} from './specialty-stores';

const boardKey=(model:BillboardModel,layer:'blank'|'frame')=>'reklame-'+model.id+'-'+layer;
const bannerKey=(banner:string)=>'reklame-banner-'+banner.split('/').at(-1);

export function preloadExterior(scene:Phaser.Scene,asset:(file:string)=>string){
 const model=billboardModel(BILLBOARD_DEFAULT)!;
 for(const layer of ['blank','frame'] as const)scene.load.image(boardKey(model,layer),asset(model[layer]));
 for(const {id} of LICENSED_STORES){
  const banner=brandBanner(id);
  if(banner)scene.load.image(bannerKey(banner),asset(banner));
 }
}

type Layout=ReturnType<typeof exteriorLayout>;
type Billboard={blank:Phaser.GameObjects.Image;banner:Phaser.GameObjects.Image;frame:Phaser.GameObjects.Image};

export class ExteriorSigns{
 private readonly beam:Phaser.GameObjects.Graphics;
 private readonly group:Phaser.GameObjects.Container;
 private readonly boards:Billboard[]=[];
 private readonly requested=new Set<string>();
 private layout:Layout;
 private signature='';
 constructor(private scene:Phaser.Scene,private asset:(file:string)=>string){
  this.beam=scene.add.graphics();
  this.group=scene.add.container(0,0,[this.beam]).setDepth(4.96);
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
 private paint(){
  const layout=this.layout;
  if(!layout){
   this.signature='';
   this.group.setVisible(false);
   return;
  }
  const {art,signs,width,height,left,right,top,bottom,origin,scale,facade}=layout;
  const blankKey=boardKey(art,'blank'),frameKey=boardKey(art,'frame');
  if(!this.scene.textures.exists(blankKey)||!this.scene.textures.exists(frameKey)){
   this.ensure(art);
   this.group.setVisible(false);
   this.signature='';
   return;
  }
  const signature=JSON.stringify([art.id,left,top,facade,signs]);
  this.group.setVisible(true);
  if(signature===this.signature)return;
  this.signature=signature;
  this.beam.clear();
  if(facade){
   const near=Math.min(left,origin-4),far=Math.max(right,origin+4),y=bottom-16;
   this.beam.fillStyle(0x41333c).fillRect(near,y,far-near,9);
   this.beam.fillStyle(0x93725a).fillRect(near,y,far-near,2);
  }
  for(const [i,{x,path}] of signs.entries()){
   let board=this.boards[i];
   if(!board){
    const image=()=>this.scene.add.image(0,0,blankKey).setOrigin(0);
    board={blank:image(),banner:image(),frame:image()};
    this.boards.push(board);
    this.group.add([board.blank,board.banner,board.frame]);
   }
   if(!facade&&art.mounted){
    this.beam.fillStyle(0x54434b).fillRect(x+width*.43,bottom-25,Math.max(6,width*.12),25);
    this.beam.fillStyle(0x8c6b58).fillRect(x+width*.35,bottom-5,width*.28,5);
   }
   board.blank.setTexture(blankKey).setPosition(x,top).setDisplaySize(width,height).setVisible(true);
   const banner=path&&bannerKey(path);
   const printed=!!banner&&this.scene.textures.exists(banner);
   board.banner.setVisible(printed);
   board.frame.setVisible(printed);
   if(printed){
    board.banner.setTexture(banner).setPosition(x+art.x*scale,top+art.y*scale).setDisplaySize(256*scale,512*scale);
    board.frame.setTexture(frameKey).setPosition(x,top).setDisplaySize(width,height);
   }
  }
  for(const {blank,banner,frame} of this.boards.slice(signs.length)){
   blank.setVisible(false);banner.setVisible(false);frame.setVisible(false);
  }
 }
}
