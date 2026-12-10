import {addRoom,addStructure} from '../src/building';
import {emptyBlueprints} from '../src/blueprints';
import {inventoryItemIcon} from '../src/inventory-item-icons';
import {simulate} from '../src/management';
import {restaurantDish,restaurantMenu} from '../src/restaurant-menu';
import {
 advanceResources,availableGoods,DELIVERY_MS,enableResources,merchandise,quoteStockCart,resourceCommand,resourceKey,
 resourceLayout,sellFromStock,shipmentCargo,stockedProducts,
} from '../src/resources';
import {command,createWorld,researchQuote,unlocked} from '../src/world';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const sizes={indonesia:65,jepang:15,prancis:57,tiongkok:54};
const all=new Set<string>();
for(const [country,size] of Object.entries(sizes)){
 const menu=restaurantMenu(country)!;
 check(menu.length===size&&menu.every(dish=>dish.country===country&&dish.price===5
  &&inventoryItemIcon(dish.id)===`inventory-items/${country}/${dish.id}.webp`),'all dishes match the country and original artwork '+country);
 const small=merchandise(`restoran_spesialis_${country}_kecil`);
 const large=merchandise(`restoran_spesialis_${country}_besar`);
 check(small?.products===menu&&large?.products===menu,'both sizes accept the full menu '+country);
 for(const {id} of menu)all.add(id);
}
check(all.size===191,'191 distinct orderable dishes');
check(!merchandise('restoran_spesialis_thailand_kecil')?.dishMenu
 &&merchandise('restoran_spesialis_thailand_kecil')?.products.some(item=>item.id==='beras'),'Thai restaurants keep their existing ingredients');

const at=Date.UTC(2026,11,8);
const world=createWorld(at);
const id='restaurant-player';
const act=(op:Record<string,unknown>)=>command(world,id,op,at);
check(act({action:'join',district:0,slot:0,name:'Restoran Uji',color:'#b57c78',emblem:'☀'}).ok,'restaurant fixture joins');
const p=world.members[0],b=p.game.building;
const small='restoran_spesialis_tiongkok_kecil',large='restoran_spesialis_tiongkok_besar';
check(!unlocked(p,small,at)&&!unlocked(p,large,at)&&!researchQuote(p,'room:'+large),'both Chinese restaurants begin locked');
const inventory=p.blueprints=emptyBlueprints();
inventory.ordinary.culinary=15;
const smallQuote=researchQuote(p,'room:'+small)!;
const request={action:'research',id:'room:'+small,expectedBlueprint:smallQuote.blueprint,expectedCost:smallQuote.cost};
check(!act(request).ok,'ordinary blueprints alone cannot start the Chinese restaurant');
inventory.legendary=1;
check(act(request).ok&&inventory.ordinary.culinary===10&&p.blueprints!.legendary===0,'small restaurant costs five Culinary plus one Legendary blueprint');
check(!researchQuote({research:{technology:2}},'room:'+large),'large restaurant requires the small Chinese restaurant');
const largeQuote=researchQuote({research:{technology:2,['room:'+small]:1}},'room:'+large);
check(largeQuote?.blueprint?.ordinary===10&&largeQuote.blueprint.legendary===1,'large restaurant costs ten Culinary plus one Legendary blueprint');

b.land=24;p.game.local=100_000;
for(let x=0;x<b.land;x++)addStructure(b,x,0);
for(const [room,x] of [
 ['entry',0],['power',2],['water',4],['clean',6],['util_kantor_operasional',7],['toko1_gudang',8],['toko1_gudang',9],
 ['util_loading_dock',10],['restoran_spesialis_jepang_kecil',14],[small,16],['grocery',18],
] as const)check(addRoom(b,room,x,0).ok,'placed '+room);
enableResources(p.management,b);
const state=p.management.resources!;
const japan=b.rooms.find(room=>room.type==='restoran_spesialis_jepang_kecil')!;
const china=b.rooms.find(room=>room.type===small)!;
const s=simulate(b,p.management);
const {storage}=resourceLayout(b,p.management,s);
check(storage.length===2&&storage.every(w=>w.capacity>0),'both warehouses active');
check(!quoteStockCart(b,p.management,s,[{sku:'rendang',quantity:1}],p.game.local),'only countries with a compatible built restaurant can be ordered');
check(stockedProducts(b,'pack').some(item=>item.id==='protein')&&stockedProducts(b,'pack').every(item=>!restaurantDish(item.id)),
 'existing pack stock pool stays available when specialty restaurants exist');
state.starter[resourceKey(japan)]=state.starter[resourceKey(china)]=0;
state.shelf[resourceKey(japan)]=1;
const items=[{sku:'ramen',quantity:6},{sku:'gyoza',quantity:4},{sku:'char_siu_bao',quantity:12},{sku:'beras',quantity:3}];
const quote=quoteStockCart(b,p.management,s,items,p.game.local)!;
check(quote.units===25&&quote.trucks===2&&quote.cost===122&&!quote.problem,'mixed dishes and regular stock share exact truck capacity and prices');
check(resourceCommand(p.game,p.management,s,{action:'orderStockCart',items,expectedCost:quote.cost},at).ok,'order each dish separately in one checkout');
check(state.orders.flatMap(shipmentCargo).map(line=>line.sku).join(',')==='ramen,gyoza,char_siu_bao,char_siu_bao,beras',
 'truck splitting preserves the individual dishes');
check(advanceResources(p.game,p.management,s,at+DELIVERY_MS)&&!state.orders.length,'both trucks deliver the named stock');
const count=(sku:string)=>storage.reduce((sum,w)=>sum+(state.inventory[w.key]?.[sku]??0),0);
check(count('ramen')===6&&count('gyoza')===4&&count('char_siu_bao')===12,'delivery does not turn portions into anonymous shelf stock');
check(availableGoods(state,storage,japan.type)===13&&availableGoods(state,storage,china.type)===15,
 'country menus respect compatibility and keep old ingredients usable');
check(sellFromStock(p.management,storage,japan,14).sold===14&&count('ramen')===0&&count('gyoza')===0
 &&count('beras')===0&&count('char_siu_bao')===12,'Japan serves its earlier shelf stock, general ingredients and both Japanese dishes');
check(sellFromStock(p.management,storage,china,13).sold===12&&count('char_siu_bao')===0,'China serves only its own remaining portions');
