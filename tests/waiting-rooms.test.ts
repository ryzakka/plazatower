import {addRoom,addStructure} from '../src/building';
import {newGame} from '../src/construction';
import {advanceQueue,finishQueue,newQueue,queueStats} from '../src/customer-queue';
import {advanceLiveSales,DAY,newEconomy,prepareLiveDistrict} from '../src/economy';
import {decodeManagement,newManagement,roomKey,setWaitingRoom,setting} from '../src/management';
import {visitorNeeds,type VisitorTrip} from '../src/visitor-needs';
import {linkedWaitingRoom,waitingRoomChoices} from '../src/waiting-rooms';

function check(value:unknown,label:string):asserts value{
 if(!value)throw Error(label);
 console.log('OK waiting rooms '+label);
}
const start=DAY*1000;
const services=[{type:'drink',x:6,f:0},{type:'pharmacy',x:10,f:0}];
const near={type:'relax1_ruang_tunggu',x:8,f:0},far={type:'relax1_ruang_tunggu',x:12,f:0};
const upstairs={type:'relax1_ruang_tunggu',x:8,f:1};
const sofa={type:'relax1_sudut_sofa',x:7,f:0};
const all=[{type:'entry',x:0,f:0},{type:'power',x:2,f:0},{type:'water',x:4,f:0},...services,near,far,upstairs,sofa];
const game=newGame(),management=newManagement(),economy=newEconomy(start),b=game.building;
b.land=16;
for(const f of [0,1])for(let x=0;x<b.land;x++)addStructure(b,x,f);
for(const r of all)check(addRoom(b,r.type,r.x,r.f).ok,'build '+roomKey(r));
const [first,second]=services;
const choices=waitingRoomChoices(b,second);
check(choices.map(roomKey).join() === [near,far].map(roomKey).join(),'only reachable same-floor waiting rooms, ordered by distance and position');
check(waitingRoomChoices(b,first).length===1,'range counts the gap between unit edges');
const broken=structuredClone(b);
broken.cells=broken.cells.filter(c=>!(c.f===0&&c.x===9));
check(waitingRoomChoices(broken,second).map(roomKey).join()===roomKey(far),'a missing floor cell severs the link');
check(setWaitingRoom(b,management,second,roomKey(far)).ok&&
 setting(decodeManagement(JSON.parse(JSON.stringify(management))),second).waitingRoom===roomKey(far),'manual connection survives save and load');
check(!setWaitingRoom(b,management,second,roomKey(upstairs)).ok&&
 !setWaitingRoom(b,management,second,roomKey(sofa)).ok,'invalid destinations are rejected');
check(linkedWaitingRoom(choices,roomKey(far),()=>true)?.x===far.x&&
 linkedWaitingRoom(choices,roomKey(far),r=>r.x!==far.x)?.x===near.x,'inactive manual destination falls back to the active room');
check(setWaitingRoom(b,management,second,null).ok&&!setting(management,second).waitingRoom,'return to automatic');

const statuses=new Map(all.map(r=>[roomKey(r),{active:true,level:1}]));
const rested:VisitorTrip={id:'resting',position:near,needs:['rest'],cash:0,reserve:0,deadline:40,
 step:{goal:'rest',site:roomKey(near),cell:near,phase:'use',until:20}};
const network=visitorNeeds(b,statuses,300,start,[],[rested])!;
const areaA=network.waitingArea(first)!,areaB=network.waitingArea(second)!;
const a=newQueue('service',1,1,1,1,[4,0,0],1);
const z=newQueue('service',1,1,1,1,[4,0,0],1);
const ordered:number[]=[];
const step=(q:typeof a,area:typeof areaA,until:number)=>advanceQueue(q,until,90,s=>s===0?4:0,()=>true,true,()=>true,
 (_,__,c)=>{if(q===a)ordered.push(c.arrival!);return true;},undefined,undefined,{area,release:network.releaseSeat});
step(a,areaA,0);step(z,areaB,0);
check(a.wait.filter(c=>c.seat).length===1&&z.wait.every(c=>!c.seat)&&areaB.available(0)===0,
 'two queues and a resting visitor share the same two seats');
check(queueStats(a)?.overflow===0&&queueStats(z)?.overflow===1,'full waiting area falls back to the corridor');
step(a,areaA,16);step(z,areaB,16);
check(ordered.join()==='1,2,3'&&areaA.available(16)===1&&a.service[0]?.arrival===4,'seated customer stays in FIFO and frees the seat on service');
finishQueue(a);finishQueue(z);
check(a.arrived===a.served+a.left&&z.arrived===z.served+z.left,'settlement conserves all purchases in both queues');

const bathBuilding=structuredClone(b),toilet={type:'relax1_toilet',x:9,f:0};
check(addRoom(bathBuilding,toilet.type,toilet.x,toilet.f).ok,'build public toilet');
const tKey=roomKey(toilet),bathStatus=new Map(statuses).set(tKey,{active:true,level:1});
const occupied:VisitorTrip={id:'using',position:toilet,needs:['toilet'],cash:0,reserve:0,deadline:50,
 step:{goal:'toilet',site:tKey,cell:toilet,phase:'use',until:3}};
const next:VisitorTrip={id:'next',position:toilet,needs:['toilet'],cash:0,reserve:0,deadline:50,
 step:{goal:'toilet',site:tKey,cell:toilet,phase:'walk',until:1}};
const restroom=visitorNeeds(bathBuilding,bathStatus,300,start,[],[occupied,rested])!;
restroom.forShop(first).advance(next,1,0);
check(next.waitSeat?.room===roomKey(near)&&restroom.waitingArea(first)?.available(1)===0&&next.step?.cell.x===near.x,
 'the bathroom line uses the same seats as rest and shop queues');
const restored=visitorNeeds(bathBuilding,bathStatus,300,start,[],[occupied,rested,structuredClone(next)])!;
check(restored.waitingArea(first)?.available(2)===0,'bathroom seat is reserved after a new snapshot');
restored.forShop(first).advance(next,3,0);
check(next.step?.phase==='use'&&!next.waitSeat&&restored.waitingArea(first)?.available(3)===1,
 'bathroom wait releases its seat when the facility is free');

const fixture={game,management,economy};
prepareLiveDistrict([fixture],start,start+DAY,undefined,false,true,false);
const day=economy.liveDay!;
for(const room of services){
 const sale=day.sales[roomKey(room)];
 sale.planned=72;sale.queue!.slots=1;sale.queue!.corridor=1;
}
const finish=start+DAY*.65;
const saved=structuredClone(fixture);
advanceLiveSales(fixture,finish);
for(let at=start;at<=finish;at+=1000)advanceLiveSales(saved,at);
check(day.sales[roomKey(first)].queue?.waitingRoom?.room===roomKey(near),'live sales publish the automatically linked room');
const state=(member:typeof fixture)=>{
 const live=member.economy.liveDay!;
 return {
  cash:member.game.local,hours:live.report.salesByHour,credited:live.credited,movements:live.visitorMoves,
  queues:services.map(room=>{
   const q=live.sales[roomKey(room)].queue!;
   return {stats:queueStats(q),waiting:q.wait,service:q.service,trips:q.trips};
  }),
 };
};
check(JSON.stringify(state(fixture))===JSON.stringify(state(saved)),'snapshot cadence preserves queue state, shared seats and receipts');
