import {accessCells,key as cellKey,MAX_FLOOR,MIN_FLOOR,type Building,type Result,type Room} from './building.ts';
import {roomType} from './catalog.ts';
import {facility,facilityUnits} from './facilities.ts';
import {roomProfile} from './room-profile.ts';
import {dailyStock,stockCommodity,warehouseCapacity,type Commodity,type Inventory} from './supply-chain.ts';
import type {Game} from './construction.ts';
import type {Management,RoomStatus} from './management.ts';

export const ELECTRICAL='toko1_ruang_kelistrikan';
export const DEPOT='util_depo_sampah';
export const BURNER='util_incinerator';
export const RECYCLER='util_pusat_daur_ulang';
export const WASTE_FACILITIES=[DEPOT,BURNER,RECYCLER];
export const DELIVERY_MS=60_000;
export const RECYCLED_PRICE=6;
export const REPAIR_WARNING=80;
export const resourceKey=(r:Room)=>`${r.f}:${r.x}:${r.type}`;
export const isPlant=(r:Room)=>r.type==='power'||r.type==='water';
export function canRepair(r:Room){
 const t=roomType(r.type);
 return r.type!==ELECTRICAL&&t?.kind==='utility'&&facility(t)?.kind!=='transit';
}
const level=(m:Management,r:Room)=>m.settings[resourceKey(r)]?.level??1;
const total=(items:Record<string,number>)=>Object.values(items).reduce((n,v)=>n+v,0);

type PlantCrew={operator:boolean};
export type RepairJob={technicians:number;ends:number};
type Patrol={from:number;to:number};
type Cargo={sku:string;quantity:number;cost:number};
export const TRUCK_SIZES=[
 {name:'Kecil',capacity:20},
 {name:'Sedang',capacity:60},
 {name:'Besar',capacity:140},
] as const;
type Truck={id:number;arrives:number}&(Cargo|{size:number;cargo:Cargo[]});
export const shipmentCargo=(truck:Truck):readonly Cargo[]=>'cargo' in truck?truck.cargo:[truck];
export const shipmentQuantity=(truck:Truck)=>shipmentCargo(truck).reduce((n,line)=>n+line.quantity,0);
export const shipmentCost=(truck:Truck)=>shipmentCargo(truck).reduce((n,line)=>n+line.quantity*line.cost,0);
export interface Resources {
 crew:Record<string,PlantCrew>;
 repairs?:Record<string,RepairJob>;
 patrols:Record<string,Patrol>;
 condition:Record<string,number>;
 starter:Record<string,number>;
 shelf:Record<string,number>;
 inventory:Record<string,Record<string,number>>;
 orders:Truck[];
 nextOrder:number;
 refills:Record<string,number>;
 floorWaste:Record<string,number>;
 waste:number;
 recycled:number;
 haulAt?:number;
 lastHaul:number;
}
export const newResources=():Resources=>({
 crew:{},patrols:{},condition:{},starter:{},shelf:{},inventory:{},orders:[],nextOrder:1,refills:{},
 floorWaste:{},waste:0,recycled:0,lastHaul:0,
});
export const conditionOf=(state:Resources,r:Room)=>state.condition[resourceKey(r)]??100;
export const patrolOf=(state:Resources,r:Room)=>state.patrols[resourceKey(r)]??{from:r.f,to:r.f};
export type Product={id:string;label:string;price:number};
type Merchandise={commodity:Commodity;products:Product[]};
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
 const products=type.includes('buah')?fruit
  :/(?:kios|toko)_gim$/.test(type)?games
  :/(?:kios|toko)_ponsel$/.test(type)?phones
  :type.includes('aksesori_ponsel')?[{id:'aksesori_ponsel',label:'Aksesori ponsel',price:7},phones[1]]
  :supplies[profile.key]??[{id:type,label:`Persediaan ${t.name.toLowerCase()}`,price:Math.max(2,Math.round(profile.price*.12))}];
 return {commodity,products};
}
export function stockedProducts(b:Building){
 const products=new Map<string,Product>();
 for(const r of b.rooms)for(const item of merchandise(r.type)?.products??[])products.set(item.id,item);
 return [...products.values()];
}
function originalStock(r:Room){
 const t=roomType(r.type)!;
 return dailyStock(Math.max(1,Math.floor(t.width*roomProfile(t).capacity*.35)));
}
export function enableResources(m:Management,b:Building,previous?:Inventory){
 if(m.resources)return;
 const state=m.resources=newResources();
 // Existing staffed electrical rooms start with available operators already posted.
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
 for(const dict of [state.crew,state.repairs??{},state.patrols,state.condition,state.starter,state.shelf,state.inventory,state.refills]){
  for(const key of Object.keys(dict))if(!keys.has(key))delete dict[key];
 }
}
export function starterLeft(m:Management,r:Room){
 return m.resources!.starter[resourceKey(r)]??originalStock(r);
}

