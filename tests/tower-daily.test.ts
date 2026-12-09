import {newGame} from '../src/construction';
import {newEconomy,settleDay,type RoomDay} from '../src/economy';
import {newManagement} from '../src/management';
import {planSupply} from '../src/supply-chain';
import {towerDaily} from '../src/tower-daily';

function check(condition:unknown,label:string){
 if(!condition)throw new Error(label);
 console.log('OK '+label);
}

const economy=newEconomy(0);
check(towerDaily('housing',economy).current.action==='housing'
 &&towerDaily('mall',economy).current.action==='stock'
 &&!towerDaily('mall',economy).previous,'Each permit offers its first challenge before any daily report');

const report=settleDay(newGame(),newManagement(),economy,economy.nextAt);
check(towerDaily('housing',economy).previous?.result.state==='unavailable'
 &&towerDaily('mall',economy).previous?.result.state==='unavailable','A day without eligible units never counts as success');

const room:RoomDay={occupants:0,classes:[0,0,0],staff:0,jobs:0,capacity:10,sold:0,revenue:0,expense:0,activity:0,productivity:0};
const restaurant='0:2:restaurant';
const convenienceStore='0:4:grocery';
report.rooms={'0:1:home1':{...room,occupants:7,revenue:98},[restaurant]:{...room,sold:7},[convenienceStore]:{...room,sold:10}};
report.supply=planSupply(undefined,[],[
 {key:restaurant,commodity:'food',direct:10,capacity:10},
 {key:convenienceStore,commodity:'daily',direct:10,capacity:10},
],0,0).finish({[restaurant]:7,[convenienceStore]:10}).report;
const housing=towerDaily('housing',economy),mall=towerDaily('mall',economy);
check(housing.day===2&&housing.current.title==='Buat penghuni betah'&&housing.previous?.result.state==='met'
 &&housing.previous.metrics.rent===98,'Occupancy at the threshold passes and the next housing target rotates');
check(mall.day===2&&mall.current.action==='market'&&mall.previous?.result.state==='met'
 &&mall.previous.metrics.stores===1&&!mall.previous.metrics.queue,'Mall stock excludes residential shops and absent queues remain unavailable');
report.supply.stores[restaurant].sold=0;
check(towerDaily('mall',economy).previous?.result.state==='missed','Unsold stock cannot complete the stock challenge');

economy.day=report.day=2;
report.satisfaction=75;
check(towerDaily('housing',economy).previous?.result.state==='met'
 &&towerDaily('mall',economy).previous?.result.state==='met','The alternate challenges accept the exact threshold');
report.rooms[restaurant].sold=6;
check(towerDaily('mall',economy).previous?.result.state==='missed','A residential shop cannot make up a missed Mall sales target');
