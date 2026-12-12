import {DISTRICT_POINTS,HOME_CAMERA,PLOT_ZOOM,clampGlobeZoom,plotPoint,projectGlobe,wrapLongitude} from '../src/globe-geometry';
import {DISTRICTS,districtCapacity} from '../src/world';

function ok(condition:unknown,label:string){
 if(!condition)throw Error(label);
 console.log('OK '+label);
}

ok(DISTRICT_POINTS.length===DISTRICTS.length,'each district has a fixed position on the globe');
for(const [index,position] of DISTRICT_POINTS.entries()){
 const camera={...position,zoom:2.8};
 const center=projectGlobe(position,camera);
 const reverse=projectGlobe(position,{...camera,longitude:wrapLongitude(position.longitude+180),latitude:-position.latitude});
 ok(Math.abs(center.x)<1e-8&&Math.abs(center.y)<1e-8&&center.depth>.999,
  'centering '+DISTRICTS[index].name);
 ok(reverse.depth<-.999,'hidden far hemisphere for '+DISTRICTS[index].name);
 const capacity=districtCapacity(index);
 const plots=Array.from({length:capacity},(_,slot)=>projectGlobe(plotPoint(position,slot),camera));
 ok(new Set(plots.map(p=>p.x+':'+p.y)).size===capacity&&plots.every(p=>p.depth>.91),
  'each player plot has a distinct visible position in '+DISTRICTS[index].name);
}
ok(DISTRICT_POINTS.every(p=>projectGlobe(p,HOME_CAMERA).depth>.16),'all districts start in view');
ok(wrapLongitude(365)===5&&wrapLongitude(-185)===175,'rotation wraps the longitude seam');
ok(clampGlobeZoom(0)===1&&clampGlobeZoom(4)===3.5&&clampGlobeZoom(PLOT_ZOOM)===PLOT_ZOOM,'globe zoom range');