export type ResourceSnapshot={rooms:Map<string,RoomStatus>};
export const roomActive=(s:ResourceSnapshot,r:Room)=>s.rooms.get(resourceKey(r))?.active===true;
export function resourceLayout(b:Building,m:Management,s:ResourceSnapshot){
 const online=b.rooms.filter(r=>roomActive(s,r));
 const storage=online.flatMap(r=>{
  const f=facility(roomType(r.type)!);
  return f?.kind==='storage'?[{key:resourceKey(r),capacity:warehouseCapacity(facilityUnits(f,level(m,r)))}]:[];
 });
 const docks=online.filter(r=>r.type==='util_loading_dock');
 const wasteCapacity=online.filter(r=>r.type===DEPOT).reduce((n,r)=>n+80*level(m,r),0);
 return {storage,docks,wasteCapacity};
}
type Storage=ReturnType<typeof resourceLayout>['storage'];
export function inventoryCount(state:Resources,storage:Storage){
 return storage.reduce((n,w)=>n+total(state.inventory[w.key]??{}),0);
}
export function availableGoods(state:Resources,storage:Storage,type:string){
 const goods=merchandise(type);
 if(!goods)return 0;
 return storage.reduce((n,{key})=>n+goods.products.reduce((sum,p)=>sum+(state.inventory[key]?.[p.id]??0),state.inventory[key]?.[`legacy_${goods.commodity}`]??0),0);
}
export function reserveLeft(m:Management,storage:Storage,r:Room){
 return (m.resources!.shelf[resourceKey(r)]??0)+availableGoods(m.resources!,storage,r.type);
}
export function stockNeeds(b:Building,m:Management,s:ResourceSnapshot,storage:Storage){
 const state=m.resources;
 if(!state)return [];
 const available:Record<string,number>={};
 for(const w of storage)for(const [sku,quantity] of Object.entries(state.inventory[w.key]??{})){
  available[sku]=(available[sku]??0)+quantity;
 }
 for(const truck of state.orders)for(const line of shipmentCargo(truck)){
  available[line.sku]=(available[line.sku]??0)+line.quantity;
 }
 const needs=new Map<string,{product:Product;quantity:number;shops:number}>();
 for(const r of b.rooms){
  const goods=merchandise(r.type);
  if(!goods||!roomActive(s,r))continue;
  const shelf=state.shelf[resourceKey(r)]??0;
  let missing=Math.max(0,Math.min(10,originalStock(r))-starterLeft(m,r)-shelf);
  for(const sku of [...goods.products.map(p=>p.id),`legacy_${goods.commodity}`]){
   const used=Math.min(missing,available[sku]??0);
   if(used){available[sku]-=used;missing-=used;}
   if(!missing)break;
  }
  if(missing){
   const product=goods.products[0], need=needs.get(product.id)??{product,quantity:0,shops:0};
   need.quantity+=missing;
   need.shops++;
   needs.set(product.id,need);
  }
 }
 return [...needs.values()].sort((a,b)=>b.shops-a.shops||b.quantity-a.quantity||a.product.label.localeCompare(b.product.label,'id'));
}

