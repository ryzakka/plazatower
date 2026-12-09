import type * as Phaser from 'phaser';
import {FACADE_MODULES,facadeModule,type FacadeId} from './facade-catalog';
import {facadeOrder,type FacadePlacement} from './facade-modules';
import type {Cell} from './building';

const texture=(id:FacadeId)=>'modular-facade-'+id;
export function preloadFacade(scene:Phaser.Scene,asset:(path:string)=>string){
 for(const module of FACADE_MODULES)scene.load.image(texture(module.id),asset(module.asset));
}
export type FacadePreview={cell:Cell;id?:FacadeId;valid?:boolean;ghost?:boolean};
export class TowerFacade {
 private readonly surface:Phaser.GameObjects.Container;
 private readonly grid:Phaser.GameObjects.Graphics;
 private readonly outline:Phaser.GameObjects.Graphics;
 private readonly ghost:Phaser.GameObjects.Image;
 private signature='';
 private gridSignature='';
 constructor(private readonly scene:Phaser.Scene,private readonly cell:number,private readonly yFor:(floor:number)=>number){
  this.surface=scene.add.container().setDepth(4.8);
  this.grid=scene.add.graphics().setDepth(4.83);
  this.ghost=scene.add.image(0,0,'structure').setOrigin(0).setDepth(6.25).setVisible(false);
  this.outline=scene.add.graphics().setDepth(6.3);
 }
 draw(placements:readonly FacadePlacement[],visible:boolean,cells?:readonly Cell[]){
  this.grid.setVisible(!!cells);
  if(cells){
   const above=cells.filter(c=>c.f>=0),stamp=JSON.stringify(above);
   if(stamp!==this.gridSignature){
    this.gridSignature=stamp;this.grid.clear().lineStyle(2,0xf9edc5,.42);
    for(const c of above)this.grid.strokeRect(c.x*this.cell,this.yFor(c.f),this.cell,this.cell);
   }
  }
  this.surface.setVisible(visible);
  if(!visible)return;
  const signature=JSON.stringify(placements);
  if(signature===this.signature)return;
  this.signature=signature;
  this.surface.removeAll(true);
  const ordered=placements.flatMap(placement=>{
   const module=facadeModule(placement.id);
   return module?[{placement,module}]:[];
  }).sort((a,b)=>facadeOrder(a.module)-facadeOrder(b.module));
  for(const {placement:p,module} of ordered){
   const key=texture(module.id);
   if(!this.scene.textures.exists(key))continue;
   this.surface.add(this.scene.add.image(p.x*this.cell,this.yFor(p.f+module.height-1),key)
    .setOrigin(0).setDisplaySize(module.width*this.cell,module.height*this.cell));
  }
 }
 preview(preview?:FacadePreview){
  this.outline.clear();
  this.ghost.setVisible(false);
  if(!preview)return;
  const module=facadeModule(preview.id);
  const {cell,valid}=preview;
  const width=(module?.width??1)*this.cell,height=(module?.height??1)*this.cell;
  const x=cell.x*this.cell,y=this.yFor(cell.f+(module?.height??1)-1);
  const color=valid===false?0xe27161:valid?0x87edb3:0xffdf88;
  if(preview.ghost&&module&&this.scene.textures.exists(texture(module.id)))this.ghost.setTexture(texture(module.id))
   .setPosition(x,y).setDisplaySize(width,height).setAlpha(valid ? .72 : .38).setVisible(true);
  this.outline.fillStyle(color,.08).fillRect(x,y,width,height);
  this.outline.lineStyle(4,color,1).strokeRect(x+2,y+2,width-4,height-4);
 }
}
