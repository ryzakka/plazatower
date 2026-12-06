import {buildingEffects,gameIcon,gameImage,type GameIcon} from './building-ui';
import {openGuide} from './player-guide';
import {accessCells,floorName,key as cellKey,type Building,type Room} from './building';
import {roomType} from './catalog';
import {facility,facilityUnits} from './facilities';
import {providerCapacity,setting,upgradeCost,type Management,type simulate} from './management';
import {
 assignedOperators,availableGoods,BURNER,canRepair,conditionOf,crewCapacity,DEPOT,ELECTRICAL,merchandise,orderSpace,patrolOf,RECYCLED_PRICE,RECYCLER,REPAIR_WARNING,repairOf,repairQuote,techniciansBusy,
 resourceKey,resourceLayout,roomActive,shipmentCargo,shipmentQuantity,starterLeft,stockedProducts,stockNeeds,TRUCK_SIZES,truckLevel,WASTE_FACILITIES,
} from './resources';
import {GOODS_LABEL,warehouseCapacity,type Commodity} from './supply-chain';

type View={building:Building;management:Management;snapshot:ReturnType<typeof simulate>};
type Controls=View&{
 balance:number;
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
 upgradeRoom:(r:Room)=>void;
 toggleRoom:(r:Room)=>void;
 editLayout:(root:HTMLElement)=>void;
 legacyStock:(root:HTMLElement)=>void;
 openRepair:(r:Room)=>void;
};
const fmt=(n:number)=>n.toLocaleString('id-ID');
const location=(r:Room)=>`${floorName(r.f)} · Blok ${r.x+1}`;
const roomLabel=(r:Room)=>`${roomType(r.type)!.name} · ${location(r)}`;

