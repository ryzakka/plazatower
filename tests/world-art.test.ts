import {WORLD_REGIONS,skylineLayout,cosmeticStage,projectArtState} from '../src/world-art';
import {districtRoofSpans} from '../src/district-facade';
function check(ok:unknown,label:string){if(!ok)throw new Error(label);console.log('PASS '+label);}
check(WORLD_REGIONS.length===6,'six distinct map regions');
check(new Set(WORLD_REGIONS.map(r=>r.x+','+r.y)).size===WORLD_REGIONS.length,'unique region positions');
check(skylineLayout([{height:0,land:6}],280,100).length===0,'empty plots are not buildings');
const rows=skylineLayout(Array.from({length:10},(_,i)=>({height:5+i*5,land:20})),280,100);
check(rows.length===10,'ten buildings fit');check(rows.every(r=>r.x>=0&&r.x+r.w<=281),'all buildings within skyline');
check(rows.every((r,i)=>i===0||r.h>rows[i-1].h),'preserves height ordering');
check(skylineLayout([{height:50,land:20}],100,100)[0].h===100,'maximum height exact');
check(cosmeticStage(0,0,0)===0,'empty district environment');check(cosmeticStage(10,100,3)===3,'developed district environment');
check(projectArtState(undefined)==='empty','undefined project');check(projectArtState({funded:1,ends:null,complete:false})==='funding','funding site');check(projectArtState({funded:1200,ends:123,complete:false})==='building','construction site');check(projectArtState({funded:1200,ends:null,complete:true})==='complete','completed landmark');

const stepped=[{x:0,f:-1},{x:0,f:0},{x:1,f:0},{x:2,f:0},{x:3,f:0},{x:6,f:0},{x:1,f:1},{x:2,f:1}];
check(JSON.stringify(districtRoofSpans(stepped))===JSON.stringify([
 {x:0,end:1,f:0,leftEdge:true,rightEdge:false},
 {x:3,end:4,f:0,leftEdge:false,rightEdge:true},
 {x:6,end:7,f:0,leftEdge:true,rightEdge:true},
 {x:1,end:3,f:1,leftEdge:true,rightEdge:true},
]),'street roofs follow stepped floors and leave gaps and basements open');
check(districtRoofSpans(Array.from({length:20},(_,x)=>({x,f:0}))).length===1,'wide uninterrupted floors share one roof');
