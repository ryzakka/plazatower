import {emptyBuilding,type Room} from '../src/building';
import {buildingResidents,buildingTransactions,buildingWorkforce} from '../src/building-statistics-data';
import type {MobilityDay,MobilityRoute} from '../src/district-mobility';
import {newEconomy,type Economy} from '../src/economy';
import {newManagement,roomKey,simulate} from '../src/management';
import type {PeopleView} from '../src/people';

function check(value:boolean,message:string){
 if(!value)throw new Error(message);
 console.log('OK '+message);
}

const shop:Room={f:0,x:3,type:'drink'};
const route=(from:string,to:string,count:number,group:MobilityRoute['group']='food',observed?:MobilityRoute['observed']):MobilityRoute=>
 ({from,to,count,group,sample:shop,value:0,observed});
const history:MobilityDay[]=[{at:2,routes:[
 route('home','home',24,'food',{count:14,hours:{9:6,10:3,11:5}}),
 route('neighbor','home',30,'food',{count:10,hours:{9:4}}),route('neighbor','home',12,'daily'),
 route('home','neighbor',99),route('neighbor','home',42,'work'),
]},{at:1,routes:[route('neighbor','home',2)]}];
const [old,current]=buildingTransactions(history,'home');
check(old.at===1&&current.at===2,'transaction history is ordered');
check(current.total===66&&current.own===24,'only incoming purchases enter the transaction total');
check(current.recorded===24&&current.hours[9]===10,'recorded origins and recorded hours stay separate from estimates');
check(current.origins[0].count===42&&current.categories[0].count===54,'building and business totals aggregate across routes');

const economy=newEconomy(0);
const staff=[{id:'w1',home:'home1',building:'home'},{id:'w2',home:'',building:'neighbor'}];
const closedShop={...shop,x:5};
const people:PeopleView={district:[],homes:[],residents:[],candidates:[],shops:[
 {key:roomKey(shop),room:shop,building:'home',active:true,reason:'',need:4,staff,manual:[]},
 {key:roomKey(closedShop),room:closedShop,building:'home',active:false,reason:'',need:2,staff:[],manual:[]},
]};
economy.liveDay={report:{rooms:{[roomKey(shop)]:{mall:{staffAgency:1}},[roomKey(closedShop)]:{mall:{staffAgency:2}}}}} as unknown as Economy['liveDay'];
const work=buildingWorkforce(people,'home',economy);
check(work.own===1&&work.neighbors===1&&work.agency===1&&work.vacant===1,'worker composition counts agency inside filled active positions');
check(work.units.length===1&&work.units[0].filled===3&&work.origins.length===2,'inactive units do not inflate workforce composition');

const normal:Room={f:0,x:0,type:'home1'};
const inactive:Room={f:0,x:2,type:'home1'};
const building={...emptyBuilding(),rooms:[normal,inactive]};
const snapshot=simulate(building,newManagement());
const activeStatus=snapshot.rooms.get(roomKey(normal))!;
const inactiveStatus=snapshot.rooms.get(roomKey(inactive))!;
snapshot.rooms.set(roomKey(normal),{...activeStatus,active:true,level:2});
snapshot.rooms.set(roomKey(inactive),{...inactiveStatus,active:false,level:1});
economy.residents={[roomKey(normal)]:[2,1,0],[roomKey(inactive)]:[0,0,1]};
const residents=buildingResidents(building,economy,snapshot);
check(residents.units.length===1&&residents.count===3&&residents.capacity===5&&residents.inactive===1,'occupancy includes the first upgrade slot and separates inactive residents');
check(residents.classes.map(group=>group.count).join(',')==='2,1,1','resident classes include occupants of inactive units');
