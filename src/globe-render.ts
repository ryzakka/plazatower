import type {GlobeAtlas} from './globe-atlas';
import type {GlobeCamera} from './globe-geometry';

export interface GlobeScreen {width:number;height:number;radius:number;x:number;y:number}
// Keep the orbital light in the same direction while the player rotates the surface.
// This keeps the terminator in view and lets every continent pass through it.
export const ORBIT_SUN={x:-.8597,y:.3746,depth:.3473};
const RAD=Math.PI/180;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const AIR_EDGE=1.105;
const LIGHT_LEVELS=256;
const lightTable=Array.from({length:LIGHT_LEVELS},(_,index)=>{
 const incidence=2*index/(LIGHT_LEVELS-1)-1;
 const day=smooth((incidence+.14)/.76);
 const dusk=smooth(1-Math.abs(incidence+.032)/.31);
 const lights=1-smooth((incidence+.28)/.28);
 return {day,dusk,lights};
});
const OCEAN:GlobeAtlas={width:1,height:1,data:new Uint8ClampedArray([22,82,124,255,0,0,0,255])};

export function drawGlobe(frame:ImageData,scene:GlobeScreen,camera:GlobeCamera,atlas:GlobeAtlas=OCEAN){
 const {width,height,data}=frame;
 const r=scene.radius*camera.zoom*width/scene.width;
 const x0=scene.x*width/scene.width,y0=scene.y*height/scene.height;
 const pitch=camera.latitude*RAD,yaw=camera.longitude*RAD;
 const sine=Math.sin(pitch),cosine=Math.cos(pitch);
 const {width:mapWidth,height:mapHeight,data:terrain}=atlas;
 const nightOffset=mapWidth*mapHeight*4;
 const airEdgeSquared=AIR_EDGE*AIR_EDGE;
 const airRadius=r*AIR_EDGE;
 data.fill(0);
 for(let y=Math.max(0,Math.floor(y0-airRadius));y<Math.min(height,Math.ceil(y0+airRadius));y++){
  const sy=(y0-y-.5)/r;
  const span=Math.sqrt(Math.max(0,airEdgeSquared-sy*sy))*r;
  for(let x=Math.max(0,Math.floor(x0-span));x<Math.min(width,Math.ceil(x0+span));x++){
   const sx=(x+.5-x0)/r,radial=sx*sx+sy*sy,out=(y*width+x)*4;
   const sunward=ORBIT_SUN.x*sx+ORBIT_SUN.y*sy;
   if(radial>=1){
    const air=1-(Math.sqrt(radial)-1)/(AIR_EDGE-1);
    if(air<=0)continue;
    const warm=smooth((sunward+.04)*1.3);
    data[out]=35+220*warm;
    data[out+1]=142+18*warm;
    data[out+2]=240-135*warm;
    data[out+3]=air*air*air*(125+104*warm);
    continue;
   }
   const depth=Math.sqrt(1-radial);
   const latitude=Math.asin(Math.max(-1,Math.min(1,sy*cosine+depth*sine)));
   const longitude=Math.atan2(sx,depth*cosine-sy*sine)+yaw;
   const u=Math.floor((longitude/(2*Math.PI)+1.5)*mapWidth)%mapWidth;
   const v=Math.min(mapHeight-1,Math.floor((.5-latitude/Math.PI)*mapHeight));
   const texel=(v*mapWidth+u)*4;
   const incidence=sunward+ORBIT_SUN.depth*depth;
   const {day,dusk,lights:darkness}=lightTable[Math.max(0,Math.min(LIGHT_LEVELS-1,Math.round((incidence+1)/2*(LIGHT_LEVELS-1))))];
   const rim=(1-depth)**3;
   const city=terrain[nightOffset+texel]*darkness;
   data[out]=5+terrain[texel]*(.16+.88*day)+35*dusk+rim*(14+56*day)+city;
   data[out+1]=10+terrain[texel+1]*(.16+.83*day)+16*dusk+rim*(37+42*day)+city*.63;
   data[out+2]=24+terrain[texel+2]*(.15+.78*day)+8*dusk+rim*(75+20*day)+city*.29;
   const coverage=Math.min(1,(1-radial)*r*.55+.45);
   if(coverage===1){data[out+3]=255;continue;}
   // Blend the solid surface over the halo at the limb to avoid a dark pixel seam.
   const warm=smooth((sunward+.04)*1.3);
   const air=(1-coverage)*(.49+.41*warm),opacity=coverage+air;
   data[out]=(coverage*data[out]+air*(35+220*warm))/opacity;
   data[out+1]=(coverage*data[out+1]+air*(142+18*warm))/opacity;
   data[out+2]=(coverage*data[out+2]+air*(240-135*warm))/opacity;
   data[out+3]=opacity*255;
  }
 }
}
