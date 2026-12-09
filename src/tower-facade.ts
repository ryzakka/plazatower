import type * as Phaser from 'phaser';
import {FACADE_MODULES,facadeModule,type FacadeId} from './facade-catalog';
import {facadeOrder,type FacadePlacement} from './facade-modules';
import {facadeLayers} from './facade-view';
import type {Cell} from './building';

const texture=(id:FacadeId)=>'modular-facade-'+id;
export function preloadFacade(scene:Phaser.Scene,asset:(path:string)=>string){
 for(const module of FACADE_MODULES)scene.load.image(texture(module.id),asset(module.asset));
}
export type FacadePreview={cell:Cell;id?:FacadeId;valid?:boolean;ghost?:boolean;removing?:boolean;width?:number;height?:number};
export class TowerFacade {
 private readonly surface:Phaser.GameObjects.Container;
 private readonly grid:Phaser.GameObjects.Graphics;
 private readonly outline:Phaser.GameObjects.Graphics;
 private installed:Phaser.GameObjects.Image[]=[];
 private readonly ghosts:Phaser.GameObjects.Image[]=[];
 private previewSignature='';
 private signature='';
 private gridSignature='';
 constructor(private readonly scene:Phaser.Scene,private readonly cell:number,private readonly yFor:(floor:number)=>number){
  this.surface=scene.add.container().setDepth(4.8);
  this.grid=scene.add.graphics().setDepth(4.83);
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
  for(const image of this.installed)this.surface.remove(image,true);
  this.installed=[];
  for(const {placement:p,module} of facadeLayers(placements)){
   const key=texture(module.id);
   if(!this.scene.textures.exists(key))continue;
   const image=this.scene.add.image(p.x*this.cell,this.yFor(p.f+module.height-1),key)
    .setOrigin(0).setDisplaySize(module.width*this.cell,module.height*this.cell).setDepth(facadeOrder(module)*2);
   this.installed.push(image);
   this.surface.add(image);
  }
  this.surface.sort('depth');
 }
 preview(previews:readonly FacadePreview[]=[]){
  const signature=JSON.stringify(previews);
  if(signature===this.previewSignature)return;
  this.previewSignature=signature;
  this.outline.clear();
  const replacing=previews.some(preview=>preview.removing);
  let count=0;
  for(const preview of previews){
   const module=facadeModule(preview.id);
   const {cell,valid}=preview;
   const floors=module?.height??preview.height??1;
   const width=(module?.width??preview.width??1)*this.cell,height=floors*this.cell;
   const x=cell.x*this.cell,y=this.yFor(cell.f+floors-1);
   const color=preview.removing?0xf5a04b:valid===false?0xe27161:valid?0x87edb3:0xffdf88;
   if(preview.ghost&&module&&this.scene.textures.exists(texture(module.id))){
    const id=texture(module.id);
    let ghost=this.ghosts[count++] as Phaser.GameObjects.Image|undefined;
    if(!ghost){
     ghost=this.scene.add.image(0,0,id).setOrigin(0);
     this.ghosts.push(ghost);
     this.surface.add(ghost);
    }
    ghost.setTexture(id).setPosition(x,y).setDisplaySize(width,height).setDepth(facadeOrder(module)*2+1)
     .setAlpha(valid ? .62 : .38).setVisible(true);
   }
   const inset=replacing&&preview.ghost?7:2;
   this.outline.fillStyle(color,preview.removing ? .14 : .08).fillRect(x,y,width,height);
   this.outline.lineStyle(preview.removing?5:4,color,1).strokeRect(x+inset,y+inset,width-2*inset,height-2*inset);
  }
  for(let i=count;i<this.ghosts.length;i++)this.ghosts[i].setVisible(false);
  this.surface.sort('depth');
 }
}
