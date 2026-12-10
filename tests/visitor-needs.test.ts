import {addRoom,addStructure} from '../src/building';
import {newGame} from '../src/construction';
import {advanceQueue,finishQueue,newQueue} from '../src/customer-queue';
import {advanceLiveSales,newEconomy,prepareLiveDistrict,DAY} from '../src/economy';
import {newManagement,roomKey,simulate} from '../src/management';
import {visitorFacility,visitorNeeds,type VisitorMovement,type VisitorTrip} from '../src/visitor-needs';

function check(condition:unknown,label:string):asserts condition{
 if(!condition)throw Error(label);
 console.log('OK visitor needs '+label);
}
const start=DAY*1000,seconds=DAY/1000;
const rooms=[
 {type:'entry',x:0,f:0},
 {type:'power',x:2,f:0},
 {type:'water',x:4,f:0},
 {type:'relax1_sudut_sofa',x:6,f:0},
 {type:'toko1_atm',x:7,f:0},
 {type:'stairs_kanan',x:8,f:0},
 {type:'relax1_toilet',x:11,f:1},
 {type:'grocery',x:17,f:1},
] as const;
const [,,,,atm,stairs,toilet,shop]=rooms;
function fixture(){
 const game=newGame(),management=newManagement(),economy=newEconomy(start),b=game.building;
 b.land=18;
 for(const floor of [0,1])for(let x=0;x<b.land;x++)addStructure(b,x,floor);
 for(const room of rooms)if(!addRoom(b,room.type,room.x,room.f).ok)throw Error(room.type);
 return {game,management,economy};
}
const player=fixture(),building=player.game.building;
const status=new Map(rooms.map(r=>[roomKey(r),{active:true,level:1}]));
const trails:VisitorMovement[]=[];
const site=visitorNeeds(building,status,seconds,start,trails,[])!;
const venue=site.forShop(shop);
const price=18,arrival=125;
let ordinal=0;
for(let i=1;i<=800;i++){
 const trip=venue.begin(i,arrival,price);
 if(trip&&trip!=='leave'&&trip.needs.join()==='toilet,rest,cash'){ordinal=i;break;}
}
check(ordinal>0,'finds a deterministic visit with all three needs');
trails.length=0;
const order:string[]=[];
const live=newQueue('grocery',1,1,1,1,[1,0,0],0);
let credit=0;
let paidAt=-1;
const run=(s:number)=>advanceQueue(live,s,seconds,n=>n===arrival?1:0,()=>true,true,()=>true,()=>{credit+=price;paidAt=s;return true;},{
 queue:{...venue,begin:(_arrival,second,cost)=>venue.begin(ordinal,second,cost)},price:()=>price,
});
run(arrival);
const trip=live.trips?.[0]?.trip;
check(trip&&trip.cash===0&&trip.reserve===price&&!live.wait.length&&!live.service.length,'withdrawal uses the existing visit budget and holds admission');
for(let t=arrival+1;t<arrival+85;t++){
 run(t);
 const goal=trails.at(-1)?.goal;
 if(goal&&order.at(-1)!==goal)order.push(goal);
}
check(order.join()==='toilet,rest,cash,shop','urgent toilet then seating and cash, before returning to the initial shop');
check(trails.some(t=>t.goal==='toilet'&&t.path.at(-1)?.f===toilet.f&&t.kinds.includes('stairs')),'walk uses public stairs to reach the actual toilet');
check(trails.some(t=>t.goal==='rest'&&t.path.length===1&&t.until-t.from===6),'the visitor occupies a seat during the rest');
check(trails.filter(t=>t.goal==='cash'&&t.path.length===1&&t.until-t.from===3).length===1,'cash is withdrawn once at the selected ATM');
const cashWalk=trails.find(t=>t.goal==='cash'&&t.phase==='walk');
const returnWalk=trails.find(t=>t.goal==='shop');
check(cashWalk?.inspection?.site===roomKey(atm)&&cashWalk.inspection.cash===0&&cashWalk.inspection.reserve===price,
 'inspection shows the ATM destination and original wallet during the outward walk');
check(returnWalk?.inspection?.cash===price&&returnWalk.inspection.reserve===0&&!returnWalk.inspection.needs.length
 &&returnWalk.inspection.started===arrival&&trails[0].inspection?.needs.includes('toilet'),
 'inspection preserves past needs and shows the transferred funds on the return walk');
