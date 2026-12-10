import {addRoom,addStructure,emptyBuilding,exactRoom,type Room} from '../src/building';
import {permitAllows} from '../src/building-permits';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,roomType} from '../src/catalog';
import {newGame} from '../src/construction';
import {facilityCatalogPlacement} from '../src/facility-catalog-category';
import {decodeManagement,newManagement,roomKey,simulate,toggle} from '../src/management';
import {automaticRepairQueue,crewCapacity,ELECTRICAL,enableResources,finishRepairs,repairOf,repairQuote,resourceCommand,startAutomaticRepairs} from '../src/resources';

function check(condition:unknown,label:string){
 if(!condition)throw Error(label);
 console.log('OK staff rooms '+label);
}
const b=emptyBuilding(),m=newManagement(),g=newGame(b),now=1000;
b.land=18;
for(let x=0;x<b.land;x++)addStructure(b,x,0);
function build(type:string,x:number,f=0):Room{
 check(addRoom(b,type,x,f).ok,`can build ${type}`);
 return exactRoom(b,x,f,type)!;
}
build('entry',6);
const electrical=build(ELECTRICAL,8),generator=build('power',9),pump=build('water',11),otherGenerator=build('power',13);
enableResources(m,b);
const state=m.resources!;
const snapshot=()=>simulate(b,m);
const edit=(op:Record<string,unknown>)=>resourceCommand(g,m,snapshot(),op,now);
const assigned=(unit:Room)=>snapshot().rooms.get(roomKey(unit))?.operatorPost;
const capacity=()=>{
 const s=snapshot();
 return crewCapacity(b,m,r=>s.rooms.get(roomKey(r))?.active===true);
};
check(capacity().operator===2&&capacity().technician===1&&assigned(generator)===roomKey(electrical),
 'unmodified electrical room provides the same crew and assigned operator');
const office=build(OPERATIONS_OFFICE,15),workshop=build(TECHNICIAN_WORKSHOP,16);
check([office,workshop].every(room=>permitAllows('mall',room.type)&&permitAllows('housing',room.type)
 &&facilityCatalogPlacement(roomType(room.type)!).category==='operations')
 &&roomType(office.type)?.width===1&&roomType(workshop.type)?.width===2,'both permits offer the intended room sizes');
check(capacity().operator===4&&capacity().technician===2,'dedicated posts add crew without removing base capacity');
check(assigned(generator)===roomKey(office)&&assigned(otherGenerator)===roomKey(office),'operator origin is the active office');
check(edit({action:'assignCrew',key:roomKey(pump),role:'operator',assigned:true}).ok&&!!assigned(pump),'operator can be assigned to the pump');
toggle(m,electrical);
check(edit({action:'operatorPriority',value:'power'}).ok&&!assigned(pump)
 &&edit({action:'operatorPriority',value:'water'}).ok&&assigned(pump)===roomKey(office),
 'operator priority matters when assignments exceed available slots');
check(!edit({action:'operatorPriority',value:'transport'}).ok,'unsupported operator priority is rejected');

state.condition[roomKey(generator)]=60;
state.condition[roomKey(pump)]=40;
state.condition[roomKey(otherGenerator)]=50;
state.autoRepair={[roomKey(generator)]:true,[roomKey(pump)]:true,[roomKey(otherGenerator)]:true};
const quote=repairQuote(b,m,snapshot(),generator)!;
check(quote.seconds===23&&quote.posts[0]===roomKey(workshop),'workshop team cuts the duration and is recorded in the quote');
const before=g.local;
check(!edit({action:'repairPriority',key:roomKey(workshop)}).ok&&g.local===before,'only units in the automatic queue can be prioritized');
check(automaticRepairQueue(b,m,snapshot())[0]===pump&&edit({action:'repairPriority',key:roomKey(generator)}).ok,
 'auto queue can be reprioritized from an active workshop');
const job=repairOf(state,generator);
check(job?.ends===now+23000&&job.started===now&&job.posts?.[0]===roomKey(workshop)
 &&!repairOf(state,pump)&&state.repairPriority===undefined,'priority dispatches one job and stores its origin and progress timestamps');
const saved=decodeManagement(JSON.parse(JSON.stringify(m)));
check(repairOf(saved.resources!,generator)?.posts?.[0]===roomKey(workshop),'active assignment survives save and reload');
check(!startAutomaticRepairs(g,m,snapshot(),now+1),'busy workshop cannot dispatch a second technician');
check(finishRepairs(b,m,now+23000)&&state.condition[roomKey(generator)]===100,'repair completes at the accepted deadline');

toggle(m,workshop);
check(!edit({action:'repairPriority',key:roomKey(pump)}).ok,'inactive workshop cannot change repair priorities');
toggle(m,electrical);
check(repairQuote(b,m,snapshot(),pump)?.seconds===30,'electrical crew retains its previous repair duration');
state.repairs={[roomKey(generator)]:{technicians:1,ends:now+30000}};
check(repairQuote(b,m,snapshot(),pump)?.posts.length===0,'a legacy repair without an origin still occupies a technician');
