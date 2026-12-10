import {addRoom,addStructure} from '../src/building';
import {simulate,toggle} from '../src/management';
import {drawPack,EPIC_RESEARCH_UNITS,EXCLUSIVE_UNIT_ID,PACK_OFFERS,type PackReward} from '../src/pack-catalog';
import {enableResources,quoteStockCart,resourceKey,shipmentCargo,shipmentQuantity} from '../src/resources';
import {command,createWorld,isUnitResearch,projection,unlocked} from '../src/world';

function check(result:unknown,label:string){if(!result)throw Error(label);console.log('OK '+label);}
const now=Date.UTC(2026,11,8);
const w=createWorld(now),id='pack-tester';
const act=(op:Record<string,unknown>)=>command(w,id,op,now);
check(act({action:'join',district:0,slot:0,name:'Pack test tower',color:'#b57c78',emblem:'☀'}).ok,'join pack and cart fixture');
const p=w.members[0],b=p.game.building;
b.land=20;
for(let x=0;x<b.land;x++)addStructure(b,x,0);
for(const [room,x] of [
 ['entry',0],['power',2],['water',4],['clean',6],['security',7],['util_kantor_operasional',8],
 ['toko1_gudang',9],['util_loading_dock',10],['drink',14],['grocery',15],
] as const)check(addRoom(b,room,x,0).ok,'fixture '+room);
enableResources(p.management,b);
const state=p.management.resources!,warehouse=b.rooms.find(room=>room.type==='toko1_gudang')!;
const stockKey=resourceKey(warehouse);
const cart=[{sku:'beras',quantity:12},{sku:'susu',quantity:10},{sku:'biji_kopi',quantity:8}];
const quote=quoteStockCart(b,p.management,simulate(b,p.management),cart,p.game.local)!;
check(quote.trucks===2&&quote.units===30&&!quote.problem,'three items fit in two trucks');
const localBefore=p.game.local;
check(!act({action:'orderStockCart',items:cart,expectedCost:0}).ok&&p.game.local===localBefore&&!state.orders.length,'stale cart quote commits nothing');
check(!act({action:'orderStockCart',items:[cart[0],cart[0]],expectedCost:96}).ok,'duplicate stock lines rejected');
check(!act({action:'orderStockCart',items:[null],expectedCost:0}).ok,'invalid cart line rejected');
check(act({action:'orderStockCart',items:cart,expectedCost:quote.cost}).ok,'place entire stock cart');
check(p.game.local===localBefore-quote.cost&&state.orders.length===2,'single debit creates two trucks');
check(shipmentQuantity(state.orders[0])===20&&shipmentQuantity(state.orders[1])===10&&state.orders.every(truck=>shipmentCargo(truck).length===2),'trucks may share different commodities and split a line');
check(!act({action:'orderStockCart',items:[{sku:'beras',quantity:41}],expectedCost:164}).ok&&state.orders.length===2,'extra carts cannot reuse reserved truck slots');
check(!act({action:'orderStockCart',items:[{sku:'apel',quantity:1}],expectedCost:4}).ok,'cart only accepts stock used by built stores');

for(const offer of Object.values(PACK_OFFERS))
 for(const slot of offer.slots)check(slot.weights.reduce((a:number,b:number)=>a+b,0)===100,'valid slot weights '+offer.name+' '+slot.label);
check(drawPack('small',[],[],()=>0)[0].kind==='local','no-store fallback makes the common card usable');
check(drawPack('large',['susu'],[],limit=>limit-1).at(-1)?.kind==='legendary','large pack can grant a legendary blueprint');
const sequence=[0,0,0,0,0,0,0,99,0];
const rolled=drawPack('large',['susu'],[],()=>sequence.shift()??0);
check(rolled.at(-1)?.kind==='unit','legendary main card can yield an exclusive unit');

p.economy.global=100;
const buy={action:'buyRewardPack',size:'large',expectedGlobal:35,purchaseId:'fixture-order-00001'};
check(!act({...buy,expectedGlobal:1}).ok&&p.economy.global===100,'stale pack price rejected without debit');
check(act(buy).ok&&act(buy).ok&&p.economy.global===65&&p.packMarket?.packs.length===1,'same purchase identifier cannot debit twice');
const sealed=projection(w,id,now);
check(sealed.packs.length===1&&!sealed.packs[0].rewards&&!sealed.me?.packMarket&&!JSON.stringify(sealed).includes('fixture-order'), 'sealed rewards and purchase tokens stay on the server');
check(!unlocked(p,EXCLUSIVE_UNIT_ID,now)&&!isUnitResearch(EXCLUSIVE_UNIT_ID),'exclusive cafe starts locked outside research');
const rewards:PackReward[]=[
 {kind:'stock',sku:'susu',quantity:24,rarity:2},
 {kind:'blueprint',field:'culinary',quantity:3,rarity:2},
 {kind:'unit',id:EXCLUSIVE_UNIT_ID,exclusive:true,field:'culinary',rarity:4},
];
p.packMarket!.packs[0].rewards=rewards;
check(!act({action:'claimPackStock',id:1,index:0}).ok,'stock cannot be claimed before opening');
check(act({action:'revealRewardPack',id:1}).ok&&act({action:'revealRewardPack',id:1}).ok,'opening is idempotent');
check(p.blueprints?.ordinary.culinary===3&&unlocked(p,EXCLUSIVE_UNIT_ID,now),'reveal grants the blueprint and exclusive construction access once');
check(projection(w,id,now).packs[0].rewards?.length===3,'revealed rewards reconnect through the normal projection');
toggle(p.management,warehouse);
check(!act({action:'claimPackStock',id:1,index:0}).ok&&!(state.inventory[stockKey]?.susu),'inactive warehouse leaves reward claim pending');
toggle(p.management,warehouse);
state.inventory[stockKey]={beras:27};
check(!act({action:'claimPackStock',id:1,index:0}).ok,'stock rewards respect warehouse capacity reserved by trucks');
state.inventory[stockKey]={};
check(act({action:'claimPackStock',id:1,index:0}).ok&&act({action:'claimPackStock',id:1,index:0}).ok&&state.inventory[stockKey].susu===24,'stock reward enters the active warehouse exactly once');

const research=EPIC_RESEARCH_UNITS[0];
check(act({...buy,purchaseId:'fixture-order-00002'}).ok,'second sealed pack');
p.packMarket!.packs[1].rewards=[
 {kind:'unit',id:EXCLUSIVE_UNIT_ID,exclusive:true,field:'culinary',rarity:4},
 {kind:'unit',id:research.id,exclusive:false,field:research.field,rarity:3},
 {kind:'legendary',rarity:4},
];
check(act({action:'revealRewardPack',id:2}).ok&&p.blueprints?.ordinary.culinary===8,'owned unit converts to five field blueprints');
check(p.research['room:'+research.id]===1&&p.blueprints?.legendary===1,'research unlock and legendary blueprint reach existing systems');