function element<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,className?:string){
 const el=document.createElement(tag);
 if(text!==undefined)el.textContent=text;
 if(className)el.className=className;
 return el;
}
function line(label:string,value:string){
 const el=element('div',undefined,'info-row');
 el.append(element('span',label),element('strong',value));
 return el;
}
function button(text:string,fn:()=>unknown,disabled=false){
 const el=element('button',text,'secondary');
 el.type='button';
 el.disabled=disabled;
 el.onclick=()=>{void fn();};
 return el;
}
function title(text:string,icon:GameIcon){
 const header=element('h3',undefined,'resource-heading');
 header.append(gameIcon(icon),element('span',text));
 return header;
}
function metric(icon:GameIcon,label:string,value:string,detail:string,used?:number,max?:number){
 const card=element('div',undefined,'resource-metric');
 const header=element('div',undefined,'resource-metric-head');
 header.append(gameIcon(icon),element('span',label));
 card.append(header,element('strong',value),element('small',detail));
 if(used!==undefined&&max!==undefined&&max>0){
  const meter=element('progress');
  meter.max=max;meter.value=Math.min(used,max);
  meter.setAttribute('aria-label',label);
  card.append(meter);
 }
 return card;
}
function roomCard(r:Room,c:Controls){
 const type=roomType(r.type)!;
 const card=element('article',undefined,'resource-room');
 card.dataset.roomKey=resourceKey(r);
 const status=c.snapshot.rooms.get(resourceKey(r));
 const condition=conditionOf(c.management.resources!,r);
 const config=setting(c.management,r);
 const cost=upgradeCost(c.management,r);
 const head=element('header',undefined,'resource-room-head');
 const text=element('div');
 text.append(element('h4',type.name),element('small',`${location(r)} · Level ${config.level}`),
  element('span',status?.reason??'Tidak aktif',`resource-state ${status?.active?'is-active':'is-inactive'}`));
 const maintenance=maintenanceStatus(c.management,r);
 if(maintenance&&!status?.repairing)text.append(maintenance);
 if(maintenance&&status?.repairing)text.lastElementChild?.replaceWith(maintenance);
 head.append(gameImage(type.asset,'resource-room-sprite'),text);
 card.append(head);
 if(canRepair(r)){
  const conditionBar=element('progress');
  conditionBar.max=100;conditionBar.value=condition;
  conditionBar.setAttribute('aria-label',`Kondisi ${type.name}`);
  if(condition<=REPAIR_WARNING)conditionBar.classList.add('resource-repair-warning');
  card.append(line('Kondisi',`${condition}%`),conditionBar);
  const repair=repairAction(r,c);
  if(repair)card.append(repair);
 }
 card.append(buildingEffects(type,config.level));
 // Routine room controls open on demand, leaving assignments at the top of the card.
 const settings=element('details',undefined,'resource-card-controls');
 settings.dataset.disclosure='facility';
 settings.append(element('summary','Pengaturan fasilitas'));
 const operations=element('div',undefined,'resource-actions');
 operations.append(
  button(config.off?'Aktifkan':'Nonaktifkan',()=>c.toggleRoom(r)),
  button(config.level===3?'Level maksimum':`Tingkatkan · L ${fmt(cost)}`,()=>c.upgradeRoom(r),config.level===3||c.balance<cost),
 );
 settings.append(operations);
 card.append(settings);
 return card;
}
function addCardControls(card:HTMLElement,...nodes:HTMLElement[]){
 const settings=card.querySelector('.resource-card-controls');
 for(const node of nodes)card.insertBefore(node,settings);
}
export function operatorAction(r:Room,c:Pick<Controls,'management'|'dispatch'>){
 const key=resourceKey(r), assigned=c.management.resources!.crew[key]?.operator??false;
 const control=button(assigned?'Lepas operator':'Tempatkan operator',()=>c.dispatch({action:'assignCrew',key,role:'operator',assigned:!assigned}));
 control.classList.toggle('resource-assigned',assigned);
 control.dataset.focusKey=`${key}:operator`;
 control.setAttribute('aria-label',`${control.textContent} · ${roomLabel(r)}`);
 control.prepend(gameIcon('operator'));
 return control;
}
export function maintenanceStatus(m:Management,r:Room){
 const state=m.resources;
 if(!state||!canRepair(r))return;
 const job=repairOf(state,r), condition=conditionOf(state,r);
 if(job){
  const status=element('span',undefined,'resource-state is-inactive');
  status.dataset.repairEnds=String(job.ends);
  status.textContent=`Diperbaiki · ${Math.max(0,Math.ceil((job.ends-Date.now())/1000))} dtk`;
  return status;
 }
 if(condition<=REPAIR_WARNING)return element('span',condition===0?'Rusak':`Degradasi · ${condition}%`,'resource-state is-inactive');
}
export function repairAction(r:Room,c:View&Pick<Controls,'openRepair'>,compact=false){
 const quote=repairQuote(c.building,c.management,c.snapshot,r);
 if(!quote)return;
 const control=button(compact?'Perbaiki':`Perbaiki · ${quote.technicians} teknisi · L ${fmt(quote.cost)}`,()=>c.openRepair(r));
 control.classList.add('resource-repair');
 control.dataset.focusKey=`${resourceKey(r)}:repair`;
 control.prepend(gameIcon('technician'));
 return control;
}
function supplyMetric(c:View,k:'power'|'water'|'clean'|'security',label:string){
 const {used,capacity,requested}=c.snapshot;
 const card=metric(k,label,`${fmt(used[k])} / ${fmt(capacity[k])}`,`Terpakai dari kapasitas · ${fmt(requested[k])} dibutuhkan`,used[k],capacity[k]);
 if(requested[k]>capacity[k])card.classList.add('resource-warning');
 return card;
}
function appendPlants(body:HTMLElement,rooms:Room[],c:Controls,k:'power'|'water'){
 const active=rooms.filter(r=>roomActive(c.snapshot,r)).length;
 const metrics=element('div',undefined,'resource-metrics');
 metrics.append(supplyMetric(c,k,k==='power'?'Daya listrik':'Pasokan air'),
  metric(k,k==='power'?'Genset':'Pompa',`${active} / ${rooms.length}`,'Beroperasi dari jumlah terpasang',active,rooms.length));
 body.append(metrics);
 if(!rooms.length)return;
 const cards=element('div',undefined,'resource-grid');
 for(const r of rooms){
  const card=roomCard(r,c);
  const max=providerCapacity(roomType(r.type)!,k,setting(c.management,r).level);
  const actions=element('div',undefined,'resource-actions');
  actions.append(operatorAction(r,c));
  addCardControls(card,line(k==='power'?'Daya tersedia':'Air tersedia',`${roomActive(c.snapshot,r)?Math.ceil(max*conditionOf(c.management.resources!,r)/100):0} / ${max}`),actions);
  cards.append(card);
 }
 body.append(title(k==='power'?'Genset terpasang':'Pompa terpasang',k),cards);
}
function appendPatrol(body:HTMLElement,rooms:Room[],c:Controls,k:'clean'|'security'){
 const metrics=element('div',undefined,'resource-metrics');
 const active=rooms.filter(r=>roomActive(c.snapshot,r)).length;
 metrics.append(supplyMetric(c,k,k==='clean'?'Layanan kebersihan':'Layanan keamanan'),
  metric(k,'Pos layanan',`${active} / ${rooms.length}`,'Aktif dari jumlah terpasang',active,rooms.length));
 body.append(metrics);
 body.append(element('p','Pilih lantai awal dan akhir jangkauan petugas. Untuk fokus di satu lantai, pilih lantai yang sama di kedua kolom.','manage-note'));
 const floors=[...new Set(c.building.cells.map(cell=>cell.f))].sort((a,b)=>a-b);
 const cards=element('div',undefined,'resource-grid');
 for(const r of rooms){
  const card=roomCard(r,c), patrol=patrolOf(c.management.resources!,r);
  const form=element('form',undefined,'resource-form');
  const fields=(['from','to'] as const).map(field=>{
   const label=element('label',field==='from'?'Dari lantai':'Sampai lantai');
   const select=element('select');
   for(const f of floors){
    const option=element('option',floorName(f));
    option.value=String(f);
    select.append(option);
   }
   select.value=String(floors.includes(patrol[field])?patrol[field]:r.f);
   label.append(select);
   form.append(label);
   return select;
  });
  form.append(element('button','Simpan penempatan'));
  form.onsubmit=e=>{
   e.preventDefault();
   void c.dispatch({action:'assignPatrol',key:resourceKey(r),from:Number(fields[0].value),to:Number(fields[1].value)});
  };
  addCardControls(card,form);
  cards.append(card);
 }
 body.append(cards);
}
const stockPages=[
 {id:'orders',label:'Pemesanan'},
 {id:'warehouses',label:'Gudang & dock'},
 {id:'shops',label:'Stok toko'},
] as const;
type StockPage=typeof stockPages[number]['id'];
let stockPage:StockPage='orders';
let selectedTruck=1;
const cargoDraft=new Map<string,number>();
let suggestedProduct:string|undefined;
export function selectStockPage(page:StockPage,product?:string){stockPage=page;suggestedProduct=product;}

