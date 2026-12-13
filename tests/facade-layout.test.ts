import {addRoom,addStructure} from '../src/building';
import {automaticFacadeOpenings,readFacadeLayout,type FacadeLayout} from '../src/facade-layout';
import {DEFAULT_FACADE_FINISH} from '../src/facade-finish';
import {decodeManagement,prune} from '../src/management';
import {command,createWorld,projection} from '../src/world';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK facade openings: '+label);
}

const now=Date.UTC(2026,11,12),world=createWorld(now);
for(const [slot,id] of ['owner','guest'].entries())
 check(command(world,id,{action:'join',district:0,slot,name:'Gedung '+id,color:'#b57c78',emblem:'☀'},now).ok,'fixture joins');
const owner=world.members[0],b=owner.game.building;
for(let f=0;f<3;f++)for(let x=0;x<6;x++)addStructure(b,x,f);
check(addRoom(b,'entry',0,0).ok&&addRoom(b,'home2',2,1).ok,'fixture has an entrance and occupied bay');
check(JSON.stringify(automaticFacadeOpenings(b,1))===JSON.stringify([{x:2,width:2,accent:'package'}]),
 'the automatic pattern derives spans from the actual building');
const layout:FacadeLayout=[
 {f:0,openings:[{x:0,width:2,accent:'awning',tall:true}]},
 {f:1,openings:[{x:2,width:3,accent:'planter'}]},
 {f:2,openings:[]},
];
const send=(value:unknown)=>command(world,owner.id,{action:'setFacadeFinish',finish:DEFAULT_FACADE_FINISH,layout:value},now);
check(send(layout).ok,'a tall lobby, custom opening and blank wall save together with a default finish');
check(JSON.stringify(decodeManagement(JSON.parse(JSON.stringify(owner.management))).facade?.layout)===JSON.stringify(layout),
 'positions, opening width, accent and solid wall survive reload');
const publicTower=()=>projection(world,'guest',now).competition?.towers.find(tower=>tower.id===owner.id);
check(JSON.stringify(publicTower()?.facadeLayout)===JSON.stringify(layout),'visitors receive the same opening geometry');
check(command(world,owner.id,{action:'setFacadeFinish',finish:{...DEFAULT_FACADE_FINISH,roofModel:'lengkung'}},now).ok
 &&JSON.stringify(publicTower()?.facadeLayout)===JSON.stringify(layout),'changing the package leaves the opening positions intact');
const overlapping=[layout[0],{f:1,openings:[{x:1,width:2,accent:'balcony'}]}];
check(!readFacadeLayout(overlapping)&&!send(overlapping).ok,'overlap with the top of a lobby is rejected');
check(!send([{f:0,openings:[{x:2,width:2,accent:'plain',tall:true}]}]).ok,'two-storey lobby must cover a real entrance');
check(!send([{f:0,openings:[{x:0,width:2,accent:'plain'}]}]).ok,'a low window cannot hide the entrance');
check(!send([{f:2,openings:[{x:3,width:4,accent:'plain'}]}]).ok,'a window cannot extend beyond built structures');
check(JSON.stringify(publicTower()?.facadeLayout)===JSON.stringify(layout),'failed edits preserve the saved facade');
b.cells=b.cells.filter(cell=>cell.f!==1||cell.x!==0);
prune(owner.management,b);
check(owner.management.facade?.layout?.[0].openings.length===0&&publicTower()?.facadeLayout?.[1].openings.length===1,
 'removing required structure removes only unsupported openings');
check(send([]).ok&&publicTower()?.facadeLayout===undefined,'resetting the layout returns every floor to automatic');
