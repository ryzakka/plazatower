import {addRoom,addStructure} from '../src/building';
import {DAY,price,priceBounds,prepareLiveDistrict,closeLiveDistrict,settleDistrict} from '../src/economy';
import {housingPolicyAt,allocateHousingFees,leaseOffer,DEFAULT_HOUSING_POLICY,AUTO_HAUL_COST} from '../src/housing-policy';
import {roomType} from '../src/catalog';
import {decodeManagement,roomKey,simulate} from '../src/management';
import {initializePeople,readPeople} from '../src/people';
import {openResidentPeriod} from '../src/resident-finances';
import {advanceResources,enableResources,repairOf,settleResources,startAutomaticHaul,startAutomaticRepairs} from '../src/resources';
import {command,createWorld} from '../src/world';

function check(value:unknown,message:string):asserts value{
 if(!value)throw new Error(message);
 console.log('OK '+message);
}

const now=DAY*1000;
const world=createWorld(now);
world.permitRulesAt=now;
for(const [slot,permit] of ['housing','mall'].entries())
 check(command(world,permit,{action:'join',district:0,slot,name:'Uji '+permit,color:'#b57c78',emblem:'☀',permit},now).ok,'join '+permit);
const [home,mall]=world.members;
const {game,management,economy}=home,b=game.building;
b.land=20;game.local=40_000;
for(let f=0;f<2;f++)for(let x=0;x<b.land;x++)addStructure(b,x,f);
for(const [type,x,f] of [
 ['entry',0,0],['power',2,0],['water',4,0],['toko1_ruang_kelistrikan',6,0],['clean',7,0],['security',8,0],
 ['home2',9,0],['home2',11,0],['util_depo_sampah',13,0],['escalator_kanan',16,0],
] as const)check(addRoom(b,type,x,f).ok,'install '+type);
enableResources(management,b);
const one=b.rooms.find(r=>r.type==='home2')!,two=b.rooms.filter(r=>r.type==='home2')[1];
const oneKey=roomKey(one),twoKey=roomKey(two),kind=roomType('home2')!,base=priceBounds(kind,1).base;
economy.residents[oneKey]=[3,2,1];
economy.residents[twoKey]=[2,2,1];
initializePeople(home);
for(const resident of economy.people!.residents)resident.life!.renewal=3;
const id=economy.people!.residents.find(p=>p.home===oneKey)!.id;
const tenant=()=>economy.people!.residents.find(p=>p.id===id)!;
const send=(op:Record<string,unknown>)=>command(world,home.id,op,now);
const policy=(section:string,value:unknown)=>send({action:'housingPolicy',section,value});
check(!command(world,mall.id,{action:'housingPolicy',section:'utilities',value:{power:100,water:100}},now).ok,'Mall cannot set housing policies');
check(!policy('utilities',{power:101,water:50}).ok&&!policy('wifi',{level:2,bill:true}).ok&&!policy('waste',{floor:3,haul:75}).ok,
 'invalid percentage, locked Wi-Fi level, and missing floor are rejected');
home.research.housingWifi=1;
check(policy('wifi',{level:1,bill:true}).ok&&policy('utilities',{power:25,water:25}).ok&&policy('arrears',{grace:1,installments:true}).ok,
 'separately submitted policies merge on the same effective day');
check(!housingPolicyAt(management.housingPolicy,1).utilities.power&&housingPolicyAt(management.housingPolicy,2).utilities.power===25&&
 housingPolicyAt(management.housingPolicy,2).wifi.bill,'billing policy takes effect on the following virtual day');
check(send({action:'housingRentUnit',type:two.type,x:two.x,f:two.f,value:base+2}).ok
 &&send({action:'housingRentType',type:kind.id,value:base+1}).ok
 &&price(economy,management,one)===base+1&&price(economy,management,two)===base+2&&tenant().lease?.rent===base,
 'type rate is inherited by default, preserves unit overrides, and leaves existing leases at their signed price');
check(send({action:'housingRentUnit',type:two.type,x:two.x,f:two.f,value:null}).ok&&price(economy,management,two)===base+1,
 'resetting a unit returns it to the current type default');
check(addRoom(b,'home2',9,1).ok&&price(economy,management,b.rooms.at(-1)!)===base+1,'a newly constructed unit inherits the type default');