function appendStock(body:HTMLElement,rooms:Room[],c:Controls,refresh:()=>void){
 const state=c.management.resources!,{storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const products=stockedProducts(c.building);
 const stockLabel=(sku:string)=>products.find(p=>p.id===sku)?.label
  ??(sku.startsWith('legacy_')?`Pasokan lama · ${GOODS_LABEL[sku.slice(7) as Commodity]??sku}`:sku.replaceAll('_',' '));
 const warehouseRooms=rooms.filter(r=>facility(roomType(r.type)!)?.kind==='storage');
 const stores=rooms.filter(r=>merchandise(r.type));
 const stored=storage.reduce((sum,w)=>sum+Object.values(state.inventory[w.key]??{}).reduce((n,v)=>n+v,0),0);
 const capacity=storage.reduce((sum,w)=>sum+w.capacity,0);
 const incoming=state.orders.reduce((sum,o)=>sum+shipmentQuantity(o),0);
 const truckSlots=docks.length*4;
 const metrics=element('div',undefined,'resource-metrics');
 metrics.append(metric('stock','Gudang aktif',`${fmt(stored)} / ${fmt(capacity)}`,'Unit tersimpan dari kapasitas',stored,capacity),
  metric('truck','Slot truk',`${state.orders.length} / ${truckSlots}`,`${fmt(incoming)} unit dalam pesanan`,state.orders.length,truckSlots));
 const pages=element('nav',undefined,'resource-subnav');
 pages.setAttribute('aria-label','Menu stok');
 for(const page of stockPages){
  const control=button(page.label,()=>{stockPage=page.id;refresh();});
  control.dataset.focusKey='stock:'+page.id;
  control.setAttribute('aria-pressed',String(page.id===stockPage));
  pages.append(control);
 }
 body.append(metrics,pages);
 if(stockPage==='warehouses'){
  const cards=element('div',undefined,'resource-grid');
  for(const r of rooms.filter(r=>r.type==='util_loading_dock')){
   const card=roomCard(r,c);
   const truck=TRUCK_SIZES[setting(c.management,r).level-1];
   addCardControls(card,line('Truk terbesar',`${truck.name} · ${truck.capacity} unit`));
   cards.append(card);
  }
  for(const r of warehouseRooms){
   const card=roomCard(r,c),stock=state.inventory[resourceKey(r)]??{};
   const limit=warehouseCapacity(facilityUnits(facility(roomType(r.type)!)!,setting(c.management,r).level));
   addCardControls(card,metric('stock','Isi gudang',`${fmt(Object.values(stock).reduce((n,v)=>n+v,0))} / ${fmt(limit)}`,'Unit barang'));
   const inventory=element('details',undefined,'resource-card-controls');
   inventory.dataset.disclosure='inventory';
   inventory.append(element('summary','Daftar barang'));
   const goods=Object.entries(stock).filter(([,count])=>count>0);
   for(const [sku,count] of goods)inventory.append(line(stockLabel(sku),fmt(count)));
   if(!goods.length)inventory.append(element('p','Gudang kosong.'));
   card.append(inventory);
   cards.append(card);
  }
  body.append(cards.childElementCount?cards:element('p','Bangun loading dock dan gudang untuk menerima persediaan.','resource-empty'));
  return;
 }
 if(stockPage==='shops'){
  const cards=element('div',undefined,'resource-grid');
  for(const r of stores){
   const card=element('article',undefined,'resource-room');
   card.dataset.roomKey=resourceKey(r);
   const heading=element('header',undefined,'resource-room-head');
   const text=element('div');
   text.append(element('h4',roomType(r.type)!.name),element('small',location(r)));
   heading.append(gameImage(roomType(r.type)!.asset,'resource-room-sprite'),text);
   card.append(heading);
   renderManagedStock(card,r,c);
   cards.append(card);
  }
  body.append(cards.childElementCount?cards:element('p','Belum ada toko yang menggunakan stok.','resource-empty'));
  return;
 }
 if(products.length){
  const orderPanel=element('section',undefined,'resource-room');
  orderPanel.append(title('Siapkan muatan truk','truck'));
  const maxTruck=truckLevel(c.management,docks),free=orderSpace(state,storage);
  const bySku=new Map(products.map(item=>[item.id,item]));
  for(const sku of cargoDraft.keys())if(!bySku.has(sku))cargoDraft.delete(sku);
  selectedTruck=Math.min(selectedTruck,Math.max(1,maxTruck));

  const sizing=element('label','Ukuran truk','resource-truck-size');
  const size=element('select');
  size.setAttribute('aria-label','Ukuran truk');
  for(const [i,truck] of TRUCK_SIZES.entries()){
   const option=element('option',`${truck.name} · ${truck.capacity} unit${i+1>Math.max(1,maxTruck)?` · Dock lv. ${i+1}`:''}`);
   option.value=String(i+1);option.disabled=i+1>Math.max(1,maxTruck);
   size.append(option);
  }
  size.value=String(selectedTruck);
  sizing.append(size);
  orderPanel.append(sizing);
  if(maxTruck<TRUCK_SIZES.length)orderPanel.append(button('Lihat upgrade loading dock',()=>{stockPage='warehouses';refresh();}));

  const needs=stockNeeds(c.building,c.management,c.snapshot,storage);
  if(needs.length){
   const suggestions=element('div',undefined,'resource-needed');
   suggestions.append(element('h4','Stok dibutuhkan sekarang'));
   const labels=element('div',undefined,'resource-needed-list');
   for(const {product,quantity,shops} of needs)labels.append(element('span',`${product.label} · ${fmt(quantity)} unit · ${shops} toko`));
   suggestions.append(labels,button('Isi sesuai kebutuhan',()=>{
    let remaining=Math.min(maximum(),free)-units();
    let budget=c.balance-cost();
    for(const {product,quantity} of needs){
     const old=cargoDraft.get(product.id)??0;
     const allowed=Math.min(quantity-old,remaining,Math.floor(budget/product.price));
     if(allowed>0){cargoDraft.set(product.id,old+allowed);remaining-=allowed;budget-=allowed*product.price;}
    }
    drawCargo();
   }));
   orderPanel.append(suggestions);
  }

  const form=element('form',undefined,'resource-order-form');
  const formFields=element('div',undefined,'resource-form');
  const productLabel=element('label','Barang');
  const select=element('select');
  select.setAttribute('aria-label','Barang');
  for(const item of products){
   const option=element('option',`${item.label} · L ${fmt(item.price)} / unit`);
   option.value=item.id;
   select.append(option);
  }
  if(suggestedProduct&&bySku.has(suggestedProduct))select.value=suggestedProduct;
  select.onchange=()=>{suggestedProduct=select.value;};
  productLabel.append(select);
  const quantityLabel=element('label','Jumlah ditambahkan');
  const quantity=element('input');
  quantity.setAttribute('aria-label','Jumlah ditambahkan');
  quantity.type='number';quantity.min='1';quantity.max='140';quantity.step='1';quantity.value='1';
  quantityLabel.append(quantity);
  const add=button('Tambah ke muatan',()=>{
   const n=Number(quantity.value);
   if(!Number.isSafeInteger(n)||n<1||n>140)return;
   cargoDraft.set(select.value,Math.min(140,(cargoDraft.get(select.value)??0)+n));
   drawCargo();
  });
  formFields.append(productLabel,quantityLabel,add);
  const list=element('div',undefined,'resource-cargo-list');
  const summary=element('div',undefined,'resource-cargo-summary');
  const quote=element('output');
  const status=element('small');
  status.setAttribute('role','status');
  const submit=element('button','Pesan truk');
  let sending=false;
  const maximum=()=>TRUCK_SIZES[selectedTruck-1].capacity;
  const units=()=>[...cargoDraft.values()].reduce((sum,n)=>sum+n,0);
  const cost=()=>[...cargoDraft].reduce((sum,[sku,n])=>sum+n*bySku.get(sku)!.price,0);
  function updateQuote(){
   const load=units(), charge=cost();
   quote.textContent=`${fmt(load)} / ${maximum()} unit · L ${fmt(charge)}`;
   const reason=!docks.length||!storage.length?'Aktifkan loading dock di L1 dan minimal satu gudang.'
    :state.orders.length>=truckSlots?'Semua slot truk sedang terpakai.'
    :load>maximum()?'Muatan melebihi kapasitas truk.'
    :load>free?'Ruang gudang kurang untuk menerima muatan ini.'
    :charge>c.balance?'Saldo belum cukup.'
    :`${fmt(free)} unit ruang gudang tersedia setelah reservasi pesanan.`;
   status.textContent=reason;
   submit.disabled=sending||!load||!docks.length||load>free||load>maximum()||state.orders.length>=truckSlots||charge>c.balance;
  }
  function drawCargo(){
   list.replaceChildren();
   for(const [sku,n] of cargoDraft){
    const item=bySku.get(sku)!;
    const row=element('div',undefined,'resource-cargo-row');
    const label=element('label',item.label);
    const input=element('input');
    input.type='number';input.min='1';input.max='140';input.step='1';input.value=String(n);
    input.setAttribute('aria-label',`Jumlah ${item.label} di muatan`);
    input.onchange=()=>{
     const amount=Number(input.value);
     if(Number.isSafeInteger(amount)&&amount>=1&&amount<=140)cargoDraft.set(sku,amount);
     else input.value=String(cargoDraft.get(sku));
     updateQuote();
    };
    label.append(input);
    const remove=button('Hapus',()=>{cargoDraft.delete(sku);drawCargo();});
    remove.setAttribute('aria-label',`Hapus ${item.label} dari muatan`);
    row.append(label,remove);list.append(row);
   }
   if(!cargoDraft.size)list.append(element('p','Tambahkan barang atau isi muatan sesuai kebutuhan toko.','manage-note'));
   updateQuote();
  }
  size.onchange=()=>{selectedTruck=Number(size.value);updateQuote();};
  form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled)return;
   const cargo=[...cargoDraft].map(([sku,quantity])=>({sku,quantity})),expectedCost=cost();
   sending=true;
   updateQuote();
   cargoDraft.clear();
   try{
    if(!await c.dispatch({action:'orderCargo',size:selectedTruck,cargo,expectedCost})){
     for(const line of cargo)cargoDraft.set(line.sku,line.quantity);
    }
   }finally{sending=false;drawCargo();}
  };
  summary.append(quote,status,submit);
  form.append(formFields,list,summary);
  orderPanel.append(form);
  drawCargo();
  body.append(orderPanel);
 }else body.append(element('p','Bangun toko agar persediaan yang bisa dipesan muncul.','resource-empty'));
 if(state.orders.length){
  const cards=element('div',undefined,'resource-grid');
  for(const order of state.orders){
   const card=element('div',undefined,'resource-room');
   const time=Math.max(0,Math.ceil((order.arrives-Date.now())/1000));
   const truck='size' in order?TRUCK_SIZES[order.size-1]:undefined;
   card.append(element('h4',truck?`Truk ${truck.name.toLowerCase()} · ${shipmentQuantity(order)} unit`:`Truk · ${shipmentQuantity(order)} unit`));
   for(const lineItem of shipmentCargo(order))if(lineItem.quantity)card.append(line(stockLabel(lineItem.sku),`${lineItem.quantity} unit`));
   card.append(element('p',time?`Tiba dalam ${time} detik`:'Menunggu bongkar','resource-state is-inactive'),
    button('Batalkan pesanan',()=>c.dispatch({action:'cancelStock',id:order.id})));
   cards.append(card);
  }
  body.append(title('Truk pasokan','truck'),cards);
 }
 body.append(button('Panduan stok',()=>openGuide('stock')));
}
function appendWaste(body:HTMLElement,rooms:Room[],c:Controls){
 const state=c.management.resources!,{wasteCapacity}=resourceLayout(c.building,c.management,c.snapshot);
 const uncollected=Object.values(state.floorWaste).reduce((n,v)=>n+v,0);
 const metrics=element('div',undefined,'resource-metrics');
 metrics.append(metric('waste','Depo aktif',`${fmt(state.waste)} / ${fmt(wasteCapacity)}`,'Isi dari kapasitas · unit',state.waste,wasteCapacity),
  metric('clean','Sampah di lantai',fmt(uncollected),'Unit menunggu petugas kebersihan'),
  metric('recycle','Daur ulang',fmt(state.recycled),'Unit siap dipakai atau dijual'));
 body.append(metrics);
 const cards=element('div',undefined,'resource-grid');
 for(const r of rooms){
  const card=roomCard(r,c);
  const level=setting(c.management,r).level;
  const limit=r.type===DEPOT?80:r.type===BURNER?20:12;
  card.append(line(r.type===DEPOT?'Kapasitas tampung':'Daya olah per hari',`${limit*level} unit`));
  cards.append(card);
 }
 const guide=button('Panduan sampah',()=>openGuide('waste'));
 if(!rooms.some(r=>r.type===DEPOT)){
  body.append(element('p','Bangun depo agar petugas kebersihan punya tempat menampung sampah.','resource-empty'),cards,guide);
  return;
 }
 const actions=element('div',undefined,'resource-actions');
 actions.append(button('Jadwalkan truk sampah',()=>c.dispatch({action:'haulWaste'}),!wasteCapacity||!state.waste||state.haulAt!==undefined));
 if(state.haulAt!==undefined)body.append(line('Jadwal pengangkutan',state.haulAt>Date.now()?'Truk dalam perjalanan':'Truk menunggu depo aktif'));
 if(state.lastHaul)body.append(line('Pengangkutan terakhir',`${state.lastHaul} unit`));
 if(rooms.some(r=>r.type===RECYCLER)||state.recycled){
  body.append(line('Hasil daur ulang',`${fmt(state.recycled)} unit`));
  actions.append(button(`Jual hasil · L ${fmt(state.recycled*RECYCLED_PRICE)}`,()=>c.dispatch({action:'sellRecycled'}),!wasteCapacity||!state.recycled));
  if(state.recycled)body.append(element('p','Hasil daur ulang dari depo aktif otomatis membantu mengurangi biaya saat kamu memperbaiki unit.','manage-note'));
 }
 body.append(actions,cards,guide);
}
export function renderManagedStock(root:HTMLElement,r:Room,c:View){
 const state=c.management.resources!,f=facility(roomType(r.type)!), goods=merchandise(r.type);
 if(!goods&&f?.kind!=='storage'&&f?.kind!=='loading')return;
 const block=element('div',undefined,'resource-stock');
 if(goods){
  const own=starterLeft(c.management,r), shelf=state.shelf[resourceKey(r)]??0, shared=availableGoods(state,resourceLayout(c.building,c.management,c.snapshot).storage,r.type);
  block.append(line('Barang',goods.products.map(item=>item.label).join(', ')),line('Stok awal tersisa',fmt(own)),line('Barang di rak',fmt(shelf)),line('Persediaan gudang yang cocok',fmt(shared)));
  if(!own&&!shelf)block.append(element('p',shared?'Isi ulang otomatis tersedia.':'Stok habis',shared?'manage-note':'debt-notice'));
 }else if(f.kind==='storage'){
  block.append(line('Kapasitas',`${fmt(warehouseCapacity(facilityUnits(f,setting(c.management,r).level)))} unit`));
 }else block.append(element('p','Truk dipesan dari Kelola → Stok dan logistik.','manage-note'));
 root.append(block);
}
type Panel={id:GameIcon;label:string;summary?:string;note?:string;draw:(root:HTMLElement)=>void};
let selectedPanel:GameIcon='overview';

