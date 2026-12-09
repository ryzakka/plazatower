import type {Building} from './building';
import {STREET_WING_OFFSET} from './building-shell';
import {LEFT_TRANSIT_EDGE,transitWingRoom} from './facilities';
import {billboardModel,brandBanner,DEFAULT_EXTERIOR,type ExteriorSettings} from './exterior-catalog';

export function exteriorLayout(b:Building,cell:number,owner:boolean,brands:readonly string[],settings?:ExteriorSettings){
 const banners=brands.flatMap(id=>{
  const path=brandBanner(id);
  return path?[path]:[];
 });
 const art=billboardModel((settings??DEFAULT_EXTERIOR).model);
 if(!art||!banners.length&&!settings)return;
 const slot=(settings??DEFAULT_EXTERIOR).slot;
 const ground=b.cells.filter(c=>c.f===0).map(c=>c.x);
 const facade=art.mounted&&ground.length>0;
 const onLeft=slot==='transit'||slot==='facadeLeft';
 const wings=b.rooms.filter(transitWingRoom).map(r=>r.x);
 const side=owner?LEFT_TRANSIT_EDGE:Math.min(0,...wings);
 const transitEdge=side*cell-(side<0?STREET_WING_OFFSET:0);
 const gap=owner&&!wings.includes(LEFT_TRANSIT_EDGE)?106:10;
 const facadeEdge=(onLeft?Math.min(...ground):Math.max(...ground)+1)*cell;
 const origin=facade?facadeEdge+(onLeft?-4:4):onLeft?transitEdge-gap:b.land*cell+16;
 const scale=cell*1.25/512,width=art.width*scale,height=art.height*scale;
 const bottom=facade?-cell*.89:12;
 const count=Math.max(1,banners.length),row=count*width+(count-1)*9;
 const left=onLeft?origin-row:origin;
 const top=bottom-height;
 return {
  art,width,height,left,right:left+row,top,bottom,scale,facade,origin,
  signs:Array.from({length:count},(_,i)=>({x:left+i*(width+9),path:banners[i]})),
 };
}
