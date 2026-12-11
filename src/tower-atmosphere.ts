import type * as Phaser from 'phaser';
import {colorMix,type Atmosphere} from './atmosphere';

function haze(bounds:{x:number;width:number},g:Phaser.GameObjects.Graphics,ambient:Atmosphere,y:number,alpha:number){
 const tone=colorMix(0xffe4c7,0xadc9e1,ambient.weather.overcast*.72+ambient.night*.24);
 for(let i=0;i<16;i++){
  const p=(i+.5)/16;
  g.fillStyle(tone,Math.sin(p*Math.PI)**2*alpha).fillRect(bounds.x,y+i*8,bounds.width,8);
 }
}
type CameraBounds={x:number;y:number;width:number;height:number};
export function cameraBounds(camera:Phaser.Cameras.Scene2D.Camera):CameraBounds{
 const top=camera.getWorldPoint(0,0),end=camera.getWorldPoint(camera.width,camera.height);
 return {x:top.x,y:top.y,width:end.x-top.x,height:end.y-top.y};
}
const wrap=(value:number,range:number)=>((value%range)+range)%range;

export class TowerAtmosphere{
 private readonly sky:Phaser.GameObjects.Graphics;
 private readonly mist:Phaser.GameObjects.Graphics;
 private readonly rain:Phaser.GameObjects.Graphics;
 constructor(scene:Phaser.Scene){
  this.sky=scene.add.graphics().setDepth(-1);
  this.mist=scene.add.graphics().setDepth(-.45);
  this.rain=scene.add.graphics().setDepth(4.85);
 }
 paintSky(camera:Phaser.Cameras.Scene2D.Camera,a:Atmosphere){
  const g=this.sky.clear(),bounds=cameraBounds(camera),{x,y,width,height}=bounds,z=camera.zoom;
  const horizon=Math.max(.43,Math.min(.86,(-90-y)/height));
  for(let i=0;i<48;i++){
   const blend=Math.min(1,i/(47*horizon));
   g.fillStyle(colorMix(a.skyTop,a.skyBottom,blend)).fillRect(x,y+height*i/48,width,height/48+1/z);
  }
  for(const [j,col] of [a.far,a.near].entries()){
   const step=76+j*25,first=Math.floor(x/step)-1,last=Math.ceil((x+width)/step)+1;
   for(let i=first;i<last;i++){
    const peak=48+j*12+Math.abs(Math.sin(i*1.71+j*.8))*75+Math.abs(Math.cos(i*.51))*38;
    g.fillStyle(col).fillRect(i*step,-peak,step+1,peak);
   }
  }
  const stars=a.night*(1-a.weather.overcast);
  if(stars>.32)for(let i=0;i<48;i++){
   const sx=x+width*((i*73.3%103)/103),sy=y+height*((i*31.1%97)/97)*.70;
   g.fillStyle(i%5===0?0xffe7ab:0xd6e5db,(i%3===0?.86:.35)*stars).fillRect(sx,sy,(i%7===0?3:1.5)/z,1.5/z);
  }
  if(a.celestialAlpha>.015){
   const sx=x+width*a.celestialX,sy=y+height*a.celestialY;
   const sun=a.night<.48;
   const halo=sun?Math.max(.15,a.warm):.25;
   for(const [radius,alpha] of [[65,.08],[46,.12],[30,.18],[19,.95]] as const){
    g.fillStyle(a.sun,alpha*a.celestialAlpha*(radius>20?halo:1)).fillCircle(sx,sy,radius/z);
   }
   if(!sun)g.fillStyle(0xb4c6be,.5*a.celestialAlpha).fillCircle(sx-5/z,sy-4/z,5/z).fillCircle(sx+7/z,sy+5/z,3/z);
  }
  this.mist.clear();
  if(a.mist>.02&&y<0&&y+height>-155)haze(bounds,this.mist,a,-150,a.mist*.45);
 }
 paintRain(camera:Phaser.Cameras.Scene2D.Camera,now:number,strength:number,motion:boolean,sheltered:(x:number,y:number)=>boolean){
  const g=this.rain.clear();
  if(strength<.035||!motion)return;
  const {x,y,width,height}=cameraBounds(camera),z=camera.zoom;
  const count=Math.min(112,Math.ceil(camera.width*camera.height/7400))*strength;
  for(let i=0;i<count;i++){
   const dx=wrap(i*133.3+now*(.16+(i%4)*.013),camera.width+24)-12;
   const dy=wrap(i*211.1+now*(.59+(i%4)*.075),camera.height+30)-27;
   const px=x+dx/z,py=y+dy/z;
   // Keep the cutaway, status icons, and below-ground rooms readable.
   if(py>135||sheltered(px,py))continue;
   const len=(7+i%5*2)/z;
   g.lineStyle((i%4===0?1.35:1)/z,0xd8edff,(.18+(i%5)*.041)*strength)
    .lineBetween(px,py,px+len*.30,py+len);
  }
 }
}
