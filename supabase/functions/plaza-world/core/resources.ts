import type {MallRestock} from './mall-policy.ts';
import {effectStock,EXTRA_TRUCK_UNITS} from './building-effect-shop.ts';
import {managerAutomation,managerMultiplier} from './manager-catalog.ts';
import {accessCells,key as cellKey,landings,MAX_FLOOR,MIN_FLOOR,type Building,type Result,type Room} from './building.ts';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,roomType} from './catalog.ts';
import {facility,facilityUnits} from './facilities.ts';
import {roomProfile} from './room-profile.ts';
import {restaurantDish,restaurantMenu} from './restaurant-menu.ts';
import {nationalRestaurant} from './specialty-stores.ts';
import {dailyStock,stockCommodity,warehouseCapacity,type Commodity,type Inventory} from './supply-chain.ts';
import type {Game} from './construction.ts';
import type {Management,RoomStatus} from './management.ts';
import {AUTO_HAUL_COST,type HousingPolicy} from './housing-policy.ts';
import {BASIC_WASTE_LOAD} from './floor-services.ts';

export const ELECTRICAL='toko1_ruang_kelistrikan';
export const DEPOT='util_depo_sampah';
export const BURNER='util_incinerator';
export const RECYCLER='util_pusat_daur_ulang';
export const WASTE_FACILITIES=[DEPOT,BURNER,RECYCLER];
export const DELIVERY_MS=60_000;
export const RECYCLED_PRICE=6;
export const REPAIR_WARNING=80;
export const WORKSHOP_REPAIR_FACTOR=.75;
export const TRUCK_CAPACITY=20;
export const TRUCKS_PER_DOCK=4;
export const COUNTER_STOCK_LIMIT=6;
export const resourceKey=(r:Room)=>`${r.f}:${r.x}:${r.type}`;
export const isPlant=(r:Room)=>r.type==='power'||r.type==='water';
export function isMotorizedTransport(type:string){
 const kind=roomType(type)?.kind;
 return kind==='lift'||kind==='escalator';
}
export const canRepair=(r:Room)=>isPlant(r)||isMotorizedTransport(r.type);
const level=(m:Management,r:Room)=>m.settings[resourceKey(r)]?.level??1;
const total=(items:Record<string,number>)=>Object.values(items).reduce((n,v)=>n+v,0);

type PlantCrew={operator:boolean};
export type RepairJob={technicians:number;ends:number;started?:number;posts?:string[];quickened?:true};
type Patrol={from:number;to:number};
type Cargo={sku:string;quantity:number;cost:number};
type Truck={id:number;arrives:number;extraUnits?:number;counter?:string}&(Cargo|{cargo:Cargo[]});
export const shipmentCargo=(truck:Truck):readonly Cargo[]=>'cargo' in truck?truck.cargo:[truck];
export const shipmentQuantity=(truck:Truck)=>shipmentCargo(truck).reduce((n,line)=>n+line.quantity,0);
export const warehouseShipments=(state:Resources)=>state.orders.filter(order=>!order.counter);
const cargoCost=(cargo:readonly Cargo[])=>cargo.reduce((n,line)=>n+line.quantity*line.cost,0);
export interface Resources {
 crew:Record<string,PlantCrew>;
 operatorPriority?:'power'|'water';
 repairPriority?:string;
 repairs?:Record<string,RepairJob>;
 completedRepairs?:{key:string;at:number}[];
 autoRepair?:Record<string,boolean>;
 patrols:Record<string,Patrol>;
 condition:Record<string,number>;
 starter:Record<string,number>;
 shelf:Record<string,number>;
 inventory:Record<string,Record<string,number>>;
 relocationStock?:Record<string,number>;
 orders:Truck[];
 lastUnload?:{dock:string;at:number;quantity:number};
 nextOrder:number;
 refills:Record<string,number>;
 floorWaste:Record<string,number>;
 lastCollected?:Record<string,number>;
 waste:number;
 recycled:number;
 haulAt?:number;
 autoHaulSpent?:number;
 pendingHaulExpense?:number;
 managerOrders?:{day:number;spent:number};
 lastHaul:number;
}
export const newResources=():Resources=>({
 crew:{},patrols:{},condition:{},starter:{},shelf:{},inventory:{},orders:[],nextOrder:1,refills:{},
 floorWaste:{},waste:0,recycled:0,lastHaul:0,
});
export const conditionOf=(state:Resources,r:Room)=>canRepair(r)?state.condition[resourceKey(r)]??100:100;
export const autoRepairOn=(state:Resources,r:Room)=>canRepair(r)&&state.autoRepair?.[resourceKey(r)]===true;
// Stored ranges are manual assignments, including ranges saved by older clients.
export const patrolOf=(state:Resources,r:Room):Patrol|undefined=>state.patrols?.[resourceKey(r)];
export function patrolFloorRange(state:Resources,r:Room,builtFloors:readonly number[]){
 const range=patrolOf(state,r);
 return range?builtFloors.filter(f=>f>=range.from&&f<=range.to):builtFloors;
}
export type Product={id:string;label:string;price:number};
type Merchandise={commodity:Commodity;products:Product[];dishMenu?:true};
const fruit:Product[]=[{id:'apel',label:'Apel',price:4},{id:'pisang',label:'Pisang',price:3}];
const games:Product[]=[{id:'pengontrol',label:'Stik pengontrol',price:14},{id:'gim',label:'Gim',price:12}];
const phones:Product[]=[{id:'ponsel',label:'Ponsel',price:26},{id:'komponen_ponsel',label:'Komponen ponsel',price:10}];
const pantry:Product[]=[{id:'beras',label:'Beras',price:4},{id:'minyak_goreng',label:'Minyak goreng',price:5}];
const ingredients:Product[]=[...pantry,{id:'sayuran',label:'Sayuran',price:3},{id:'protein',label:'Bahan protein',price:6}];
const clothing:Product[]=[{id:'pakaian',label:'Pakaian',price:11},{id:'aksesori_busana',label:'Aksesori busana',price:8}];
const supplies:Readonly<Record<string,Product[]>>={
 bakery:[{id:'tepung',label:'Tepung',price:4},{id:'mentega',label:'Mentega',price:5},{id:'gula',label:'Gula',price:3}],
 drink:[{id:'biji_kopi',label:'Biji kopi',price:7},{id:'susu',label:'Susu',price:4},{id:'teh',label:'Daun teh',price:3}],
 dining:ingredients,
 fresh:fruit,
 grocery:[...pantry,{id:'sabun',label:'Sabun',price:4}],
 pharmacy:[{id:'obat',label:'Obat bebas',price:8},{id:'perlengkapan_medis',label:'Perlengkapan medis',price:9}],
 electronics:[{id:'kabel',label:'Kabel dan adaptor',price:7},{id:'komponen_elektronik',label:'Komponen elektronik',price:12}],
 fashion:clothing,
 vending:[{id:'minuman_kemasan',label:'Minuman kemasan',price:4},{id:'camilan',label:'Camilan',price:3}],
};

