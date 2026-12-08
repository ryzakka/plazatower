import {HOME_CAMERA,PLOT_ZOOM,clampGlobeZoom,clampLatitude,projectGlobe,wrapLongitude,type GlobeCamera,type GlobePoint} from './globe-geometry';
import {drawGlobe,type GlobeScreen} from './globe-render';
import {loadGlobeAtlas,type GlobeAtlas} from './globe-atlas';
import {mountGlobeClouds} from './globe-clouds';
import './globe-surface.css';

interface Marker {point:GlobePoint;element:HTMLElement;close?:boolean;hideWhenNear?:boolean}
export interface GlobeMotion {
 camera:GlobeCamera;
 transition?:{from:GlobeCamera;to:GlobeCamera;start:number};
}
export function mountGlobe(
 viewport:HTMLElement,motion:GlobeMotion,
 onFrame:(zoom:number)=>void,onRelease:()=>void,
){
 const {camera}=motion;
 const canvas=document.createElement('canvas');
 canvas.className='globe-terrain';
 canvas.setAttribute('aria-hidden','true');
 viewport.prepend(canvas);
 const ctx=canvas.getContext('2d');
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const touchScreen=window.matchMedia('(pointer:coarse)');
 const clouds=mountGlobeClouds(canvas,reduceMotion);
 let frame:ImageData|undefined,atlas:GlobeAtlas|undefined,markers:readonly Marker[]=[],raf=0;
 let screen:GlobeScreen={width:1,height:1,radius:1,x:0,y:0},disposed=false;
 let dragging=false,blockClick=false;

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
  if(ctx){
   const {width,height}=screen;
   const moving=dragging||!!motion.transition;
   // Keep drags and camera easing responsive, then redraw at full detail on release.
   const budget=moving?(touchScreen.matches?34_000:68_000):200_000;
   const ratio=Math.min(1,590/Math.max(width,height),Math.sqrt(budget/(width*height)));
   const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
   if(!frame||frame.width!==w||frame.height!==h){
    canvas.width=w;canvas.height=h;frame=ctx.createImageData(w,h);
   }
   drawGlobe(frame,screen,camera,atlas);ctx.putImageData(frame,0,0);
   if(atlas)clouds.sync({screen,camera,atlas,moving,coarse:touchScreen.matches},now);
  }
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
  screen={width,height,x:width/2,y:height/2,radius:Math.min(width,height)*.447};
  schedule();
 }
 const observer=new ResizeObserver(resize);
 observer.observe(viewport);
 void loadGlobeAtlas().then(value=>{atlas=value;schedule();});
 resize();

 const pointers=new Map<number,{x:number;y:number}>();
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
  schedule();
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
  stop(){disposed=true;observer.disconnect();cancelAnimationFrame(raf);clouds.stop();},
 };
}
