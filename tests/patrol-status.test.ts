import {addRoom,addStructure,exactRoom,type Room} from '../src/building';
import {OPERATIONS_OFFICE} from '../src/catalog';
import {newGame} from '../src/construction';
import {newManagement,roomKey,simulate,toggle} from '../src/management';
import {patrolAlerts,patrolStatus} from '../src/patrol-status';
import {DEPOT,enableResources,resourceCommand,resourceLayout,settleResources} from '../src/resources';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK patrol '+label);
}
const game=newGame(),b=game.building,m=newManagement();
b.land=16;
for(let f=0;f<3;f++)for(let x=0;x<b.land;x++)addStructure(b,x,f);
function build(type:string,x:number,f=0):Room{
 check(addRoom(b,type,x,f).ok,'build '+type);
 return exactRoom(b,x,f,type)!;
}
build('entry',0);
build('power',2);
build('water',4);
build(OPERATIONS_OFFICE,6);
const cleaner=build('clean',7),guard=build('security',8),depot=build(DEPOT,9),home=build('home1',5,1);
enableResources(m,b);
const resources=m.resources!;
const snapshot=()=>simulate(b,m);
const duty=(post:Room)=>{
 const s=snapshot();
 return patrolStatus(b,m,s,post,resourceLayout(b,m,s).wasteCapacity);
};
const alerts=()=>{
 const s=snapshot();
 return patrolAlerts(b,m,s,resourceLayout(b,m,s).wasteCapacity);
};
for(const post of [cleaner,guard]){
 check(resourceCommand(game,m,snapshot(),{action:'assignPatrol',key:roomKey(post),from:1,to:2},1000).ok,'assign floor range');
 const info=duty(post);
 check(!info.floors.length&&info.unreachable.join() === '1,2'&&alerts().get(roomKey(post))?.[0].target===post,
  'disconnected floor range points back to its own post');
}
resources.floorWaste[1]=12;
settleResources(b,m,snapshot(),{});
check(resources.floorWaste[1]===12,'disconnected floors cannot be collected remotely');
build('stairs_kanan',0);
check(duty(cleaner).floors.join()==='1'&&duty(cleaner).unreachable.join()==='2','only floors with a route are displayed as served');
check(duty(cleaner).status==='Pengumpulan terjadwal'&&duty(guard).status==='Patroli terjadwal','post statuses distinguish the two jobs');
check(snapshot().rooms.get(roomKey(home))!.used.security>0,'reachable patrol provides security on the floor');
toggle(m,guard);
check(alerts().get(roomKey(home))?.some(alert=>alert.kind==='security'&&alert.target===guard),'an uncovered floor links to its assigned guard post');
resources.waste=80;
check(alerts().get(roomKey(home))?.some(alert=>alert.kind==='waste'&&alert.target===depot&&alert.detail.includes('depo penuh')),'waste blockage routes to the full depot');
toggle(m,depot);
check(duty(cleaner).status==='Menunggu depo aktif'&&alerts().get(roomKey(home))?.some(alert=>alert.kind==='waste'&&alert.target===depot),'inactive depot is identified as the blockage');
