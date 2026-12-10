import {addRoom,addStructure,removeRoom} from '../src/building';
import {newGame} from '../src/construction';
import {respondHousingApplication} from '../src/housing-applications';
import {advanceLiveSales,closeLiveDistrict,DAY,newEconomy,prepareLiveDistrict,pruneEconomy,redirectLiveCustomers,settleDistrict,type DistrictMember} from '../src/economy';
import {newManagement} from '../src/management';
import {enterMall,markMallBuyer,newMallAttendance,outsideTripBatch,type TrackedTrip} from '../src/tower-attendance';

const start=Date.UTC(2026,11,10),end=start+DAY;
const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
function check(value:unknown,message:string){if(!value)throw Error(message);console.log('OK '+message);}

const counters=newMallAttendance(),trips:Record<number,TrackedTrip>={};
markMallBuyer(counters,trips,enterMall(counters,trips,13,0));
markMallBuyer(counters,trips,enterMall(counters,trips,10,0));
enterMall(counters,trips,12);
check(sum(counters.entries)===2&&sum(counters.buyers)===1&&counters.entries[10]===1&&counters.buyers[10]===1,
 'a multi-stop trip counts one entrance and one buyer in its earliest entrance hour');
check(outsideTripBatch({ordinary:[0,1,2],event:[3,4]},1,5,true).join(',')==='1,3,2,4'
 &&outsideTripBatch({ordinary:[0,1,2],event:[3,4]},1,5,false).join(',')==='3,4','visit identities follow the same event/transit proportions as arrivals');

function tower(permit:'mall'|'housing',id=permit):DistrictMember{
 const game=newGame(),management=newManagement(),economy=newEconomy(start);
 game.building.land=24;
 game.local=50_000;
 for(let x=0;x<24;x++)addStructure(game.building,x,0);
 const facilities:[string,number][]=[['entry',0],['power',2],['water',4],['clean',6],['security',7],['util_kantor_operasional',8]];
 const units:[string,number][]=permit==='mall'?[['util_terminal_besar',-4],['drink',13],['drink',18]]:[['home2',13],['home2',18]];
 for(const [type,x] of [...facilities,...units])check(addRoom(game.building,type,x,0,true).ok,'build '+type);
 return {id,game,management,economy,buildingPermit:permit};
}

const mall=tower('mall');
mall.economy.day=1;
mall.management.effects={items:{},campaigns:{double:{fromDay:1}}};
prepareLiveDistrict([mall],start,end,undefined,false,true,false);
const day=mall.economy.liveDay!;
const stops=Object.values(day.sales).flatMap(s=>s.outsideStops?.ordinary??[]);
check(stops.length>new Set(stops).size,'the second shop of multiplier demand reuses a first-stop trip ID');
advanceLiveSales(mall,start+DAY/2);
const snapshot=JSON.stringify(mall);
const split=JSON.parse(snapshot) as DistrictMember;
advanceLiveSales(split,start+DAY/2);
check(JSON.stringify(split)===snapshot,'reloading and replaying a mall tick leaves visit counts unchanged');
advanceLiveSales(split,end);
const measured=split.economy.liveDay!.report.mallAttendance!;
const bought=sum(measured.buyers);
const sold=Object.values(split.economy.liveDay!.sales).reduce((n,s)=>n+s.sold,0);
check(bought>0&&sold>bought&&measured.entries.every((n,i)=>n>=measured.buyers[i]),'completed purchases at two stops do not inflate mall conversion');
closeLiveDistrict([split],end);
check(split.economy.history.at(-1)?.mallAttendance?.buyers.join()===measured.buyers.join()
 &&!closeLiveDistrict([split],end),'closing the mall day archives attendance once');

const browsing=tower('mall');
prepareLiveDistrict([browsing],start,end,undefined,false,true,false);
const browsingDay=browsing.economy.liveDay!;
const walkIns=browsingDay.mallVisits!.walkIns;
walkIns.ordinary=5;
for(const sale of Object.values(browsingDay.sales))sale.planned=0;
advanceLiveSales(browsing,end);
check(sum(browsingDay.report.mallAttendance!.entries)===5&&sum(browsingDay.report.mallAttendance!.buyers)===0,
 'public hours admit walk-ins who never visit a checkout');

const retry=tower('mall');
prepareLiveDistrict([retry],start,end,undefined,false,true,false);
const retryDay=retry.economy.liveDay!;
retryDay.mallVisits!.walkIns.ordinary=0;
const [source,destination]=Object.values(retryDay.sales);
for(const sale of [source,destination]){
 sale.externalPlanned=0;
 delete sale.outsideStops;
 sale.queue!.slots=2;
}
source.planned=5; source.queue!.slots=0;
destination.planned=0;
advanceLiveSales(retry,start+DAY*.6);
const before=sum(retryDay.report.mallAttendance!.entries);
check(before>0&&source.queue!.left>0,'first shop admits visits that do not complete service');
redirectLiveCustomers([retry],start+DAY*.6);
check(destination.queue!.incoming>0&&sum(retryDay.report.mallAttendance!.entries)===before,'a same-mall redirect keeps the existing entrance');
advanceLiveSales(retry,end);
check(sum(retryDay.report.mallAttendance!.buyers)===destination.sold&&destination.sold>0,
 'a same-mall retry credits the original visit when a purchase succeeds');

const housing=tower('housing');
settleDistrict([housing],end);
const first=housing.economy.history.at(-1)?.housingTurnover;
check(first&&first.arrivals===0&&first.departures===0,'the first housing day records proposals without any move-ins');
for(const room of housing.game.building.rooms.filter(room=>room.type==='home2')){
 const offer=housing.economy.housingApplications?.[`${room.f}:${room.x}:${room.type}`]?.[0];
 check(offer&&respondHousingApplication(housing,room,{id:offer.id,decision:'accept'},end).ok,'accept a contract for the next day');
}
settleDistrict([housing],end+DAY);
check(housing.economy.history.at(-1)?.housingTurnover?.arrivals===2,'the settled day records accepted tenants moving in');
for(const person of housing.economy.people!.residents)person.life!.renewal=housing.economy.day+1;
prepareLiveDistrict([housing],end+DAY,end+2*DAY);
const planned=housing.economy.liveDay!.report.housingTurnover!;
check(planned.renewed>0&&planned.renewed===planned.due,'the next day records successful lease renewals');
const removed=housing.economy.residents['0:13:home2'].reduce((a,b)=>a+b,0);
check(removed>0&&removeRoom(housing.game.building,13,0,'home2').ok,'demolish occupied housing during live settlement');
const departures=planned.departures;
pruneEconomy(housing.economy,housing.game.building);
pruneEconomy(housing.economy,housing.game.building);
closeLiveDistrict([housing],end+2*DAY);
check(housing.economy.history.at(-1)?.housingTurnover?.departures===departures+removed
 &&!housing.economy.removedResidents,'occupied unit removal is counted once in the closing housing history');
