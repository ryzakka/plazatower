import {landmarkDetails} from './landmark-detail';
// Pure presentation helpers. No effect on district income, land ownership or ranking.
export const WORLD_REGIONS = [
 {x:86,y:59,grass:'#b8a35f',shade:'#7d7f49',sand:'#efd294',accent:'#dfaa65'},
 {x:234,y:59,grass:'#82b4a7',shade:'#477f83',sand:'#c6ded0',accent:'#98cadd'},
 {x:81,y:139,grass:'#8cac68',shade:'#527a4b',sand:'#d8d9a1',accent:'#b9ca82'},
 {x:239,y:139,grass:'#bc9967',shade:'#8e6e4a',sand:'#f0d2a0',accent:'#d6b17e'},
 {x:160,y:189,grass:'#a79bc4',shade:'#716b9c',sand:'#d8cce1',accent:'#b4a7d4'},
 {x:160,y:92,grass:'#8c9262',shade:'#5f6648',sand:'#d7be9b',accent:'#bb7458'},
] as const;
export type SkylineTower={height:number;land:number};
export function skylineLayout(towers:readonly SkylineTower[],width:number,height:number){
 const active=towers.filter(b=>b.height>0&&b.land>0);const gap=active.length>1?3:0;
 const unit=Math.min(4,Math.max(0,(width-gap*Math.max(0,active.length-1))/Math.max(1,active.reduce((s,b)=>s+b.land,0))));
 const total=active.reduce((s,b)=>s+b.land*unit,0)+gap*Math.max(0,active.length-1);let x=Math.max(0,Math.floor((width-total)/2));
 return active.map(b=>{const w=Math.max(1,Math.round(b.land*unit)),h=Math.max(3,Math.round(Math.min(50,b.height)*height/50));const r={x,w,h};x+=b.land*unit+gap;return r;});
}
export const cosmeticStage=(active:number,height:number,projects:number)=>Math.min(3,Math.max(0,(active>=2||height>=12?1:0)+(active>=5||height>=45?1:0)+(active>=8||projects>=2?1:0)));
export const projectArtState=(project:{funded:number;ends:number|null;complete:boolean}|undefined)=>project?.complete?'complete':project?.ends!=null?'building':project&&project.funded>0?'funding':'empty';
const rect=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c:CanvasRenderingContext2D,pts:number[][],color:string)=>{c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
function tree(c:CanvasRenderingContext2D,x:number,y:number,leaf='#6f995c',shade='#45764f',scale=1){c.save();c.translate(x,y);c.scale(scale,scale);rect(c,-2,-14,4,14,'#765641');rect(c,-4,-5,8,3,'#96704d');poly(c,[[-13,-14],[-13,-24],[-9,-24],[-9,-32],[-2,-32],[-2,-35],[6,-35],[6,-30],[11,-30],[11,-22],[15,-22],[15,-12],[8,-12],[8,-8],[-6,-8],[-6,-12]],shade);poly(c,[[-11,-16],[-11,-24],[-6,-24],[-6,-30],[3,-30],[3,-27],[9,-27],[9,-18],[5,-18],[5,-14],[-4,-14],[-4,-16]],leaf);rect(c,-6,-25,5,3,'#b5c98a');rect(c,2,-20,5,3,'#9ab773');c.restore();}
function lamp(c:CanvasRenderingContext2D,x:number,y:number){rect(c,x-2,y-31,4,31,'#52616a');rect(c,x-5,y-3,10,3,'#59686a');rect(c,x-6,y-37,12,8,'#52616a');rect(c,x-4,y-35,8,4,'#fff0b7');rect(c,x-4,y-39,8,2,'#394d58');}
export function drawStreetProp(c:CanvasRenderingContext2D,stage:number,region:number){const r=WORLD_REGIONS[region]??WORLD_REGIONS[0];rect(c,0,44,64,8,'#b6bc85');tree(c,17,45,r.grass,r.shade,.9);if(stage>=1)lamp(c,48,46);if(stage>=2){rect(c,29,39,14,3,'#9a7954');rect(c,31,34,10,5,'#c0a06b');rect(c,30,42,2,4,'#635c55');rect(c,41,42,2,4,'#635c55');}if(stage>=3){rect(c,4,45,26,3,'#638656');for(const x of [6,13,21])rect(c,x,43,3,3,'#e7b28d');}}
function drawLandmarkBase(c:CanvasRenderingContext2D,id:string,state:ReturnType<typeof projectArtState>,region:number){const r=WORLD_REGIONS[region]??WORLD_REGIONS[0];rect(c,4,88,152,9,'#9e9b77');rect(c,7,84,146,5,'#d3c5a1');rect(c,10,72,140,12,r.grass);if(state!=='complete'){rect(c,20,73,120,9,state==='empty'?r.grass:'#b79a75');if(state==='empty'){rect(c,72,70,16,12,'#bda47d');rect(c,75,72,10,7,'#e5d2a5');return;}for(let x=18;x<146;x+=16){rect(c,x,65,3,19,'#89674e');rect(c,x,67,15,4,'#dbb37c');}if(state==='building'){for(const x of [40,80,120]){rect(c,x,28,3,43,'#a4865a');rect(c,x-7,40,17,2,'#886f50');rect(c,x-7,59,17,2,'#886f50');}rect(c,30,69,100,4,'#c2a17a');}return;}
 if(id==='park'){tree(c,25,75,r.grass,r.shade,1.3);tree(c,135,76,r.grass,r.shade,1.1);rect(c,45,79,70,5,'#e2c9a0');poly(c,[[52,69],[108,69],[119,79],[108,85],[52,85],[41,79]],'#8a9494');poly(c,[[55,71],[105,71],[113,78],[105,81],[55,81],[47,78]],'#82c8db');rect(c,77,51,6,24,'#b9b9ad');rect(c,67,52,26,3,'#d2d2c3');rect(c,75,47,10,5,'#b5e1e2');for(const x of [60,98])rect(c,x,60,3,11,'#c4e4e5');}
 else if(id==='monument'){rect(c,47,78,66,7,'#7f8b8f');rect(c,53,69,54,9,'#a7aca4');rect(c,62,56,36,13,'#d5c7a6');rect(c,69,26,22,30,'#c2b291');rect(c,73,30,4,24,'#e8d9b3');poly(c,[[69,26],[80,8],[91,26]],'#e8c06f');rect(c,77,12,6,8,'#f5d48b');tree(c,25,78,r.grass,r.shade,.8);tree(c,134,78,r.grass,r.shade,.8);}
 else if(id==='library'){rect(c,24,35,112,46,'#d2b58e');rect(c,24,35,112,5,'#f0dab2');poly(c,[[14,35],[80,9],[146,35]],'#8b654f');poly(c,[[22,33],[80,14],[138,33]],'#bd8b64');rect(c,24,39,112,4,'#805e49');for(const x of [29,59,91,121]){rect(c,x,43,8,34,'#eee1bf');rect(c,x+5,43,3,34,'#b69e78');}for(const x of [40,100]){rect(c,x,49,13,18,'#65889c');rect(c,x+5,49,2,18,'#e1d1ac');rect(c,x,57,13,2,'#e1d1ac');}rect(c,70,49,20,32,'#72584a');rect(c,74,53,5,14,'#9ab7bc');rect(c,82,53,5,14,'#9ab7bc');rect(c,56,81,48,4,'#8e8e82');}
 else {tree(c,80,80,r.grass,r.shade,1.4);}}
export function drawLandmark(c:CanvasRenderingContext2D,id:string,state:ReturnType<typeof projectArtState>,region:number){drawLandmarkBase(c,id,state,region);landmarkDetails(c,id,state,region);}
export function drawSkyline(c:CanvasRenderingContext2D,towers:readonly SkylineTower[],region:number,completed:readonly string[]){const w=c.canvas.width,h=c.canvas.height,r=WORLD_REGIONS[region]??WORLD_REGIONS[0];const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#79abc7');sky.addColorStop(1,'#e7d9af');c.fillStyle=sky;c.fillRect(0,0,w,h);rect(c,w-37,10,13,13,'#fff0b5');
 // Background is landscape, not fictitious competitors. Skyline bars remain based on active buildings.
 for(let i=0;i<Math.ceil(w/9);i++){const peak=10+Math.round((Math.sin(i*.34+region)*.5+.5)*17);rect(c,i*9,h-13-peak,9,peak,'#afc4b2');}rect(c,0,h-13,w,13,r.shade);rect(c,0,h-13,w,3,r.grass);
 // Show low buildings clearly without assigning them fabricated floors.
 const maxHeight=Math.max(5,...towers.map(t=>t.height));const scale=Math.min((h-29)/maxHeight,8);const active=towers.filter(t=>t.height>0&&t.land>0);const layout=skylineLayout(active,w-12,h-23);for(const [i,b] of layout.entries()){const t=active[i],x=6+b.x,bh=Math.max(3,Math.round(t.height*scale)),y=h-13-bh;rect(c,x,y,b.w,bh,r.accent);rect(c,x+b.w-2,y,2,bh,r.shade);rect(c,x,y,b.w,2,'#675d50');for(let yy=y+4;yy<h-15;yy+=Math.max(5,Math.round(scale)))for(let xx=x+3;xx<x+b.w-2;xx+=6)rect(c,xx,yy,3,3,(i+xx+yy)%4===0?'#8ba4a6':'#f8e1a8');}if(!active.length)for(const x of [18,w-18])tree(c,x,h-13,r.grass,r.shade,.65);for(let i=0;i<Math.min(3,completed.length);i++)rect(c,6+i*8,h-8,5,5,'#e7ba5e');}
// Distinct silhouettes and terrain for the fictional regions.
const islandShapes=[
[[-38,-10],[-32,-24],[-17,-30],[-8,-25],[8,-32],[23,-27],[38,-13],[39,3],[31,17],[15,23],[7,28],[-13,25],[-30,17],[-40,4]],
[[-37,-8],[-28,-21],[-8,-30],[6,-30],[12,-24],[27,-26],[35,-15],[39,0],[29,11],[22,10],[15,25],[-1,27],[-13,18],[-29,22],[-36,9]],
[[-39,-7],[-29,-19],[-17,-27],[-3,-31],[10,-28],[18,-21],[34,-18],[40,-5],[29,4],[35,14],[23,25],[9,28],[-7,21],[-20,25],[-33,11]],
[[-38,-10],[-31,-24],[-16,-30],[2,-32],[19,-25],[32,-18],[40,-4],[35,13],[23,23],[4,27],[-15,24],[-31,15],[-40,4]],
[[-37,-12],[-28,-27],[-10,-32],[5,-24],[20,-26],[37,-13],[39,3],[29,13],[18,12],[10,27],[-8,25],[-23,18],[-37,13]],
[[-30,-5],[-22,-20],[-8,-25],[4,-20],[17,-24],[27,-11],[32,4],[22,17],[12,22],[-4,19],[-16,22],[-25,11]]];
export function drawWorldMap(c:CanvasRenderingContext2D,selected:number,counts:readonly number[],completed:readonly number[],terrain=true){const w=320,h=240;c.imageSmoothingEnabled=false;rect(c,0,0,w,h,'#202d47');for(let i=0;i<93;i++){const x=(i*73+13)%w,y=(i*47+5)%h;rect(c,x,y,i%9===0?2:1,1,i%3?'#638197':'#e7d9af');}c.save();c.beginPath();c.ellipse(160,120,148,112,0,0,Math.PI*2);c.clip();const sea=c.createLinearGradient(0,10,0,235);sea.addColorStop(0,'#74b2be');sea.addColorStop(.5,'#438ba6');sea.addColorStop(1,'#285778');c.fillStyle=sea;c.fillRect(0,0,w,h);for(let y=12;y<230;y+=11)for(let x=(y*17)%23;x<w;x+=23){rect(c,x,y,7,1,'#a8d1ce35');rect(c,x+4,y+2,4,1,'#e1e8d026');}
 // Latitude and longitude lines are deliberately subtle, behind the terrain.
 c.strokeStyle='#e1e7d018';c.lineWidth=1;for(const r of [55,104]){c.beginPath();c.ellipse(160,120,r,112,0,0,Math.PI*2);c.stroke();}for(const y of [72,165]){c.beginPath();c.ellipse(160,y,148,22,0,0,Math.PI*2);c.stroke();}
 if(terrain)for(const [i,r] of WORLD_REGIONS.entries()){const shape=islandShapes[i],sx=i===4?.70:i===2?.93:1,sy=i===4?.80:1;const outline=(xscale:number,yscale:number,dy=0)=>shape.map(([x,y])=>[r.x+Math.round(x*xscale),r.y+Math.round(y*yscale)+dy]);poly(c,outline(sx*1.12,sy*1.12,3),'#76b3ba');poly(c,outline(sx,sy,4),'#255f70');poly(c,outline(sx,sy),i===selected?'#ffe9a2':r.sand);const inner=outline(sx*.89,sy*.83);poly(c,inner,r.grass);c.save();c.beginPath();inner.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 for(let j=0;j<47;j++){const x=r.x-32*sx+(j*13+i*7)%Math.floor(64*sx),y=r.y-22*sy+(j*19+i*3)%Math.floor(44*sy);rect(c,x,y,2+j%3,1,j%2?'#e9e5ac44':'#334e4e22');}
 for(let j=0;j<3;j++){const mx=r.x+(j-1)*15*sx,my=r.y-5+(j%2)*5,hh=12+(j*7+i*3)%12;poly(c,[[mx-11*sx,my+8],[mx,my-hh],[mx+12*sx,my+8]],r.shade);poly(c,[[mx,my-hh],[mx+12*sx,my+8],[mx+3*sx,my+8]],'#263d4b30');poly(c,[[mx-4*sx,my-hh+7],[mx,my-hh],[mx+5*sx,my-hh+8],[mx,my-hh+5]],i===3?'#ddc399':'#e2e6d3');}
 const river=[[r.x+5*sx,r.y-4],[r.x+9*sx,r.y+5],[r.x+3*sx,r.y+10],[r.x+8*sx,r.y+20],[r.x+13*sx,r.y+26]];c.strokeStyle='#7ebbd0';c.lineWidth=2;c.beginPath();river.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 for(let k=0;k<9;k++){const x=r.x-24*sx+(k*13%49)*sx,y=r.y+9+(k*7%13);tree(c,x,y,r.grass,r.shade,.22);}
 const n=Math.min(5,Math.ceil((counts[i]??0)/2));for(let j=0;j<n;j++){const x=r.x-(n*6)/2+j*7;const bh=6+(j*7+i*3)%10;rect(c,x,r.y+12-bh,6,bh,r.accent);rect(c,x,r.y+12-bh,6,1,'#f0ddaa');rect(c,x+2,r.y+14-bh,2,2,'#f5e7bc');}if(completed[i])rect(c,r.x+20*sx,r.y+8,4,5,'#f4ce77');c.restore();}
 c.restore();c.strokeStyle='#a6d4ce';c.lineWidth=2;c.beginPath();c.ellipse(160,120,148,112,0,0,Math.PI*2);c.stroke();}
