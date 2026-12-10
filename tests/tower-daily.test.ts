import {addRoom,addStructure} from '../src/building';
import {newGame} from '../src/construction';
import {newEconomy,settleDay,type RoomDay} from '../src/economy';
import {newManagement,simulate} from '../src/management';
import {planSupply} from '../src/supply-chain';
import {newMallAttendance} from '../src/tower-attendance';
import {closedCashMovement,housingBreakEven} from '../src/recap-finances';
import {housingStarterGoal,mallStockReview,towerDaily} from '../src/tower-daily';

function check(condition:unknown,label:string){
 if(!condition)throw new Error(label);
 console.log('OK '+label);
}

const economy=newEconomy(0);
check(towerDaily('housing',economy).current.action==='housing'
 &&towerDaily('mall',economy).current.action==='stock'
 &&!towerDaily('mall',economy).metrics,'Each permit offers a next step before any daily report');

const report=settleDay(newGame(),newManagement(),economy,economy.nextAt);
check(towerDaily('housing',economy).current.title==='Siapkan hunian aktif'
 &&towerDaily('mall',economy).current.action==='market','Empty buildings get an appropriate starting step');

const room:RoomDay={occupants:0,classes:[0,0,0],staff:0,jobs:0,capacity:10,sold:0,revenue:0,expense:0,activity:0,productivity:0};
const restaurant='0:2:restaurant';
const convenienceStore='0:4:grocery';
report.rooms={'0:1:home1':{...room,occupants:7,revenue:98},[restaurant]:{...room,sold:7},[convenienceStore]:{...room,sold:10}};
report.supply=planSupply(undefined,[],[
 {key:restaurant,commodity:'food',direct:10,capacity:10},
 {key:convenienceStore,commodity:'daily',direct:10,capacity:10},
],0,0).finish({[restaurant]:7,[convenienceStore]:10}).report;
const housing=towerDaily('housing',economy),mall=towerDaily('mall',economy);
check(housing.day===1&&housing.current.action==='rent'&&housing.metrics?.rent===98,
 'Housing with low satisfaction guides the owner to review rent and complaints');
check(mall.current.action==='market'&&mall.metrics?.stores===1&&!mall.metrics.queue,
 'Mall metrics exclude residential shops and missing queues');

report.supply.stores[restaurant].outOfStock=true;
check(towerDaily('mall',economy).current.action==='stock','A stockout comes before expanding or advertising');
report.supply.stores[restaurant].outOfStock=false;
report.rooms[restaurant].sold=6;
check(towerDaily('mall',economy).current.action==='campaign','Spare sales capacity suggests a promotion');
report.rooms[restaurant].sold=0;
report.mallAttendance=newMallAttendance();
check(towerDaily('mall',economy).current.action==='buyers','An active shop without recorded visitors gets access guidance before promotion');
report.mallAttendance.entries[12]=3;
check(towerDaily('mall',economy).current.action==='campaign','An active shop with recorded visitors can get a promotion suggestion');
report.rooms[restaurant].sold=6;
economy.day=report.day=2;
check(towerDaily('mall',economy).current.action==='campaign','A calendar change does not rotate an unchanged opportunity');
report.satisfaction=75;
check(towerDaily('housing',economy).current.title==='Sesuaikan hunian dengan penghuninya',
 'An occupied and satisfied building gets a different opportunity');
report.rooms['0:1:home1'].occupants=2;
check(towerDaily('housing',economy).current.title==='Isi unit yang masih kosong','Vacancies get an occupancy opportunity');


const apartment=newGame().building;
apartment.land=8;
for(let x=0;x<apartment.land;x++)addStructure(apartment,x,0);
for(const [type,x] of [['entry',0],['power',2],['water',4],['home1',6]] as const)addRoom(apartment,type,x,0);
const management=newManagement();
const sample={...report,population:1,housingCapacity:4,income:14,expenses:26,net:-12,rooms:{
 '0:6:home1':{...room,occupants:1,capacity:4,revenue:14,utilityExpense:13},
}};
check(housingBreakEven(sample,economy,management,apartment.rooms,simulate(apartment,management))?.target===3,
 'The break-even estimate includes the additional utilities when filling two more places');
check(towerDaily('housing',{report:sample},true).current.action==='applications',
 'A loss and an available contract surface the contract instead of a general rent suggestion');
check(housingBreakEven({...sample,expenses:1000,net:-986},economy,management,apartment.rooms,
 simulate(apartment,management))?.target===null,'The estimate reports when the measured capacity cannot cover costs');
check(closedCashMovement([{day:1,balance:1000,net:0,tax:0},{day:2,balance:620,net:100,tax:0}],2,2)===-380,
 'Cash movement uses balances even when operating profit is positive');

const target={current:1,target:3,met:false};
check(housingStarterGoal(target,2,1,false).detail.includes('2/3')&&housingStarterGoal(target,2,1,false).action==='applications',
 'The housing goal uses live occupancy and offers the next contract');
check(housingStarterGoal({...target,target:null},1,0,false).action==='rent'
 &&housingStarterGoal(target,3,0,false).action==='finance'
 &&housingStarterGoal({...target,met:true},3,0,false).action==='residents',
 'The housing goal distinguishes an unreachable estimate, live target attainment and a closed break-even report');

report.supply.stores[restaurant].outOfStock=true;
check(mallStockReview(report)?.response.action==='stock','A selling mall with covered expenses can review replenishment');
const losing={...report,income:10,expenses:80,net:-70};
check(mallStockReview(losing)?.response.action==='finance'&&towerDaily('mall',{report:losing}).current.action==='finance',
 'The transition and recap prioritize costs when sales cannot cover expenses even with a stockout');
const empty={...losing,rooms:{[restaurant]:{...room,sold:0}},mallAttendance:newMallAttendance()};
check(mallStockReview(empty)?.response.action==='buyers'&&mallStockReview(null)===undefined,
 'The mall first needs demand or a closed report before reviewing stock purchases');
