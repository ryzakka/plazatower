import type * as Phaser from 'phaser';
import type {Cell} from './building';
import {
 ARUNIKA_FACADE_ASSET,ARUNIKA_MATERIALS_ASSET,ARUNIKA_ROOF_CLEARANCE,ARUNIKA_ROOF_MATERIALS_ASSET,
 ARUNIKA_ROOF_OVERHANG,ARUNIKA_SIDE_DEPTH,paintDistrictFacade,type FacadeRoom,
} from './district-facade';
import {ARUNIKA_INTERIOR_ASSET} from './district-interiors';
import type {FacadePackage} from './facade-finish';
import type {WallMode} from './facade-view';

export const TOWER_FACADE_ASSETS={
 'tower-facade-art':ARUNIKA_FACADE_ASSET,
 'tower-facade-interiors':ARUNIKA_INTERIOR_ASSET,
 'tower-facade-walls':ARUNIKA_MATERIALS_ASSET,
 'tower-facade-roofs':ARUNIKA_ROOF_MATERIALS_ASSET,
};

export class TowerFacade{
 private readonly texture:Phaser.Textures.CanvasTexture;
 private readonly upper:Phaser.GameObjects.Image;
 private readonly lower:Phaser.GameObjects.Image;
 private signature='';
 private ground=0;
 private block=1;

 constructor(private readonly scene:Phaser.Scene,private readonly cell:number){
  this.texture=scene.textures.createCanvas('tower-rendered-facade',1,1)!;
  this.upper=scene.add.image(0,0,this.texture.key).setName('tower-wall-upper').setDepth(4.74).setOrigin(0).setVisible(false);
  this.lower=scene.add.image(0,0,this.texture.key).setName('tower-wall-lower').setDepth(4.74).setOrigin(0).setVisible(false);
  scene.events.once('shutdown',()=>scene.textures.remove(this.texture.key));
 }

 private source(key:keyof typeof TOWER_FACADE_ASSETS){
  if(!this.scene.textures.exists(key))return undefined;
  const source=this.scene.textures.get(key).getSourceImage();
  return source instanceof HTMLImageElement?source:undefined;
 }

 tint(color:number){
  this.upper.setTint(color);
  this.lower.setTint(color);
 }

 show(mode:WallMode,floor:number,cells:readonly Cell[],rooms:readonly FacadeRoom[],facade?:FacadePackage){
  this.upper.setVisible(false);
  this.lower.setVisible(false);
  if(mode==='interior')return false;
  const atlas=this.source('tower-facade-art'),above=cells.filter(cell=>cell.f>=0);
  if(!atlas||!above.length)return false;

  const signature=JSON.stringify([above,rooms,facade]);
  if(signature!==this.signature){
   this.signature=signature;
   const left=Math.min(...above.map(cell=>cell.x)),right=Math.max(...above.map(cell=>cell.x))+1;
   const floors=Math.max(...above.map(cell=>cell.f))+1;
   // Keep the source texture within 2048 pixels even for tall or very wide towers.
   const block=this.block=Math.min(56,Math.floor(2048/(floors+2)),Math.floor(2048/(right-left+2)));
   const pad=Math.ceil(block*(ARUNIKA_SIDE_DEPTH+ARUNIKA_ROOF_OVERHANG))+1;
   const ground=this.ground=Math.ceil((floors+ARUNIKA_ROOF_CLEARANCE)*block);
   this.texture.setSize((right-left)*block+pad*2,ground+Math.ceil(block*.15));
   const ctx=this.texture.getContext();
   ctx.clearRect(0,0,this.texture.width,this.texture.height);
   ctx.imageSmoothingEnabled=false;
   paintDistrictFacade(ctx,null,atlas,above,rooms,block,pad-left*block,ground,facade?.finish,{
    illustrations:this.source('tower-facade-interiors'),
    materials:this.source('tower-facade-walls'),
    roofMaterials:this.source('tower-facade-roofs'),
    layout:facade?.layout,
   });
   this.texture.refresh();
   const scale=this.cell/block;
   for(const piece of [this.upper,this.lower]){
    piece.setTexture(this.texture.key).setPosition(left*this.cell-pad*scale,-ground*scale).setScale(scale);
   }
  }

  this.upper.setCrop();
  this.lower.setCrop();
  const {width,height}=this.texture;
  if(mode==='exterior'){
   this.upper.setVisible(true);
   return true;
  }
  const top=Math.max(0,this.ground-(floor+1)*this.block);
  const bottom=Math.max(0,this.ground-floor*this.block);
  this.upper.setCrop(0,0,width,top).setVisible(top>0);
  if(floor>0)this.lower.setCrop(0,bottom,width,height-bottom).setVisible(bottom<height);
  return true;
 }
}
