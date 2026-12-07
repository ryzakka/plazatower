import {DISTRICT_POINTS,HOME_CAMERA,PLOT_ZOOM,clampGlobeZoom,clampLatitude,projectGlobe,wrapLongitude,type GlobeCamera,type GlobePoint} from './globe-geometry';
import './globe-surface.css';

interface Marker {point:GlobePoint;element:HTMLElement;close?:boolean;hideWhenNear?:boolean}
export interface GlobeMotion {
 camera:GlobeCamera;
 transition?:{from:GlobeCamera;to:GlobeCamera;start:number};
}
interface Screen {width:number;height:number;radius:number;x:number;y:number}

const MAP_WIDTH=960, MAP_HEIGHT=480, RAD=Math.PI/180;
let atlas:ImageData|undefined;
let atlasPromise:Promise<ImageData>|undefined;

function oceanAtlas(){
 const canvas=document.createElement('canvas');
 canvas.width=MAP_WIDTH;canvas.height=MAP_HEIGHT;
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
 const ocean=ctx.createLinearGradient(0,0,0,MAP_HEIGHT);
 ocean.addColorStop(0,'#438d9d');ocean.addColorStop(.47,'#246b8b');ocean.addColorStop(.69,'#306f92');ocean.addColorStop(1,'#538ba0');
 ctx.fillStyle=ocean;ctx.fillRect(0,0,MAP_WIDTH,MAP_HEIGHT);
 for(let y=3;y<MAP_HEIGHT;y+=7){
  for(let x=(y*17)%23;x<MAP_WIDTH;x+=23){
   const drift=(x*13+y*11)%14;
   ctx.fillStyle=drift<5?'#96d7df27':'#153f6a24';
   ctx.fillRect(x,y,4+drift%6,1);
  }
 }
 ctx.strokeStyle='#c1f6ec1b';ctx.lineWidth=1;
 ctx.beginPath();
 for(let x=0;x<MAP_WIDTH;x+=80){ctx.moveTo(x,0);ctx.lineTo(x,MAP_HEIGHT);}
 for(let y=40;y<MAP_HEIGHT;y+=80){ctx.moveTo(0,y);ctx.lineTo(MAP_WIDTH,y);}
 ctx.stroke();
 ctx.imageSmoothingEnabled=false;
 return ctx;
}

function loadAtlas(islands:readonly Promise<HTMLImageElement|null>[]){
 if(atlasPromise)return atlasPromise;
 const ctx=oceanAtlas();
 atlas=ctx.getImageData(0,0,MAP_WIDTH,MAP_HEIGHT);
 atlasPromise=Promise.all(islands).then(images=>{
  for(const [i,image] of images.entries()){
   if(!image)continue;
   const {latitude,longitude}=DISTRICT_POINTS[i];
   const x=(longitude/360+.5)*MAP_WIDTH,y=(.5-latitude/180)*MAP_HEIGHT;
   const width=140/Math.cos(latitude*RAD),height=126;
   ctx.drawImage(image,x-width/2,y-height/2,width,height);
  }
  atlas=ctx.getImageData(0,0,MAP_WIDTH,MAP_HEIGHT);
  return atlas;
 });
 return atlasPromise;
}

function drawGlobe(frame:ImageData,scene:Screen,camera:GlobeCamera,texture:ImageData){
 const {width,height,data}=frame,r=scene.radius*camera.zoom*width/scene.width;
 const x0=scene.x*width/scene.width,y0=scene.y*height/scene.height;
 const pitch=camera.latitude*RAD,yaw=camera.longitude*RAD;
 const sine=Math.sin(pitch),cosine=Math.cos(pitch);
 const pixels=texture.data;
 data.fill(0);
 for(let y=Math.max(0,Math.floor(y0-r));y<Math.min(height,Math.ceil(y0+r));y++){
  const sy=(y0-y-.5)/r, span=Math.sqrt(Math.max(0,1-sy*sy));
  for(let x=Math.max(0,Math.floor(x0-span*r));x<Math.min(width,Math.ceil(x0+span*r));x++){
   const sx=(x+.5-x0)/r;
   const remaining=1-sx*sx-sy*sy;
   if(remaining<=0)continue;
   const depth=Math.sqrt(remaining);
   const latitude=Math.asin(Math.max(-1,Math.min(1,sy*cosine+depth*sine)));
   const longitude=Math.atan2(sx,depth*cosine-sy*sine)+yaw;
   const u=Math.floor((longitude/(2*Math.PI)+1.5)*MAP_WIDTH)%MAP_WIDTH;
   const v=Math.min(MAP_HEIGHT-1,Math.floor((.5-latitude/Math.PI)*MAP_HEIGHT));
   const index=(v*MAP_WIDTH+u)*4, out=(y*width+x)*4;
   const light=.68+.43*Math.max(0,-.36*sx+.46*sy+.81*depth);
   const rim=(1-depth)**5;
   data[out]=pixels[index]*light+rim*15;
   data[out+1]=pixels[index+1]*light+rim*44;
   data[out+2]=pixels[index+2]*light+rim*56;
   data[out+3]=Math.min(255,Math.max(0,remaining*r*225));
  }
 }
}