function crewMetrics(c:Controls){
 const state=c.management.resources!;
 const capacity=crewCapacity(c.building,c.management,r=>roomActive(c.snapshot,r));
 const access=accessCells(c.building,r=>!setting(c.management,r).off);
 const reachable=(r:Room)=>access.has(cellKey(r.x,r.f));
 const deployed=assignedOperators(c.building,state,r=>reachable(r)&&!setting(c.management,r).off,capacity.operator);
 const running={operator:[...deployed].filter(key=>c.snapshot.rooms.get(key)?.active).length,technician:techniciansBusy(state)};
 const metrics=element('div',undefined,'resource-metrics');
 for(const role of ['operator','technician'] as const){
  const assigned=role==='operator'?Object.values(state.crew).filter(crew=>crew.operator).length:running.technician;
  const free=Math.max(0,capacity[role]-assigned);
  const card=metric(role,role==='operator'?'Operator':'Teknisi',`${free} tersedia`,
   role==='operator'?`${assigned} ditugaskan · ${running.operator} aktif · ${capacity.operator} slot`:`${running.technician} memperbaiki · ${capacity.technician} slot`,assigned,capacity[role]);
  if(capacity[role]){
   const slots=element('div',undefined,'resource-staff-slots');
   slots.setAttribute('aria-hidden','true');
   for(let i=0;i<Math.min(12,capacity[role]);i++){
    const slot=element('span',undefined,i<running[role]?'staff-active':i<assigned?'staff-assigned':'staff-available');
    slot.append(gameIcon(role));slots.append(slot);
   }
   if(capacity[role]>12)slots.append(element('small',`+${capacity[role]-12} slot`));
   card.append(slots);
  }
  metrics.append(card);
 }
 return metrics;
}
const disclosureKey=(node:HTMLDetailsElement)=>`${node.closest<HTMLElement>('[data-room-key]')?.dataset.roomKey??''}/${node.dataset.disclosure}`;

