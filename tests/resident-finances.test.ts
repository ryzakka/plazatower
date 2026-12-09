import {addRoom,addStructure} from '../src/building';
import {newGame} from '../src/construction';
import {advanceLiveSales,closeLiveDistrict,DAY,newEconomy,prepareLiveDistrict} from '../src/economy';
import {newManagement,roomKey,simulate} from '../src/management';
import {initializePeople,peopleView,readPeople,residentName,type Resident} from '../src/people';
import {openResidentPeriod,payResidentPurchase,releaseResidentPurchase,reserveResidentPurchase,residentAccounts,withdrawResidentPurchase} from '../src/resident-finances';

function check(value:unknown,label:string):asserts value{
 if(!value)throw Error(label);
 console.log('OK resident finances '+label);
}
const person:Resident={id:'test-resident',home:'home',finance:{bank:40,cash:10,bankHeld:0,cashHeld:0,period:12,salary:0,rentPaid:0}};
const account=person.finance!;
const accounts=new Map([[person.id,account]]);
const first=reserveResidentPurchase(person,0,20)!;
const second=reserveResidentPurchase(person,0,25)!;
check(first.cash===10&&first.bank===10&&second.cash===0&&second.bank===25,'two stores reserve nonoverlapping funds');
check(!reserveResidentPurchase(person,0,6),'third store cannot reserve already promised money');
check(withdrawResidentPurchase(accounts,first)&&account.bank===30&&account.cash===20,'ATM transfers bank to cash');
releaseResidentPurchase(accounts,first);
releaseResidentPurchase(accounts,first);
check(account.cashHeld===0&&account.bankHeld===25&&Number(account.cash)===20,'cancelling twice releases once and keeps withdrawn cash');
check(!payResidentPurchase(accounts,second,25),'checkout requires reserved cash');
check(withdrawResidentPurchase(accounts,second)&&payResidentPurchase(accounts,second,25)&&!payResidentPurchase(accounts,second,25),'one sale spends the amount once');
const open={id:'work',home:'home'};
const wage=openResidentPeriod(open,21,96,18,68);
const opening=structuredClone(wage);
check(openResidentPeriod(open,21,96,18,68)===wage&&JSON.stringify(wage)===JSON.stringify(opening),'payday and rent are idempotent');
const broke:Resident={id:'broke',home:'home',finance:{bank:4,cash:3,bankHeld:0,cashHeld:0,period:1,salary:0,rentPaid:0}};
check(openResidentPeriod(broke,2,0,30,68).rentPaid===7&&!broke.finance!.bank&&!broke.finance!.cash,'rent cannot mint revenue or put a wallet below zero');

const start=DAY*1080,end=start+DAY;
function tower(id:string){
 const game=newGame(),management=newManagement(),economy=newEconomy(start);
 game.local=50000;
 game.building.land=19;
 for(let x=0;x<19;x++)addStructure(game.building,x,0);
 for(const [type,x] of [['entry',0],['power',2],['water',4]] as const){
  const result=addRoom(game.building,type,x,0);
  if(!result.ok)throw Error(result.reason);
 }
 return {game,management,economy,id,identity:{name:id}};
}
const home=tower('Hunian Arunika'),shop=tower('Pusat Belanja');
const homeRoom={type:'home3',x:7,f:0},atm={type:'toko1_atm',x:7,f:0},store={type:'grocery',x:12,f:0};
check(addRoom(home.game.building,homeRoom.type,homeRoom.x,homeRoom.f).ok,'home room');
check(addRoom(shop.game.building,atm.type,atm.x,atm.f).ok,'ATM room');
check(addRoom(shop.game.building,'relax1_toilet',9,0).ok,'public toilet');
check(addRoom(shop.game.building,store.type,store.x,store.f).ok,'shop room');
home.economy.residents[roomKey(homeRoom)]=[7,0,0];
initializePeople(home);
for(const person of home.economy.people!.residents)
 person.finance={bank:300,cash:0,bankHeld:0,cashHeld:0,period:start,salary:0,rentPaid:0};
shop.economy.prices[roomKey(store)]=26;
const towerSimulation=simulate(shop.game.building,shop.management);
check(towerSimulation.rooms.get(roomKey(atm))?.active&&towerSimulation.rooms.get(roomKey(store))?.active,'ATM and store are available on the public floor');
prepareLiveDistrict([home,shop],start,end,undefined,false,true);
const source=home.economy.people!;
check(source.residents.some(r=>r.finance?.salary===96),'remote shop employment pays the resident in their home building');
check(source.residents.every(r=>r.finance&&r.finance.rentPaid>0),'rent credited uses actual recorded resident payments');
const periodSnapshot=JSON.stringify([home,shop]);
prepareLiveDistrict([home,shop],start,end,undefined,false,true);
check(JSON.stringify([home,shop])===periodSnapshot,'reopening the existing live plan does not reserve or pay twice');
const sale=shop.economy.liveDay!.sales[roomKey(store)];
const purchases=sale.purchases?.flat()??[];
check(purchases.length>0&&purchases.some(p=>p.bank>0),'shop orders are linked to real residents and require wallet funds');
const purchase=purchases.find(p=>p.bank>0)!;
const accountIndex=residentAccounts([home,shop]);
const buyer=accountIndex.get(purchase.resident)!;
const anonymous=peopleView([home,shop],shop.id);
check(anonymous.shops.some(s=>s.staff.some(p=>p.building===home.id))&&anonymous.shops.every(s=>s.staff.every(p=>!('finance' in p))),'neighbor sees worker identity without private balances');
check(peopleView([home,shop],home.id).residents.some(p=>p.id===purchase.resident&&residentName(p.id)&&p.finance?.bank===buyer.bank),'owner profile exposes the correct wallet');

let transferred=false;
for(let second=0;second<DAY/1000;second++){
 const total=buyer.bank+buyer.cash,next=purchase.bank;
 const sales=sale.sold;
 advanceLiveSales(shop,start+second*1000,true,accountIndex);
 if(next>0&&purchase.bank===0){
  transferred=true;
  check(buyer.bank+buyer.cash<=total&&purchase.cash===26,'recorded ATM stop transfers only reserved funds');
 }
 if(purchase.state==='paid'){
  check(sale.sold>sales&&buyer.bank+buyer.cash===total-26,'named cross-building checkout settles one real sale');
  break;
 }
}
check(transferred&&purchase.state==='paid','visitor uses ATM before completing the shop purchase');
const saved=JSON.stringify([home,shop]);
const asSaved=JSON.parse(saved) as [typeof home,typeof shop];
readPeople(asSaved[0].economy.people);
const map=residentAccounts(asSaved);
advanceLiveSales(asSaved[1],end,true,map);
closeLiveDistrict(asSaved,end);
check([...map.values()].every(f=>f.bankHeld===0&&f.cashHeld===0),'closing a recovered save releases all unfinished reservations');
