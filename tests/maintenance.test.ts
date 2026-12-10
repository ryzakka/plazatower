import {addRoom,addStructure,floorName,type Room} from '../src/building';
import {newGame} from '../src/construction';
import {maintenanceIssues,maintenanceMatches} from '../src/maintenance';
import {newManagement,roomKey,simulate,toggle} from '../src/management';
import {conditionOf,enableResources,finishRepairs,repairOf,repairQuote,repairReachable,resourceCommand,settleResources,techniciansBusy} from '../src/resources';

function check(value:unknown,label:string):asserts value{
 if(!value)throw Error(label);
 console.log('OK '+label);
}

const now=1_000_000, game=newGame(),management=newManagement(),b=game.building;
b.land=16;game.local=20_000;
for(let f=0;f<3;f++)for(let x=0;x<b.land;x++)addStructure(b,x,f);
for(const [type,x,f] of [
 ['entry',0,0],['power',2,0],['water',4,0],['util_kantor_operasional',6,0],['clean',7,0],['security',8,0],
 ['util_bengkel_teknisi',14,0],['lift',9,0],['lift',9,1],['lift',9,2],['home1',10,1],['home2',10,2],
] as const)check(addRoom(b,type,x,f).ok,`Installed ${type} ${floorName(f)}`);
enableResources(management,b);
const resources=management.resources!;
const room=(type:string,f=0)=>b.rooms.find(r=>r.type===type&&r.f===f)!;
const power=room('power'),water=room('water'),lift=room('lift'),upperLift=room('lift',1),home=room('home2',2);
const snapshot=()=>simulate(b,management,{},now);
const issues=()=>maintenanceIssues(b,management,snapshot(),{},now);
const begin=(r:Room)=>{
 const quote=repairQuote(b,management,snapshot(),r)!;
 return resourceCommand(game,management,snapshot(),
  {action:'repairUnit',key:roomKey(r),expectedCost:quote.cost,expectedTechnicians:quote.technicians,expectedMaterials:quote.materials},now);
};

check(snapshot().rooms.get(roomKey(home))?.active,'the lift is the only route to an operating home');
settleResources(b,management,snapshot(),{});
check(conditionOf(resources,lift)===98&&conditionOf(resources,power)===96,'working motors wear without changing the genset wear schedule');
resources.condition[roomKey(power)]=0;
const outage=issues(),root=outage.find(item=>item.id===roomKey(power));
check(root&&root.affected.includes(water)&&root.affected.includes(upperLift)&&root.affected.includes(home),
 'a failed genset groups lost pump power, lift service, and the downstream home');
check(maintenanceMatches(root,'transport')&&maintenanceMatches(root,'utility')&&!outage.some(item=>item.id==='supply:power'),
 'both filters can find the root cause without adding a duplicate power repair');
check(repairQuote(b,management,snapshot(),lift)===null,'an unpowered healthy lift does not issue a repair quote');
resources.condition[roomKey(power)]=100;
resources.condition[roomKey(lift)]=0;
const failures=issues();
check(failures[0]?.room===lift&&failures[0].affected.includes(home),'sole failed lift is prioritized by the homes it disconnects');
check(!snapshot().rooms.get(roomKey(home))?.active&&snapshot().rooms.get(roomKey(lift))?.reason==='Peralatan rusak',
 'a broken motor cannot open the lift route');
check(repairReachable(b,management,lift)&&begin(lift).ok&&techniciansBusy(resources)===1,'a lift at the lobby reserves a real technician');
check(!snapshot().rooms.get(roomKey(home))?.active&&snapshot().rooms.get(roomKey(lift))?.repairing,
 'the lift stays disconnected for the duration of work');
resources.condition[roomKey(water)]=76;
check(!begin(water).ok,'the occupied technician cannot repair the pump concurrently');
const done=repairOf(resources,lift)!.ends;
check(finishRepairs(b,management,done)&&techniciansBusy(resources)===0&&snapshot().rooms.get(roomKey(home))?.active
 &&resources.completedRepairs?.[0]?.key===roomKey(lift),'lift work restores connectivity and enters the daily completion record');

check(addRoom(b,'escalator_kanan',12,0).ok&&addRoom(b,'stairs_kanan',0,0).ok,'installed escalator and backup stairs to the lower floor');
const escalator=room('escalator_kanan');
resources.condition[roomKey(escalator)]=0;
resources.condition[roomKey(upperLift)]=0;
check(issues()[0]?.room===upperLift,'loss of the lift to the top home outranks the escalator to the lower floor');
resources.condition[roomKey(upperLift)]=100;
check(resourceCommand(game,management,snapshot(),{action:'setAutoRepair',key:roomKey(escalator),enabled:true},now).ok
 &&repairOf(resources,escalator)&&techniciansBusy(resources)===1,'per-unit automatic repair supports an escalator and reserves the same technician pool');
check(issues().find(item=>item.room===escalator)?.running,'ongoing escalator work has a running state');
finishRepairs(b,management,repairOf(resources,escalator)!.ends);
check(resources.completedRepairs?.[1]?.key===roomKey(escalator),'escalator completion enters the same record');

toggle(management,upperLift);
toggle(management,escalator);
const disconnected=issues().find(item=>item.kind==='access'&&item.affected.includes(home));
check(disconnected?.category==='transport'&&!issues().some(item=>item.room===upperLift),'a disconnected floor prompts access review instead of a repair for a switched-off unit');
