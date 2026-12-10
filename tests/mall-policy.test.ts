import {addRoom,addStructure} from '../src/building';
import {advanceLiveSales,closeLiveDistrict,DAY,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {decodeManagement,roomKey,simulate} from '../src/management';
import {mallPolicyAt,mallUnitPolicy,trackStockout,type StockoutShift} from '../src/mall-policy';
import {enableResources,merchandise,startManagerRestock} from '../src/resources';
import {command,createWorld} from '../src/world';

function check(value:unknown,label:string):asserts value{
 if(!value)throw Error(label);
 console.log('OK '+label);
}
const now=DAY*1000;
const w=createWorld(now);
w.permitRulesAt=now;
for(const [slot,permit] of ['mall','housing'].entries()){
 check(command(w,permit,{action:'join',district:0,slot,permit,name:'Menara '+permit,color:'#b57c78',emblem:'☀'},now).ok,'join '+permit);
}
const [mall,home]=w.members;
const b=mall.game.building,m=mall.management,e=mall.economy;
b.land=20;
for(let x=0;x<b.land;x++)addStructure(b,x,0);
for(const [type,x] of [
 ['entry',0],['power',2],['water',4],['util_kantor_operasional',6],['clean',7],['security',8],
 ['util_bengkel_teknisi',14],['toko1_gudang',9],['util_loading_dock',10],['drink',12],['pharmacy',13],['util_halte_kota',-2],
] as const)check(addRoom(b,type,x,0).ok,'Mall fixture '+type);
enableResources(m,b);
const shop=b.rooms.find(r=>r.type==='drink')!,room={x:shop.x,f:shop.f,type:shop.type};
const key=roomKey(shop),otherKey='0:13:pharmacy',warehouse='0:9:toko1_gudang';
const sku=merchandise(shop.type)!.products[0];
const op=(section:string,value:unknown,extra?:Record<string,unknown>)=>({action:'mallPolicy',section,value,...extra});
const edit=(section:string,value:unknown,extra?:Record<string,unknown>)=>command(w,mall.id,op(section,value,extra),now);
const shared={action:'housingPolicy',section:'maintenance',value:{mode:'auto',threshold:80,priority:'transport'}};
check(command(w,mall.id,shared,now).ok&&command(w,home.id,shared,now).ok,'Both permits may configure shared maintenance');
check(!command(w,home.id,op('agency','none'),now).ok,'Housing cannot configure Mall staffing');
check(!edit('restock',{threshold:5,budget:-1}).ok&&!edit('shift','allDay',{group:'bad'}).ok&&!edit('unit',{agency:true},{...room,x:99}).ok,
 'Unknown categories, non-existent rooms and invalid budgets are rejected');
check(edit('stockout','hour').ok&&edit('agency','food').ok&&edit('shift','late',{group:'food'}).ok
 &&edit('restock',{threshold:5,budget:sku.price*2}).ok&&edit('unit',{shift:'allDay',agency:false},room).ok,
 'Edits to Mall defaults, category and unit share one effective day');
const policy=(day:number)=>mallPolicyAt(m.mallPolicy,day,m.agencyOptOut);
check(policy(1).agency==='all'&&policy(1).stockout==='open','Current day retains existing rules');
check(policy(2).agency==='food'&&policy(2).stockout==='hour'&&policy(2).shifts.food==='late','Mall policy activates on the next virtual day');
let rule=mallUnitPolicy(policy(2),key,'food');
check(rule.shift==='allDay'&&!rule.agency&&!mallUnitPolicy(policy(2),otherKey,'health').agency,'Per-unit settings override category defaults');
check(!edit('unitStockout','unexpected',room).ok
 &&!command(w,home.id,op('unitStockout','immediate',room),now).ok,'Quick standby validates the mode and building permit');
check(edit('unitStockout','immediate',room).ok,'Quick standby schedules the selected shop only');
rule=mallUnitPolicy(policy(2),key,'food');
check(rule.stockout==='immediate'&&rule.shift==='allDay'&&!rule.agency&&mallUnitPolicy(policy(2),otherKey,'health').stockout==='hour',
 'Quick standby preserves pending staffing and hours overrides and other shops');
check(edit('unit',{},room).ok,'Override can return to inherited settings');
rule=mallUnitPolicy(policy(2),key,'food');
check(rule.shift==='late'&&rule.agency,'Reset follows the category again');
check(decodeManagement(JSON.parse(JSON.stringify(m))).mallPolicy?.pending?.policy.restock?.budget===sku.price*2,
 'Mall policy and its pending budget survive saved-state decoding');

const timer:StockoutShift={mode:'hour',openSeconds:0,cursor:-1};
check(!trackStockout(timer,10,300,0,true)&&!trackStockout(timer,22,300,0,true)&&trackStockout(timer,23,300,0,true),
 'One virtual hour of stockout is thirteen whole seconds of a five-minute day');
check(!trackStockout(timer,24,300,1,true)&&!trackStockout(timer,25,300,0,true),'Refill reopens a scheduled store and clears the shortage timer');

const restock=structuredClone(mall),r=restock.management.resources!,g=restock.game;
restock.management.managers={hired:['sari-purnama'],active:'sari-purnama'};
const layout=()=>simulate(g.building,restock.management);
const settings={day:2,policy:policy(2).restock,allows:(unit:typeof shop)=>roomKey(unit)===key};
r.starter[key]=6;
const cash=g.local;
startManagerRestock(g,restock.management,layout(),now,settings);
check(g.local===cash,'Manager waits above the configured threshold');
r.starter[key]=5;
startManagerRestock(g,restock.management,layout(),now,settings);
check(g.local===cash-2*sku.price&&r.orders.length>0,'Manager respects the unit threshold and the daily purchase cap');
r.orders=[];
startManagerRestock(g,restock.management,layout(),now+1000,settings);
check(g.local===cash-2*sku.price,'No extra orders once the same-day cap is spent');
startManagerRestock(g,restock.management,layout(),now+DAY,{...settings,day:3});
check(g.local===cash-4*sku.price,'New virtual day restores the purchase budget');
const noManager=structuredClone(restock);
delete noManager.management.managers;
noManager.management.resources!.orders=[];
const untouched=noManager.game.local;
startManagerRestock(noManager.game,noManager.management,simulate(noManager.game.building,noManager.management),now,settings);
check(noManager.game.local===untouched,'Rule requires an active procurement manager');

e.day=1;
edit('agency','food');
const ordinary=structuredClone(mall);
ordinary.management.resources!.starter[key]=6;
settleDistrict([ordinary],now+DAY);
check((ordinary.economy.report!.rooms[key].mall?.staffAgency??0)>0
 &&ordinary.economy.report!.rooms[otherKey].mall?.staffAgency===0,'Agency cost and workers are limited to the permitted category');

for(const queues of [false,true]){
 const run=structuredClone(mall);
 const stock=run.management.resources!;
 stock.starter[key]=0;
 const end=now+DAY;
 prepareLiveDistrict([run],now,end,undefined,true,queues,false);
 const day=run.economy.liveDay!,sale=day.sales[key],fullAgency=day.report.rooms[key].mall!.agencyCost;
 check(sale.start===12&&sale.hours===12&&sale.stockoutShift?.mode==='hour','Live plan uses category shift and delayed standby');
 advanceLiveSales(run,now+DAY*0.53);
 check(!sale.stockoutShift?.standby,'Shop has not entered standby before the grace period');
 advanceLiveSales(run,now+DAY*0.56);
 check(sale.stockoutShift?.standby,'Empty scheduled shop enters standby after the delay');
 const cursor=sale.stockoutShift!.openSeconds;
 advanceLiveSales(run,now+DAY*0.56);
 check(sale.stockoutShift!.openSeconds===cursor,'Repeated snapshot does not add paid agency time');
 stock.inventory[warehouse]={[sku.id]:50};
 advanceLiveSales(run,now+DAY*0.60);
 check(!sale.stockoutShift?.standby,'Compatible stock reopens the shop during its operating shift');
 advanceLiveSales(run,end);
 closeLiveDistrict([run],end);
 const report=run.economy.report!.rooms[key];
 check(report.mall!.agencyCost<fullAgency&&report.fixedExpense!>0,'Standby discounts agency time while retaining fixed shop expenses');
}

const catchup=structuredClone(mall);
catchup.management.resources!.starter[key]=0;
settleDistrict([catchup],now+DAY);
check(catchup.economy.report!.rooms[key].mall?.standby,'Catch-up reports standby for a store that spent the day without stock');

const apartments=structuredClone(home);
apartments.game.building=structuredClone(b);
apartments.game.building.rooms=apartments.game.building.rooms.filter(r=>r.x!==12&&r.x!==13&&r.x!==-2);
check(addRoom(apartments.game.building,'home2',12,0).ok,'District apartments fixture');
enableResources(apartments.management,apartments.game.building);
apartments.economy.residents['0:12:home2']=[4,3,2];
const stockedPair=structuredClone([apartments,mall]);
const idlePair=structuredClone([apartments,mall]);
for(const [pair,units] of [[stockedPair,100],[idlePair,0]] as const){
 const districtMall=pair[1],store=districtMall.management.resources!;
 store.starter[key]=units;
 store.starter[otherKey]=units;
 settleDistrict(pair,now+DAY,undefined,true,true,false,now+DAY-1,true);
}
const mallSales=(pair:typeof stockedPair)=>pair[1].economy.report!.rooms[key].sold;
check(mallSales(stockedPair)>mallSales(idlePair)&&stockedPair[1].economy.report!.employed>0,
 'Residents in nearby apartments can staff and shop at the stocked Mall');
for(const pair of [stockedPair,idlePair])settleDistrict(pair,now+2*DAY,undefined,true,true,false,now+2*DAY-1,true);
const rentInterest=(pair:typeof stockedPair)=>pair[0].economy.report!.rooms['0:12:home2'].housing!.interest;
check(rentInterest(stockedPair)>rentInterest(idlePair),'Active commerce raises neighboring apartment demand on the next day');
