import type * as Phaser from 'phaser';
import {BILLBOARD_DEFAULT,billboardModel,brandBanner,type BillboardModel} from './exterior-catalog';
import {billboardFrame,type exteriorLayout} from './exterior-layout';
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
type Billboard={blank:Phaser.GameObjects.Image;banner:Phaser.GameObjects.Image;frame:Phaser.GameObjects.Image;label:Phaser.GameObjects.Text};

export class ExteriorSigns{
 private readonly beam:Phaser.GameObjects.Graphics;
 private readonly group:Phaser.GameObjects.Container;
 private readonly boards:Billboard[]=[];
 private readonly requested=new Set<string>();
 private layout:Layout;
 private signature='';
 private started=0;
 private lastIndex=-1;
 private readonly reduced=matchMedia('(prefers-reduced-motion: reduce)');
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
 update(now:number){
  const screen=this.boards[0],layout=this.layout;
  if(!screen||!layout||!this.group.visible)return;
  const frame=billboardFrame(layout.banners.length,now-this.started,this.reduced.matches);
  if(this.lastIndex!==frame.index){
   this.lastIndex=frame.index;
   const url=layout.banners[frame.index],texture=url&&bannerKey(url);
   const visible=!!texture&&this.scene.textures.exists(texture);
   if(visible)screen.banner.setTexture(texture!).setDisplaySize(256*layout.main.scale,512*layout.main.scale);
   screen.banner.setVisible(visible);
   screen.frame.setVisible(visible);
   screen.label.setText('SEGERA BUKA').setVisible(visible&&layout.campaigns[frame.index]?.upcoming===true);
  }
  screen.banner.setAlpha(frame.alpha);
 }
 private paint(){
  const layout=this.layout;
  if(!layout){this.signature='';this.group.setVisible(false);return;}
  const {art,signs,main,campaigns,facade,origin}=layout;
  if(!this.scene.textures.exists(boardKey(art,'blank'))||!this.scene.textures.exists(boardKey(art,'frame'))){
   this.ensure(art);this.group.setVisible(false);this.signature='';return;
  }
  const signature=JSON.stringify([art.id,facade,signs,campaigns]);
  this.group.setVisible(true);
  if(signature===this.signature)return;
  this.signature=signature;
  this.started=Date.now();
  this.lastIndex=-1;
  this.beam.clear();
  if(facade){
   const near=Math.min(main.x,origin-4),far=Math.max(main.x+main.width,origin+4),y=main.y+main.height-16;
   this.beam.fillStyle(0x41333c).fillRect(near,y,far-near,9);
   this.beam.fillStyle(0x93725a).fillRect(near,y,far-near,2);
  }
  for(const [i,sign] of signs.entries()){
   const {x,y,width,height,scale,label,art}=sign,blank=boardKey(art,'blank'),frame=boardKey(art,'frame');
   let board=this.boards[i];
   if(!board){
    const image=()=>this.scene.add.image(0,0,blank).setOrigin(0);
    const label=this.scene.add.text(0,0,'',{fontFamily:'system-ui',fontSize:'11px',fontStyle:'bold',color:'#fff2c9',
     backgroundColor:'#493848',padding:{x:3,y:2},align:'center'}).setOrigin(.5);
    board={blank:image(),banner:image(),frame:image(),label};
    this.boards.push(board);this.group.add([board.blank,board.banner,board.frame,label]);
   }
   board.blank.setTexture(blank).setPosition(x,y).setDisplaySize(width,height).setVisible(true);
   board.banner.setPosition(x+art.x*scale,y+art.y*scale).setVisible(false);
   board.frame.setTexture(frame).setPosition(x,y).setDisplaySize(width,height).setVisible(false);
   board.label.setPosition(x+width/2,y+height*(i===0?.55:.38)).setText(label??'').setVisible(!!label);
  }
  for(const board of this.boards.slice(signs.length))for(const layer of Object.values(board))layer.setVisible(false);
  this.update(Date.now());
 }
}
