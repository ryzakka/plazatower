import type {GlobeAtlas} from './globe-atlas';
import type {GlobeCamera} from './globe-geometry';
import {ORBIT_SUN,type GlobeScreen} from './globe-render';

const RAD=Math.PI/180;
const WIND_CIRCUIT_MS=480_000;
const IDLE_FRAME_MS=112;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

type Projection={
 columns:Float32Array;
 rows:Uint32Array;
 opacity:Float32Array;
};

type CloudView={screen:GlobeScreen;camera:GlobeCamera;moving:boolean;coarse:boolean;atlas:GlobeAtlas};

function projectClouds(frame:ImageData,{screen,camera,atlas}:CloudView,previous?:Projection):Projection{
 const {width,height,data}=frame;
 const projection=previous??{
  columns:new Float32Array(width*height),rows:new Uint32Array(width*height),opacity:new Float32Array(width*height),
 };
 const {columns,rows,opacity}=projection;
 rows.fill(0);
 const radius=screen.radius*camera.zoom;
 const radiusX=radius*width/screen.width,radiusY=radius*height/screen.height;
 const cx=screen.x*width/screen.width,cy=screen.y*height/screen.height;
 const sine=Math.sin(camera.latitude*RAD),cosine=Math.cos(camera.latitude*RAD),yaw=camera.longitude/360;
 const weather=atlas.width*atlas.height*4+1; // Green in the lower half of the atlas.
 for(let y=Math.max(0,Math.floor(cy-radiusY));y<Math.min(height,Math.ceil(cy+radiusY));y++){
  const sy=(cy-y-.5)/radiusY;
  const span=Math.sqrt(Math.max(0,1-sy*sy))*radiusX;
  for(let x=Math.max(0,Math.floor(cx-span));x<Math.min(width,Math.ceil(cx+span));x++){
   const sx=(x+.5-cx)/radiusX;
   const squaredDepth=1-sx*sx-sy*sy;
   if(squaredDepth<=0)continue;
   const depth=Math.sqrt(squaredDepth),i=y*width+x;
   const latitude=Math.asin(Math.max(-1,Math.min(1,sy*cosine+depth*sine)));
   const longitude=Math.atan2(sx,depth*cosine-sy*sine)/(2*Math.PI)+yaw;
   const row=Math.min(atlas.height-1,Math.floor((.5-latitude/Math.PI)*atlas.height));
   columns[i]=(longitude+1.5)*atlas.width;
   rows[i]=weather+row*atlas.width*4;
   const light=ORBIT_SUN.x*sx+ORBIT_SUN.y*sy+ORBIT_SUN.depth*depth;
   const day=clamp((light+.10)/.72),dusk=clamp(1-Math.abs(light+.03)/.29);
   data[i*4]=150+94*day+25*dusk;
   data[i*4+1]=173+66*day+10*dusk;
   data[i*4+2]=219+29*day-26*dusk;
   opacity[i]=(.18+.36*day)*clamp(depth*3.8);
  }
 }
 return projection;
}

export function mountGlobeClouds(terrain:HTMLCanvasElement,reduceMotion:MediaQueryList){
 const canvas=document.createElement('canvas');
 canvas.className='globe-clouds';
 canvas.setAttribute('aria-hidden','true');
 terrain.after(canvas);
 const ctx=canvas.getContext('2d');
 let frame:ImageData|undefined,view:CloudView|undefined,projection:Projection|undefined;
 let phase=0,timer=0,visible=false;

 function paint(now:number){
  if(!ctx||!frame||!view||!projection)return;
  if(!reduceMotion.matches)phase=(now%WIND_CIRCUIT_MS)/WIND_CIRCUIT_MS;
  const {width,data}=view.atlas;
  const shift=(1-phase)*width;
  const {columns,rows,opacity}=projection;
  for(let i=0;i<rows.length;i++){
   if(!rows[i])continue;
   const u=(columns[i]+shift)%width;
   const left=Math.floor(u),right=left+1===width?0:left+1;
   const a=data[rows[i]+left*4],b=data[rows[i]+right*4];
   frame.data[i*4+3]=(a+(b-a)*(u-left))*opacity[i];
  }
  ctx.putImageData(frame,0,0);
 }
 function schedule(){
  if(!ctx||!view||view.moving||!visible||document.hidden||reduceMotion.matches){
   window.clearTimeout(timer);timer=0;
  }else if(!timer){
   timer=window.setTimeout(()=>{
    timer=0;
    paint(performance.now());
    schedule();
   },IDLE_FRAME_MS);
  }
 }
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();});
 observer.observe(terrain);
 document.addEventListener('visibilitychange',schedule);
 reduceMotion.addEventListener('change',schedule);

 return {
  sync(next:CloudView,now:number){
   if(!ctx)return;
   const old=view;
   if(old&&next.screen===old.screen&&next.atlas===old.atlas&&next.moving===old.moving&&next.coarse===old.coarse&&
    next.camera.latitude===old.camera.latitude&&next.camera.longitude===old.camera.longitude&&next.camera.zoom===old.camera.zoom)return;
   view={...next,camera:{...next.camera}};
   // Cloud edges are soft and don't need the terrain's resolution, especially during drags.
   const budget=next.moving?(next.coarse?4_800:8_000):(next.coarse?13_000:21_000);
   const {width,height}=next.screen;
   const ratio=Math.min(1,Math.sqrt(budget/(width*height)));
   const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
   if(!frame||frame.width!==w||frame.height!==h){
    canvas.width=w;canvas.height=h;frame=ctx.createImageData(w,h);
    projection=undefined;
   }else frame.data.fill(0);
   projection=projectClouds(frame,view,projection);
   paint(now);schedule();
  },
  stop(){
   view=undefined;
   window.clearTimeout(timer);
   observer.disconnect();
   document.removeEventListener('visibilitychange',schedule);
   reduceMotion.removeEventListener('change',schedule);
   canvas.remove();
  },
 };
}
