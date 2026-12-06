import {facadeAlerts} from '../src/facade-alerts';
import {addRoom,addStructure,roomAt} from '../src/building';
import {newGame} from '../src/construction';
import {DAY,newEconomy,prepareLiveDistrict,advanceLiveSales,closeLiveDistrict,settleDay} from '../src/economy';
import {decodeManagement,newManagement,roomKey,simulate,toggle,upgrade} from '../src/management';
import {
 advanceResources,BURNER,conditionOf,DELIVERY_MS,DEPOT,ELECTRICAL,enableResources,finishRepairs,repairQuote,techniciansBusy,
 RECYCLED_PRICE,RECYCLER,reserveLeft,resourceCommand,resourceLayout,sellFromStock,settleResources,shipmentCargo,shipmentCost,shipmentQuantity,starterLeft,stockNeeds,
} from '../src/resources';
import {command,createWorld} from '../src/world';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK resources '+label);
}

const game=newGame(), b=game.building, m=newManagement(), economy=newEconomy(DAY);
enableResources(m,b);
b.land=20;
for(let f=0;f<2;f++)for(let x=0;x<b.land;x++)addStructure(b,x,f);
for(const [id,x,f] of [
 ['entry',0,0],['power',2,0],['water',4,0],[ELECTRICAL,6,0],['clean',7,0],['security',8,0],
 ['toko1_gudang',9,0],['util_loading_dock',10,0],['toko2_toko_buah',12,0],[DEPOT,14,0],
 [BURNER,16,0],[RECYCLER,18,0],['stairs_kanan',0,0],['home1',0,1],
] as const){
 check(addRoom(b,id,x,f).ok,'place '+id);
}
const power=roomAt(b,2,0)!, water=roomAt(b,4,0)!, clean=roomAt(b,7,0)!, security=roomAt(b,8,0)!;
const store=roomAt(b,12,0)!, home=roomAt(b,0,1)!, warehouse=roomAt(b,9,0)!, dock=roomAt(b,10,0)!;
const depot=roomAt(b,14,0)!;
const state=m.resources!;
const now=DAY;
const snapshot=()=>simulate(b,m,economy.activity);
const edit=(op:Record<string,unknown>,at=now)=>resourceCommand(game,m,snapshot(),op,at);
const assign=(r:typeof power,role:'operator'|'technician')=>edit({action:'assignCrew',key:roomKey(r),role,assigned:true});
check(snapshot().capacity.power===0&&snapshot().capacity.water===0,'a completed plant needs an operator');
check(assign(water,'operator').ok&&snapshot().capacity.water===0,'a staffed pump still needs electricity');
check(assign(power,'operator').ok&&snapshot().capacity.power>0&&snapshot().capacity.water>0,'staffed genset also powers pump');
const repair=(r:typeof power,at=now)=>{
 const quote=repairQuote(b,m,snapshot(),r)!;
 return edit({action:'repairUnit',key:roomKey(r),expectedCost:quote.cost,expectedTechnicians:quote.technicians,expectedMaterials:quote.materials},at);
};
check(!assign(power,'technician').ok,'technicians cannot be assigned to units');
check(repairQuote(b,m,snapshot(),power)===null,'healthy unit cannot be repaired');
state.condition[roomKey(power)]=0;
state.condition[roomKey(water)]=76;
check(snapshot().capacity.power===0,'broken genset has no output');
settleResources(b,m,snapshot(),{});
check(conditionOf(state,power)===0,'damaged units do not recover automatically');
const startingBalance=game.local,quote=repairQuote(b,m,snapshot(),power)!;
check(!edit({action:'repairUnit',key:roomKey(power),expectedCost:0,expectedTechnicians:quote.technicians,expectedMaterials:quote.materials}).ok,'server rejects stale repair quote');
check(repair(power).ok&&startingBalance-game.local===quote.cost&&techniciansBusy(state)===1,'repair pays and reserves a technician');
check(snapshot().rooms.get(roomKey(power))?.repairing,'unit remains offline while being repaired');
check(!repair(water).ok,'simultaneous repair cannot reuse a busy technician');
check(!finishRepairs(b,m,now+quote.seconds*1000-1),'repair cannot finish early');
check(finishRepairs(b,m,now+quote.seconds*1000)&&conditionOf(state,power)===100&&techniciansBusy(state)===0&&snapshot().capacity.power>0,'completed repair restores output and releases technician');
check(!finishRepairs(b,m,now+quote.seconds*1000),'completion is idempotent');
state.condition[roomKey(water)]=100;

