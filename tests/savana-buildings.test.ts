import {advanceWorld,command,createWorld,districtAdmission,projection} from '../src/world';
import {DAY} from '../src/day-clock';
import {roomType} from '../src/catalog';
import {permitAllows} from '../src/building-permits';
import {SAVANA_DISTRICT,savanaBuildingSlot} from '../src/savana-buildings';
import {visitorModel} from '../src/visitor-model';
import {routeFinder} from '../src/tower-routes';
import {publicTransport} from '../src/transport-role';
import {facadeContains} from '../src/facade-modules';
import {facadeModule} from '../src/facade-catalog';
import {addRoom,addStructure} from '../src/building';

const check=(value:unknown,label:string)=>{if(!value)throw Error(label);console.log('OK Savana: '+label);};
const now=600*DAY,w=createWorld(now);
const join=(id:string,district:number,slot:number)=>command(w,id,{action:'join',district,slot,
 name:'Gedung '+id,color:'#b57c78',emblem:'☀',permit:'mall'},now);
check(join('visitor',0,0).ok,'visitor controls their own tower in another district');
const browse=()=>projection(w,'visitor',now,undefined,SAVANA_DISTRICT);
const before=JSON.stringify(w),a=browse(),towers=a.visitDistrict!.towers;
check(towers.length===10&&towers.every((t,i)=>t.slot===i),'all ten plots contain public, visitable towers');
check(new Set(towers.map(t=>t.id)).size===10&&towers.every((t,i)=>savanaBuildingSlot(t.id)===i),'stable tower and slot identities');
check(JSON.stringify(w)===before,'viewing creates no accounts and writes no gameplay state');
check(a.districts[SAVANA_DISTRICT].plotCount===10&&a.districts[SAVANA_DISTRICT].count===0
 &&!a.districts[SAVANA_DISTRICT].joinable,'all sample plots count as full for new players');
w.openDistricts=[0,SAVANA_DISTRICT];
for(const {slot} of towers){
 const result=join('new-savana-player',SAVANA_DISTRICT,slot);
 check(!result.ok&&result.reason.startsWith('Distrik penuh.'),`explicitly opening registration still rejects sample plot ${slot+1}`);
}
check(districtAdmission(w)[SAVANA_DISTRICT].count===0&&!w.members.some(member=>member.id==='new-savana-player'),
 'a rejected registration creates no member');
check(a.competition?.skyline.find(s=>s.district===SAVANA_DISTRICT)?.buildings.length===10
 &&a.competition.players.length===1&&a.competition.districts[SAVANA_DISTRICT].values.height===0,
 'skyline includes the buildings while official rankings use actual members');
check(towers.filter(t=>t.buildingPermit==='mall').length===5&&towers.filter(t=>t.buildingPermit==='housing').length===5,
 'the ten buildings split evenly between malls and housing');
check(new Set(towers.map(t=>t.playerProfile.avatarId)).size===10
 &&new Set(towers.map(t=>JSON.stringify(t.facade))).size===10
 &&new Set(towers.map(t=>JSON.stringify(t.cells))).size===10,'distinct portraits, silhouettes and facades');
check(new Set(towers.map(t=>JSON.stringify(t.publicHours?.hours))).size>=8,'different public opening hours');
for(const tower of towers){
 const {b,snapshot}=visitorModel(tower);
 const entry=tower.rooms.find(r=>roomType(r.type)?.kind==='entry')!;
 const route=routeFinder(b,publicTransport);
 check(tower.rooms.every(r=>permitAllows(tower.buildingPermit,r.type)),tower.identity.name+' respects its permit');
 check(tower.rooms.filter(r=>r.occupants||r.activity||r.staff).every(r=>route(entry,r).length&&snapshot.rooms.size===tower.rooms.length),
  tower.identity.name+' has routes from the lobby to active rooms');
 check((tower.facade?.length??0)>4&&tower.facade?.every(p=>b.cells.some(c=>facadeContains(p,facadeModule(p.id)!,c))),
  tower.identity.name+' shows its placed exterior');
}
const traffic=a.savanaTraffic??[];
check(traffic.some(r=>r.group==='food')&&traffic.some(r=>r.group==='work')&&traffic.some(r=>r.group==='leisure')
 &&traffic.every(r=>r.from!==r.to&&towers.some(t=>t.id===r.to)&&towers.some(t=>t.id===r.from)&&r.value===0),
 'ambient work and shopping use the public plots without creating economic history');
