/** Shared architectural cutaway renderer. Geometry is cosmetic, never occupies a block. */
import type {Cell,Room} from './building';
import {architectureDetails} from './architecture-detail';
import {CITY_STOP,transitWingRoom} from './facilities';
export const SHELL_UNIT=128;
export const STREET_WING_OFFSET=32;
export const SHELL_PADDING={left:18,right:24,top:70,bottom:12} as const;
export const streetWingOffset=(room:Room)=>transitWingRoom(room)?STREET_WING_OFFSET:0;
export function streetFacilityInset(room:Room){
 if(!transitWingRoom(room))return {x:0,y:0};
 const inset=room.type===CITY_STOP?34:12;
 return {x:inset,y:inset};
}
export type ShellRect={x:number;y:number;w:number;h:number;color:number};
const P={outline:0x513d38,shadow:0x79594b,stone:0xb38b71,mid:0xc7a58a,light:0xe5c9a5,highlight:0xf5e4c7,metal:0x9c9484,rail:0xddd4b9,dark:0x9a7967,soil:0x6f5d53};
/** y=0 is ground level; the structure of floor 0 extends from -128 to 0. */
export function roofBanner(cells:readonly Cell[]){const above=cells.filter(c=>c.f>=0);if(!above.length)return undefined;const top=Math.max(...above.map(c=>c.f));const first=Math.min(...above.filter(c=>c.f===top).map(c=>c.x));return {x:first*128+14,y:-(top+1)*128-62};}
export function buildingShell(cells:readonly Cell[]):ShellRect[]{
 const unique=new Map(cells.map(c=>[`${c.x}:${c.f}`,c]));
 const has=(x:number,f:number)=>unique.has(`${x}:${f}`);
 const result:ShellRect[]=[];
 const r=(x:number,y:number,w:number,h:number,color:number)=>{if(w>0&&h>0)result.push({x,y,w,h,color});};
 const sorted=[...unique.values()].sort((a,b)=>a.f-b.f||a.x-b.x);
 // Exposed vertical faces only. Recessed masonry for basement, warm stone above.
 for(const c of sorted){const x=c.x*128,y=-(c.f+1)*128,under=c.f<0;
  if(!has(c.x-1,c.f)){
   r(x-13,y,16,128,P.outline);r(x-11,y+2,13,124,under?P.soil:P.mid);
   r(x-10,y+3,3,122,under?P.dark:P.light);r(x-3,y+3,4,122,P.shadow);
   for(let dy=28;dy<124;dy+=24){r(x-10,y+dy,10,2,P.shadow);r(x-10,y+dy+2,10,1,under?P.dark:P.light);}
   r(x-14,y+1,17,8,P.outline);r(x-12,y+2,15,4,under?P.dark:P.light);
   r(x-14,y+119,17,9,P.outline);r(x-12,y+120,15,4,under?P.dark:P.mid);
  }
  if(!has(c.x+1,c.f)){
   r(x+125,y,22,128,P.outline);r(x+128,y+2,17,124,under?P.soil:P.shadow);
   r(x+128,y+2,5,124,under?P.dark:P.mid);r(x+143,y+2,2,124,P.outline);
   for(let dy=28;dy<124;dy+=24){r(x+129,y+dy,14,2,P.outline);r(x+129,y+dy+2,14,1,under?P.soil:P.stone);}
   r(x+125,y+1,23,8,P.outline);r(x+127,y+2,19,4,under?P.dark:P.mid);
   r(x+125,y+119,23,9,P.outline);r(x+127,y+120,19,4,under?P.dark:P.stone);
  }
  // Decorative masonry insets remain outside the playable square.
  if(!under&&!has(c.x-1,c.f)){
   r(x-12,y+43,9,43,P.shadow);r(x-10,y+45,6,38,0x7296a1);r(x-10,y+45,2,38,0xaac2bd);r(x-10,y+63,6,2,P.light);r(x-13,y+85,12,3,P.highlight);
  }
  if(!under&&!has(c.x+1,c.f)){
   r(x+130,y+40,13,47,P.outline);r(x+132,y+43,9,40,0x587987);r(x+132,y+43,2,39,0x91b5ba);r(x+132,y+61,9,2,P.mid);r(x+129,y+87,15,3,P.stone);
  }
  // Footing of exposed underside, including the bottom of each basement stack.
  if(!has(c.x,c.f-1)){
   const base=y+128; r(x-3,base-3,134,13,P.outline);r(x-2,base,132,6,under?P.soil:P.stone);r(x-2,base,132,2,under?P.dark:P.light);r(x,base+6,128,2,P.shadow);
   for(let dx=20;dx<128;dx+=32)r(x+dx,base+2,1,4,P.shadow);
  }
 }
 // Roofs follow contiguous exposed tops, not a bounding rectangle. Basement ceilings are buried.
 for(const c of sorted){if(c.f<0||has(c.x,c.f+1))continue;if(has(c.x-1,c.f)&&!has(c.x-1,c.f+1))continue;
  let count=1;while(has(c.x+count,c.f)&&!has(c.x+count,c.f+1))count++;
  const x=c.x*128,y=-(c.f+1)*128,w=count*128;
  const l=has(c.x-1,c.f)?0:15, rr=has(c.x+count,c.f)?0:20;
  // A thin parapet with inset railing, stone coping, a visible upper plane and eave shadow.
  r(x-l,y-24,w+l+rr,27,P.outline);
  r(x-l+2,y-22,w+l+rr-4,4,P.highlight);
  r(x-l+2,y-18,w+l+rr-4,11,P.mid);
  r(x-l+4,y-16,w+l+rr-8,7,P.shadow);
  for(let dx=7;dx<w+l+rr-5;dx+=24){r(x-l+dx,y-16,4,7,P.rail);r(x-l+dx+4,y-15,1,6,P.dark);}
  r(x-l+2,y-9,w+l+rr-4,3,P.light);
  // Low planter accents tucked into the roof railing; no new occupancy.
  for(let dx=28;dx<w-16;dx+=88){r(x+dx,y-17,24,7,0x59493a);r(x+dx+1,y-18,22,5,0x708d45);r(x+dx+3,y-20,5,4,0xabc16a);r(x+dx+12,y-21,5,5,0x97b95d);r(x+dx+18,y-18,4,4,0xe0ab56);}
  r(x-l-2,y-6,w+l+rr+4,7,P.outline);r(x-l,y-5,w+l+rr,3,P.highlight);r(x-l,y-2,w+l+rr,3,P.stone);
 }
 const flag=roofBanner(cells);if(flag){r(flag.x-4,flag.y-3,4,42,P.outline);r(flag.x-3,flag.y-3,2,42,P.highlight);r(flag.x-5,flag.y-5,6,5,0xe4ba6c);r(flag.x,flag.y,34,23,0x493954);r(flag.x+1,flag.y+1,31,20,0x73527d);r(flag.x+1,flag.y+19,31,2,0xd6b26d);}
 return [...result,...architectureDetails(cells)];
}
export function paintBuildingShell(ctx:CanvasRenderingContext2D,cells:readonly Cell[],block:number,offsetX:number,groundY:number){
 const scale=block/SHELL_UNIT;
 for(const r of buildingShell(cells)){const x=Math.round(offsetX+r.x*scale),y=Math.round(groundY+r.y*scale),right=Math.round(offsetX+(r.x+r.w)*scale),bottom=Math.round(groundY+(r.y+r.h)*scale);ctx.fillStyle='#'+r.color.toString(16).padStart(6,'0');ctx.fillRect(x,y,Math.max(1,right-x),Math.max(1,bottom-y));}
}
