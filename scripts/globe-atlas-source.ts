// In Vite dev, run (await import('/scripts/globe-atlas-source.ts')).downloadGlobeAtlas()
// in the browser console. Encode the result with cwebp -lossless globe-atlas.png -o public/assets/world/globe-atlas-clouds.webp.
// The upper half is terrain RGB. The lower half stores city lights in red and clouds in green.
// A fictional atlas. Polygons use degrees of longitude and latitude so the district
// pins and the surface can share the same coordinate system.
type Position=readonly [longitude:number,latitude:number];
const land:readonly (readonly Position[])[]=[
 // Northern Arunika and its southern peninsula.
 [[-91,50],[-84,56],[-75,57],[-71,62],[-57,61],[-53,66],[-43,64],[-35,57],[-29,55],[-33,50],[-26,46],[-31,41],[-26,35],[-31,31],[-27,26],[-38,23],[-36,17],[-43,14],[-48,20],[-55,20],[-50,12],[-58,9],[-64,15],[-65,22],[-76,27],[-76,33],[-86,36],[-83,43]],
 [[-49,73],[-40,75],[-33,71],[-29,68],[-38,65],[-49,67]],
 [[-67,11],[-61,8],[-61,5],[-67,4],[-72,7]],
 [[-42,8],[-36,7],[-33,3],[-39,2],[-43,4]],
 // Savana's western cordillera, dry interior and long southern coast.
 [[-86,-19],[-77,-14],[-69,-16],[-62,-13],[-55,-18],[-51,-24],[-39,-27],[-38,-33],[-44,-37],[-38,-44],[-44,-45],[-45,-52],[-52,-54],[-50,-60],[-58,-61],[-65,-59],[-68,-52],[-74,-50],[-73,-44],[-81,-39],[-78,-33],[-86,-27]],
 [[-71,-57],[-67,-63],[-72,-64],[-76,-60]],
 // Nirmala spans the equator and fans out into a chain of low islands.
 [[-27,3],[-22,10],[-12,11],[-7,16],[0,12],[6,13],[11,10],[13,5],[21,4],[25,-2],[19,-5],[20,-10],[12,-12],[11,-17],[4,-22],[-3,-22],[-4,-17],[-10,-18],[-13,-11],[-19,-12],[-23,-7],[-28,-5]],
 [[23,-14],[29,-12],[33,-16],[30,-19],[26,-20],[22,-19]],
 [[28,3],[32,4],[35,1],[34,-2],[30,-3]],
 [[-13,-23],[-8,-25],[-11,-29],[-17,-27]],
 // Ebun and the northern mainland.
 [[3,45],[12,45],[10,52],[19,55],[16,61],[25,66],[31,62],[42,63],[49,68],[63,65],[69,69],[77,65],[80,59],[93,56],[96,48],[86,46],[87,41],[76,39],[77,35],[68,31],[64,22],[59,17],[52,19],[49,27],[43,28],[42,24],[34,24],[28,29],[21,27],[20,32],[14,35],[11,33],[5,37]],
 [[25,72],[34,76],[42,76],[47,72],[37,69],[31,69]],
 [[77,23],[84,27],[93,23],[98,18],[92,15],[90,11],[84,13],[86,18]],
 // Cakrawala and the craggy southern archipelago.
 [[39,-20],[42,-13],[50,-15],[57,-8],[65,-12],[68,-18],[78,-19],[80,-25],[87,-29],[84,-37],[76,-41],[72,-48],[64,-49],[58,-44],[52,-46],[47,-42],[41,-34],[44,-31],[36,-28]],
 [[84,-45],[92,-41],[100,-45],[98,-54],[93,-59],[90,-56],[86,-50]],
 [[78,-8],[85,-6],[91,-10],[89,-14],[82,-13]],
 [[35,-49],[41,-48],[45,-53],[40,-55],[35,-54]],
 // The far hemisphere also has a connected geography and smaller island chains.
 [[-173,54],[-163,56],[-159,62],[-148,63],[-142,57],[-131,59],[-122,54],[-109,50],[-113,43],[-104,39],[-105,29],[-114,24],[-119,17],[-125,16],[-135,9],[-142,12],[-147,20],[-153,19],[-151,26],[-162,32],[-169,40]],
 [[-155,-8],[-145,-4],[-138,-10],[-131,-11],[-127,-17],[-119,-23],[-121,-31],[-129,-34],[-129,-44],[-140,-50],[-149,-46],[-154,-37],[-160,-32],[-158,-27],[-167,-23],[-165,-17]],
 [[115,64],[130,66],[141,62],[149,64],[163,58],[172,52],[168,47],[158,44],[161,37],[151,33],[144,34],[140,28],[130,28],[126,22],[119,25],[122,37],[113,42],[116,52],[109,58]],
 [[109,13],[118,17],[125,14],[132,17],[137,10],[129,4],[121,5],[115,2],[110,7]],
 [[148,-6],[156,-2],[164,-8],[174,-12],[171,-20],[161,-23],[155,-29],[145,-27],[141,-21],[134,-18],[137,-11]],
 [[136,-35],[143,-31],[150,-36],[148,-43],[140,-49],[134,-46],[131,-41]],
 [[112,-23],[118,-19],[124,-23],[122,-29],[115,-30],[109,-26]],
 [[-119,-51],[-112,-49],[-108,-53],[-113,-58],[-122,-57]],
 [[-180,-76],[-166,-74],[-153,-76],[-144,-72],[-129,-71],[-118,-75],[-104,-72],[-92,-75],[-79,-70],[-63,-72],[-57,-68],[-44,-71],[-30,-75],[-17,-72],[-4,-76],[9,-75],[21,-77],[33,-72],[45,-73],[57,-70],[69,-73],[81,-71],[96,-75],[109,-69],[122,-71],[135,-76],[151,-73],[163,-76],[180,-76],[180,-90],[-180,-90]],
];