check(Number(trip.cash)===price&&Number(trip.reserve)===0&&credit===price&&live.served===1&&live.arrived===1,'one withdrawal and one sale preserve total cash and the customer count');
check(paidAt>trails.at(-1)!.until,'sale follows shopping service after the return walk');
finishQueue(live);
check(live.served+live.left===live.arrived,'daily close conserves the visit');

const cashTrails:VisitorMovement[]=[];
const cashSite=visitorNeeds(building,status,seconds,start,cashTrails,[])!;
const nearbyShop={type:'grocery',x:9,f:0};
const cashQueue=cashSite.forShop(nearbyShop);
const two:VisitorTrip[]=[];
for(let i=1;i<300&&two.length<2;i++){
 const visitor=cashQueue.begin(i,arrival,price);
 if(visitor&&visitor!=='leave'&&visitor.needs.join()==='cash')two.push(visitor);
}
check(two.length===2,'finds two visits that need the same ATM');
const openTrips=new Set(two);
for(let t=arrival;t<arrival+40;t++){
 for(const visitor of openTrips){
  if(cashQueue.advance(visitor,t,price)!=='walking')openTrips.delete(visitor);
 }
}
const usage=cashTrails.filter(move=>two.some(v=>v.id===move.id)&&move.phase==='use'&&move.goal==='cash');
check(usage.length===2&&usage[0].until<=usage[1].from&&!openTrips.size,'ATM capacity is shared and the second visitor can wait');

const afterWait:VisitorMovement[]=[];
const breakQueue=visitorNeeds(building,status,seconds,start,afterWait,[])!.forShop(shop);
const tired=breakQueue.takeBreak!(ordinal,arrival,10,price);
check(tired&&afterWait[0].path[0].x===shop.x&&afterWait[0].path[0].f===shop.f,'a queued customer starts a break from the shop instead of the lobby');

const disabled=new Map(status);
disabled.set(roomKey(atm),{active:false,level:1});
const replacementWalks:VisitorMovement[]=[];
const disabledVenue=visitorNeeds(building,disabled,seconds,start,replacementWalks,[])!.forShop(shop);
const withoutATM=disabledVenue.begin(ordinal,arrival,price);
check(withoutATM&&withoutATM!=='leave','the toilet can still be visited with the ATM disabled');
let outcome:ReturnType<typeof venue.advance>='walking';
for(let t=arrival;t<arrival+85&&outcome==='walking';t++)outcome=disabledVenue.advance(withoutATM,t,price);
check(outcome==='leave'&&withoutATM.cash===0&&!replacementWalks.some(t=>!t.event&&(t.goal==='cash'||t.goal==='shop')),'disabled ATM cannot dispense cash or complete the assigned purchase');
check(replacementWalks.some(t=>t.event==='uang-tunai-habis'),'an unfunded visit shows cash trouble without creating a shopping trip');

const noPublic=structuredClone(building);
const serviceStairs=noPublic.rooms.find(r=>r.type===stairs.type)!;
serviceStairs.role='service';
const isolated=visitorNeeds(noPublic,status,seconds,start,[],[])!.forShop(shop);
check(isolated.begin(ordinal,arrival,price)===undefined,'visitor routing refuses staff-only stairs');

const solo=fixture(),end=start+DAY;
const simulated=simulate(solo.game.building,solo.management);
check(simulated.rooms.get(roomKey(shop))?.active,'integration shop has active utilities and access');
prepareLiveDistrict([solo],start,end,undefined,false,true);
const day=solo.economy.liveDay!,sale=day.sales[roomKey(shop)];
sale.planned=42;
sale.queue!.slots=2;
const clone=JSON.parse(JSON.stringify(solo)) as typeof solo;
const finish=start+240000;
advanceLiveSales(solo,finish);
for(let time=start;time<=finish;time+=1000)advanceLiveSales(clone,time);
check(JSON.stringify(solo)===JSON.stringify(clone),'repeated snapshots and one catch-up produce the same ledger and visitor state');
check(day.visitorMoves!.length<=96&&day.visitorMoves!.every(m=>m.until>=218),'public animation history stays bounded');
check(visitorFacility('toko2_atm_premium')==='cash'&&visitorFacility('toko2_bank')==='cash'&&visitorFacility('relax1_kamar_mandi')==='toilet','specialized ATM, bank and bathroom variants use the same needs');