check(snapshot().rooms.get(roomKey(home))?.used.clean===0,'cleaners start on their own floor');
check(edit({action:'assignPatrol',key:roomKey(clean),from:1,to:1}).ok,'post cleaners to one floor');
check(edit({action:'assignPatrol',key:roomKey(security),from:0,to:1}).ok,'post guards over a range');
check(snapshot().rooms.get(roomKey(home))!.used.clean>0&&snapshot().rooms.get(roomKey(home))!.used.security>0,'postings change simulated floor coverage');
check(!edit({action:'assignPatrol',key:roomKey(security),from:1,to:0}).ok,'reject reversed posting');

const storage=resourceLayout(b,m,snapshot()).storage;
const starter=starterLeft(m,store);
check(sellFromStock(m,storage,store,starter+10).sold===starter,'starter stock is finite');
settleDay(game,m,economy,now+DAY);
check(starterLeft(m,store)===0,'day rollover does not reset starter stock');

const before=game.local;
check(!edit({action:'orderStock',sku:'ponsel',quantity:5}).ok,'reject products from unbuilt store types');
toggle(m,dock);
check(!edit({action:'orderStock',sku:'apel',quantity:5}).ok,'dock must be active to order');
toggle(m,dock);
check(edit({action:'orderStock',sku:'apel',quantity:9}).ok&&game.local===before-36,'order validates and pays once');
check(!advanceResources(game,m,snapshot(),now+DELIVERY_MS-1),'truck does not unload early');
check(advanceResources(game,m,snapshot(),now+DELIVERY_MS),'truck delivers on schedule');
check(!state.orders.length&&state.refills[roomKey(store)]>0&&reserveLeft(m,storage,store)===9,'delivery fills an empty shelf and conserves inventory');
check(!advanceResources(game,m,snapshot(),now+2*DELIVERY_MS),'delivery cannot execute again');
check(sellFromStock(m,storage,store,12).sold===9&&reserveLeft(m,storage,store)===0,'shared inventory and shelf cannot oversell');
check(edit({action:'orderStock',sku:'pisang',quantity:10}).ok,'reserve another shipment');
toggle(m,warehouse);
check(!advanceResources(game,m,snapshot(),now+DELIVERY_MS)&&state.orders.length===1,'disabled warehouse leaves truck waiting');
check(edit({action:'cancelStock',id:state.orders[0].id}).ok&&game.local===before-36,'cancel refunds undelivered units');
toggle(m,warehouse);

state.floorWaste[1]=25;
settleResources(b,m,snapshot(),{});
check(state.floorWaste[1]>0&&state.recycled>0&&state.waste===0,'assigned cleaners collect a limited load for recycling and incineration');
const materials=state.recycled;
state.condition[roomKey(depot)]=80;
const depotRepair=repairQuote(b,m,snapshot(),depot)!;
check(depotRepair.materials>0&&repair(depot).ok&&state.recycled===materials-depotRepair.materials,'recycled materials reduce the price of a scheduled repair');
finishRepairs(b,m,now+depotRepair.seconds*1000);
check(conditionOf(state,depot)===100,'repaired depot returns to operation');
const saleBalance=game.local, outputs=state.recycled;
check(edit({action:'sellRecycled'}).ok&&game.local===saleBalance+outputs*RECYCLED_PRICE&&state.recycled===0,'depot sells recycled output once');
state.waste=20;
check(edit({action:'haulWaste'}).ok&&!edit({action:'haulWaste'}).ok,'one scheduled waste truck at a time');
check(advanceResources(game,m,snapshot(),now+DELIVERY_MS)&&state.lastHaul===20,'waste truck removes the scheduled load');