export function merchandise(type:string):Merchandise|undefined {
 const t=roomType(type);
 if(t?.kind!=='business')return;
 const profile=roomProfile(t);
 const commodity=stockCommodity(t.id,profile.key,profile.group);
 if(!commodity||profile.office)return;
 const restaurant=nationalRestaurant(type);
 const menu=restaurant&&restaurantMenu(restaurant.country);
 if(menu)return {commodity,products:menu,dishMenu:true};
 const products=type.includes('buah')?fruit
  :/(?:kios|toko)_gim$/.test(type)?games
  :/(?:kios|toko)_ponsel$/.test(type)?phones
  :type.includes('aksesori_ponsel')?[{id:'aksesori_ponsel',label:'Aksesori ponsel',price:7},phones[1]]
  :supplies[profile.key]??[{id:type,label:`Persediaan ${t.name.toLowerCase()}`,price:Math.max(2,Math.round(profile.price*.12))}];
 return {commodity,products};
}
const catalogProducts=new Map(
 [...Object.values(supplies).flat(),...fruit,...games,...phones,
  {id:'aksesori_ponsel',label:'Aksesori ponsel'}].map(product=>[product.id,product.label]),
);
export function stockedProductName(sku:string){
 return restaurantDish(sku)?.label??catalogProducts.get(sku)??merchandise(sku)?.products.find(product=>product.id===sku)?.label;
}
export function stockedProducts(b:Building,source:'supplier'|'pack'='supplier'){
 const products=new Map<string,Product>();
 for(const r of b.rooms){
  const stock=merchandise(r.type);
  for(const item of source==='pack'&&stock?.dishMenu?ingredients:stock?.products??[])products.set(item.id,item);
 }
 return [...products.values()];
}
function originalStock(r:Room){
 const t=roomType(r.type)!;
 return dailyStock(Math.max(1,Math.floor(t.width*roomProfile(t).capacity*.35)));
}
export function enableResources(m:Management,b:Building,previous?:Inventory){
 if(m.resources)return;
 const state=m.resources=newResources();
 // Preserve automatic initial placements for converted buildings that already have an operations office.
 const access=accessCells(b,r=>!m.settings[resourceKey(r)]?.off);
 const reachable=(r:Room)=>!m.settings[resourceKey(r)]?.off&&access.has(cellKey(r.x,r.f));
 const capacity=crewCapacity(b,m,reachable).operator;
 for(const r of b.rooms.filter(r=>isPlant(r)&&reachable(r)).sort((a,b)=>Number(b.type==='power')-Number(a.type==='power')).slice(0,capacity)){
  state.crew[resourceKey(r)]={operator:true};
 }
 // Retain available legacy goods as compatible stock during conversion.
 for(const [key,stock] of Object.entries(previous??{})){
  if(!b.rooms.some(r=>resourceKey(r)===key&&facility(roomType(r.type)!)?.kind==='storage'))continue;
  for(const [category,count] of Object.entries(stock)){
   (state.inventory[key]??={})[`legacy_${category}`]=count;
  }
 }
}
export function pruneResources(state:Resources,b:Building){
 const keys=new Set(b.rooms.map(resourceKey));
 for(const dict of [state.crew,state.patrols??={},state.starter,state.shelf,state.inventory,state.refills]){
  for(const key of Object.keys(dict))if(!keys.has(key))delete dict[key];
 }
 const maintainable=new Set(b.rooms.filter(canRepair).map(resourceKey));
 if(state.repairPriority&&!maintainable.has(state.repairPriority))delete state.repairPriority;
 for(const dict of [state.repairs,state.condition,state.autoRepair]){
  if(dict)for(const key of Object.keys(dict))if(!maintainable.has(key))delete dict[key];
 }
}
export function starterLeft(m:Management,r:Room){
 return m.resources!.starter[resourceKey(r)]??originalStock(r);
}

