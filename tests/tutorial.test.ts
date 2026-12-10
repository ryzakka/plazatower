import {addRoom,addStructure,emptyBuilding,removeRoom} from '../src/building';
import {newManagement,decodeManagement} from '../src/management';
import {ELECTRICAL,enableResources,resourceKey} from '../src/resources';
import {advanceTutorial,basicUtilitiesDone,dismissTutorial,observeTutorial} from '../src/tutorial';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP} from '../src/catalog';
import {createWorld,command} from '../src/world';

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
