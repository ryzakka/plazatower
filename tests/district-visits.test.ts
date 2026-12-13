import {addRoom,addStructure} from '../src/building';
import {basementAlpha,readFacadeMode,readWallMode,wallFloorVisible} from '../src/facade-view';
import {streetWingOffset} from '../src/building-shell';
import {BUS_TERMINAL,CITY_STOP,TRANSIT_PLOTS} from '../src/facilities';
import {command,createWorld,projection} from '../src/world';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK visits '+label);
}
const now=600000,w=createWorld(now);
for(const [district,id] of ['owner','rival','other'].entries()){
 check(command(w,id,{action:'join',district,slot:0,name:'Mal '+id,color:'#b57c78',emblem:'☀'},now).ok,'join '+id);
}
const rival=w.members[1],building=rival.game.building;
for(let x=0;x<6;x++)addStructure(building,x,0);
addRoom(building,'entry',0,0);
rival.game.local=987654;
rival.buildingPermit='housing';
w.districts[1].projects[0].funded=300;
const destination=(id='owner',district:unknown=1)=>projection(w,id,now,undefined,district).visitDistrict;
const like=(id:string,liked:boolean,to='rival')=>command(w,id,{action:'setTowerLike',to,liked},now);
const visit=destination()!;
check(visit.towers.length===1&&visit.towers[0].id==='rival'&&visit.towers[0].rooms[0].type==='entry','fetch only the requested foreign district and its tower geometry');
check(visit.towers[0].buildingPermit==='housing'&&projection(w,'rival',now).competition?.towers[0].buildingPermit==='housing','publish the assigned permit even when a tower only has shared facilities');
check(visit.projects[0].funded===300&&!('contributors' in visit.projects[0]),'public project progress does not expose contribution history');
check(!JSON.stringify(visit).includes('987654')&&!('management' in visit.towers[0]),'foreign wallet and management stay private');
check(!destination('guest')&&!destination('owner',-1)&&!destination('owner',0)&&!destination('owner','1'),'reject anonymous, invalid and redundant foreign snapshots');
check(like('owner',true).ok&&like('owner',true).ok&&destination()?.towers[0].likes===1,'repeat request counts only one like');
check(like('other',true).ok&&destination()?.towers[0].likes===2,'second account adds one like');
check(destination()?.towers[0].liked&&projection(w,'rival',now).competition?.towers[0].liked===false,'each viewer sees their own reaction');
check(!like('rival',true).ok&&!like('guest',true).ok,'self and guest reactions are rejected');
check(like('owner',false).ok&&like('owner',false).ok&&destination()?.towers[0].likes===1,'removing a like is idempotent');
check(command(w,'rival',{action:'block',to:'owner'},now).ok&&!like('owner',true).ok&&!destination()?.towers[0].canLike,'blocked accounts cannot react');
rival.status='dormant';
check(destination()?.towers.length===0&&destination()?.inactive[0].slot===0&&!like('other',true).ok,'dormant building shows as a silhouette');
rival.status='active';
check(command(w,'rival',{action:'resign'},now).ok&&!w.towerLikes?.rival,'retiring a building retires its like board');

check(readFacadeMode(null,null)==='street'&&readFacadeMode(null,'off')==='cutaway','legacy view preference is retained');
check(readFacadeMode('mixed','off')==='mixed'&&basementAlpha('mixed',-1)===.32,'mixed mode persists a reduced basement opacity');
check(basementAlpha('street',-1)===0&&basementAlpha('cutaway',-1)===1&&basementAlpha('mixed',0)===1,'street and cutaway remain distinct');
check(readWallMode(null)==='interior'&&readWallMode('exterior')==='exterior','wall view has its own saved preference');
check(wallFloorVisible('mixed',2,2)&&!wallFloorVisible('mixed',2,1)&&!wallFloorVisible('exterior',2,2),
 'mixed opens only the selected floor while exterior closes all above-ground floors');
check(wallFloorVisible('exterior',0,-1)&&basementAlpha('cutaway',-1)===1,'an open basement can be viewed with exterior walls');
check(TRANSIT_PLOTS.every(plot=>streetWingOffset(plot)===32)&&streetWingOffset({type:CITY_STOP,x:0,f:0})===0&&streetWingOffset({type:BUS_TERMINAL,x:0,f:0})===0,'offset applies to fixed wing plots without moving saves');