settleDistrict([home],now+DAY);
check(tenant().lease?.rent===base&&!tenant().lease?.power&&tenant().finance?.rentPaid===base,'old lease bills old rent and old shares on the first day');
settleDistrict([home],now+2*DAY);
const before=economy.report!.rooms[oneKey].housing!.billing!;
check(before.wifi===3&&before.feesPaid===0&&!tenant().lease?.power,'selected Wi-Fi costs the building from its active day while existing lease shares remain');
settleDistrict([home],now+3*DAY);
const after=economy.report!.rooms[oneKey].housing!.billing!;
check(Number(tenant().lease?.rent)===base+1&&tenant().lease?.power===25&&tenant().lease?.water===25&&after.feesPaid>0,
 'the renewal applies new rent and agreed fee shares');
check(after.feesPaid<=after.power+after.water+after.wifi,'total utility fees stay within the cost of the apartment unit');
check(economy.report!.rooms[oneKey].revenue===after.rentPaid+after.feesPaid+after.arrearsPaid,
 'actual resident payments are credited once to the owner');
check(readPeople(JSON.parse(JSON.stringify(economy.people))).residents.some(p=>p.id===id&&p.lease?.power===25)
 &&decodeManagement(JSON.parse(JSON.stringify(management))).housingPolicy?.pending?.day===2,'leases and scheduled policies survive save decoding');
const beforeLive=tenant().finance!.period;
prepareLiveDistrict([home],now+3*DAY,now+4*DAY,undefined,true,true);
const firstBill=tenant().finance!.rentPaid;
prepareLiveDistrict([home],now+3*DAY,now+4*DAY,undefined,true,true);
closeLiveDistrict([home],now+4*DAY);
check(tenant().finance!.period===beforeLive+DAY&&tenant().finance!.rentPaid===firstBill,'live preparation and close bill each resident once');

const installment=leaseOffer('unit',12,{...DEFAULT_HOUSING_POLICY,arrears:{grace:1,installments:true}},0);
const person={id:'r',home:'unit',finance:{bank:0,cash:0,salary:0,rentPaid:0,period:1,bankHeld:0,cashHeld:0}};
const invoice={lease:installment,fees:2};
const missing=openResidentPeriod(person,2,0,12,80,invoice);
check(missing.arrears===14&&missing.arrearsDays===1,'unpaid current rent and fees are recorded without minting revenue');
const grace=openResidentPeriod(person,3,20,12,80,invoice);
check(grace.arrears===14&&grace.arrearsPaid===0,'old debt collection waits through the grace period');
const recovered=openResidentPeriod(person,4,20,12,80,invoice);
check(recovered.arrearsPaid===3&&recovered.arrears===11,'installment is capped at 25% of the signed daily rent');
const clone=structuredClone(person);
const full=openResidentPeriod(clone,5,30,12,80,{...invoice,lease:{...installment,installments:false}});
check(full.arrearsPaid===11&&full.arrears===0,'full repayment collects outstanding debt when the resident has funds');
check(allocateHousingFees({power:2,water:1,wifi:0},[100,100,50].map(power=>({...installment,power,water:0}))).reduce((n,v)=>n+v,0)===1,
 'mixed signed shares round the building liability once per occupied unit');

const resources=management.resources!;
const active=()=>simulate(b,management,economy.activity,now);
resources.patrols['0:7:clean']={from:0,to:1};
resources.floorWaste={0:19,1:30};resources.waste=0;
settleResources(b,management,active(),{},{floor:1,haul:75});
check(resources.lastCollected?.[1]===20&&!resources.lastCollected?.[0],'configured priority floor receives the existing patrol capacity first');
resources.waste=60;
const cash=game.local;
check(startAutomaticHaul(game,management,active(),now,75)&&!startAutomaticHaul(game,management,active(),now,75)
 &&game.local===cash-AUTO_HAUL_COST,'automatic depot haul orders once and debits only once');
check(advanceResources(game,management,active(),now+60_000)&&Number(resources.waste)===0,'scheduled haul empties the active depot');

const lift=b.rooms.find(r=>r.type==='escalator_kanan')!,generator=b.rooms.find(r=>r.type==='power')!;
resources.condition[roomKey(lift)]=65;resources.condition[roomKey(generator)]=60;
resources.autoRepair={[roomKey(generator)]:true};
check(!startAutomaticRepairs(game,management,active(),now,{mode:'manual',threshold:80,priority:'transport'}),'manual tower policy pauses per-unit automation');
check(!startAutomaticRepairs(game,management,active(),now,{mode:'auto',threshold:50,priority:'transport'}),'automatic threshold limits dispatch');
check(startAutomaticRepairs(game,management,active(),now,{mode:'auto',threshold:80,priority:'transport'})
 &&repairOf(resources,lift)&&!repairOf(resources,generator),'transport priority selects the escalator before the lower-condition generator');