export type ResourceSnapshot={rooms:Map<string,RoomStatus>;access?:ReadonlySet<string>};
export const roomActive=(s:ResourceSnapshot,r:Room)=>s.rooms.get(resourceKey(r))?.active===true;
function storageCapacity(m:Management,room:Room){
 const support=facility(roomType(room.type)!);
 return support?.kind==='storage'?warehouseCapacity(facilityUnits(support,level(m,room))):undefined;
}
export function inventoryWarehouses(b:Building,m:Management,s:ResourceSnapshot){
 const access=s.access??accessCells(b,r=>!m.settings[resourceKey(r)]?.off);
 return b.rooms.flatMap(room=>{
  const capacity=storageCapacity(m,room);
  if(capacity===undefined)return [];
  const key=resourceKey(room);
  const stock=m.resources?.inventory[key]??{};
  const used=total(stock);
  const active=roomActive(s,room);
  return [{room,key,stock,used,capacity,free:Math.max(0,capacity-used),active,accessible:active||access.has(cellKey(room.x,room.f))}];
 }).sort((a,b)=>a.room.f-b.room.f||a.room.x-b.room.x);
}
export type InventoryWarehouse=ReturnType<typeof inventoryWarehouses>[number];
export function combinedInventory(warehouses:InventoryWarehouse[]){
 const items=new Map<string,{sku:string;total:number;active:number;locations:{warehouse:InventoryWarehouse;count:number}[]}>();
 for(const warehouse of warehouses)for(const [sku,count] of Object.entries(warehouse.stock)){
  if(count<=0)continue;
  const item=items.get(sku)??{sku,total:0,active:0,locations:[]};
  item.total+=count;
  if(warehouse.active)item.active+=count;
  item.locations.push({warehouse,count});
  items.set(sku,item);
 }
 return [...items.values()];
}
export function resourceLayout(b:Building,m:Management,s:ResourceSnapshot){
 const online=b.rooms.filter(r=>roomActive(s,r));
 const storage=online.flatMap(r=>{
  const capacity=storageCapacity(m,r);
  return capacity===undefined?[]:[{key:resourceKey(r),capacity}];
 });
 const docks=online.filter(r=>r.type==='util_loading_dock');
 const wasteCapacity=online.filter(r=>r.type===DEPOT).reduce((n,r)=>n+80*level(m,r),0);
 return {storage,docks,wasteCapacity};
}
type Storage=ReturnType<typeof resourceLayout>['storage'];
export function inventoryCount(state:Resources,storage:Storage){
 return storage.reduce((n,w)=>n+total(state.inventory[w.key]??{}),0);
}
function compatibleSkus(goods:Merchandise){
 const legacy=`legacy_${goods.commodity}`;
 const products=goods.products.map(product=>product.id);
 return goods.dishMenu?[legacy,...ingredients.map(item=>item.id),...products]:[...products,legacy];
}
export function availableGoods(state:Resources,storage:Storage,type:string){
 const goods=merchandise(type);
 if(!goods)return 0;
 const skus=compatibleSkus(goods);
 return storage.reduce((sum,{key})=>sum+skus.reduce((n,sku)=>n+(state.inventory[key]?.[sku]??0),0),0);
}
export function incomingForRoom(type:string,inbound:ReadonlyMap<string,{quantity:number}>){
 const goods=merchandise(type);
 return goods?compatibleSkus(goods).reduce((sum,sku)=>sum+(inbound.get(sku)?.quantity??0),0):0;
}
export function shopStockDetail(b:Building,m:Management,s:ResourceSnapshot,r:Room){
 const goods=merchandise(r.type),state=m.resources;
 if(!goods||!state)return;
 const {storage}=resourceLayout(b,m,s),activeKeys=new Set(storage.map(w=>w.key));
 const inactive=b.rooms.filter(room=>facility(roomType(room.type)!)?.kind==='storage'&&!activeKeys.has(resourceKey(room)));
 const inbound=new Map<string,number>();
 for(const truck of state.orders)for(const {sku,quantity} of shipmentCargo(truck))inbound.set(sku,(inbound.get(sku)??0)+quantity);
 const items=compatibleSkus(goods).map(sku=>({
  sku,
  available:storage.reduce((n,w)=>n+(state.inventory[w.key]?.[sku]??0),0),
  unavailable:inactive.reduce((n,w)=>n+(state.inventory[resourceKey(w)]?.[sku]??0),0),
  incoming:inbound.get(sku)??0,
 }));
 const starter=starterLeft(m,r),shelf=state.shelf[resourceKey(r)]??0;
 const available=items.reduce((n,item)=>n+item.available,0);
 const target=originalStock(r);
 return {items,starter,shelf,available,target,dishMenu:goods.dishMenu,shortage:Math.max(0,target-starter-shelf-available),activeWarehouses:storage.length,
  incompatible:inventoryCount(state,storage)-available};
}
export function reserveLeft(m:Management,storage:Storage,r:Room){
 return (m.resources!.shelf[resourceKey(r)]??0)+availableGoods(m.resources!,storage,r.type);
}
export function orderSpace(state:Resources,storage:Storage){
 const free=storage.reduce((sum,w)=>sum+Math.max(0,w.capacity-total(state.inventory[w.key]??{})),0);
 return Math.max(0,free-warehouseShipments(state).reduce((sum,truck)=>sum+shipmentQuantity(truck),0));
}
export type StockCartItem={sku:string;quantity:number};
export function quoteStockCart(b:Building,m:Management,s:ResourceSnapshot,items:readonly StockCartItem[],balance:number,useExtra=false,counter?:Room){
 const state=m.resources;
 if(!state)return;
 const products=new Map(stockedProducts(b).map(product=>[product.id,product]));
 if(items.length>products.size)return;
 const seen=new Set<string>(),cargo:Cargo[]=[];
 for(const item of items){
  const product=item&&products.get(item.sku);
  if(!product||seen.has(item.sku)||!Number.isSafeInteger(item.quantity)||item.quantity<1)return;
  seen.add(item.sku);
  cargo.push({sku:item.sku,quantity:item.quantity,cost:product.price});
 }
 const units=cargo.reduce((n,item)=>n+item.quantity,0),cost=cargoCost(cargo);
 if(!Number.isSafeInteger(units)||!Number.isSafeInteger(cost))return;
 const target=counter&&resourceKey(counter);
 if(counter&&target){
  const slots=state.orders.some(order=>order.counter)?0:1;
  const free=Math.max(0,COUNTER_STOCK_LIMIT-starterLeft(m,counter)-(state.shelf[target]??0));
  const problem=!roomActive(s,counter)?'Aktifkan kedai untuk menerima paket.'
   :useExtra?'Paket lobi memakai kapasitas rak kedai.'
   :units&&!slots?'Tunggu paket sebelumnya tiba.'
   :units>free?'Jumlah melebihi ruang kosong di rak kedai.'
   :cost>balance?'Saldo Lokal belum cukup.':undefined;
  return {cargo,units,cost,trucks:0,slots,free,problem,extra:0,counter:target};
 }
 const {storage,docks}=resourceLayout(b,m,s);
 const slots=Math.max(0,docks.length*TRUCKS_PER_DOCK-warehouseShipments(state).length);
 const free=orderSpace(state,storage);
 const extra=useExtra&&effectStock(m.effects,'truck')>0?EXTRA_TRUCK_UNITS:0;
 const trucks=units?Math.max(1,Math.ceil((units-extra)/TRUCK_CAPACITY)):0;
 const problem=useExtra&&!extra?'Pasokan Ekstra tidak tersedia.'
  :trucks>slots?'Slot truk aktif belum cukup.'
  :units>free?'Ruang gudang aktif belum cukup.'
  :cost>balance?'Saldo Lokal belum cukup.':undefined;
 return {cargo,units,cost,trucks,slots,free,problem,extra,counter:undefined};
}

function storeStock(state:Resources,storage:Storage,sku:string,units:number){
 let left=units;
 for(const warehouse of storage){
  if(!left)break;
  const stock=state.inventory[warehouse.key]??={};
  const count=Math.min(left,Math.max(0,warehouse.capacity-total(stock)));
  if(count){stock[sku]=(stock[sku]??0)+count;left-=count;}
 }
 return units-left;
}

export function stockPrize(g:Game,m:Management,s:ResourceSnapshot,sku:string,units:number):Result{
 const state=m.resources;
 if(!state)return invalid('Gudang belum tersedia.');
 const {storage}=resourceLayout(g.building,m,s);
 if(units>orderSpace(state,storage))return invalid('Sediakan ruang kosong di gudang aktif untuk hadiah ini.');
 storeStock(state,storage,sku,units);
 return {ok:true};
}

