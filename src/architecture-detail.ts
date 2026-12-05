import type {Cell} from './building';
import type {ShellRect} from './building-shell';
/** Pixel masonry over exposed building edges. Nothing here changes occupancy. */
export function architectureDetails(cells:readonly Cell[]):ShellRect[]{
 const keys=new Set(cells.map(c=>`${c.x}:${c.f}`)), unique=[...new Map(cells.map(c=>[`${c.x}:${c.f}`,c])).values()].sort((a,b)=>a.f-b.f||a.x-b.x);
 const has=(x:number,f:number)=>keys.has(`${x}:${f}`),out:ShellRect[]=[];
 const r=(x:number,y:number,w:number,h:number,color:number)=>{if(w>0&&h>0)out.push({x,y,w,h,color});};
 const dark=0x58423b,shade=0x8e6d58,stone=0xc2a083,light=0xf0d7b0,cream=0xffedce,green=0x56783d,leaf=0x9cb963;
 for(const c of unique){const x=c.x*128,y=-(c.f+1)*128,below=c.f<0;
  for(const side of [-1,1]){if(has(c.x+side,c.f))continue;const edge=side<0?x-12:x+130,wide=side<0?9:13;
   // Shallow pilaster with an inset window and stepped stone capital.
   r(edge,y+12,wide,2,below?0x6b5950:light);r(edge,y+15,wide,2,shade);
   r(edge,y+105,wide,2,below?0x6b5950:light);r(edge,y+107,wide,2,shade);
   // Narrow stone blocks, edge lighting and bracket capitals: only exposed side faces.
   for(let dy=4;dy<124;dy+=14){r(edge,y+dy,wide,1,dark);r(edge+1,y+dy+1,wide-2,1,below?0x9b8170:cream);}
   if(!below){r(edge-1,y+5,wide+2,3,shade);r(edge,y+6,wide,1,cream);r(edge-1,y+112,wide+2,4,shade);r(edge,y+113,wide,1,light);const wx=edge+1,ww=wide-2;r(wx,y+37,ww,50,dark);r(wx+1,y+39,ww-2,46,0x416778);r(wx+2,y+40,2,43,0x9cc4cb);r(wx,y+59,ww,2,light);r(wx,y+83,ww,2,stone);r(edge-1,y+88,wide+2,3,light);r(edge-1,y+91,wide+2,2,shade);
    for(let k=0;k<3;k++){r(edge+1,y+21+k*5,2,1,cream);r(edge+wide-3,y+96+k*3,2,1,shade);}
   }else for(let k=0;k<4;k++){r(edge,y+23+k*22,wide,1,0x52463f);r(edge+1,y+24+k*22,wide-2,1,0x968273);}
  }
  if(!has(c.x,c.f+1)&&!below){
   // Cornice courses, individual stone joints, rooftop planters on a continuous segment.
   for(let k=5;k<125;k+=26){r(x+k,y-12,1,4,shade);r(x+k+1,y-12,1,4,light);}
   // Patterned cornice, recessed gold fittings and alternating stone highlights.
   for(let k=8;k<123;k+=16){r(x+k,y-9,8,3,shade);r(x+k+1,y-9,6,1,cream);r(x+k+2,y-7,4,1,0xa87c51);}
   r(x+2,y-5,124,1,cream);r(x+2,y-3,124,2,shade);
   for(const px of [x+23,x+79]){r(px,y-17,28,6,dark);r(px+1,y-16,26,4,stone);r(px+2,y-18,24,3,green);for(let j=0;j<5;j++){const dx=px+2+j*5,hh=4+(j*7+c.x*3)%5;r(dx,y-18-hh,5,hh,green);r(dx+1,y-18-hh,3,2,leaf);if((j+c.x)%2===0)r(dx+1,y-20-hh,3,2,(j+c.x)%3===0?0xe79d66:0xe9d28c);}}
  }
  if(!has(c.x,c.f-1)){const base=y+128;for(let k=8;k<124;k+=18){r(x+k,base+2,1,4,shade);r(x+k+1,base+2,1,1,below?0xa28d78:cream);}}
 }
 // Decorative roof pediment only on wide, uninterrupted exposed roof segments.
 for(const c of unique){if(c.f<0||has(c.x,c.f+1)||(has(c.x-1,c.f)&&!has(c.x-1,c.f+1)))continue;let n=1;while(has(c.x+n,c.f)&&!has(c.x+n,c.f+1))n++;if(n<3)continue;
  const cx=(c.x+n/2)*128,y=-(c.f+1)*128;
  for(let i=0;i<9;i++){const half=46-i*4,yy=y-22-i*3;r(cx-half,yy-3,half*2,4,dark);r(cx-half+2,yy-2,half*2-4,3,stone);r(cx-half+3,yy-2,half*2-6,1,light);}
  r(cx-22,y-38,44,14,shade);r(cx-20,y-36,40,12,0x496f87);r(cx-18,y-35,15,2,0x9ac0d0);r(cx-1,y-36,2,12,light);r(cx-20,y-30,40,2,stone);r(cx-28,y-23,56,3,cream);r(cx-6,y-47,12,4,0xd5a653);r(cx-2,y-51,4,12,0xf3d38a);r(cx-5,y-47,10,3,0xf5d795);
 }
 return out;
}
