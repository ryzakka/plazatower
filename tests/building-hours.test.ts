import {publicTower} from '../src/competition';
import {addRoom,addStructure} from '../src/building';
import {buildingHoursAt,buildingOpenAt,hoursIn,overlappingHours,publicGateOpen,readOperatingHours,trafficHoursPhase} from '../src/building-hours';
import {advanceLiveSales,closeLiveDistrict,DAY,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {roomKey,simulate,decodeManagement} from '../src/management';
import {enableResources} from '../src/resources';
import {command,createWorld,projection} from '../src/world';

function check(value:unknown,label:string):asserts value{
 if(!value)throw Error(label);
 console.log('OK '+label);
}

const overnight={start:22,hours:12};
const split=overlappingHours(overnight,{start:8,hours:16});
check(JSON.stringify(split)==='[[8,10],[22,24]]'&&hoursIn(split)===4,'overnight building and shop hours can overlap in two windows');
check(buildingOpenAt(overnight,23)&&buildingOpenAt(overnight,9.9)&&!buildingOpenAt(overnight,10),'public gate follows the clock across midnight');
check(!readOperatingHours({start:31,hours:6})&&!readOperatingHours({start:0,hours:1.5}),'reject invalid opening schedules');

const now=DAY*1000;
const w=createWorld(now);
w.permitRulesAt=now;
for(const [slot,permit] of ['mall','housing'].entries()){
 check(command(w,permit,{action:'join',district:0,slot,permit,name:'Jam '+permit,color:'#b57c78',emblem:'☀'},now).ok,'join '+permit);
 const p=w.members.at(-1)!,b=p.game.building;
 b.land=18;
 for(let x=0;x<b.land;x++)addStructure(b,x,0);
 for(const [type,x] of [['entry',0],['power',2],['water',4],['util_kantor_operasional',6],['clean',7],['security',8],['util_halte_kota',-2]] as const)
  check(addRoom(b,type,x,0).ok,'shared access and utilities '+type);
}
const [mall,home]=w.members;
check(addRoom(mall.game.building,'drink',9,0).ok&&addRoom(home.game.building,'home2',9,0).ok
 &&addRoom(home.game.building,'grocery',11,0).ok,'Mall shop, apartments and neighborhood grocer');
for(const p of w.members)enableResources(p.management,p.game.building);
const sk='0:9:drink',hk='0:9:home2',gk='0:11:grocery';
home.economy.residents[hk]=[5,2,0];
mall.management.resources!.starter[sk]=100;
home.management.resources!.starter[gk]=100;
const op=(id:string,hours:unknown)=>command(w,id,{action:'buildingHours',value:hours},now);
check(!op(mall.id,{start:8,hours:25}).ok,'server rejects a day longer than 24 hours');
check(op(mall.id,{start:8,hours:4}).ok&&op(home.id,{start:0,hours:0}).ok,'both permits may save public hours');
check(buildingHoursAt(mall.management.buildingHours,1).hours===24&&buildingHoursAt(mall.management.buildingHours,2).hours===4
 &&buildingHoursAt(home.management.buildingHours,2).hours===0,'new schedule starts on the following virtual day');
check(decodeManagement(JSON.parse(JSON.stringify(mall.management))).buildingHours?.pending?.day===2,'pending schedule survives saved state');
const baseline=structuredClone(w.members);
for(const p of baseline){p.economy.day=1;delete p.management.buildingHours;}
settleDistrict(baseline,now+DAY);
const closed=structuredClone(w.members);
for(const p of closed)p.economy.day=1;
settleDistrict(closed,now+DAY);
const housing=closed[1].economy.report!;
check(housing.rooms[hk].revenue>0&&housing.population>0&&simulate(closed[1].game.building,closed[1].management).rooms.get(hk)?.active,
 'closing to the public preserves apartment rent, residents and utilities');
check(housing.rooms[gk].sold===0&&housing.rooms[gk].capacity===0&&housing.rooms[gk].fixedExpense!>0,
 'a closed residential building stops its public shop and keeps fixed expenses');
check(closed[0].economy.report!.rooms[sk].capacity<baseline[0].economy.report!.rooms[sk].capacity,
 'building hours reduce Mall shop capacity in batch settlement');

for(const queue of [false,true]){
 const p=structuredClone(mall),neighbor=structuredClone(home);
 p.economy.day=1;neighbor.economy.day=1;
 prepareLiveDistrict([p,neighbor],now,now+DAY,undefined,true,queue,false);
 const day=p.economy.liveDay!,shop=day.sales[sk];
 check(shop.windows?.length===1&&shop.windows[0][0]===8&&shop.windows[0][1]===12&&shop.planned>=2,
  'live sales plan respects both hours windows');
 advanceLiveSales(p,now+DAY*7/24);
 check(shop.sold===0&&shop.attempted===0,'no sales before the public opening hour');
 advanceLiveSales(p,now+DAY*11.8/24);
 check(shop.sold>0,'scheduled stock can be sold with the public gate open');
 advanceLiveSales(p,now+DAY*14/24);
 const soldAfterClose=shop.sold;
 advanceLiveSales(p,now+DAY*22/24);
 check(shop.sold===soldAfterClose,'no further sales after the gate closes');
 closeLiveDistrict([p,neighbor],now+DAY);
 check(p.economy.report!.rooms[sk].sold===soldAfterClose,'closing ledger uses only executed sales');
}
const closedMall=structuredClone(mall);
closedMall.management.buildingHours={current:{start:0,hours:0}};
prepareLiveDistrict([closedMall],now,now+DAY,undefined,true,true);
advanceLiveSales(closedMall,now+DAY);
closeLiveDistrict([closedMall],now+DAY);
const closedShop=closedMall.economy.report!.rooms[sk];
check(closedShop.sold===0&&closedShop.mall?.staffAgency===0&&closedShop.fixedExpense!>0,'fully closed Mall has no sales or agency work and retains fixed costs');

mall.economy.day=1;
const visitor=projection(w,home.id,now).competition?.towers.find(t=>t.id===mall.id);
check(visitor?.publicHours?.hours.hours===4&&!('pending' in visitor.publicHours),
 'visitors see the current public schedule without pending settings');
const defaultTower=structuredClone(mall);
delete defaultTower.management.buildingHours;
check(publicTower(defaultTower,now).publicHours.hours.hours===24,'publish explicit all-day hours for towers with the default schedule');
const clock={hours:{start:8,hours:4},nextAt:now+DAY,dayLengthMs:DAY};
check(publicGateOpen(clock,now+DAY*8/24)===true&&publicGateOpen(clock,now+DAY*12/24)===false,
 'the public gate updates at the opening and closing boundary');
check(publicGateOpen(clock,clock.nextAt)===undefined&&publicGateOpen(undefined,now)===undefined,
 'missing and expired public snapshots cannot claim an opening status');
check(trafficHoursPhase([[8,12]],7.5,false)===undefined&&trafficHoursPhase([[8,12]],7.5,true)==='depart',
 'shoppers stay away before opening while staff may travel to their shift');
check(trafficHoursPhase([[8,12]],11,false)==='shopping'&&trafficHoursPhase([[8,12]],12,false)==='return'
 &&trafficHoursPhase([[8,12]],12,true)==='return'&&trafficHoursPhase([],12,false)===undefined,
 'shopping and work traffic return at closing without inbound trips to closed shops');
check(trafficHoursPhase([[0,10],[22,24]],0.25,false)==='shopping'
 &&trafficHoursPhase([[0,10],[22,24]],0.25,true)===undefined,
 'a shift continuing through midnight does not produce an extra commute');
check(trafficHoursPhase([[8,12]],10,false,true)==='return','stock standby stops inbound shopping traffic');
const snapshot=structuredClone(mall);
snapshot.economy.day=1;
snapshot.economy.nextAt=now+DAY;
prepareLiveDistrict([snapshot],now,now+DAY,undefined,true,true);
const unit=()=>publicTower(snapshot,now).rooms.find(room=>roomKey(room)===sk)!;
check(JSON.stringify(unit().serviceHours?.windows)==='[[8,12]]','publish the same effective windows that the live sales plan uses');
snapshot.management.resources!.starter[sk]=0;
check(unit().serviceHours?.standby===true&&unit().stockout,'publish immediate stock standby without exposing store policy');
snapshot.management.resources!.starter[sk]=4;
check(!unit().serviceHours?.standby&&!unit().stockout,'a replenished shop clears public standby');
snapshot.economy.liveDay!.sales[sk].cancelled=true;
check(unit().serviceHours?.windows.length===0,'a cancelled shift has no public opening window');
check(roomKey(home.game.building.rooms.find(r=>r.type==='home2')!)===hk,'apartment room location is stable across the test');