export function renderResources(root:HTMLElement,c:Controls,requested?:GameIcon){
 const rooms=c.building.rooms;
 const state=c.management.resources;
 const electric=rooms.filter(r=>r.type===ELECTRICAL);
 const generators=rooms.filter(r=>r.type==='power');
 const pumps=rooms.filter(r=>r.type==='water');
 const logistics=rooms.filter(r=>merchandise(r.type)||['storage','loading'].includes(facility(roomType(r.type)!)?.kind??''));
 const waste=rooms.filter(r=>WASTE_FACILITIES.includes(r.type));
 const refresh=()=>renderResources(root,c);
 const panels:Panel[]=[];
 const add=(id:GameIcon,label:string,group:Room[],note:string,draw:Panel['draw'])=>{
  if(!group.length)return;
  const active=group.filter(r=>roomActive(c.snapshot,r)).length;
  panels.push({id,label,summary:`${active} / ${group.length} aktif`,note,draw});
 };
 if(state){
  add('power','Listrik',[...electric,...generators],'Operator, genset, dan perawatan',body=>{
   body.append(crewMetrics(c));
   if(!electric.length)body.append(element('p','Bangun ruang kelistrikan untuk membuka slot operator dan teknisi.','resource-empty'));
   appendPlants(body,generators,c,'power');
   const cards=element('div',undefined,'resource-grid');
   for(const r of electric)cards.append(roomCard(r,c));
   if(cards.childElementCount)body.append(title('Ruang kelistrikan','operator'),cards);
   const service=rooms.filter(r=>canRepair(r)&&!['power','water'].includes(r.type)&&(conditionOf(state,r)<=REPAIR_WARNING||repairOf(state,r)));
   if(service.length){
    const details=element('details',undefined,'resource-card-controls');
    details.dataset.disclosure='maintenance';
    details.append(element('summary',`Fasilitas perlu perawatan · ${service.length}`));
    for(const r of service){
     const row=element('div',undefined,'resource-maintenance-row');
     row.append(line(roomLabel(r),`${conditionOf(state,r)}%`));
     const repair=repairAction(r,c)??maintenanceStatus(c.management,r);
     if(repair)row.append(repair);
     details.append(row);
    }
    body.append(details);
   }
  });
  add('water','Perairan',pumps,'Pompa dan pasokan air',body=>{
   appendPlants(body,pumps,c,'water');
   body.append(element('p','Pompa membutuhkan operator dan suplai listrik. Slot petugas dikelola di Listrik.','manage-note'));
  });
  for(const [kind,label] of [['clean','Kebersihan'],['security','Keamanan']] as const){
   const group=rooms.filter(r=>r.type===kind);
   add(kind,label,group,'Pos dan jangkauan lantai',body=>appendPatrol(body,group,c,kind));
  }
  add('stock','Stok',logistics,'Pesanan, gudang, dan stok toko',body=>appendStock(body,logistics,c,refresh));
  add('waste','Sampah',waste,'Depo, angkut, dan daur ulang',body=>appendWaste(body,waste,c));
 }else if(logistics.length)panels.push({id:'stock',label:'Stok',summary:'Pasokan harian',note:'Ringkasan pasokan berjalan',draw:c.legacyStock});
 const operational=[...panels];
 panels.unshift({id:'overview',label:'Ringkasan',draw:body=>{
  if(electric.length&&state)body.append(crewMetrics(c));
  if(!operational.length){body.append(element('p','Fasilitas dan toko muncul di pusat kendali setelah selesai dibangun.','resource-empty'));return;}
  const grid=element('div',undefined,'resource-overview');
  for(const panel of operational){
   const control=button('',()=>select(panel.id));
   control.className='resource-overview-card';
   const text=element('span');
   text.append(element('strong',panel.label),element('small',panel.note),element('span',panel.summary,'resource-overview-count'));
   control.append(gameIcon(panel.id),text,element('span','›','resource-chevron'));
   grid.append(control);
  }
  body.append(grid);
 }});
 panels.push({id:'settings',label:'Pengaturan',draw:c.editLayout});
 const select=(id:GameIcon,focus=false)=>{
  renderResources(root,c,id);
  if(focus)root.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
 };
 const previous=root.querySelector<HTMLElement>('[role=tabpanel]');
 const oldScroll=previous?.scrollTop??0;
 const tabsScroll=root.querySelector<HTMLElement>('[role=tablist]')?.scrollLeft??0;
 const open=new Set([...root.querySelectorAll<HTMLDetailsElement>('details[open][data-disclosure]')].map(disclosureKey));
 const oldFocus=document.activeElement;
 const focusKey=oldFocus instanceof HTMLElement&&root.contains(oldFocus)?oldFocus.dataset.focusKey:undefined;
 selectedPanel=requested??selectedPanel;
 const current=panels.find(panel=>panel.id===selectedPanel)??panels[0];
 selectedPanel=current.id;
 const tabs=element('div',undefined,'resource-tabs');
 tabs.setAttribute('role','tablist');
 tabs.setAttribute('aria-label','Manajemen sumber daya');
 const panel=element('section',undefined,'resource-section-body');
 panel.id='resource-panel';
 panel.dataset.panel=current.id;
 panel.setAttribute('role','tabpanel');
 panel.setAttribute('aria-labelledby',`resource-tab-${current.id}`);
 for(const [index,tab] of panels.entries()){
  const control=button('',()=>select(tab.id,true));
  control.id=`resource-tab-${tab.id}`;
  control.dataset.focusKey=control.id;
  control.setAttribute('role','tab');
  control.setAttribute('aria-controls',panel.id);
  control.setAttribute('aria-selected',String(tab.id===current.id));
  control.tabIndex=tab.id===current.id?0:-1;
  control.append(gameIcon(tab.id),element('span',tab.label));
  control.onkeydown=e=>{
   const next=e.key==='ArrowRight'?(index+1)%panels.length:e.key==='ArrowLeft'?(index+panels.length-1)%panels.length
    :e.key==='Home'?0:e.key==='End'?panels.length-1:undefined;
   if(next===undefined)return;
   e.preventDefault();select(panels[next].id,true);
  };
  tabs.append(control);
 }
 current.draw(panel);
 for(const details of panel.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]'))details.open=open.has(disclosureKey(details));
 root.replaceChildren(tabs,panel);
 panel.scrollTop=!requested&&previous?.dataset.panel===current.id?oldScroll:0;
 tabs.scrollLeft=tabsScroll;
 const activeTab=tabs.querySelector<HTMLElement>('[aria-selected=true]');
 if(activeTab){
  const frame=tabs.getBoundingClientRect(), item=activeTab.getBoundingClientRect();
  if(item.right>frame.right)tabs.scrollLeft+=item.right-frame.right+8;
  else if(item.left<frame.left)tabs.scrollLeft-=frame.left-item.left+8;
 }
 if(focusKey){
  for(const node of root.querySelectorAll<HTMLElement>('[data-focus-key]'))if(node.dataset.focusKey===focusKey){node.focus({preventScroll:true});break;}
 }
}