export function stockOrderPlan(b:Building,m:Management,s:ResourceSnapshot,balance:number,warehouseOnly=false,
 options?:{threshold?:number;allows:(room:Room)=>boolean}){
 const state=m.resources!;
 const {storage,docks}=resourceLayout(b,m,s);
 const inbound:Record<string,number>={};
 for(const truck of warehouseShipments(state))for(const line of shipmentCargo(truck)){
  inbound[line.sku]=(inbound[line.sku]??0)+line.quantity;
 }
 const stock=(r:Room)=>starterLeft(m,r)+reserveLeft(m,storage,r);
 const threshold=options?.threshold;
 const empty=b.rooms.filter(r=>{
  if(!merchandise(r.type)||m.settings[resourceKey(r)]?.off||options&&!options.allows(r))return false;
  if(!warehouseOnly)return stock(r)===0;
  return roomActive(s,r)&&(threshold===undefined?availableGoods(state,storage,r.type)===0:stock(r)<=threshold);
 }).sort((a,b)=>a.f-b.f||a.x-b.x);
 let needed=0;
 const requests=new Map<string,Cargo>();
 const needs:{room:Room;sku:string;target:number;incoming:number;missing:number}[]=[];
 for(const r of empty){
  const goods=merchandise(r.type)!,{products}=goods;
  const target=threshold===undefined?originalStock(r):Math.max(originalStock(r),threshold+1);
  const shortfall=threshold===undefined?target:Math.max(0,target-stock(r));
  let missing=shortfall;
  for(const sku of goods.dishMenu?compatibleSkus(goods):products.map(product=>product.id)){
   const covered=Math.min(missing,inbound[sku]??0);
   inbound[sku]=(inbound[sku]??0)-covered;
   missing-=covered;
  }
  const product=products[0];
  needs.push({room:r,sku:product.id,target,incoming:shortfall-missing,missing});
  if(!missing)continue;
  const line=requests.get(product.id)??{sku:product.id,quantity:0,cost:product.price};
  line.quantity+=missing;
  requests.set(product.id,line);
  needed+=missing;
 }
 const slots=Math.max(0,docks.length*TRUCKS_PER_DOCK-warehouseShipments(state).length);
 const free=orderSpace(state,storage);
 let space=Math.min(free,slots*TRUCK_CAPACITY), money=Math.max(0,balance);
 const cargo:Cargo[]=[];
 for(const line of requests.values()){
  const quantity=Math.min(line.quantity,space,Math.floor(money/line.cost));
  if(!quantity)continue;
  cargo.push({...line,quantity});
  space-=quantity;
  money-=quantity*line.cost;
 }
 const units=cargo.reduce((sum,line)=>sum+line.quantity,0);
 return {empty,needs,needed,units,cargo,slots,free,remaining:needed-units,cost:cargoCost(cargo),
  trucks:Math.ceil(units/TRUCK_CAPACITY),signature:JSON.stringify(cargo)};
}
function dispatchCargo(state:Resources,cargo:readonly Cargo[],now:number,extra=0){
 let truck:Extract<Truck,{cargo:Cargo[]}>|undefined;
 let space=0;
 for(const line of cargo){
  let left=line.quantity;
  while(left){
   if(!truck||!space){
    truck={id:state.nextOrder++,arrives:now+DELIVERY_MS,cargo:[],...(extra?{extraUnits:extra}:{})};
    state.orders.push(truck);
    space=TRUCK_CAPACITY+extra;extra=0;
   }
   const quantity=Math.min(space,left);
   truck.cargo.push({...line,quantity});
   space-=quantity;
   left-=quantity;
  }
 }
}
function withdraw(state:Resources,storage:Storage,r:Room,wanted:number){
 if(!wanted)return 0;
 const goods=merchandise(r.type)!;
 const skus=compatibleSkus(goods);
 let left=wanted;
 for(const w of storage){
  const stock=state.inventory[w.key];
  if(!stock)continue;
  for(const id of skus){
   const count=Math.min(left,stock[id]??0);
   if(count){stock[id]-=count;left-=count;}
   if(!left)break;
  }
  if(!left)break;
 }
 return wanted-left;
}
function refillShelf(m:Management,storage:Storage,r:Room){
 // Named portions stay in the warehouse by SKU until they are served.
 if(merchandise(r.type)?.dishMenu)return false;
 const state=m.resources!, key=resourceKey(r);
 if(starterLeft(m,r)||(state.shelf[key]??0)>0)return false;
 const loaded=withdraw(state,storage,r,Math.min(10,originalStock(r)));
 if(!loaded)return false;
 state.shelf[key]=loaded;
 state.refills[key]=(state.refills[key]??0)+loaded;
 return true;
}
export function sellFromStock(m:Management,storage:Storage,r:Room,wanted:number){
 if(!wanted)return {sold:0,refill:0};
 const state=m.resources!, key=resourceKey(r), opening=starterLeft(m,r);
 const starter=Math.min(wanted,opening);
 state.starter[key]=opening-starter;
 let left=wanted-starter;
 if(merchandise(r.type)?.dishMenu){
  const shelf=state.shelf[key]??0;
  const fromShelf=Math.min(left,shelf);
  if(fromShelf)state.shelf[key]=shelf-fromShelf;
  const fromWarehouse=withdraw(state,storage,r,left-fromShelf);
  if(fromWarehouse)state.refills[key]=(state.refills[key]??0)+fromWarehouse;
  return {sold:starter+fromShelf+fromWarehouse,refill:fromShelf+fromWarehouse};
 }
 while(left){
  refillShelf(m,storage,r);
  const fromShelf=Math.min(left,state.shelf[key]??0);
  if(!fromShelf)break;
  state.shelf[key]-=fromShelf;
  left-=fromShelf;
 }
 refillShelf(m,storage,r);
 return {sold:wanted-left,refill:wanted-starter-left};
}
export function crewCapacity(b:Building,m:Management,active:(r:Room)=>boolean){
 return {
  operator:staffPosts(b,m,active,'operator').reduce((n,post)=>n+post.slots,0),
  technician:staffPosts(b,m,active,'technician').reduce((n,post)=>n+post.slots,0),
 };
}
export function staffPosts(b:Building,m:Management,active:(r:Room)=>boolean,role:'operator'|'technician'){
 const dedicated=role==='operator'?OPERATIONS_OFFICE:TECHNICIAN_WORKSHOP;
 return b.rooms.filter(r=>r.type===dedicated&&active(r))
  .sort((a,b)=>a.f-b.f||a.x-b.x)
  .map(room=>({room,slots:level(m,room)*(role==='operator'?2:1)}));
}
export function operatorPosts(b:Building,m:Management,active:(r:Room)=>boolean){
 const state=m.resources;
 const posts=staffPosts(b,m,active,'operator');
 const priority=state?.operatorPriority;
 const plants=b.rooms.filter(r=>isPlant(r)&&active(r)&&state?.crew[resourceKey(r)]?.operator);
 if(priority)plants.sort((a,b)=>Number(b.type===priority)-Number(a.type===priority));
 const assigned=new Map<string,Room>();
 for(const {room,slots} of posts){
  for(const plant of plants.splice(0,slots))assigned.set(resourceKey(plant),room);
 }
 return assigned;
}
export function repairOf(state:Resources,r:Room){
 return canRepair(r)?state.repairs?.[resourceKey(r)]:undefined;
}
function activeRepairJobs(state:Resources|undefined){
 return Object.entries(state?.repairs??{}).filter(([key])=>{
  const type=key.split(':')[2];
  return type==='power'||type==='water'||isMotorizedTransport(type??'');
 }).map(([,repair])=>repair);
}
export function techniciansBusy(state:Resources){
 return activeRepairJobs(state).reduce((sum,job)=>sum+job.technicians,0);
}
export function maintenanceAccess(b:Building,m:Management){
 const state=m.resources;
 return accessCells(b,r=>!m.settings[resourceKey(r)]?.off&&
  (!state||!isMotorizedTransport(r.type)||conditionOf(state,r)>0&&!repairOf(state,r)));
}
export function repairReachable(b:Building,m:Management,r:Room,access:ReadonlySet<string>=maintenanceAccess(b,m)){
 if(access.has(cellKey(r.x,r.f)))return true;
 const kind=roomType(r.type)?.kind;
 if(kind==='escalator')return landings(r).some(p=>access.has(cellKey(p.x,p.f)));
 return kind==='lift'&&b.rooms.some(p=>p.type===r.type&&p.x===r.x&&Math.abs(p.f-r.f)===1&&access.has(cellKey(p.x,p.f)));
}
export function repairQuote(b:Building,m:Management,s:ResourceSnapshot,r:Room){
 const state=m.resources;
 if(!state||!canRepair(r)||repairOf(state,r))return null;
 const condition=conditionOf(state,r);
 if(condition>REPAIR_WARNING)return null;
 const grade=level(m,r);
 const technicians=condition===0&&grade>1?2:1;
 const posts=availableTechnicianPosts(b,m,s).slice(0,technicians);
 const workshop=posts.length===technicians&&posts.every(post=>post.type===TECHNICIAN_WORKSHOP);
 const seconds=Math.ceil((condition===0?60:30)*(workshop?WORKSHOP_REPAIR_FACTOR:1));
 const base=(100-condition)*roomType(r.type)!.width*grade*3;
 const materials=resourceLayout(b,m,s).wasteCapacity?Math.min(state.recycled,Math.floor(base/(4*RECYCLED_PRICE))):0;
 return {technicians,seconds,materials,cost:base-materials*RECYCLED_PRICE,posts:posts.map(resourceKey)};
}
function availableTechnicianPosts(b:Building,m:Management,s:ResourceSnapshot){
 const jobs=activeRepairJobs(m.resources);
 const active=staffPosts(b,m,r=>roomActive(s,r),'technician');
 const busyPosts=jobs.flatMap(job=>job.posts??[]);
 let tracked=0;
 const remaining=active.flatMap(({room,slots})=>{
  const busy=Math.min(slots,busyPosts.filter(key=>key===resourceKey(room)).length);
  tracked+=busy;
  return Array.from({length:slots-busy},()=>room);
 });
 // Older jobs and jobs dispatched from a closed post still occupy crew until they finish.
 const untracked=jobs.reduce((n,job)=>n+job.technicians,0)-tracked;
 return remaining.slice(0,Math.max(0,remaining.length-untracked));
}
function beginRepair(g:Game,m:Management,r:Room,quote:NonNullable<ReturnType<typeof repairQuote>>,now:number):Result{
 const state=m.resources!;
 if(quote.technicians>quote.posts.length)return invalid('Teknisi belum cukup. Aktifkan Bengkel Teknisi atau tunggu pekerjaan lain selesai.');
 if(g.local<quote.cost)return invalid('Saldo tidak cukup untuk perbaikan.');
 g.local-=quote.cost;
 state.recycled-=quote.materials;
 (state.repairs??={})[resourceKey(r)]={technicians:quote.technicians,ends:now+quote.seconds*1000,started:now,posts:quote.posts};
 if(state.repairPriority===resourceKey(r))delete state.repairPriority;
 return {ok:true};
}
export function automaticRepairQueue(b:Building,m:Management,s:ResourceSnapshot,policy?:HousingPolicy['maintenance']){
 const state=m.resources;
 const automatic=managerAutomation(m.managers,'repair');
 if(!state||policy?.mode==='manual'||policy?.mode!=='auto'&&!automatic&&!Object.keys(state.autoRepair??{}).length)return [];
 const access=maintenanceAccess(b,m);
 const eligible=b.rooms.filter(r=>{
  if(!canRepair(r)||m.settings[resourceKey(r)]?.off||repairOf(state,r))return false;
  const threshold=policy?.mode==='auto'?policy.threshold:autoRepairOn(state,r)?REPAIR_WARNING:automatic?30:0;
  return threshold>0&&conditionOf(state,r)<=threshold&&repairReachable(b,m,r,access);
 });
 const workshop=b.rooms.some(r=>r.type===TECHNICIAN_WORKSHOP&&roomActive(s,r));
 const preferred=(r:Room)=>Number(workshop&&state.repairPriority===resourceKey(r));
 const prioritized=(r:Room)=>policy?.priority==='utilities'?Number(isPlant(r)):
  policy?.priority==='transport'?Number(isMotorizedTransport(r.type)):0;
 return eligible.sort((a,b)=>preferred(b)-preferred(a)||prioritized(b)-prioritized(a)||conditionOf(state,a)-conditionOf(state,b)||Number(b.type==='power')-Number(a.type==='power')||a.f-b.f||a.x-b.x);
}
export function startAutomaticRepairs(g:Game,m:Management,s:ResourceSnapshot,now:number,policy?:HousingPolicy['maintenance']){
 const b=g.building;
 if(!availableTechnicianPosts(b,m,s).length)return false;
 let changed=false;
 for(const r of automaticRepairQueue(b,m,s,policy)){
  const quote=repairQuote(b,m,s,r);
  if(quote&&beginRepair(g,m,r,quote,now).ok){
   changed=true;
   if(!availableTechnicianPosts(b,m,s).length)break;
  }
 }
 return changed;
}
export function startAutomaticHaul(g:Game,m:Management,s:ResourceSnapshot,now:number,threshold:number){
 const state=m.resources;
 if(!state||!threshold||!state.waste||state.haulAt!==undefined||g.local<AUTO_HAUL_COST)return false;
 const capacity=resourceLayout(g.building,m,s).wasteCapacity;
 if(!capacity||state.waste*100<capacity*threshold)return false;
 state.haulAt=now+DELIVERY_MS;
 state.autoHaulSpent=(state.autoHaulSpent??0)+AUTO_HAUL_COST;
 state.pendingHaulExpense=(state.pendingHaulExpense??0)+AUTO_HAUL_COST;
 g.local-=AUTO_HAUL_COST;
 return true;
}
export function takeHaulExpense(state:Resources|undefined){
 const expense=state?.pendingHaulExpense??0;
 if(state)delete state.pendingHaulExpense;
 return expense;
}
export function startManagerRestock(g:Game,m:Management,s:ResourceSnapshot,now:number,
 settings?:{day:number;policy:MallRestock|null;allows:(room:Room)=>boolean}){
 const state=m.resources;
 if(!state||!managerAutomation(m.managers,'restock'))return;
 const spent=state.managerOrders?.day===settings?.day?state.managerOrders?.spent??0:0;
 const budget=settings?.policy?.budget;
 const available=budget===undefined||budget===null?g.local:Math.min(g.local,budget-spent);
 if(available<=0)return;
 const plan=stockOrderPlan(g.building,m,s,available,true,settings?{threshold:settings.policy?.threshold,allows:settings.allows}:undefined);
 if(!plan.units)return;
 g.local-=plan.cost;
 if(settings)state.managerOrders={day:settings.day,spent:spent+plan.cost};
 dispatchCargo(state,plan.cargo,now);
}