export const truckLevel=(m:Management,docks:Room[])=>docks.reduce((max,r)=>Math.max(max,level(m,r)),0);
export function orderSpace(state:Resources,storage:Storage){
 const free=storage.reduce((sum,w)=>sum+Math.max(0,w.capacity-total(state.inventory[w.key]??{})),0);
 const inTransit=state.orders.reduce((sum,truck)=>sum+shipmentQuantity(truck),0);
 return Math.max(0,free-inTransit);
}
function withdraw(state:Resources,storage:Storage,r:Room,wanted:number){
 const goods=merchandise(r.type)!;
 let left=wanted;
 for(const w of storage){
  const stock=state.inventory[w.key];
  if(!stock)continue;
  for(const id of [...goods.products.map(p=>p.id),`legacy_${goods.commodity}`]){
   const count=Math.min(left,stock[id]??0);
   if(count){stock[id]-=count;left-=count;}
   if(!left)break;
  }
  if(!left)break;
 }
 return wanted-left;
}
function refillShelf(m:Management,storage:Storage,r:Room){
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
 const staff=b.rooms.filter(r=>r.type===ELECTRICAL&&active(r)).reduce((n,r)=>n+level(m,r),0);
 return {operator:staff*2,technician:staff};
}
export function assignedOperators(b:Building,state:Resources,active:(r:Room)=>boolean,capacity:number){
 const assigned=new Set<string>();
 for(const r of b.rooms){
  if(!active(r))continue;
  const key=resourceKey(r),crew=state.crew[key];
  if(crew?.operator&&isPlant(r)&&assigned.size<capacity)assigned.add(key);
 }
 return assigned;
}
export function repairOf(state:Resources,r:Room){
 return state.repairs?.[resourceKey(r)];
}
export function techniciansBusy(state:Resources){
 return Object.values(state.repairs??{}).reduce((sum,repair)=>sum+repair.technicians,0);
}
export function repairQuote(b:Building,m:Management,s:ResourceSnapshot,r:Room){
 const state=m.resources;
 if(!state||!canRepair(r)||repairOf(state,r))return null;
 const condition=conditionOf(state,r);
 if(condition>REPAIR_WARNING)return null;
 const grade=level(m,r);
 const technicians=condition===0&&grade>1?2:1;
 const seconds=condition===0?60:30;
 const base=(100-condition)*roomType(r.type)!.width*grade*3;
 const materials=resourceLayout(b,m,s).wasteCapacity?Math.min(state.recycled,Math.floor(base/(4*RECYCLED_PRICE))):0;
 return {technicians,seconds,materials,cost:base-materials*RECYCLED_PRICE};
}
export function finishRepairs(b:Building,m:Management,now:number){
 const state=m.resources;
 if(!state?.repairs)return false;
 const completed=Object.entries(state.repairs).filter(([,job])=>job.ends<=now);
 if(!completed.length)return false;
 const installed=new Set(b.rooms.map(resourceKey));
 for(const [key] of completed){
  if(installed.has(key))state.condition[key]=100;
  delete state.repairs[key];
 }
 return true;
}
function shiftWaste(state:Resources,type:string,limit:number){
 const amount=Math.min(state.waste,limit);
 state.waste-=amount;
 if(type===RECYCLER)state.recycled+=amount;
}
export function settleResources(b:Building,m:Management,s:ResourceSnapshot,reports:Record<string,{occupants:number;sold:number}>){
 const state=m.resources;
 if(!state)return;
 const active=(r:Room)=>roomActive(s,r);
 const {wasteCapacity}=resourceLayout(b,m,s);
 const collection=new Map<number,number>();
 for(const r of b.rooms){
  const key=resourceKey(r), d=reports[key];
  if(d&&(d.occupants||d.sold))state.floorWaste[r.f]=(state.floorWaste[r.f]??0)+Math.ceil((d.occupants+d.sold)/3);
  if(canRepair(r)){
   const before=conditionOf(state,r);
   const after=active(r)&&!repairOf(state,r)?Math.max(0,before-4):before;
   if(after!==before)state.condition[key]=after;
  }
  if(r.type==='clean'&&active(r)){
   const {from,to}=patrolOf(state,r);
   const floors=[...new Set(b.cells.map(c=>c.f))].filter(f=>f>=from&&f<=to);
   const throughput=20*level(m,r);
   floors.forEach((f,i)=>collection.set(f,(collection.get(f)??0)+Math.floor(throughput/floors.length)+(i<throughput%floors.length?1:0)));
  }
 }
 for(const [floor,capacity] of collection){
  const n=Math.min(state.floorWaste[floor]??0,Math.max(0,wasteCapacity-state.waste),capacity);
  if(n){state.waste+=n;state.floorWaste[floor]-=n;}
 }
 // Recycling gets first use of the shared depot contents.
 for(const type of [RECYCLER,BURNER])for(const r of b.rooms){
  if(wasteCapacity&&r.type===type&&active(r))shiftWaste(state,type,(type===RECYCLER?12:20)*level(m,r));
 }
}

