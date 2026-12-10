import {addRoom,addStructure} from '../src/building';
import {BUILDING_EFFECTS,campaignOn,effectStock,type BuildingEffectId} from '../src/building-effect-shop';
import {buildingEffectCommand,effectTargets} from '../src/building-effect-orders';
import {advanceLiveSales,closeLiveDistrict,DAY,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {decodeManagement,roomKey,simulate} from '../src/management';
import {enableResources,quoteStockCart,shipmentQuantity} from '../src/resources';
import {command,createWorld} from '../src/world';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const now=Date.UTC(2026,11,8);
const world=createWorld(now);
const id='effects-player';
const act=(op:Record<string,unknown>)=>command(world,id,op,now);
check(act({action:'join',district:0,slot:0,name:'Tower Efek',color:'#b57c78',emblem:'☀'}).ok,'join effect shop fixture');
const p=world.members[0],b=p.game.building;
b.land=24;p.game.local=80_000;
for(let f=0;f<=1;f++)for(let x=0;x<b.land;x++)addStructure(b,x,f);
for(const [room,x,f] of [
 ['entry',0,0],['power',2,0],['water',4,0],['clean',6,0],['security',7,0],['util_kantor_operasional',8,0],
 ['toko1_gudang',9,0],['util_loading_dock',10,0],['drink',14,0],['grocery',15,0],
 ['util_bengkel_teknisi',20,0],['toko2_kedai_kopi',17,0],['stairs_kanan',0,0],['drink',2,1],['grocery',3,1],
 ['util_terminal_besar',-4,0],
] as const)check(addRoom(b,room,x,f,true).ok,'fixture '+room);
const campaignWorld=structuredClone(p);
const buy=(item:BuildingEffectId)=>act({action:'buyBuildingEffect',id:item,expectedCost:BUILDING_EFFECTS[item].price});
const local=p.game.local;
check(!act({action:'buyBuildingEffect',id:'discount',expectedCost:1}).ok&&p.game.local===local,'stale price cannot debit');
for(const item of Object.keys(BUILDING_EFFECTS) as BuildingEffectId[])check(buy(item).ok,'buy with Local '+item);
check(p.economy.global===0&&p.game.local===local-Object.values(BUILDING_EFFECTS).reduce((sum,item)=>sum+item.price,0),'purchases debit Local only');
const discountTarget=effectTargets(p.game,p.management,simulate(b,p.management),'discount',now).find(target=>target.id==='0:14:drink');
check(discountTarget,'valid discount target appears');
check(!act({action:'activateBuildingEffect',id:'discount',target:'0:0:entry'}).ok&&effectStock(p.management.effects,'discount')===1,'invalid target cannot consume voucher');
check(act({action:'activateBuildingEffect',id:'discount',target:discountTarget!.id}).ok,'schedule selected shop');
check(!campaignOn(p.management.effects,'discount',0)&&campaignOn(p.management.effects,'discount',1)&&campaignOn(p.management.effects,'discount',3)&&!campaignOn(p.management.effects,'discount',4),'effect covers exactly three virtual days starting next day');
check(buy('discount').ok&&!act({action:'activateBuildingEffect',id:'discount',target:discountTarget!.id}).ok&&effectStock(p.management.effects,'discount')===1,'matching campaigns cannot overlap and spare copy stays');
check(decodeManagement(JSON.parse(JSON.stringify(p.management))).effects?.campaigns.discount?.target===discountTarget!.id,'local save round-trip preserves purchases and targeting');

enableResources(p.management,b);
const cart=[{sku:'beras',quantity:12},{sku:'susu',quantity:11}];
const snapshot=()=>simulate(b,p.management);
const before=quoteStockCart(b,p.management,snapshot(),cart,p.game.local)!;
const extra=quoteStockCart(b,p.management,snapshot(),cart,p.game.local,true)!;
check(before.trucks===2&&extra.trucks===1&&extra.cost===before.cost,'5 extra units save one truck without adding Local cost');
check(!act({action:'orderStockCart',items:cart,expectedCost:0,useExtra:true}).ok&&effectStock(p.management.effects,'truck')===1,'failed checkout keeps the item');
check(act({action:'orderStockCart',items:cart,expectedCost:extra.cost,useExtra:true}).ok
 &&p.management.resources?.orders.length===1&&p.management.resources.orders[0].extraUnits===5
 &&shipmentQuantity(p.management.resources.orders[0])===23&&effectStock(p.management.effects,'truck')===0,'successful checkout consumes the item and loads 23 units');
check(!act({action:'orderStockCart',items:cart,expectedCost:extra.cost,useExtra:true}).ok&&p.management.resources?.orders.length===1,'empty inventory cannot enlarge another shipment');

const repairKey='0:2:power';
const repair={technicians:1,ends:now+40_000};
p.management.resources!.repairs={[repairKey]:repair};
check(act({action:'activateBuildingEffect',id:'repair',target:repairKey}).ok&&repair.ends===now+30_000,'accelerator cuts 25 percent of remaining repair time');
check(buy('repair').ok&&!act({action:'activateBuildingEffect',id:'repair',target:repairKey}).ok
 &&repair.ends===now+30_000&&effectStock(p.management.effects,'repair')===1,'a single repair cannot be accelerated twice');

const trial=(item?:'discount'|'double'|'service'|'floor',target?:string)=>{
 const sample=structuredClone(campaignWorld);
 sample.economy.day=1;
 if(item)sample.management.effects={items:{},campaigns:{[item]:{fromDay:1,target}}};
 settleDistrict([sample],now+DAY,undefined,false,false);
 return sample;
};
const sumSales=(member:typeof p,floor?:number)=>Object.entries(member.economy.report!.rooms)
 .filter(([key])=>floor===undefined||key.startsWith(floor+':')).reduce((n,[,room])=>n+(room.externalSales??0),0);
const normal=trial(),discounted=trial('discount','0:14:drink'),double=trial('double'),floor=trial('floor','1');
const reduced=discounted.economy.report!.rooms['0:14:drink'];
check(sumSales(normal)>0&&sumSales(discounted)===sumSales(normal)+Math.round(sumSales(normal)*.2)
 &&!!reduced.externalUnit&&reduced.externalUnit<12,'voucher adds transit arrivals and discounts the chosen shop');
check(sumSales(double)>sumSales(normal)&&sumSales(double)<=2*sumSales(normal),'multiplier gives each outside buyer one possible extra visit');
check(sumSales(floor,1)>sumSales(normal,1)&&sumSales(floor)===sumSales(normal),'floor coupon redirects existing shoppers');
const service=trial('service','food');
check(service.economy.report!.rooms['0:14:drink'].capacity>normal.economy.report!.rooms['0:14:drink'].capacity
 &&service.economy.report!.rooms['0:15:grocery'].capacity===normal.economy.report!.rooms['0:15:grocery'].capacity,'faster service raises capacity only in the chosen group');

const live=structuredClone(campaignWorld);
live.economy.day=1;
live.management.effects={items:{},campaigns:{discount:{fromDay:1,target:'0:14:drink'},service:{fromDay:1,target:'food'}}};
prepareLiveDistrict([live],now,now+DAY,undefined,false,true);
const planned=live.economy.liveDay!.sales['0:14:drink'];
check(planned.queue?.seconds===4,'live service queue duration changes');
const eligible=live.economy.liveDay!.sales['0:14:drink'];
delete eligible.queue;
const liveBefore=live.game.local;
advanceLiveSales(live,now+DAY);
const expected=eligible.sold*eligible.unit-(eligible.externalSold??0)*(eligible.unit-(eligible.externalUnit??eligible.unit));
check(eligible.externalSold&&expected<eligible.sold*eligible.unit&&live.game.local>liveBefore,'live completed external purchases receive the discount');
closeLiveDistrict([live],now+DAY);
check(live.economy.report!.rooms['0:14:drink'].revenue===expected,'daily closing preserves the discounted live revenue');

const offline=structuredClone(campaignWorld);
const offlineCash=offline.game.local;
check(buildingEffectCommand(offline.game,offline.management,offline.economy,simulate(offline.game.building,offline.management),
 {action:'buyBuildingEffect',id:'double',expectedCost:120},now).ok&&offline.game.local===offlineCash-120,'offline trial uses the same effect command');