check(a.mobility.length===0&&!a.transferTargets.some(id=>savanaBuildingSlot(id)!==undefined),'ambient routes and buildings stay out of settlement and transfers');
const old=towers[4];
check(command(w,'visitor',{action:'setTowerLike',to:old.id,liked:true},now).ok&&browse().visitDistrict?.towers[4].liked,
 'visitors can like a displayed tower');
advanceWorld(w,now+1000);
check(browse().visitDistrict?.towers[4].liked,'the server keeps genuine likes after maintenance');
check(join('savana-owner',0,4).ok,'create an existing owner fixture');
const legacy=w.members.find(member=>member.id==='savana-owner')!;
legacy.district=SAVANA_DISTRICT;
const occupied=browse();
check(occupied.visitDistrict?.towers.length===10&&occupied.visitDistrict.towers[4].id==='savana-owner'
 &&occupied.visitDistrict.towers[3].id===towers[3].id,'a real tower replaces only the corresponding plot');
check(!occupied.savanaTraffic?.some(r=>r.from===old.id||r.to===old.id),'displaced buildings disappear from foot traffic');
check(!command(w,'visitor',{action:'setTowerLike',to:old.id,liked:false},now).ok,'displaced tower cannot receive hidden rating changes');
check(projection(w,'savana-owner',now).competition?.towers.length===10
 &&districtAdmission(w)[SAVANA_DISTRICT].count===1&&!districtAdmission(w)[SAVANA_DISTRICT].joinable,
 'an existing owner remains counted and the district remains full');
legacy.status='dormant';
legacy.frozenAt=now;
check(command(w,legacy.id,{action:'resume'},now).ok&&browse().visitDistrict?.towers[4].id===legacy.id,
 'a returning owner can recover their original plot');
check(projection(w,'visitor',now,undefined,2).visitDistrict?.towers.length===0,'other districts remain scoped to their own buildings');
check(command(w,'savana-owner',{action:'resign'},now).ok&&browse().visitDistrict?.towers[4].id===old.id,
 'a plot is filled again when a member leaves');
check(!join('another-owner',SAVANA_DISTRICT,4).ok,'resigning does not free a plot for new players');
check(command(w,'another-owner',{action:'join',district:0,slot:9,name:towers[0].identity.name,
 color:'#b57c78',emblem:'☀',permit:'mall'},now).ok,'other districts and the ordinary naming flow remain available');
const owner=w.members.find(member=>member.id==='another-owner')!;
owner.district=SAVANA_DISTRICT;
const named=browse().visitDistrict!.towers;
check(named[9].identity.name===towers[0].identity.name&&named[0].id===towers[0].id&&named[0].identity.name!==named[9].identity.name,
 'a displayed building adapts its name when a real player uses the same name');

delete owner.buildingPermit;
w.permitRulesAt=now;
for(let x=0;x<4;x++)check(addStructure(owner.game.building,x,0).ok,'mixed tower plot fixture');
check(addRoom(owner.game.building,'home1',0,0).ok&&addRoom(owner.game.building,'drink',1,0).ok,'mixed tower fixture');
const permitCase=projection(w,owner.id,now).permitCase;
if(permitCase?.kind!=='mixed')throw Error('Expected a Savana relocation case');
check(command(w,owner.id,{action:'claimPermitCompensation',confirm:true,plot:permitCase.plot,
 expectedLocal:permitCase.compensation.local,expectedGlobal:permitCase.compensation.deposit+permitCase.workerRefund},now).ok,
 'an existing owner can claim permit compensation');
check(join(owner.id,SAVANA_DISTRICT,9).ok&&browse().visitDistrict?.towers[9].id===owner.id,
 'the owner can rebuild in Savana using the existing relocation');