export function advanceResources(g:Game,m:Management,s:ResourceSnapshot,now:number){
 const state=m.resources;
 if(!state)return false;
 const {storage,docks,wasteCapacity}=resourceLayout(g.building,m,s);
 let changed=false;
 if(docks.length){
  const supportedSize=truckLevel(m,docks);
  for(const order of state.orders){
   if(order.arrives>now||('size' in order&&order.size>supportedSize))continue;
   for(const line of shipmentCargo(order)){
    for(const w of storage){
     if(!line.quantity)break;
     const stock=state.inventory[w.key]??={};
     const n=Math.min(line.quantity,Math.max(0,w.capacity-total(stock)));
     if(n){stock[line.sku]=(stock[line.sku]??0)+n;line.quantity-=n;changed=true;}
    }
   }
  }
  if(changed){
   state.orders=state.orders.filter(o=>shipmentQuantity(o)>0);
   for(const r of g.building.rooms)if(merchandise(r.type)&&roomActive(s,r))refillShelf(m,storage,r);
  }
 }
 if(state.haulAt!==undefined&&state.haulAt<=now&&wasteCapacity){
  state.lastHaul=Math.min(state.waste,wasteCapacity);
  state.waste-=state.lastHaul;
  delete state.haulAt;
  changed=true;
 }
 return changed;
}

