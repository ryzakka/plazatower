/** Island centres and the logo controls use the same coordinate space. */
export function globeComposition(portrait:boolean){const w=portrait?320:620,h=portrait?420:400;const positions=portrait?[[80,62],[240,62],[160,191],[80,320],[240,320]]:[[165,78],[455,78],[310,246],[110,246],[510,246]];return {w,h,positions,extent:portrait?148:184};}
export function globeOcean(c:CanvasRenderingContext2D,w:number,h:number){
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#253f77');sky.addColorStop(.48,'#6eb5d7');sky.addColorStop(1,'#d5e8db');c.fillStyle=sky;c.fillRect(0,0,w,h);
 const cx=w/2,cy=h*.49,rx=w*.482,ry=h*.475;
 // Atmospheric rim, then clipped sea. All island positions remain decorative.
 for(const [s,a] of [[1.035,.12],[1.018,.20],[1.006,.30]]){c.beginPath();c.ellipse(cx,cy,rx*s,ry*s,0,0,Math.PI*2);c.fillStyle=`rgba(191,236,231,${a})`;c.fill();}
 c.save();c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.clip();const sea=c.createRadialGradient(cx-rx*.34,cy-ry*.55,ry*.04,cx,cy,Math.max(rx,ry));sea.addColorStop(0,'#78d5df');sea.addColorStop(.42,'#329dc4');sea.addColorStop(.78,'#266b9d');sea.addColorStop(1,'#194b84');c.fillStyle=sea;c.fillRect(0,0,w,h);
 // Sparse pixel wave clusters rather than an opaque grid across the islands.
 for(let y=5;y<h;y+=6)for(let x=(y*19)%23;x<w;x+=23){const k=(x*13+y*7)%11;c.fillStyle=k<3?'#d5f2e7':'#91d8df';c.globalAlpha=.09+k*.013;c.fillRect(x,y,3+k%7,1);if(k<4)c.fillRect(x+2,y+2,4,1);}c.globalAlpha=1;
 for(const a of [.37,.72]){c.strokeStyle='#d8f0dc14';c.lineWidth=1;c.beginPath();c.ellipse(cx,cy,rx*a,ry,0,0,Math.PI*2);c.stroke();}c.restore();c.strokeStyle='#b9ebe6';c.lineWidth=1.6;c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.stroke();
 for(const [x,y,s] of [[w*.045,h*.08,.8],[w*.89,h*.05,.72],[w*.04,h*.91,.68],[w*.87,h*.94,.8]]){c.save();c.translate(x,y);c.scale(s,s);for(const [dx,dy,ww,hh,col] of [[-17,5,50,5,'#8ab5ce'],[-20,0,55,5,'#dbe9e5'],[-12,-6,40,8,'#edf3e4'],[-1,-12,20,9,'#f7f2dc']] as const){c.fillStyle=col;c.fillRect(dx,dy,ww,hh);}c.restore();}
}
/** Compact skyline: only real active towers, visible gaps and bounded heights. */
export function miniatureLayout(towers:readonly {height:number;land:number}[],width:number){const active=towers.filter(t=>t.height>0&&t.land>0);if(!active.length)return [];const gap=active.length>6?1:3,unit=Math.min(1.5,Math.max(.15,(width-gap*(active.length-1))/active.reduce((a,t)=>a+t.land,0)));const scale=Math.min(1.35,25/Math.max(1,...active.map(t=>t.height)));const sizes=active.map(t=>Math.max(1,Math.floor(t.land*unit)));let x=Math.max(0,(width-sizes.reduce((a,v)=>a+v,0)-gap*(active.length-1))/2);return active.map((t,i)=>{const result={x,w:sizes[i],h:Math.max(2,Math.round(t.height*scale)),floorStep:Math.max(2,Math.round(scale))};x+=sizes[i]+gap;return result;});}