const ranges:readonly (readonly Position[])[]=[
 [[-76,50],[-65,44],[-63,36],[-61,26]], [[-54,57],[-46,57],[-40,51]],
 [[-76,-22],[-70,-31],[-72,-39],[-64,-52]], [[-54,-26],[-48,-32]],
 [[-16,7],[-9,1],[-3,-2],[3,-11],[10,-15]],
 [[24,55],[36,54],[46,52],[56,48],[68,48]], [[63,55],[75,56],[86,50]],
 [[48,-20],[55,-25],[64,-28],[73,-33],[72,-40]], [[91,-47],[95,-52]],
 [[-159,53],[-148,49],[-138,41],[-122,33]], [[-149,-18],[-139,-27],[-140,-40]],
 [[122,53],[132,48],[147,46],[158,49]], [[145,-13],[155,-15],[164,-15]],
];

export interface GlobeAtlas {width:number;height:number;colors:Uint8ClampedArray;lights:Uint8Array;clouds:Uint8Array}
const WIDTH=900,HEIGHT=450;
const clamp=(value:number)=>Math.max(0,Math.min(1,value));
const xOf=(longitude:number)=>(longitude/360+.5)*WIDTH;
const yOf=(latitude:number)=>(.5-latitude/180)*HEIGHT;
const size=WIDTH*HEIGHT;

function layer(){
 const canvas=document.createElement('canvas');
 canvas.width=WIDTH;canvas.height=HEIGHT;
 return canvas.getContext('2d',{willReadFrequently:true})!;
}
function random(x:number,y:number){
 const seed=Math.imul(x,374761393)+Math.imul(y,668265263);
 return ((Math.imul(seed^(seed>>>13),1274126177)>>>16)&65535)/65535;
}
function noise(x:number,y:number,columns:number){
 const u=x*columns/WIDTH,v=y*columns/WIDTH;
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
 const s=a*a*(3-2*a),t=b*b*(3-2*b);
 const left=i%columns,right=(i+1)%columns;
 return (random(left,j)*(1-s)+random(right,j)*s)*(1-t)+(random(left,j+1)*(1-s)+random(right,j+1)*s)*t;
}

function coastDistances(mask:Uint8Array){
 const result=new Uint8Array(size).fill(90);
 for(let y=1;y<HEIGHT-1;y++)for(let x=0;x<WIDTH;x++){
  const i=y*WIDTH+x;
  if(mask[i]!==mask[i-WIDTH]||mask[i]!==mask[i+WIDTH]||mask[i]!==mask[y*WIDTH+(x+1)%WIDTH])result[i]=0;
 }
 // Chamfer distance in thirds of a texel. Two sweeps are enough for the short shelves.
 for(let y=1;y<HEIGHT;y++)for(let x=1;x<WIDTH-1;x++){
  const i=y*WIDTH+x;
  result[i]=Math.min(result[i],result[i-1]+3,result[i-WIDTH]+3,result[i-WIDTH-1]+4,result[i-WIDTH+1]+4);
 }
 for(let y=HEIGHT-2;y>=0;y--)for(let x=WIDTH-2;x>=1;x--){
  const i=y*WIDTH+x;
  result[i]=Math.min(result[i],result[i+1]+3,result[i+WIDTH]+3,result[i+WIDTH+1]+4,result[i+WIDTH-1]+4);
 }
 return result;
}

