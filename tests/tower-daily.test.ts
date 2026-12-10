import {newGame} from '../src/construction';
import {newEconomy,settleDay,type RoomDay} from '../src/economy';
import {newManagement} from '../src/management';
import {planSupply} from '../src/supply-chain';
import {newMallAttendance} from '../src/tower-attendance';
import {towerDaily} from '../src/tower-daily';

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
