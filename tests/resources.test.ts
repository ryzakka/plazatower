import {addRoom,addStructure,roomAt} from '../src/building';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP} from '../src/catalog';
import {newGame} from '../src/construction';
import {DAY,newEconomy,prepareLiveDistrict,advance,advanceLiveSales,closeLiveDistrict,settleDay} from '../src/economy';
import {decodeManagement,newManagement,roomKey,simulate,toggle} from '../src/management';
import {
 advanceResources,autoRepairOn,BURNER,combinedInventory,conditionOf,DELIVERY_MS,DEPOT,enableResources,finishRepairs,inventoryWarehouses,repairOf,repairQuote,techniciansBusy,
 RECYCLED_PRICE,RECYCLER,startAutomaticRepairs,startManagerRestock,reserveLeft,resourceCommand,resourceLayout,sellFromStock,settleResources,shipmentCargo,shipmentQuantity,shopStockDetail,starterLeft,stockOrderPlan,
} from '../src/resources';
import {advanceWorld,command,createWorld} from '../src/world';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK resources '+label);
}

const game=newGame(), b=game.building, m=newManagement(), economy=newEconomy(DAY);
enableResources(m,b);
b.land=20;
for(let f=0;f<2;f++)for(let x=0;x<b.land;x++)addStructure(b,x,f);
for(const [id,x,f] of [
 ['entry',0,0],['power',2,0],['water',4,0],[OPERATIONS_OFFICE,6,0],['clean',7,0],['security',8,0],
 ['toko1_gudang',9,0],['util_loading_dock',10,0],['toko2_toko_buah',12,0],[DEPOT,14,0],
 [BURNER,16,0],[RECYCLER,18,0],['stairs_kanan',0,0],['home1',0,1],[TECHNICIAN_WORKSHOP,1,1],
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
{
 const managedGame=structuredClone(game),managed=structuredClone(m),resources=managed.resources!;
 const status=()=>simulate(managedGame.building,managed);
 const baseline=status().capacity.clean;
 managed.managers={hired:['anton-rahayu'],active:'anton-rahayu'};
 check(baseline>0&&status().capacity.clean>baseline,'cleaning manager increases actual service coverage');
 managed.managers={hired:['sari-purnama'],active:'sari-purnama'};
 const balance=managedGame.local;
 startManagerRestock(managedGame,managed,status(),now);
 check(resources.orders.length>0&&managedGame.local<balance,'restock manager sends real paid shipments for empty warehouse stock');
 const orderedBalance=managedGame.local;
 startManagerRestock(managedGame,managed,status(),now);
 check(managedGame.local===orderedBalance,'restock manager accounts for cargo already in transit');
 managed.managers={hired:['ardi-pratama'],active:'ardi-pratama'};
 resources.condition[roomKey(power)]=30;
 check(!autoRepairOn(resources,power)&&startAutomaticRepairs(managedGame,managed,status(),now)
  &&!!repairOf(resources,power),'repair manager can dispatch a technician without a per-unit setting');
}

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

check((snapshot().rooms.get(roomKey(home))?.used.clean??0)>0,'an unassigned cleaner covers connected floors automatically');
check(edit({action:'assignPatrol',key:roomKey(clean),from:1,to:1}).ok,'post cleaners to one floor');
check(edit({action:'assignPatrol',key:roomKey(security),from:0,to:1}).ok,'post guards over a range');
check(snapshot().rooms.get(roomKey(home))!.used.clean>0&&snapshot().rooms.get(roomKey(home))!.used.security>0,'postings change simulated floor coverage');
check(!edit({action:'assignPatrol',key:roomKey(security),from:1,to:0}).ok,'reject reversed posting');

const storage=resourceLayout(b,m,snapshot()).storage;
const starter=starterLeft(m,store);
check(sellFromStock(m,storage,store,starter+10).sold===starter,'starter stock is finite');
settleDay(game,m,economy,now+DAY);
check(starterLeft(m,store)===starter,'day rollover replenishes daily shop stock');
sellFromStock(m,storage,store,starter);

const before=game.local;
check(!edit({action:'orderStock',sku:'ponsel',quantity:5}).ok,'reject products from unbuilt store types');
toggle(m,dock);
check(!edit({action:'orderStock',sku:'apel',quantity:5}).ok,'dock must be active to order');
toggle(m,dock);
check(edit({action:'orderStock',sku:'apel',quantity:9}).ok&&game.local===before-36,'order validates and pays once');
check(!advanceResources(game,m,snapshot(),now+DELIVERY_MS-1),'truck does not unload early');
check(advanceResources(game,m,snapshot(),now+DELIVERY_MS),'truck delivers on schedule');
check(state.lastUnload?.dock===roomKey(dock)&&state.lastUnload.at===now+DELIVERY_MS&&state.lastUnload.quantity===9,'unloading marker records only the cargo accepted at an active dock');
check(!state.orders.length&&!state.refills[roomKey(store)]&&reserveLeft(m,storage,store)===9,'delivery leaves paid goods in the warehouse until the shop sells them');
check(!advanceResources(game,m,snapshot(),now+2*DELIVERY_MS),'delivery cannot execute again');
check(sellFromStock(m,storage,store,12).sold===9&&reserveLeft(m,storage,store)===0,'shared inventory and shelf cannot oversell');
{
 const legacy=structuredClone(m);
 const legacyState=legacy.resources!,counter=roomKey(store),at=now+DELIVERY_MS;
 legacyState.orders.push({id:legacyState.nextOrder++,arrives:at,counter,sku:'apel',quantity:2,cost:4});
 check(advanceResources(game,legacy,simulate(b,legacy,economy.activity),at)
  &&legacyState.lastUnload?.dock===counter&&legacyState.lastUnload.quantity===2,
  'a prepaid counter delivery from an older save records its actual unloading point');
}
check(edit({action:'orderStock',sku:'pisang',quantity:10}).ok,'reserve another shipment');
toggle(m,warehouse);
check(!advanceResources(game,m,snapshot(),now+DELIVERY_MS)&&state.orders.length===1,'disabled warehouse leaves truck waiting');
check(edit({action:'cancelStock',id:state.orders[0].id}).ok&&game.local===before-36,'cancel refunds undelivered units');
toggle(m,warehouse);

state.floorWaste[1]=25;
settleResources(b,m,snapshot(),{});
check(state.floorWaste[1]>0&&state.recycled>0&&state.waste===0,'assigned cleaners collect a limited load for recycling and incineration');
check(state.lastCollected?.[1]===25-state.floorWaste[1],'daily collection records only the waste actually moved');
const materials=state.recycled;
state.condition[roomKey(depot)]=0;
(state.repairs??={})[roomKey(depot)]={technicians:1,ends:now+DAY};
check(conditionOf(state,depot)===100&&snapshot().rooms.get(roomKey(depot))?.active&&techniciansBusy(state)===0,'legacy damage and repairs cannot disable other facilities or occupy a technician');
check(repairQuote(b,m,snapshot(),depot)===null&&!edit({action:'setAutoRepair',key:roomKey(depot),enabled:true}).ok,'only gensets and pumps can be repaired');
state.condition[roomKey(power)]=80;
const powerRepair=repairQuote(b,m,snapshot(),power)!;
check(powerRepair.materials>0&&repair(power).ok&&state.recycled===materials-powerRepair.materials,'recycled materials reduce the price of a scheduled repair');
finishRepairs(b,m,now+powerRepair.seconds*1000);
check(!repairOf(state,depot)&&conditionOf(state,power)===100,'repair completion clears legacy jobs and restores genset');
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

{
 const testGame=structuredClone(game),testM=structuredClone(m),testB=testGame.building;
 const testState=testM.resources!, testPower=roomAt(testB,2,0)!,testWater=roomAt(testB,4,0)!;
 const workshop=roomAt(testB,1,1)!;
 const testE=newEconomy(liveStart+DAY);
 const auto=(r:typeof testPower,enabled:boolean)=>resourceCommand(testGame,testM,simulate(testB,testM),{action:'setAutoRepair',key:roomKey(r),enabled},testE.lastAt);
 testState.condition[roomKey(testPower)]=76;
 testState.condition[roomKey(testWater)]=0;
 toggle(testM,workshop);
 check(auto(testPower,true).ok&&auto(testWater,true).ok&&!techniciansBusy(testState),'automatic repair waits for an active workshop');
 toggle(testM,workshop);
 const balance=testGame.local;
 const quote=repairQuote(testB,testM,simulate(testB,testM),testWater)!;
 advance(testGame,testM,testE,testE.lastAt+1);
 const job=repairOf(testState,testWater)!;
 check(!!job&&!repairOf(testState,testPower)&&testGame.local===balance-quote.cost,'local automatic dispatch prioritizes the lowest condition and charges once');
 advance(testGame,testM,testE,testE.lastAt+1);
 check(testGame.local===balance-quote.cost&&repairOf(testState,testWater)===job,'repeated ticks do not duplicate repair charges');
 advance(testGame,testM,testE,job.ends);
 check(conditionOf(testState,testWater)===100&&!!repairOf(testState,testPower),'idle technician starts the next eligible unit');
 auto(testPower,false);
 const powerJob=repairOf(testState,testPower)!;
 advance(testGame,testM,testE,powerJob.ends);
 testState.condition[roomKey(testPower)]=76;
 advance(testGame,testM,testE,testE.lastAt+1);
 check(!repairOf(testState,testPower)&&autoRepairOn(decodeManagement(JSON.parse(JSON.stringify(testM))).resources!,testWater),'disabling automation leaves the current repair running and persists the other setting');
}

{
 const testGame=structuredClone(game),testM=structuredClone(m),testB=testGame.building;
 const testState=testM.resources!;
 testState.inventory={};
 testState.shelf={};
 for(const [type,x] of [['toko2_toko_gim',3],['toko2_toko_ponsel',6],['toko2_toko_buah',9]] as const){
  check(addRoom(testB,type,x,1).ok,'place store for bulk test '+type);
 }
 const testStores=testB.rooms.filter(r=>r.type==='toko2_toko_buah'||r.type==='toko2_toko_gim'||r.type==='toko2_toko_ponsel');
 const fresh=newManagement();
 enableResources(fresh,testB);
 const target=testStores.reduce((n,r)=>n+starterLeft(fresh,r),0);
 for(const r of testStores)testState.starter[roomKey(r)]=0;
 const snapshot=()=>simulate(testB,testM);
 const edit=(op:Record<string,unknown>)=>resourceCommand(testGame,testM,snapshot(),op,now);
 const plan=()=>stockOrderPlan(testB,testM,snapshot(),testGame.local);
 check(target>50&&target<=70,'bulk fixture needs more than fifty units before inbound stock');
 testState.orders.push({id:900,arrives:now+DELIVERY_MS,sku:'apel',quantity:target-50,cost:4});
 const quote=plan();
 const balance=testGame.local;
 check(quote.needed===50&&quote.units===50&&quote.trucks===3&&quote.cargo.length===3,'legacy inbound stock reduces the mixed shipment to 50 units');
 testState.orders.push({id:901,arrives:now+DELIVERY_MS,sku:'sabun',quantity:1,cost:4});
 const limited=plan();
 check(limited.units===40&&limited.trucks===2&&limited.remaining===10,'bulk quote leaves overflow visible when only two trucks are free');
 testState.orders.pop();
 check(!edit({action:'orderAllStock',signature:'[]'}).ok&&testGame.local===balance,'server rejects a stale bulk quote without charging');
 check(edit({action:'orderAllStock',signature:quote.signature}).ok&&testGame.local===balance-quote.cost,'one bulk order charges the confirmed total');
 check(testState.orders.slice(1).map(shipmentQuantity).join() === '20,20,10'&&testState.orders.some(order=>shipmentCargo(order).length>1),'50 mixed units allocate and fill three trucks together');
 check(plan().needed===0&&!edit({action:'orderAllStock',signature:quote.signature}).ok,'inbound mixed shipments prevent duplicate orders');
 const last=testState.orders.at(-1)!;
 const refund=shipmentCargo(last).reduce((n,item)=>n+item.cost*item.quantity,0);
 check(edit({action:'cancelStock',id:last.id}).ok&&testGame.local===balance-quote.cost+refund&&plan().needed===10,'canceling one truck only refunds its cargo and restores its unmet stock demand');
 check(advanceResources(testGame,testM,snapshot(),now+DELIVERY_MS)&&!testState.orders.length,'legacy and mixed cargo unload together');
 const storage=resourceLayout(testB,testM,snapshot()).storage;
 const delivered=Object.values(testState.shelf).reduce((n,v)=>n+v,0)+storage.reduce((n,w)=>n+Object.values(testState.inventory[w.key]??{}).reduce((a,v)=>a+v,0),0);
 check(delivered===target-10,'delivery conserves each shipped unit across shelves and warehouse');
}

const world=createWorld(now);
world.centralResources=true;
check(command(world,'owner',{action:'join',district:0,slot:0,name:'Gedung uji',color:'#b57c78',emblem:'☀'},now).ok,'online member starts with resource management');
check(!command(world,'owner',{action:'orderStock',sku:'apel',quantity:1},now).ok,'server rejects orders without a completed store');
const owner=world.members[0];
owner.game=structuredClone(game);owner.management=structuredClone(m);
const ownerPower=roomAt(owner.game.building,2,0)!;
check(command(world,'owner',{action:'setAutoRepair',key:roomKey(ownerPower),enabled:true},now).ok,'server accepts the per-unit setting');
owner.management.resources!.condition[roomKey(ownerPower)]=76;
advanceWorld(world,now+1);
check(!!repairOf(owner.management.resources!,ownerPower),'online world tick dispatches an automatic repair');

const warehouseKey=roomKey(warehouse),shopKey=roomKey(store);
state.starter[shopKey]=0;
state.shelf[shopKey]=0;
state.inventory[warehouseKey]={ponsel:12,apel:0};
state.orders=[];
const detail=()=>shopStockDetail(b,m,snapshot(),store)!;
check(detail().available===0&&detail().incompatible===12&&detail().shortage===detail().target,'a full-looking warehouse can have no usable items for the shop');
check(detail().items.some(item=>item.sku==='apel'&&item.available===0),'diagnosis names compatible products at zero stock');
check(stockOrderPlan(b,m,snapshot(),game.local).needs.some(need=>need.room===store&&need.sku==='apel'&&need.missing===detail().target),'bulk plan exposes actionable demand per shop');
const discard=(quantity:number,expectedCount:unknown=12,sku='ponsel',key=warehouseKey)=>
 edit({action:'discardStock',key,sku,quantity,expectedCount});
const previousBalance=game.local;
check(!discard(4,11).ok&&!discard(13).ok&&!discard(1,0,'__proto__').ok&&!discard(1,12,'ponsel',shopKey).ok,'reject stale, excessive, unknown and non-warehouse discards');
check(discard(4).ok&&state.inventory[warehouseKey].ponsel===8&&game.local===previousBalance,'partial discard removes only confirmed units');
check(!discard(4).ok&&state.inventory[warehouseKey].ponsel===8,'retry with the old inventory count cannot discard twice');
check(discard(8,8).ok&&!Object.hasOwn(state.inventory[warehouseKey],'ponsel'),'discarding remaining stock removes the empty entry');
state.inventory[warehouseKey].apel=4;
state.inventory[warehouseKey].legacy_food=2;
const legacyLine=detail().items.find(item=>item.sku==='legacy_food');
check(detail().items.some(item=>item.sku==='apel'&&item.available===4)&&(!legacyLine||legacyLine.available===2),'warehouse diagnostics use the same SKU compatibility as sales');
toggle(m,warehouse);
check(detail().available===0&&detail().items.some(item=>item.sku==='apel'&&item.unavailable===4),'stock from inactive warehouses is visible but unavailable');
check(discard(1,4,'apel').ok&&detail().items.some(item=>item.sku==='apel'&&item.unavailable===3),'discard works in an inactive warehouse');
toggle(m,warehouse);
state.orders=[{id:999,sku:'pisang',quantity:2,cost:3,arrives:now+DELIVERY_MS}];
check(detail().items.some(item=>item.sku==='pisang'&&item.incoming===2&&item.available===0),'incoming stock is visible without counting toward available goods');
const onlineInventory=owner.management.resources!.inventory[warehouseKey]={apel:3};
check(command(world,'owner',{action:'discardStock',key:warehouseKey,sku:'apel',quantity:1,expectedCount:3},now+1).ok&&onlineInventory.apel===2,'online world dispatch persists confirmed discard');

check(addRoom(b,'toko1_gudang',5,1).ok,'place a second warehouse for internal transfers');
const second=roomAt(b,5,1)!,secondKey=roomKey(second);
const warehouses=()=>inventoryWarehouses(b,m,snapshot());
const merged=()=>combinedInventory(warehouses());
state.inventory[warehouseKey]={apel:3,beras:2};
state.inventory[secondKey]={apel:7,beras:1};
const transferFree=()=>warehouses().find(w=>w.key===warehouseKey)!.free;
const move=(quantity:number,expectedCount=7,expectedFree=transferFree(),from=secondKey,to=warehouseKey)=>
 edit({action:'moveStock',from,to,sku:'apel',quantity,expectedCount,expectedFree});
toggle(m,second);
check(merged().find(x=>x.sku==='apel')?.total===10&&merged().find(x=>x.sku==='apel')?.active===3,'combine a product across active and inactive warehouses');
check(!move(2,6).ok&&!move(2,7,transferFree()-1).ok&&!move(8).ok&&!move(2,7,transferFree(),secondKey,secondKey).ok,'reject outdated quotes and invalid transfers without removing stock');
check(!move(1,3,72,warehouseKey,secondKey).ok,'a warehouse must be active to receive a transfer');
const unchangedBalance=game.local,unchangedOrders=JSON.stringify(state.orders);
check(move(4).ok&&state.inventory[warehouseKey].apel===7&&state.inventory[secondKey].apel===3,'move available goods out of an accessible inactive warehouse');
check(game.local===unchangedBalance&&JSON.stringify(state.orders)===unchangedOrders&&merged().find(x=>x.sku==='apel')?.total===10,'moves conserve stock without a purchase or truck');
check(!move(4).ok,'reject a repeated transfer using the previous quote');
check(move(3,3).ok&&!Object.hasOwn(state.inventory[secondKey],'apel'),'moving all stock removes the empty source item');
state.inventory[secondKey].apel=5;
state.inventory[warehouseKey].beras=warehouses().find(w=>w.key===warehouseKey)!.capacity-11;
check(transferFree()===1&&!move(2,5).ok&&state.inventory[secondKey].apel===5,'physical capacity reserves space used by other products');
const blockedAccess=snapshot();
blockedAccess.access.clear();
check(!resourceCommand(game,m,blockedAccess,{action:'moveStock',from:secondKey,to:warehouseKey,sku:'apel',quantity:1,expectedCount:5,expectedFree:1},now).ok,'cannot move from an inaccessible inactive warehouse');
owner.game=structuredClone(game);owner.management=structuredClone(m);
check(command(world,'owner',{action:'moveStock',from:secondKey,to:warehouseKey,sku:'apel',quantity:1,expectedCount:5,expectedFree:1},now+1).ok&&owner.management.resources!.inventory[warehouseKey].apel===11,'online world dispatch stores the atomic move');
