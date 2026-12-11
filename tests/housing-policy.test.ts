import {addRoom,addStructure} from '../src/building';
import {DAY,price,priceBounds,prepareLiveDistrict,closeLiveDistrict,settleDistrict} from '../src/economy';
import {autoHaulThreshold,housingPolicyAt,allocateHousingFees,leaseOffer,DEFAULT_HOUSING_POLICY,AUTO_HAUL_COST} from '../src/housing-policy';
import {roomType} from '../src/catalog';
import {decodeManagement,roomKey,simulate} from '../src/management';
import {initializePeople,readPeople} from '../src/people';
import {LEASE_TERM_MS} from '../src/tower-operations';
import {openResidentPeriod} from '../src/resident-finances';
import {advanceResources,enableResources,repairOf,settleResources,startAutomaticHaul,startAutomaticRepairs} from '../src/resources';
import {advanceWorld,command,createWorld} from '../src/world';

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
 ['entry',0,0],['power',2,0],['water',4,0],['util_kantor_operasional',6,0],['clean',7,0],['security',8,0],
 ['util_bengkel_teknisi',18,0],['home2',9,0],['home2',11,0],['util_depo_sampah',13,0],['escalator_kanan',16,0],
] as const)check(addRoom(b,type,x,f).ok,'install '+type);
enableResources(management,b);
const one=b.rooms.find(r=>r.type==='home2')!,two=b.rooms.filter(r=>r.type==='home2')[1];
const oneKey=roomKey(one),twoKey=roomKey(two),kind=roomType('home2')!,base=priceBounds(kind,1).base;
economy.residents[oneKey]=[3,2,1];
economy.residents[twoKey]=[2,2,1];
initializePeople(home);
for(const resident of economy.people!.residents)resident.life!.renewalAt=now+3*DAY-1;
const billingFixture=structuredClone(home);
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
check(tenant().life?.renewalAt===now+3*DAY-1+LEASE_TERM_MS,'a renewed contract automatically gains four real days');
const legacy=structuredClone(billingFixture);
for(const resident of legacy.economy.people!.residents){
 delete resident.life!.renewalAt;
 resident.life!.renewal=1;
}
for(let day=1;day<=7;day++){
 settleDistrict([legacy],now+day*DAY);
 check(!legacy.economy.report!.housingTurnover?.due,'legacy residents do not renew after a few virtual days');
}
check(legacy.economy.people!.residents.every(resident=>resident.life?.renewalAt===now+DAY-1+LEASE_TERM_MS),
 'old saves get a real deadline once, with residents and existing contracts retained');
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
check(missing.rentDue===12&&missing.feesDue===invoice.fees&&missing.rentPaid<missing.rentDue,
 'A lease card can show billed rent and fees even when the resident underpays');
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

const autoWorld=structuredClone(world);
const autoOwner=autoWorld.members[0],autoResources=autoOwner.management.resources!;
delete autoResources.haulAt;
autoResources.waste=60;
const autoPolicy=(auto:boolean,at:number)=>command(autoWorld,autoOwner.id,{action:'housingPolicy',section:'waste',value:{floor:null,haul:75,auto}},at);
check(autoHaulThreshold({floor:null,haul:75})===75&&autoHaulThreshold({floor:null,haul:75,auto:false})===0
 &&autoHaulThreshold({floor:null,haul:0,auto:true})===75,'the switch supports legacy thresholds and remembers the threshold when paused');
const autoAt=autoWorld.districts[0].nextAt;
check(autoPolicy(false,autoAt-1).ok,'save automatic haul off');
advanceWorld(autoWorld,autoAt);
advanceWorld(autoWorld,autoAt+DAY);
check(autoResources.haulAt===undefined,'a full depot does not dispatch while automatic haul is off');
check(autoPolicy(true,autoAt+DAY).ok,'save automatic haul on');
autoResources.waste=60;
advanceWorld(autoWorld,autoAt+2*DAY);
const firstDispatch=autoResources.haulAt,afterDispatch=autoOwner.game.local;
advanceWorld(autoWorld,autoAt+2*DAY);
check(firstDispatch!==undefined&&autoResources.haulAt===firstDispatch&&autoOwner.game.local===afterDispatch,
 'enabling the switch dispatches one truck when the depot crosses its threshold');
const lift=b.rooms.find(r=>r.type==='escalator_kanan')!,generator=b.rooms.find(r=>r.type==='power')!;
resources.condition[roomKey(lift)]=65;resources.condition[roomKey(generator)]=60;
resources.autoRepair={[roomKey(generator)]:true};
check(!startAutomaticRepairs(game,management,active(),now,{mode:'manual',threshold:80,priority:'transport'}),'manual tower policy pauses per-unit automation');
check(!startAutomaticRepairs(game,management,active(),now,{mode:'auto',threshold:50,priority:'transport'}),'automatic threshold limits dispatch');
check(startAutomaticRepairs(game,management,active(),now,{mode:'auto',threshold:80,priority:'transport'})
 &&repairOf(resources,lift)&&!repairOf(resources,generator),'transport priority selects the escalator before the lower-condition generator');