const copied=decodeManagement(JSON.parse(JSON.stringify(m)));
check(starterLeft(copied,store)===0&&copied.resources?.patrols[roomKey(clean)]?.from===1,'resource state survives save and reload');

check(edit({action:'orderStock',sku:'pisang',quantity:5}).ok,'reserve delivery during live day');
const member={game,management:m,economy};
const liveStart=now+2*DAY;
prepareLiveDistrict([member],liveStart,liveStart+DAY);
check(economy.liveDay?.supply?.manual&&state.orders.length===1,'live forecast does not unload or consume stock');
advanceLiveSales(member,liveStart+DAY);
closeLiveDistrict([member],liveStart+DAY);
check(!state.orders.length&&economy.report?.supply?.manual,'live settlement applies the same managed stock rules');

const basket=[{sku:'apel',quantity:7},{sku:'pisang',quantity:6}];
const basketCost=46;
const cargo=(size:number,items=basket,expectedCost=basketCost)=>edit({action:'orderCargo',size,cargo:items,expectedCost},liveStart+DAY);
state.starter[roomKey(store)]=0;
state.shelf[roomKey(store)]=0;
state.inventory[roomKey(warehouse)]={};
check(stockNeeds(b,m,snapshot(),storage).some(n=>n.product.id==='apel'&&n.quantity>0),'replenishment suggests currently empty active stores');
check(!cargo(2).ok,'larger truck requires dock upgrade');
check(!cargo(1,basket,0).ok,'mixed cargo rejects stale price');
check(!cargo(1,[{sku:'apel',quantity:21}],84).ok,'truck enforces total capacity before charging');
check(!cargo(1,[{sku:'apel',quantity:1},{sku:'apel',quantity:1}],8).ok,'duplicate cargo is rejected');
check(!cargo(1,[{sku:'ponsel',quantity:1}],26).ok,'unknown cargo is rejected');
const previousBalance=game.local;
check(cargo(1).ok&&game.local===previousBalance-basketCost,'mixed cargo is charged as one order');
const shipment=state.orders[0];
check(state.orders.length===1&&shipmentCargo(shipment).length===2&&shipmentQuantity(shipment)===13,'two kinds of goods share one truck');
check(stockNeeds(b,m,snapshot(),storage).length===0,'pending deliveries cover suggestions');
check(advanceResources(game,m,snapshot(),shipment.arrives)&&state.orders.length===0,'mixed truck unloads both products');
check(reserveLeft(m,storage,store)===13&&(state.inventory[roomKey(warehouse)].pisang??0)>0,'all mixed units reach the warehouse or shelf');
check(upgrade(game,m,dock).ok&&cargo(2,[{sku:'apel',quantity:25}],100).ok,'upgraded loading dock unlocks a truck over 20 units');
const large=state.orders[0];
state.inventory[roomKey(warehouse)]={pisang:79};
check(advanceResources(game,m,snapshot(),large.arrives)&&shipmentQuantity(large)===24&&shipmentCost(large)===96,'only units that fit are unloaded');
const beforeRefund=game.local;
check(edit({action:'cancelStock',id:large.id}).ok&&game.local===beforeRefund+96,'partial cancellation refunds only undelivered cargo');
toggle(m,power);
const blackout=snapshot().rooms.get(roomKey(store));
check(facadeAlerts(blackout,true).some(a=>a.text==='Listrik mati')&&facadeAlerts(blackout,true).some(a=>a.text==='Stok habis'),'facade shows blackout and stockout');
toggle(m,power);
toggle(m,water);
check(facadeAlerts(snapshot().rooms.get(roomKey(store)),false).some(a=>a.text==='Air mati'),'facade distinguishes water and power');
toggle(m,water);

const world=createWorld(now);
world.centralResources=true;
check(command(world,'owner',{action:'join',district:0,slot:0,name:'Gedung uji',color:'#b57c78',emblem:'☀'},now).ok,'online member starts with resource management');
check(!command(world,'owner',{action:'orderStock',sku:'apel',quantity:1},now).ok,'server rejects orders without a completed store');
