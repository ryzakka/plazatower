import {newGame} from '../src/construction';
import {dailyRecapFindings} from '../src/daily-recap-findings';
import {newEconomy,settleDay,type RoomDay} from '../src/economy';
import {newManagement} from '../src/management';
import {planSupply} from '../src/supply-chain';
import type {MallAttendance} from '../src/tower-attendance';

function check(value:unknown,message:string){
 if(!value)throw Error(message);
 console.log('OK '+message);
}
function attendance(hour:number,entries:number,buyers:number):MallAttendance{
 const result={entries:Array<number>(24).fill(0),buyers:Array<number>(24).fill(0)};
 result.entries[hour]=entries;
 result.buyers[hour]=buyers;
 return result;
}

const economy=newEconomy(0);
check(dailyRecapFindings('mall',economy).length===0,'The recap has no findings before a report');
const report=settleDay(newGame(),newManagement(),economy,economy.nextAt);
report.day=4;
report.mallAttendance=attendance(12,120,48);
economy.history=[
 {day:2,net:0,tax:0,balance:0,mallAttendance:attendance(12,10,10)},
 {day:3,net:0,tax:0,balance:0,mallAttendance:attendance(12,100,60)},
 {day:4,net:0,tax:0,balance:0,mallAttendance:report.mallAttendance},
];
const room:RoomDay={occupants:0,classes:[0,0,0],staff:0,jobs:0,capacity:10,sold:0,revenue:0,expense:0,activity:0,productivity:0};
const outlet='0:2:restaurant';
const nonMall='0:4:grocery';
const queue={arrived:10,served:2,waiting:0,serving:0,left:8,redirected:0,incoming:0,slots:1,inside:2,queueLimit:3,
 progress:0,overflow:0,peakOverflow:4,overflowSeconds:18,waitTotal:16,started:2,slow:false,staffShort:true,duration:4};
report.rooms={[outlet]:{...room,customerQueue:queue},[nonMall]:{...room,customerQueue:{...queue,peakOverflow:20}}};
report.supply=planSupply(undefined,[],[
 {key:outlet,commodity:'food',direct:10,capacity:10},
 {key:nonMall,commodity:'daily',direct:10,capacity:10},
],0,0).finish({[outlet]:10,[nonMall]:10}).report;
const [conversion,stock,...extra]=dailyRecapFindings('mall',economy);
check(conversion.action.kind==='visits'&&conversion.details[0].includes('H3')
 &&conversion.details[1].includes('12.00–15.00'),'A mall conversion drop compares the previous day and matching entry hours');
check(stock.action.kind==='stock'&&stock.details[0].startsWith('1 gerai kehabisan stok saat tutup')
 &&stock.details[1].startsWith('1 gerai juga mencatat antrean')&&!extra.length,
 'Stockout and queuing evidence stay within two cards and exclude non-mall outlets');

const previous=economy.history.splice(1,1)[0];
const current=report.mallAttendance;
report.supply=undefined;
const queueFinding=dailyRecapFindings('mall',economy);
check(queueFinding.length===1&&queueFinding[0].action.kind==='queue'&&queueFinding[0].action.room===outlet,
 'Without the exact previous day, an actual queue can be highlighted on its own');
economy.history.push(previous);
report.mallAttendance=attendance(18,120,48);
check(dailyRecapFindings('mall',economy)[0].details.length===1,
 'No hour is blamed when the two days have no overlapping entrance period');
report.mallAttendance=current;

const home='1:4:home2';
report.rooms={[home]:{...room,housing:{
 issues:[],satisfaction:71,complaints:2,departures:3,interest:0,departuresByReason:{rentIncrease:2,conditions:1},
}}};
report.housingTurnover={arrivals:1,departures:3,renewed:7,due:10};
previous.housingTurnover={arrivals:1,departures:1,renewed:8,due:9};
const housing=dailyRecapFindings('housing',economy);
check(housing.length===2&&housing[0].title==='3 penghuni keluar'
 &&housing[0].details.some(line=>line.includes('Pada H3, 1 penghuni keluar'))
 &&housing[0].details.some(line=>line.includes('7 dari 10'))
 &&housing[0].action.kind==='rent'&&housing[0].action.room===home
 &&housing[1].action.kind==='maintenance','Housing actions follow recorded rent and condition reasons');

report.rooms={[home]:{...room,housing:{
 issues:[],satisfaction:72,complaints:0,departures:1,interest:0,departuresByReason:{arrears:1},
}}};
delete report.housingTurnover;
check(dailyRecapFindings('housing',economy)[0].action.kind==='arrears',
 'Historical reports with a recorded arrears departure still link to the correct policy');
report.rooms={};
report.housingTurnover={arrivals:0,departures:1,renewed:0,due:0};
check(dailyRecapFindings('housing',economy)[0].action.kind==='residents',
 'An unknown reason links to statistics and does not get an invented cause');