function renewalFixture(bank:number,installments=true,arrearsPaid=0){
 const tower=structuredClone(billingFixture);
 const e=tower.economy;
 e.residents={[oneKey]:[1,0,0]};
 delete e.people;
 initializePeople(tower);
 const person=e.people!.residents[0];
 person.life={...person.life!,renewal:1,renewalAt:now,profile:'student',complaints:0,satisfaction:85};
 person.lease=leaseOffer(oneKey,base,{...DEFAULT_HOUSING_POLICY,arrears:{grace:3,installments}},0);
 person.finance={bank,cash:0,salary:0,rentPaid:0,period:now,bankHeld:0,cashHeld:0,arrears:15,arrearsDays:4,arrearsPaid};
 return {tower,person};
}

const renewed=renewalFixture(500);
settleDistrict([renewed.tower],now+DAY);
const kept=renewed.tower.economy.people!.residents.find(person=>person.id===renewed.person.id);
check(kept?.finance?.arrearsPaid===4&&kept.finance.arrears===11&&kept.finance.rentPaid===base,
 'a payable installment is collected before renewal without a second arrears debit during rent billing');
check(kept.finance.bank+kept.finance.cash===500-4-base,'the installment and rent each debit cash only once');
const fullyPaid=renewalFixture(500,false);
settleDistrict([fullyPaid.tower],now+DAY);
check(fullyPaid.tower.economy.people!.residents.some(person=>person.id===fullyPaid.person.id&&person.finance?.arrears===0),
 'a resident on the full-payment plan can settle old debt and keep the lease');
const skipped=renewalFixture(0,true,4);
settleDistrict([skipped.tower],now+DAY);
check(skipped.tower.economy.report!.rooms[oneKey].housing?.departuresByReason?.arrears===1,
 'a previous installment does not count as payment at this renewal');

const priceJump=renewalFixture(500);
priceJump.tower.research.housingMonitoring=1;
priceJump.tower.economy.housingRents={[kind.id]:2*base};
prepareLiveDistrict([priceJump.tower],now,now+DAY,undefined,true,true);
const planned=priceJump.tower.economy.liveDay!.report.rooms[oneKey];
check(planned.housing?.departuresByReason?.rentIncrease===1&&!planned.housing.departuresByReason.conditions
 &&!planned.housing.departuresByReason.arrears,'the 18% rent-increase rule is reported separately from a complaint streak and arrears');
check(planned.occupants===0&&planned.revenue===4&&planned.housing?.billing?.arrearsPaid===4,
 'a departing tenant pays a single installment at the signed rate and it stays in the report when a unit empties');
const reopened=JSON.parse(JSON.stringify(priceJump.tower)) as typeof priceJump.tower;
const projectedReport=reopened.economy.liveDay!.report;
closeLiveDistrict([reopened],now+DAY);
check(reopened.economy.report===projectedReport&&reopened.economy.report!.rooms[oneKey].revenue===4
 &&!closeLiveDistrict([reopened],now+DAY),'renewal arrears and the departure reason survive replay of the live day');

const complaints=renewalFixture(500);
delete complaints.person.finance;
complaints.person.life!.complaints=1;
complaints.tower.management.settings[roomKey(generator)]={level:1,off:true};
settleDistrict([complaints.tower],now+DAY);
check(complaints.tower.economy.report!.rooms[oneKey].housing?.departuresByReason?.conditions===1,
 'repeated service complaints have a separate departure reason');

for(const timing of ['daily','before live plan','after live plan'] as const){
 const tower=structuredClone(billingFixture);
 const e=tower.economy,m=tower.management;
 const resources=m.resources!;
 const opening=tower.game.local;
 if(timing==='after live plan')prepareLiveDistrict([tower],now,now+DAY);
 resources.waste=60;
 check(startAutomaticHaul(tower.game,m,simulate(tower.game.building,m,e.activity,now),now,75),
  'dispatch a paid haul '+timing);
 check(tower.game.local===opening-AUTO_HAUL_COST,'cash is charged on dispatch');
 if(timing==='before live plan')prepareLiveDistrict([tower],now,now+DAY);
 const restored=JSON.parse(JSON.stringify(tower)) as typeof tower;
 if(timing!=='daily')closeLiveDistrict([restored],now+DAY);
 else settleDistrict([restored],now+DAY);
 const report=restored.economy.report!;
 const ledger=restored.economy.history.at(-1)!;
 check(report.haulExpense===AUTO_HAUL_COST&&ledger.finance?.haulExpense===AUTO_HAUL_COST,
  'the daily report and finance history include the haul');
 const finance=ledger.finance;
 check(finance.directOther===0&&report.net===report.income-report.expenses-report.tax
  &&restored.game.local-opening===report.net,'the itemized expense changes reported profit and is not debited twice');
 settleDistrict([restored],now+2*DAY);
 check(!restored.economy.report!.haulExpense&&!restored.management.resources?.pendingHaulExpense,
  'the next day does not repost the previous haul');
}

const retention=renewed.tower.economy.history.at(-1)?.reputation?.retention;
check(retention?.due===1&&retention.renewed===1,'the closed ledger records a due lease and its renewal');
const departure=complaints.tower.economy.history.at(-1)?.reputation?.retention;
check(departure?.due===1&&departure.renewed===0&&departure.recurring>0,
 'the closed ledger counts a departing resident and repeated complaints');
check(reopened.economy.history.at(-1)?.reputation?.retention?.renewed===0,
 'planning and live close record a rejected renewal only in the settled ledger');

const turnover=reopened.economy.history.at(-1)?.housingTurnover;
check(turnover?.departures===1&&turnover.due===1&&turnover.renewed===0,
 'a declined renewal counts as a move-out, with one lease due and no completed renewal');
