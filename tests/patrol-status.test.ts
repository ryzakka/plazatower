import {addRoom,addStructure,exactRoom,type Room} from '../src/building';
import {OPERATIONS_OFFICE} from '../src/catalog';
import {newGame} from '../src/construction';
import {decodeManagement,newManagement,roomKey,simulate,toggle,upgrade} from '../src/management';
import {patrolAlerts,patrolStatus} from '../src/patrol-status';
import {DEPOT,enableResources,patrolOf,resourceCommand,resourceLayout,settleResources} from '../src/resources';
import {housingServices} from '../src/tower-operations';
import {newEconomy,settleDistrict} from '../src/economy';
import {roomMark} from '../src/inspection';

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
check([cleaner,guard].every(post=>!duty(post).settings&&duty(post).floors.join()==='0'&&!duty(post).unreachable.length),'automatic patrols visit only floors with a route');
check(!alerts().has(roomKey(cleaner))&&!alerts().has(roomKey(guard)),'automatic patrols do not flag floors outside their reach');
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
const staffed=snapshot().rooms.get(roomKey(home))!;
check(staffed.serviceBonus?.clean===6&&staffed.serviceBonus.security===4,'both reachable posts improve comfort');
const unserved=build('home1',12);
check(snapshot().rooms.get(roomKey(unserved))?.serviceBonus?.security===0,'security remains local to the assigned floor');
toggle(m,guard);
check(!alerts().get(roomKey(home))?.some(alert=>alert.kind==='security'),'ordinary activity on an unserved floor has no security alert');
resources.waste=80;
check(alerts().get(roomKey(home))?.some(alert=>alert.kind==='waste'&&alert.target===depot&&alert.detail.includes('depo penuh')),'waste blockage routes to the full depot');
toggle(m,depot);
check(duty(cleaner).status.includes('menunggu depo aktif')&&alerts().get(roomKey(home))?.some(alert=>alert.kind==='waste'&&alert.target===depot),'inactive depot is identified as the blockage');

toggle(m,cleaner);
resources.floorWaste={};
const basic=snapshot(),basicHome=basic.rooms.get(roomKey(home))!;
const issues=housingServices(b,m,basic,{housingWifi:2})(home,basicHome,1);
check(basicHome.active&&basicHome.comfort===staffed.comfort-10&&!issues.clean&&!issues.security,'basic service keeps housing open without a blanket complaint');
check(roomMark('clean',home,basic,newEconomy(0))?.tone==='neutral','inspection shows basic cleaning without a shortage');
for(let day=0;day<8;day++)settleResources(b,m,snapshot(),{[roomKey(home)]:{occupants:4,sold:0}});
check(!resources.floorWaste[1]&&!resources.lastCollected?.[1],'basic service absorbs quiet daily waste without producing recyclable stock');
settleResources(b,m,snapshot(),{[roomKey(home)]:{occupants:4,sold:48}});
check(resources.floorWaste[1]>=8&&alerts().get(roomKey(home))?.some(alert=>alert.kind==='clean'),'real waste above basic cleanup triggers a floor alert');

const shops=Array.from({length:6},(_,i)=>build('drink',6+i,1));
const firstShop=roomKey(shops[0]);
const activity=Object.fromEntries(shops.map(shop=>[roomKey(shop),1]));
const busy=()=>simulate(b,m,activity);
const busyAlerts=()=>patrolAlerts(b,m,busy(),resourceLayout(b,m,busy()).wasteCapacity);
check(busyAlerts().get(firstShop)?.some(alert=>alert.kind==='security'&&alert.target===guard),'real crowds link to the assigned guard post');
toggle(m,guard);
check(!busyAlerts().get(firstShop)?.some(alert=>alert.kind==='security'),'coverage on that floor eases crowd concerns');
const capacity=busy().floorServices.get(1)!.security.capacity;
check(upgrade(game,m,guard).ok&&busy().floorServices.get(1)!.security.capacity>capacity,'upgrading the guard post increases capacity on its assigned floor');

function mallCrowd(){
 const economy=newEconomy(0);
 economy.activity=activity;
 const member={game:structuredClone(game),management:structuredClone(m),economy,buildingPermit:'mall' as const};
 settleDistrict([member],economy.nextAt);
 return economy.report!.rooms[firstShop].mall!.crowd;
}
const guardedCrowd=mallCrowd();
toggle(m,guard);
check(mallCrowd()>guardedCrowd,'the guard improves the reported mall crowd experience');

const restored=decodeManagement(JSON.parse(JSON.stringify(m)));
check(patrolOf(restored.resources!,guard)?.from===1&&patrolOf(restored.resources!,guard)?.to===2,'saved from/to ranges remain manual after decoding');
toggle(m,guard);toggle(m,cleaner);toggle(m,depot);
const edit=(post:Room,options:Record<string,unknown>)=>resourceCommand(game,m,snapshot(),{action:'assignPatrol',key:roomKey(post),...options},1000);
check(!edit(guard,{mode:'unknown',from:0,to:0}).ok&&patrolOf(resources,guard)?.from===1,'invalid modes preserve the stored manual range');
check(!edit(depot,{mode:'auto'}).ok,'switching to automatic requires a patrol post');
check(edit(cleaner,{mode:'auto'}).ok&&!patrolOf(resources,cleaner)&&duty(cleaner).floors.join()==='0,1','switching one post to automatic clears only its saved range');
check(duty(guard).floors.join()==='1','a manual guard and automatic cleaner can operate together');
build('stairs_kanan',2,1);
check(duty(cleaner).floors.join()==='0,1,2'&&duty(guard).floors.join()==='1,2','automatic patrols include newly connected floors while manual bounds stay put');
resources.waste=0;
resources.floorWaste={0:5,1:4,2:35};
settleResources(b,m,snapshot(),{});
check(resources.floorWaste[2]===15&&resources.lastCollected?.[2]===20&&resources.floorWaste[0]===5,'automatic cleaners spend limited collection capacity on the largest reachable backlog');
check(edit(guard,{mode:'auto'}).ok&&duty(guard).floors.join()==='0,1,2','guards switch back to all connected floors');

const moreShops=Array.from({length:10},(_,i)=>build('drink',i+3,2));
m.settings[roomKey(guard)]={level:1,off:false};
const traffic=Object.fromEntries(moreShops.map(shop=>[roomKey(shop),1]));
const secured=simulate(b,m,traffic);
check(secured.floorServices.get(2)!.security.capacity>secured.floorServices.get(1)!.security.capacity&&secured.floorServices.get(1)!.security.capacity>0,
 'automatic guards prioritise the busiest floor and reserve capacity for other occupied floors');
check([...secured.floorServices.values()].reduce((sum,f)=>sum+f.security.capacity,0)===secured.capacity.security,'patrols preserve the total capacity of the guard post');