const invalid=(reason:string):Result=>({ok:false,reason});
export function resourceCommand(g:Game,m:Management,s:ResourceSnapshot,op:Record<string,unknown>,now:number):Result{
 const state=m.resources;
 if(!state)return invalid('Manajemen sumber daya belum tersedia.');
 const b=g.building;
 if(op.action==='assignCrew'){
  const room=b.rooms.find(r=>resourceKey(r)===op.key);
  if(!room||op.role!=='operator'||typeof op.assigned!=='boolean'||!isPlant(room))return invalid('Penempatan operator tidak valid.');
  const key=resourceKey(room), crew=state.crew[key];
  const capacity=crewCapacity(b,m,r=>roomActive(s,r)).operator;
  const assigned=Object.values(state.crew).filter(c=>c.operator).length;
  if(op.assigned&&!crew?.operator&&assigned>=capacity)return invalid('Slot operator habis. Tambah atau tingkatkan ruang kelistrikan aktif.');
  state.crew[key]={operator:op.assigned};
 }else if(op.action==='repairUnit'){
  const r=b.rooms.find(r=>resourceKey(r)===op.key);
  const quote=r&&repairQuote(b,m,s,r);
  if(!r||!quote)return invalid('Unit belum perlu diperbaiki atau sedang dikerjakan.');
  if(op.expectedCost!==quote.cost||op.expectedTechnicians!==quote.technicians||op.expectedMaterials!==quote.materials)return invalid('Rincian berubah. Buka ulang konfirmasi perbaikan.');
  const access=accessCells(b,r=>!m.settings[resourceKey(r)]?.off);
  if(!access.has(cellKey(r.x,r.f)))return invalid('Teknisi belum bisa menjangkau unit ini dari lobi.');
  const capacity=crewCapacity(b,m,r=>roomActive(s,r)).technician;
  if(techniciansBusy(state)+quote.technicians>capacity)return invalid('Teknisi tersedia belum cukup. Cek ruang kelistrikan atau tunggu pekerjaan lain selesai.');
  if(g.local<quote.cost)return invalid('Saldo tidak cukup untuk perbaikan.');
  g.local-=quote.cost;
  state.recycled-=quote.materials;
  (state.repairs??={})[resourceKey(r)]={technicians:quote.technicians,ends:now+quote.seconds*1000};
 }else if(op.action==='assignPatrol'){
  const r=b.rooms.find(r=>resourceKey(r)===op.key), {from,to}=op;
  if(!r||!['clean','security'].includes(r.type)||typeof from!=='number'||typeof to!=='number'||![from,to].every(n=>Number.isInteger(n)&&n>=MIN_FLOOR&&n<=MAX_FLOOR&&b.cells.some(c=>c.f===n))||from>to)return invalid('Pilih rentang lantai gedung yang valid.');
  state.patrols[resourceKey(r)]={from,to};
 }else if(op.action==='orderStock'||op.action==='orderCargo'){
  const {storage,docks}=resourceLayout(b,m,s);
  const bySku=new Map(stockedProducts(b).map(item=>[item.id,item]));
  const legacy=op.action==='orderStock';
  const size=op.size;
  const raw=legacy?[{sku:op.sku,quantity:op.quantity}]:op.cargo;
  if(!Array.isArray(raw)||!raw.length||raw.length>TRUCK_SIZES[TRUCK_SIZES.length-1].capacity)return invalid('Tambahkan barang ke muatan.');
  if(!legacy&&(typeof size!=='number'||!Number.isInteger(size)||size<1||size>truckLevel(m,docks)))return invalid('Ukuran truk membutuhkan loading dock aktif dengan level yang sesuai.');
  const cargo:Cargo[]=[],seen=new Set<string>();
  for(const line of raw){
   const item=typeof line?.sku==='string'?bySku.get(line.sku):undefined;
   const quantity=line?.quantity;
   if(!item||seen.has(item.id)||typeof quantity!=='number'||!Number.isSafeInteger(quantity)||quantity<1||quantity>140)return invalid('Barang atau jumlah di muatan tidak valid.');
   seen.add(item.id);
   cargo.push({sku:item.id,quantity,cost:item.price});
  }
  const id=state.nextOrder,arrives=now+DELIVERY_MS;
  const order:Truck=legacy?{id,arrives,...cargo[0]}:{id,arrives,size:Number(size),cargo};
  const units=shipmentQuantity(order), max=legacy?100:TRUCK_SIZES[Number(size)-1].capacity;
  if(units>max)return invalid('Muatan melebihi kapasitas truk.');
  if(!docks.length||state.orders.length>=docks.length*4)return invalid('Loading dock aktif atau slot truk belum tersedia.');
  if(units>orderSpace(state,storage))return invalid('Ruang gudang kurang setelah memperhitungkan pesanan yang sedang dikirim.');
  const cost=shipmentCost(order);
  if(!legacy&&op.expectedCost!==cost)return invalid('Harga berubah. Periksa kembali rincian muatan.');
  if(g.local<cost)return invalid('Saldo tidak cukup.');
  g.local-=cost;
  state.nextOrder++;
  state.orders.push(order);
 }else if(op.action==='cancelStock'){
  const i=state.orders.findIndex(o=>o.id===op.id);
  if(i<0)return invalid('Truk sudah selesai membongkar muatan.');
  const [order]=state.orders.splice(i,1);
  g.local+=shipmentCost(order);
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
export const RESOURCE_ACTIONS=['assignCrew','assignPatrol','orderStock','orderCargo','cancelStock','haulWaste','sellRecycled','repairUnit'];
