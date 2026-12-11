import {addRoom,addStructure,emptyBuilding,removeRoom} from '../src/building';
import {newManagement,decodeManagement} from '../src/management';
import {ELECTRICAL,enableResources,resourceKey} from '../src/resources';
import {advanceTutorial,basicUtilitiesDone,dismissTutorial,observeTutorial,tutorialStory} from '../src/tutorial';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP} from '../src/catalog';
import {advanceWorld,createWorld,command} from '../src/world';

function check(condition:unknown,label:string){
 if(!condition)throw Error(label);
 console.log('OK tutorial '+label);
}
const building=emptyBuilding(),management=newManagement();
building.land=10;
for(let x=0;x<building.land;x++)addStructure(building,x,0);
addRoom(building,'entry',0,0);
observeTutorial(building,management);
check(advanceTutorial(management,'welcome').ok,'welcome opens the utilities stage');
check(!advanceTutorial(management,'utilities').ok,'unfinished checklist offers a separate skip');
removeRoom(building,0,0,'entry');
const saved=decodeManagement(JSON.parse(JSON.stringify(management)));
observeTutorial(building,saved);
check(saved.tutorial?.completed.includes('lobby'),'lobby stays checked after demolition and reload');
addRoom(building,ELECTRICAL,2,0);
addRoom(building,'power',3,0);
addRoom(building,'water',5,0);
enableResources(saved,building);
const crew=saved.resources!.crew;
for(const room of building.rooms.filter(r=>r.type==='power'||r.type==='water'))crew[resourceKey(room)]={operator:true};
observeTutorial(building,saved);
check(!basicUtilitiesDone(saved.tutorial!.completed)&&!saved.tutorial!.completed.includes('operationsOffice')
 &&!saved.tutorial!.completed.includes('technicianWorkshop'),'the initial checklist still needs the operations office');
addRoom(building,OPERATIONS_OFFICE,7,0);
observeTutorial(building,saved);
check(basicUtilitiesDone(saved.tutorial!.completed)&&!saved.tutorial!.completed.includes('technicianWorkshop'),
 'the first unit can be opened before building a repair workshop');
addRoom(building,TECHNICIAN_WORKSHOP,8,0);
observeTutorial(building,saved);
check(saved.tutorial?.completed.includes('operationsOffice')&&saved.tutorial?.completed.includes('technicianWorkshop'),
 'both staff requirements are checked after their rooms are built');
check(advanceTutorial(saved,'utilities').ok
 &&advanceTutorial(saved,'business').ok
 &&advanceTutorial(saved,'stock').ok
 &&advanceTutorial(saved,'district').ok,'walk through every stage');
const completed=decodeManagement(JSON.parse(JSON.stringify(saved)));
observeTutorial(emptyBuilding(),completed);
check(completed.tutorial?.stage==='done','completed guide stays hidden after rebuilding and reloading');
const world=createWorld(12345);
command(world,'owner',{action:'join',district:0,slot:0,name:'Panduan awal',color:'#b57c78',emblem:'☀'},12345);
const owner=world.members[0];
owner.game.building=building;
check(command(world,'owner',{action:'tutorial',stage:'welcome'},12345).ok
 &&!command(world,'owner',{action:'tutorial',stage:'welcome'},12345).ok,'stale online acknowledgement cannot advance a second stage');
check(command(world,'owner',{action:'tutorial',stage:'utilities',skip:true},12345).ok,'online guide allows skipping just the utilities stage');
check(command(world,'owner',{action:'tutorial',stage:'business',dismiss:true},12345).ok
 &&owner.management.tutorial?.stage==='done','closing the online guide persists on the member');
dismissTutorial(management);
check(management.tutorial?.stage==='done','local dismissal persists even with an unfinished checklist');

for(const permit of ['housing','mall'] as const){
 const district=Object.assign(createWorld(12345),{centralResources:true,permitRulesAt:12345});
 check(command(district,permit,{action:'join',district:0,slot:0,permit,name:'Menara '+permit,color:'#b57c78',emblem:'☀'},12345).ok,
  'join assigns a story to '+permit);
 const tower=district.members[0];
 let now=12345;
 const move=(scene:string,dismiss=false)=>command(district,permit,{action:'tutorial',scene,dismiss},now);
 check(!move('unit').ok&&!command(district,permit,{action:'tutorial',stage:'welcome',skip:true},12345).ok,
  'a mismatched or legacy acknowledgement cannot bypass a story step');
 check(move('welcome').ok&&!move('land').ok,'the land step waits for actual expansion');
 const starter=tower.game.building;
 starter.land=8;
 check(move('land').ok&&!move('structure').ok,'the player must finish the planned ground-floor structure');
 for(let x=0;x<8;x++)addStructure(starter,x,0);
 for(const [type,x] of [['entry',0],[OPERATIONS_OFFICE,6],['power',2],['water',4],[permit==='housing'?'home1':'drink',7]] as const)
  check(addRoom(starter,type,x,0).ok,'starter model placement '+type);
 check(move('structure').ok&&move('lobby').ok&&move('office').ok&&move('power').ok&&move('water').ok
  &&!move('crew').ok,'both plants need an operator before the unit lesson');
 for(const key of ['0:2:power','0:4:water'])
  check(command(district,permit,{action:'assignCrew',key,role:'operator',assigned:true},12345).ok,'assign a real operator');
 check(move('crew').ok&&move('unit').ok,'an active unit unlocks the branch lessons');
 if(permit==='housing'){
  check(move('premium').ok&&move('classes').ok&&!move('contract').ok,'Housing waits for a real offer after the Premium visit');
  tower.management=decodeManagement(JSON.parse(JSON.stringify(tower.management)));
  check(tower.management.tutorial?.scene==='contract','the waiting scene survives a save/reload');
  now=tower.economy.nextAt+1000;
  advanceWorld(district,now);
  const offer=tower.economy.housingApplications?.['0:7:home1']?.[0];
  check(offer?.class===0,'the first applicant for a starter unit is Dasar');
  check(command(district,permit,{action:'housingApplication',decision:'skip',id:offer?.id,x:7,f:0,type:'home1'},now).ok
   &&move('contract').ok,'the player can decline the first offer and continue the tutorial');
 }else check(move('stock').ok&&move('supply').ok&&!tutorialStory(permit).includes('contract'),
  'Mall teaches stock and ordering without a purchase or housing lesson');
 check(move('halte').ok&&move('terminal').ok&&move('finish').ok&&tower.management.tutorial?.stage==='district'
  &&!tower.management.tutorial.scene,'transit lessons require no construction and hand off to the existing goal');
 check(!move('welcome',true).ok,'a stale skip cannot dismiss the post-tutorial goal');
}

const skipped=createWorld(12345);
command(skipped,'skip',{action:'join',district:0,slot:0,permit:'mall',name:'Menara Lewati',color:'#b57c78',emblem:'☀'},12345);
check(command(skipped,'skip',{action:'tutorial',scene:'welcome',dismiss:true},12345).ok
 &&skipped.members[0].management.tutorial?.stage==='done'&&!skipped.members[0].management.tutorial?.scene,
 'skipping the complete tutorial persists without requiring construction');