export function finishRepairs(b:Building,m:Management,now:number){
 const state=m.resources;
 if(!state?.repairs)return false;
 const installed=new Set(b.rooms.filter(canRepair).map(resourceKey));
 const completed=Object.entries(state.repairs).filter(([key,job])=>!installed.has(key)||job.ends<=now);
 if(!completed.length)return false;
 for(const [key,job] of completed){
  if(installed.has(key)){
   state.condition[key]=100;
   (state.completedRepairs??=[]).push({key,at:job.ends});
  }
  delete state.repairs[key];
 }
 if(state.completedRepairs&&state.completedRepairs.length>80)state.completedRepairs=state.completedRepairs.slice(-80);
 return true;
}
function shiftWaste(state:Resources,type:string,limit:number){
 const amount=Math.min(state.waste,limit);
 state.waste-=amount;
 if(type===RECYCLER)state.recycled+=amount;
}
export function settleResources(b:Building,m:Management,s:ResourceSnapshot,reports:Record<string,{occupants:number;sold:number}>,policy?:HousingPolicy['waste']){
 const state=m.resources;
 if(!state)return;
 const active=(r:Room)=>roomActive(s,r);
 const {wasteCapacity}=resourceLayout(b,m,s);
 const collection=new Map<number,number>();
 const servicedFloors=new Set<number>();
 for(const r of b.rooms){
  const key=resourceKey(r), d=reports[key];
  if(d&&(d.occupants||d.sold)){
   state.floorWaste[r.f]=(state.floorWaste[r.f]??0)+Math.ceil((d.occupants+d.sold)/3);
   if(active(r))servicedFloors.add(r.f);
  }
  if(canRepair(r)){
   const before=conditionOf(state,r);
   const wear=isMotorizedTransport(r.type)?2:4;
   const after=active(r)&&!repairOf(state,r)?Math.max(0,before-wear):before;
   if(after!==before)state.condition[key]=after;
  }
 }
 const cleaners=b.rooms.filter(r=>r.type==='clean'&&active(r))
  .sort((a,z)=>Number(!!patrolOf(state,z))-Number(!!patrolOf(state,a)));
 const unclaimed=(f:number)=>Math.max(0,(state.floorWaste[f]??0)-(collection.get(f)??0));
 const add=(f:number,units:number)=>{if(units)collection.set(f,(collection.get(f)??0)+units);};
 for(const r of cleaners){
  const status=s.rooms.get(resourceKey(r));
  const floors=status?.patrolFloors??[];
  if(!floors.length||!status?.patrolDepot)continue;
  let throughput=Math.round(20*level(m,r)*managerMultiplier(m.managers,'clean',roomType(r.type)!));
  const priority=policy?.floor;
  if(priority!==undefined&&priority!==null&&floors.includes(priority)){
   const reserved=Math.min(throughput,unclaimed(priority));
   add(priority,reserved);throughput-=reserved;
  }
  if(patrolOf(state,r)){
   floors.forEach((f,i)=>add(f,Math.floor(throughput/floors.length)+Number(i<throughput%floors.length)));
  }else{
   const dirty=floors.filter(f=>unclaimed(f)>0).sort((a,z)=>unclaimed(z)-unclaimed(a)||a-z);
   for(const f of dirty){
    if(!throughput)break;
    const amount=Math.min(throughput,unclaimed(f));
    add(f,amount);throughput-=amount;
   }
  }
 }
 const lastCollected:Record<string,number>={};
 const ordered=[...collection].sort(([a],[b])=>Number(b===policy?.floor)-Number(a===policy?.floor));
 for(const [floor,capacity] of ordered){
  const n=Math.min(state.floorWaste[floor]??0,Math.max(0,wasteCapacity-state.waste),capacity);
  if(n){state.waste+=n;state.floorWaste[floor]-=n;lastCollected[floor]=n;}
 }
 // The building handles small daily loads. Only patrols deliver reusable waste to the depot.
 for(const floor of servicedFloors){
  const basic=Math.max(0,BASIC_WASTE_LOAD-(lastCollected[floor]??0));
  state.floorWaste[floor]=Math.max(0,(state.floorWaste[floor]??0)-basic);
 }
 state.lastCollected=lastCollected;
 // Recycling gets first use of the shared depot contents.
 for(const type of [RECYCLER,BURNER])for(const r of b.rooms){
  if(wasteCapacity&&r.type===type&&active(r))shiftWaste(state,type,Math.round((type===RECYCLER?12:20)*level(m,r)*managerMultiplier(m.managers,'recycling',roomType(r.type)!)));
 }
}

