import {planSupply,stockTotal,normalizeInventory,warehouseCapacity,loadingBonus,GOODS} from '../src/supply-chain';
import {newGame} from '../src/construction';
import {addStructure,addRoom,removeRoom,roomAt} from '../src/building';
import {newManagement,roomKey,toggle} from '../src/management';
import {newEconomy,settleDistrict,pruneEconomy,DAY,decodeEconomy} from '../src/economy';
const ok=(v:unknown,msg:string)=>{if(!v)throw Error(msg);console.log('OK supply '+msg);};
const w1='0:10:toko1_gudang',w2='0:11:toko2_gudang';
const warehouses=[{key:w1,capacity:80}],stores=[{key:'a',commodity:'food' as const,direct:100},{key:'b',commodity:'daily' as const,direct:100},{key:'c',commodity:'food' as const,direct:100}];
ok(warehouseCapacity(4)===80&&warehouseCapacity(10)===200&&loadingBonus(16)===80,'facility capacities');
let plan=planSupply(undefined,[],stores,0,1);ok(Object.values(plan.stores).every(s=>s.reserved===0&&s.direct===100),'no warehouse preserves direct deliveries');
plan=planSupply(undefined,warehouses,stores,0,1);let first=plan.finish({a:100+plan.stores.a.reserved,b:100+plan.stores.b.reserved,c:100+plan.stores.c.reserved});ok(first.report.received===40&&first.report.issued===40&&first.report.stock===0,'limited replenishment and actual consumption');
ok(first.report.uncovered===35&&first.report.reserved===40,'unavailable stock cannot be sold');
plan=planSupply(undefined,warehouses,stores,16,1);first=plan.finish({a:100,b:100,c:100});ok(first.report.received===80&&first.report.loadingUsed===40&&first.report.stock===80,'dock increases replenishment; unsold stock remains');
const second=planSupply(first.inventory,warehouses,stores,0,2).finish({a:125,b:125,c:125});ok(second.report.received===0&&second.report.issued<=75&&second.report.stock===80-second.report.issued,'stock carries forward without duplicate receipt');
ok(second.report.issued===Object.values(second.report.stores).reduce((n,s)=>n+s.used,0),'stock issue equals reserve sales');
const disabled=planSupply(second.inventory,[],stores,16,3).finish({a:100,b:100,c:100});ok(disabled.report.stock===0&&disabled.report.returned===second.report.stock&&disabled.report.issued===0,'inactive warehouse returns unused consignment');
const bad=normalizeInventory({[w1]:{food:-3,daily:2.5,health:8,shopping:Infinity,wrong:9},bad:{food:10}});ok(stockTotal(bad[w1])===8&&!bad.bad,'invalid stored quantities cleaned');
let old=undefined as undefined|typeof first.inventory;
for(let day=0;day<100;day++){
 const wh=day%9===0?[{key:w2,capacity:200}]:[{key:w1,capacity:80},{key:w2,capacity:200}],list=stores.map((s,i)=>({...s,direct:10+(day*(i+3))%160})),p=planSupply(old,wh,list,day%3===0?16:0,day),sold=Object.fromEntries(list.map((s,i)=>[s.key,Math.min(p.stores[s.key].direct+p.stores[s.key].reserved,(day*7+i*30)%180)])),next=p.finish(sold),before=Object.values(old??{}).reduce((n,s)=>n+stockTotal(s),0),r=next.report;
 if(before+r.received!==r.issued+r.returned+r.stock||r.stock>r.capacity||r.issued!==Object.values(r.stores).reduce((n,s)=>n+s.used,0)||Object.values(r.warehouses).some(s=>s.opening+s.received!==s.issued+s.returned+stockTotal(s.stock)))throw Error('stock conservation');
 for(const k of GOODS)if(Object.values(next.inventory).some(s=>(s[k]??0)<0))throw Error('negative inventory');old=next.inventory;
}
ok(true,'100-day stock conservation, warehouse changes and no overselling');
function fixture(){const game=newGame(),management=newManagement(),economy=newEconomy(DAY*100);game.building.land=20;for(let x=0;x<20;x++)addStructure(game.building,x,0);for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7],['home1',8],['grocery',9],['toko1_gudang',10],['util_loading_dock',11]] as const)if(!addRoom(game.building,id,x,0).ok)throw Error(id);return {game,management,economy};}
const a=fixture(),b=fixture();settleDistrict([a],DAY*101,undefined,false,true);settleDistrict([b],DAY*101,undefined,false,false);
const store=roomKey(roomAt(a.game.building,9,0)!),warehouse=roomAt(a.game.building,10,0)!,wk=roomKey(warehouse);const report=a.economy.report!;ok(!!report.supply?.warehouses[wk]&&report.supply.received>0,'active warehouse integrated into economic simulation');ok(report.rooms[store].capacity<=b.economy.report!.rooms[store].capacity&&report.supply!.stores[store].direct===Math.ceil(b.economy.report!.rooms[store].capacity*.8)&&report.rooms[store].capacity===report.supply!.stores[store].direct+report.supply!.stores[store].reserved,'actual selling capacity tied to reserved stock');ok(report.rooms[store].sold<=report.rooms[store].capacity&&report.income===Object.values(report.rooms).reduce((n,r)=>n+r.revenue,0),'no extra revenue outside actual sales');ok(report.expenses===Object.values(report.rooms).reduce((n,r)=>n+r.expense,0)+report.utility+report.relaxation,'no duplicate goods charges');ok(!b.economy.report!.supply,'rollback flag bypasses chain');ok(JSON.stringify(decodeEconomy({...a.economy,lastAt:DAY*100} as unknown).inventory)===JSON.stringify(a.economy.inventory),'stock survives save decode');
toggle(a.management,warehouse);settleDistrict([a],DAY*102,undefined,false,true);ok(!a.economy.report!.supply!.warehouses[wk]&&a.economy.report!.supply!.stores[store].reserved===0,'inactive warehouse no supply');
toggle(a.management,warehouse);settleDistrict([a],DAY*103,undefined,false,true);ok(removeRoom(a.game.building,warehouse.x,warehouse.f,warehouse.type).ok,'demolition uses existing exact room rule');pruneEconomy(a.economy,a.game.building);ok(!a.economy.inventory?.[wk],'demolished warehouse stock pruned');