export function mountGlobe(
 viewport:HTMLElement,motion:GlobeMotion,islands:readonly Promise<HTMLImageElement|null>[],
 onFrame:(zoom:number)=>void,onRelease:()=>void,
){
 const {camera}=motion;
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 viewport.prepend(canvas);
 const ctx=canvas.getContext('2d');
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let frame:ImageData|undefined,markers:readonly Marker[]=[],raf=0;
 let screen:Screen={width:1,height:1,radius:1,x:0,y:0},disposed=false;

 function schedule(){if(!disposed&&!raf)raf=requestAnimationFrame(paint);}
 function paint(now:number){
  raf=0;
  const transition=motion.transition;
  if(transition){
   const progress=Math.min(1,(now-transition.start)/440),ease=1-(1-progress)**3;
   const {from,to}=transition;
   camera.latitude=from.latitude+(to.latitude-from.latitude)*ease;
   camera.longitude=wrapLongitude(from.longitude+wrapLongitude(to.longitude-from.longitude)*ease);
   camera.zoom=from.zoom+(to.zoom-from.zoom)*ease;
   if(progress<1)schedule();
   else motion.transition=undefined;
  }
  if(frame&&atlas){drawGlobe(frame,screen,camera,atlas);ctx?.putImageData(frame,0,0);}
  for(const marker of markers){
   const {x,y,depth}=projectGlobe(marker.point,camera),radius=screen.radius*camera.zoom;
   const left=screen.x+x*radius,top=screen.y-y*radius;
   const near=camera.zoom>=PLOT_ZOOM;
   const hidden=depth<.16||left<16||left>screen.width-16||top<20||top>screen.height-20||
    (marker.close===true&&!near||marker.hideWhenNear===true&&near);
   marker.element.hidden=hidden;
   if(hidden)continue;
   const padding=marker.close?22:44;
   marker.element.style.left=Math.max(padding,Math.min(screen.width-padding,left))+'px';
   marker.element.style.top=top+'px';
  }
  onFrame(camera.zoom);
 }
 function resize(){
  const width=viewport.clientWidth,height=viewport.clientHeight;
  if(!width||!height)return;
  const ratio=Math.min(.92,500/Math.max(width,height));
  canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
  screen={width,height,x:width/2,y:height/2,radius:Math.min(width,height)*.475};
  frame=ctx?.createImageData(canvas.width,canvas.height);
  schedule();
 }
 const observer=new ResizeObserver(resize);
 observer.observe(viewport);
 void loadAtlas(islands).then(schedule);
 resize();

 const pointers=new Map<number,{x:number;y:number}>();
 let dragging=false,blockClick=false;
 const distance=()=>{
  const [a,b]=pointers.values();
  return a&&b?Math.hypot(b.x-a.x,b.y-a.y):0;
 };
 const rotate=(dx:number,dy:number)=>{
  motion.transition=undefined;
  const speed=130/(screen.radius*camera.zoom||1);
  camera.longitude=wrapLongitude(camera.longitude-dx*speed);
  camera.latitude=clampLatitude(camera.latitude+dy*speed);
  schedule();
 };
 function zoom(next:number){
  motion.transition=undefined;
  camera.zoom=clampGlobeZoom(next);
  schedule();
 }
 function moveTo(next:GlobeCamera){
  if(reduceMotion.matches){
   Object.assign(camera,next);
   motion.transition=undefined;
  }else motion.transition={from:{...camera},to:next,start:performance.now()};
  schedule();
 }

 viewport.onpointerdown=event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  if(!pointers.size){dragging=false;blockClick=false;}
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointers.size===2){
   dragging=blockClick=true;
   for(const id of pointers.keys())viewport.setPointerCapture(id);
  }
 };
 viewport.onpointermove=event=>{
  const start=pointers.get(event.pointerId);
  if(!start)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(!dragging&&Math.hypot(dx,dy)<5)return;
  if(!dragging){
   dragging=blockClick=true;
   viewport.setPointerCapture(event.pointerId);
  }
  const before=distance();
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(before>4)zoom(camera.zoom*distance()/before);
  else if(pointers.size===1)rotate(dx,dy);
 };
 function endPointer(event:PointerEvent){
  if(!pointers.delete(event.pointerId)||pointers.size)return;
  dragging=false;
  // Let the native click finish before a server refresh can replace the pressed marker.
  setTimeout(()=>{blockClick=false;if(!disposed)onRelease();},0);
 }
 viewport.onpointerup=viewport.onpointercancel=viewport.onlostpointercapture=endPointer;
 viewport.onpointerleave=event=>{if(!viewport.hasPointerCapture(event.pointerId))endPointer(event);};
 viewport.addEventListener('click',event=>{
  if(blockClick){event.stopImmediatePropagation();event.preventDefault();}
 },true);
 viewport.addEventListener('wheel',event=>{
  const next=clampGlobeZoom(camera.zoom*Math.exp(-event.deltaY*.0018));
  if(next===camera.zoom&&!event.ctrlKey)return;
  event.preventDefault();event.stopPropagation();zoom(next);
 },{passive:false});
 viewport.onkeydown=event=>{
  if(event.target!==viewport)return;
  switch(event.key){
   case 'ArrowLeft':rotate(-16,0);break;
   case 'ArrowRight':rotate(16,0);break;
   case 'ArrowUp':rotate(0,-16);break;
   case 'ArrowDown':rotate(0,16);break;
   case '+':case '=':zoom(camera.zoom*1.25);break;
   case '-':zoom(camera.zoom/1.25);break;
   case 'Home':moveTo({...HOME_CAMERA});break;
   default:return;
  }
  event.preventDefault();
 };
 return {
  markers(next:readonly Marker[]){markers=next;schedule();},
  moveTo,zoom,
  interacting:()=>pointers.size>0,
  stop(){disposed=true;observer.disconnect();cancelAnimationFrame(raf);},
 };
}