export function packRelocationStock(b:Building,m:Management,previous?:Inventory){
 const stock:Record<string,number>={};
 const add=(sku:string,n:number)=>{if(Number.isSafeInteger(n)&&n>0)stock[sku]=(stock[sku]??0)+n;};
 const state=m.resources;
 if(!state){
  for(const goods of Object.values(previous??{}))for(const [id,n] of Object.entries(goods))add(`legacy_${id}`,n);
  return stock;
 }
 for(const goods of [...Object.values(state.inventory),state.relocationStock??{}])for(const [sku,n] of Object.entries(goods))add(sku,n);
 for(const order of state.orders)for(const line of shipmentCargo(order))add(line.sku,line.quantity);
 for(const room of b.rooms){
  const sku=merchandise(room.type)?.products[0]?.id;
  if(sku)add(sku,starterLeft(m,room)+(state.shelf[resourceKey(room)]??0));
 }
 return stock;
}

export function advanceResources(g:Game,m:Management,s:ResourceSnapshot,now:number){
 const state=m.resources;
 if(!state)return false;
 const {storage,docks,wasteCapacity}=resourceLayout(g.building,m,s);
 let changed=false;
 if(state.relocationStock&&storage.length){
  // Existing orders retain their warehouse reservations.
  let free=orderSpace(state,storage);
  for(const [sku,n] of Object.entries(state.relocationStock)){
   if(free<=0)break;
   const stored=storeStock(state,storage,sku,Math.min(free,n));
   if(!stored)continue;
   changed=true;
   free-=stored;
   if(stored===n)delete state.relocationStock[sku];
   else state.relocationStock[sku]=n-stored;
  }
  if(!Object.keys(state.relocationStock).length)delete state.relocationStock;
 }
 for(const order of state.orders){
  if(order.arrives>now||!order.counter)continue;
  const room=g.building.rooms.find(candidate=>resourceKey(candidate)===order.counter);
  if(room&&!roomActive(s,room))continue;
  const cargo=shipmentCargo(order);
  if(!room){
   g.local+=cargoCost(cargo);
   for(const line of cargo)line.quantity=0;
   changed=true;
   continue;
  }
  const shelf=state.shelf[order.counter]??0;
  let free=Math.max(0,COUNTER_STOCK_LIMIT-starterLeft(m,room)-shelf);
  for(const line of cargo){
   const received=Math.min(free,line.quantity);
   if(!received)continue;
   line.quantity-=received;
   free-=received;
   state.shelf[order.counter]=(state.shelf[order.counter]??0)+received;
   changed=true;
  }
 }
 if(docks.length){
  let unloaded=0;
  for(const order of warehouseShipments(state)){
   if(order.arrives>now)continue;
   for(const line of shipmentCargo(order)){
    const stored=storeStock(state,storage,line.sku,line.quantity);
    if(stored){line.quantity-=stored;unloaded+=stored;changed=true;}
   }
  }
  if(unloaded){
   const dock=resourceKey(docks[0]);
   const previous=state.lastUnload;
   state.lastUnload={dock,at:now,quantity:unloaded+(previous?.at===now&&previous.dock===dock?previous.quantity:0)};
  }
  if(changed){
   for(const r of g.building.rooms)if(merchandise(r.type)&&roomActive(s,r))refillShelf(m,storage,r);
  }
 }
 if(changed)state.orders=state.orders.filter(order=>shipmentQuantity(order)>0);
 if(state.haulAt!==undefined&&state.haulAt<=now&&wasteCapacity){
  state.lastHaul=Math.min(state.waste,wasteCapacity);
  state.waste-=state.lastHaul;
  delete state.haulAt;
  changed=true;
 }
 return changed;
}