export function createGlobeAtlas():GlobeAtlas{
 const coast=layer();
 for(const points of land){
  coast.beginPath();
  points.forEach(([lon,lat],i)=>i?coast.lineTo(xOf(lon),yOf(lat)):coast.moveTo(xOf(lon),yOf(lat)));
  coast.closePath();coast.fill();
 }
 const outline=coast.getImageData(0,0,WIDTH,HEIGHT).data;
 const mask=new Uint8Array(size);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const sx=(Math.round(x+8*(noise(x,y,113)-.5))+WIDTH)%WIDTH;
  const sy=Math.round(Math.max(0,Math.min(HEIGHT-1,y+6*(noise(x,y,97)-.5))));
  mask[y*WIDTH+x]=outline[(sy*WIDTH+sx)*4+3]>127?1:0;
 }
 const distance=coastDistances(mask);
 const peaks=layer();
 peaks.lineJoin=peaks.lineCap='round';
 for(const [width,opacity] of [[49,.2],[27,.28],[12,.52],[4,.67]]){
  peaks.lineWidth=width;peaks.strokeStyle=`rgb(255 255 255 / ${opacity})`;
  for(const path of ranges){
   peaks.beginPath();
   path.forEach(([lon,lat],i)=>i?peaks.lineTo(xOf(lon),yOf(lat)):peaks.moveTo(xOf(lon),yOf(lat)));
   peaks.stroke();
  }
 }
 const elevation=peaks.getImageData(0,0,WIDTH,HEIGHT).data;
 const colors=new Uint8ClampedArray(size*3),lights=new Uint8Array(size),clouds=new Uint8Array(size);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const i=y*WIDTH+x,j=i*3;
  const polar=Math.abs(2*y/HEIGHT-1),coastal=1-Math.min(1,distance[i]/45);
  const large=noise(x,y,13),detail=noise(x,y,57),grain=random(x,y)-.5;
  if(mask[i]){
   const height=elevation[i*4+3]/255;
   const dry=clamp((large-.42)*2.7+(1-polar)*.18);
   const forest=15*(detail-.5)+5*grain;
   const stone=height*(18+19*detail)+.38*(elevation[i*4+3]-elevation[Math.max(0,i-WIDTH-1)*4+3]);
   const snow=clamp((height+polar*.88+detail*.18-1.03)*3+(polar-.81)*4);
   const sand=coastal*coastal*.30;
   const r=43+88*dry+stone+forest,g=100+33*dry+stone*.62+forest,b=71-13*dry+stone*.76+forest*.4;
   colors[j]=r+(221-r)*snow+(173-r)*sand;
   colors[j+1]=g+(233-g)*snow+(168-g)*sand;
   colors[j+2]=b+(220-b)*snow+(103-b)*sand;
   const town=clamp(coastal*.77+.84*detail-.51)*clamp(1-polar-height);
   if(snow<.3&&random(x+143,y+421)>.997-town*.045)lights[i]=Math.round((.42+town)*160);
  }else{
   const shelf=coastal*coastal,texture=14*(large-.5)+4*grain;
   colors[j]=17+30*shelf+texture*.45;
   colors[j+1]=64+84*shelf+texture;
   colors[j+2]=102+51*shelf+texture;
  }
  // Warp stretched noise so the clouds form wisps and broad fronts instead of grids.
  const wind=(y+46*(noise(x,y,8)-.5)+12*(noise(x,y,19)-.5))*2.1;
  const front=.57*noise(x,wind,14)+.3*noise(x,wind*1.18,37)+.13*noise(x,wind,91);
  const cloud=clamp((front-.52)*3.4)**1.2;
  clouds[i]=Math.round(255*cloud*clamp((1-polar)*5));
 }
 return {width:WIDTH,height:HEIGHT,colors,lights,clouds};
}

export function globeAtlasCanvas(){
 const {width,height,colors,lights,clouds}=createGlobeAtlas();
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height*2;
 const ctx=canvas.getContext('2d')!;
 const frame=ctx.createImageData(canvas.width,canvas.height);
 for(let i=0;i<width*height;i++){
  const color=i*3,out=i*4,night=(width*height+i)*4;
  frame.data[out]=colors[color];frame.data[out+1]=colors[color+1];frame.data[out+2]=colors[color+2];frame.data[out+3]=255;
  frame.data[night]=lights[i];frame.data[night+1]=clouds[i];frame.data[night+3]=255;
 }
 ctx.putImageData(frame,0,0);
 return canvas;
}
export function downloadGlobeAtlas(){
 const link=document.createElement('a');
 link.href=globeAtlasCanvas().toDataURL('image/png');
 link.download='globe-atlas.png';
 link.click();
}
