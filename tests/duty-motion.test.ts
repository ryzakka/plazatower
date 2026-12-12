import {addRoom,addStructure,emptyBuilding} from '../src/building';
import {planDutyRounds,sampleDuty,type DutyRound} from '../src/duty-motion';
import {DEPOT,newResources,resourceKey} from '../src/resources';

function check(value:unknown,message:string){
 if(!value)throw Error(message);
}

const building=emptyBuilding(),resources=newResources();
for(let f=0;f<3;f++)for(let x=0;x<building.land;x++)check(addStructure(building,x,f).ok,'build the floor');
const guard={type:'security',x:0,f:0},cleaner={type:'clean',x:1,f:0},depot={type:DEPOT,x:3,f:0};
for(const {type,x,f} of [guard,cleaner,depot,{type:'stairs_kanan',x:1,f:0},{type:'lift',x:5,f:1},{type:'lift',x:5,f:2}])
 check(addRoom(building,type,x,f).ok,'place '+type);
resources.patrols[resourceKey(guard)]={from:0,to:2};
resources.patrols[resourceKey(cleaner)]={from:1,to:1};
resources.floorWaste={0:40,1:12,2:9};
const active=()=>true;
const samples=(round:DutyRound)=>Array.from({length:Math.ceil(round.duration/50)},(_,i)=>sampleDuty(round,i*50));
const [patrol,cleanup]=planDutyRounds(building,resources,active,true);
const guardMoves=samples(patrol),cleanerMoves=samples(cleanup);
check([...new Set(guardMoves.filter(p=>p.action==='check').map(p=>p.f))].join(',')==='0,1,2','check each assigned floor');
check(guardMoves.some(p=>p.kind==='stairs')&&guardMoves.some(p=>p.kind==='lift'),'use the existing stairs and lift');
check(guardMoves.some(p=>p.action==='walk'&&p.f===0&&p.x>3),'walk across the floor before checking it');
const restart=sampleDuty(patrol,patrol.duration);
check(restart.x===guard.x&&restart.f===guard.f,'return to post between rounds');
check([...new Set(cleanerMoves.filter(p=>p.action==='pickup').map(p=>p.f))].join(',')==='1','collect only on the assigned floor');
const beforePickup=cleanerMoves.slice(0,cleanerMoves.findIndex(p=>p.action==='pickup'));
check(beforePickup.some(p=>p.action==='walk'&&p.litterAt?.f===1),'show the waiting bag while the cleaner approaches');
check(beforePickup.some(p=>p.action==='sweep'&&p.f===1&&p.litterAt?.f===1),'sweep at the collection point before lifting the bag');
check(cleanerMoves.some(p=>p.action==='walk'&&p.carrying),'carry the waste while walking');
check(cleanerMoves.some(p=>p.action==='drop'&&p.x===depot.x&&p.f===depot.f),'drop the waste at the depot');
check(cleanerMoves.at(-1)?.x===cleaner.x,'return to the cleaning room');
check(resources.floorWaste[1]===12,'visuals do not change waste data');

const [partial]=planDutyRounds(building,resources,r=>r.type!=='lift',true);
check(!samples(partial).some(p=>p.f>1||p.kind==='lift'),'skip floors beyond an inactive lift');
const [,disconnected]=planDutyRounds(building,resources,r=>r.type!=='stairs_kanan',true);
check(samples(disconnected).every(p=>p.action==='stand'),'stay at the post when stairs are unavailable');
const [,full]=planDutyRounds(building,resources,active,false);
check(samples(full).every(p=>p.action==='stand'),'wait when the depot is full');
const [,closed]=planDutyRounds(building,resources,r=>r.type!==DEPOT,true);
check(samples(closed).every(p=>p.action==='stand'),'wait when the depot is closed');
resources.floorWaste[1]=0;
const [,noWaste]=planDutyRounds(building,resources,active,true);
check(samples(noWaste).every(p=>p.action==='stand'),'wait when the assigned floor is clean');
resources.lastCollected={1:8};
const [,finishedPickup]=planDutyRounds(building,resources,active,true);
check(samples(finishedPickup).some(p=>p.action==='pickup'),'show the latest collection even when no waste is left on the floor');
check(sampleDuty(finishedPickup,finishedPickup.duration+2000).action==='stand','show a settled collection once');
check(planDutyRounds(building,resources,r=>r.type!=='security',true).length===1,'skip inactive posts');

delete resources.patrols[resourceKey(guard)];
delete resources.patrols[resourceKey(cleaner)];
const [automaticGuard,automaticCleaner]=planDutyRounds(building,resources,active,false,[2]);
check(samples(automaticGuard).find(p=>p.action==='check')?.f===2,'automatic guards visibly check the busiest floor first');
const sweeps=samples(automaticCleaner).filter(p=>p.action==='sweep');
check([...new Set(sweeps.map(p=>p.f))].sort().join(',')==='0,1,2','automatic cleaners sweep all connected floors even without access to a depot');
console.log('OK duty rounds follow assignments and connected transport, use available depots, and leave the simulation intact');