const invalid=(reason:string):Result=>({ok:false,reason});
export function resourceCommand(g:Game,m:Management,s:ResourceSnapshot,op:Record<string,unknown>,now:number,policy?:HousingPolicy['maintenance'],counter?:Room):Result{
 const state=m.resources;
 if(!state)return invalid('Manajemen sumber daya belum tersedia.');
 const b=g.building;
 if(op.action==='assignCrew'){
  const room=b.rooms.find(r=>resourceKey(r)===op.key);
  if(!room||op.role!=='operator'||typeof op.assigned!=='boolean'||!isPlant(room))return invalid('Penempatan operator tidak valid.');
  const key=resourceKey(room), crew=state.crew[key];
  const capacity=crewCapacity(b,m,r=>roomActive(s,r)).operator;
  const assigned=Object.values(state.crew).filter(c=>c.operator).length;
  if(op.assigned&&!capacity)return invalid('Bangun dan aktifkan Kantor Operasional untuk menempatkan operator.');
  if(op.assigned&&!crew?.operator&&assigned>=capacity)return invalid('Slot operator habis. Tambah atau tingkatkan Kantor Operasional.');
  state.crew[key]={operator:op.assigned};
 }else if(op.action==='operatorPriority'){
  if(!b.rooms.some(r=>r.type===OPERATIONS_OFFICE&&roomActive(s,r)))return invalid('Kantor Operasional belum aktif.');
  const value=op.value;
  if(value===null)delete state.operatorPriority;
  else if(value==='power'||value==='water')state.operatorPriority=value;
  else return invalid('Pilih prioritas operator yang tersedia.');
 }else if(op.action==='repairPriority'){
  if(!b.rooms.some(r=>r.type===TECHNICIAN_WORKSHOP&&roomActive(s,r)))return invalid('Bengkel Teknisi belum aktif.');
  if(op.key===null)delete state.repairPriority;
  else if(automaticRepairQueue(b,m,s,policy).some(r=>resourceKey(r)===op.key))state.repairPriority=String(op.key);
  else return invalid('Unit belum masuk antrean perbaikan otomatis.');
  startAutomaticRepairs(g,m,s,now,policy);
 }else if(op.action==='setAutoRepair'){
  const r=b.rooms.find(r=>resourceKey(r)===op.key);
  if(!r||!canRepair(r)||typeof op.enabled!=='boolean')return invalid('Pilih unit yang mendukung perbaikan otomatis.');
  const settings=state.autoRepair??={};
  if(op.enabled)settings[resourceKey(r)]=true;
  else delete settings[resourceKey(r)];
  startAutomaticRepairs(g,m,s,now,policy);
 }else if(op.action==='repairUnit'){
  const r=b.rooms.find(r=>resourceKey(r)===op.key);
  const quote=r&&repairQuote(b,m,s,r);
  if(!r||!quote)return invalid('Unit belum perlu diperbaiki atau sedang dikerjakan.');
  if(op.expectedCost!==quote.cost||op.expectedTechnicians!==quote.technicians||op.expectedMaterials!==quote.materials)return invalid('Rincian berubah. Buka ulang konfirmasi perbaikan.');
  if(op.expectedSeconds!==undefined&&op.expectedSeconds!==quote.seconds)return invalid('Durasi berubah. Buka ulang konfirmasi perbaikan.');
  if(!repairReachable(b,m,r))return invalid('Teknisi belum bisa menjangkau unit ini dari lobi.');
  return beginRepair(g,m,r,quote,now);
 }else if(op.action==='assignPatrol'){
  const r=b.rooms.find(r=>resourceKey(r)===op.key), {mode,from,to}=op;
  if(!r||r.type!=='clean'&&r.type!=='security')return invalid('Pilih pos keamanan atau kebersihan.');
  if(mode==='auto')delete state.patrols?.[resourceKey(r)];
  else{
   if(mode!==undefined&&mode!=='manual')return invalid('Pilih mode patroli yang valid.');
   if(typeof from!=='number'||typeof to!=='number'||![from,to].every(n=>Number.isInteger(n)&&n>=MIN_FLOOR&&n<=MAX_FLOOR&&b.cells.some(c=>c.f===n))||from>to)return invalid('Pilih rentang lantai gedung yang valid.');
   (state.patrols??={})[resourceKey(r)]={from,to};
  }
 }else if(op.action==='moveStock'){
  const {from,to,sku,quantity,expectedCount,expectedFree}=op;
  if(typeof sku!=='string'||sku==='__proto__'||typeof quantity!=='number'||!Number.isSafeInteger(quantity)||quantity<1||from===to)
   return invalid('Pilih gudang asal, tujuan, dan jumlah yang valid.');
  const warehouses=inventoryWarehouses(b,m,s);
  const source=warehouses.find(w=>w.key===from),destination=warehouses.find(w=>w.key===to);
  if(!source?.accessible||!destination?.active)return invalid('Gudang asal harus terjangkau dan gudang tujuan harus aktif.');
  const count=Object.hasOwn(source.stock,sku)?source.stock[sku]:0;
  if(count!==expectedCount||destination.free!==expectedFree||quantity>count||quantity>destination.free)
   return invalid(`Stok atau kapasitas berubah. Asal memiliki ${count} unit dan tujuan punya ${destination.free} ruang kosong.`);
  const stock=state.inventory[destination.key]??={};
  stock[sku]=(Object.hasOwn(stock,sku)?stock[sku]:0)+quantity;
  if(quantity===count)delete source.stock[sku];
  else source.stock[sku]=count-quantity;
 }else if(op.action==='discardStock'){
  const warehouse=b.rooms.find(room=>resourceKey(room)===op.key);
  if(!warehouse||facility(roomType(warehouse.type)!)?.kind!=='storage')return invalid('Gudang tidak ditemukan.');
  const {sku,quantity,expectedCount}=op;
  const stock=state.inventory[resourceKey(warehouse)];
  if(typeof sku!=='string'||!stock||!Object.hasOwn(stock,sku)||typeof quantity!=='number'||!Number.isSafeInteger(quantity)||quantity<1)
   return invalid('Pilih barang dan jumlah yang valid.');
  const count=stock[sku];
  if(!Number.isSafeInteger(count)||count!==expectedCount||quantity>count)return invalid('Jumlah di gudang telah berubah. Periksa stok sebelum membuang.');
  if(quantity===count)delete stock[sku];
  else stock[sku]=count-quantity;
 }else if(op.action==='orderStock'){
  const {storage,docks}=resourceLayout(b,m,s);
  const item=stockedProducts(b).find(p=>p.id===op.sku), n=op.quantity;
  if(!item||typeof n!=='number'||!Number.isSafeInteger(n)||n<1||n>100)return invalid('Pesanan barang tidak valid.');
  const trucks=Math.ceil(n/TRUCK_CAPACITY);
  if(n>orderSpace(state,storage)||warehouseShipments(state).length+trucks>docks.length*TRUCKS_PER_DOCK)return invalid('Periksa loading dock aktif, slot truk, dan ruang gudang.');
  const cost=item.price*n;
  if(g.local<cost)return invalid('Saldo tidak cukup.');
  g.local-=cost;
  dispatchCargo(state,[{sku:item.id,quantity:n,cost:item.price}],now);
 }else if(op.action==='orderStockCart'){
  if(!Array.isArray(op.items))return invalid('Periksa isi keranjang.');
  if(op.counter!==undefined&&(!counter||op.counter!==resourceKey(counter)))return invalid('Paket lobi tersedia untuk satu Kedai Minuman.');
  const quote=quoteStockCart(b,m,s,op.items,g.local,op.useExtra===true,op.counter!==undefined?counter:undefined);
  if(!quote?.units)return invalid('Pilih barang dan jumlah yang valid.');
  if(quote.problem)return invalid(quote.problem);
  if(quote.cost!==op.expectedCost)return invalid('Harga pesanan berubah. Periksa kembali keranjang.');
  g.local-=quote.cost;
  if(quote.extra)m.effects!.items.truck=effectStock(m.effects,'truck')-1;
  if(quote.counter)state.orders.push({id:state.nextOrder++,arrives:now+DELIVERY_MS,cargo:quote.cargo,counter:quote.counter});
  else dispatchCargo(state,quote.cargo,now,quote.extra);
 }else if(op.action==='orderAllStock'){
  const plan=stockOrderPlan(b,m,s,g.local);
  if(!plan.units)return invalid('Belum ada stok habis yang dapat dipesan. Periksa pesanan berjalan, slot truk, gudang, dan saldo.');
  if(op.signature!==plan.signature)return invalid('Kebutuhan pengiriman berubah. Tinjau kembali pesanan.');
  g.local-=plan.cost;
  dispatchCargo(state,plan.cargo,now);
 }else if(op.action==='cancelStock'){
  const i=state.orders.findIndex(o=>o.id===op.id);
  if(i<0)return invalid('Truk sudah selesai membongkar muatan.');
  const [order]=state.orders.splice(i,1);
  g.local+=cargoCost(shipmentCargo(order));
 }else if(op.action==='haulWaste'){
  const {wasteCapacity}=resourceLayout(b,m,s);
  if(!wasteCapacity||!state.waste||state.haulAt!==undefined)return invalid('Truk membutuhkan depo aktif, muatan, dan jadwal kosong.');
  state.haulAt=now+DELIVERY_MS;
 }else if(op.action==='sellRecycled'){
  if(!resourceLayout(b,m,s).wasteCapacity||!state.recycled)return invalid('Penjualan membutuhkan depo aktif dan hasil daur ulang.');
  g.local+=state.recycled*RECYCLED_PRICE;
  state.recycled=0;
 }else return invalid('Perintah sumber daya tidak dikenal.');
 return {ok:true};
}
export const RESOURCE_ACTIONS=['assignCrew','operatorPriority','repairPriority','assignPatrol','orderStock','orderStockCart','orderAllStock','moveStock','discardStock','cancelStock','haulWaste','sellRecycled','repairUnit','setAutoRepair'];
