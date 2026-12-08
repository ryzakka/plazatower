import {ownCurrency,setMoneyText} from './currency-ui';
import {buildingEffects,gameIcon,gameImage,type GameIcon} from './building-ui';
import {openGuide} from './player-guide';
import {inventoryItemIcon} from './inventory-item-icons';
import {accessCells,floorName,key as cellKey,type Building,type Room} from './building';
import {roomType} from './catalog';
import {facility,facilityUnits} from './facilities';
import {providerCapacity,setting,upgradeCost,type Management,type simulate} from './management';
import {
 assignedOperators,autoRepairOn,BURNER,canRepair,combinedInventory,conditionOf,crewCapacity,DEPOT,ELECTRICAL,merchandise,patrolOf,RECYCLED_PRICE,RECYCLER,REPAIR_WARNING,repairOf,repairQuote,techniciansBusy,
 inventoryWarehouses,orderSpace,resourceKey,resourceLayout,roomActive,shipmentCargo,shipmentQuantity,shopStockDetail,stockedProductName,stockedProducts,stockOrderPlan,
 TRUCK_CAPACITY,TRUCKS_PER_DOCK,WASTE_FACILITIES,type InventoryWarehouse,
} from './resources';
import {GOODS_LABEL,type Commodity,type StoreSupply} from './supply-chain';

type View={
 building:Building;
 management:Management;
 snapshot:ReturnType<typeof simulate>;
 liveStores?:Record<string,StoreSupply>;
 dispatch?:(op:Record<string,unknown>)=>Promise<boolean>;
 openStockOrder?:(sku:string)=>void;
 latestWarehouses?:()=>InventoryWarehouse[];
};
type Controls=View&{
 balance:number;
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
 upgradeRoom:(r:Room)=>void;
 toggleRoom:(r:Room)=>void;
 editLayout:(root:HTMLElement)=>void;
 drawPeople:(root:HTMLElement)=>void;
 legacyStock:(root:HTMLElement)=>void;
 openRepair:(r:Room)=>void;
};
const fmt=(n:number)=>n.toLocaleString('id-ID');
const location=(r:Room)=>`${floorName(r.f)} · Blok ${r.x+1}`;
const roomLabel=(r:Room)=>`${roomType(r.type)!.name} · ${location(r)}`;

function element<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,className?:string){
 const el=document.createElement(tag);
 if(text!==undefined)setMoneyText(el,text);
 if(className)el.className=className;
 return el;
}
function line(label:string|HTMLElement,value:string){
 const el=element('div',undefined,'info-row');
 el.append(typeof label==='string'?element('span',label):label,element('strong',value));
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
  button(config.level===3?'Level maksimum':`Tingkatkan · ${ownCurrency().code} ${fmt(cost)}`,()=>c.upgradeRoom(r),config.level===3||c.balance<cost),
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
export function automaticRepairAction(r:Room,c:Pick<Controls,'management'|'dispatch'>){
 const key=resourceKey(r), enabled=autoRepairOn(c.management.resources!,r);
 const control=button(`Perbaikan otomatis · ${enabled?'Aktif':'Nonaktif'}`,()=>c.dispatch({action:'setAutoRepair',key,enabled:!enabled}));
 control.dataset.focusKey=`${key}:autoRepair`;
 control.setAttribute('aria-pressed',String(enabled));
 control.prepend(gameIcon('technician'));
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
 const control=button(compact?'Perbaiki':`Perbaiki · ${quote.technicians} teknisi · ${ownCurrency().code} ${fmt(quote.cost)}`,()=>c.openRepair(r));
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
  actions.append(operatorAction(r,c),automaticRepairAction(r,c));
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
 {id:'warehouses',label:'Gudang & inventaris'},
 {id:'shops',label:'Stok toko'},
] as const;
type StockPage=typeof stockPages[number]['id'];
let stockPage:StockPage='orders',orderSku:string|undefined;
export function selectStockPage(page:StockPage,sku?:string){stockPage=page;orderSku=sku;}

function productLabel(sku:string){
 return stockedProductName(sku)
  ??(sku.startsWith('legacy_')?`Pasokan lama · ${GOODS_LABEL[sku.slice(7) as Commodity]??sku}`:sku.replaceAll('_',' '));
}

function stockIcon(sku:string){
 const image=gameImage(inventoryItemIcon(sku),'stock-item-icon');
 image.loading='lazy';
 image.width=image.height=32;
 return image;
}

function stockName(sku:string,label:HTMLElement=element('span',productLabel(sku))){
 const identity=element('span',undefined,'stock-item-name');
 identity.append(stockIcon(sku),label);
 return identity;
}

function openDiscard(warehouse:Room,sku:string,label:string,count:number,dispatch:NonNullable<View['dispatch']>){
 const dialog=element('dialog',undefined,'manage-dialog inventory-discard');
 const heading=element('h2',`Buang ${label}`);
 heading.id='inventory-discard-title';dialog.setAttribute('aria-labelledby',heading.id);
 const form=element('form');
 const field=element('label','Jumlah unit');
 const quantity=element('input');quantity.type='number';quantity.min='1';quantity.max=String(count);
 quantity.step='1';quantity.required=true;quantity.value='1';field.append(quantity);
 const actions=element('div',undefined,'resource-actions');
 const cancel=button('Batal',()=>dialog.close());
 const submit=element('button','Konfirmasi buang');submit.type='submit';
 const status=element('p',undefined,'manage-note');status.setAttribute('role','status');
 actions.append(cancel,submit);form.append(field,actions,status);
 dialog.append(heading,element('p',`${roomLabel(warehouse)} · ${fmt(count)} unit tersedia`),
  element('p','Barang yang dibuang hilang permanen. Ruang gudang langsung tersedia kembali.','manage-note'),form);
 dialog.oncancel=event=>{if(submit.disabled)event.preventDefault();};
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 form.onsubmit=async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  cancel.disabled=submit.disabled=true;
  status.textContent='Memperbarui inventaris…';
  try{
   if(await dispatch({action:'discardStock',key:resourceKey(warehouse),sku,quantity:quantity.valueAsNumber,expectedCount:count}))
    dialog.close();
   else status.textContent='Barang belum dibuang. Jika jumlahnya berubah, tutup dan buka kembali dari daftar barang.';
  }finally{cancel.disabled=submit.disabled=false;}
 };
 document.getElementById('app')!.append(dialog);
 dialog.showModal();
 quantity.focus();
}

function openMove(sku:string,sourceKey:string,c:View){
 const dispatch=c.dispatch!;
 const read=c.latestWarehouses??(()=>inventoryWarehouses(c.building,c.management,c.snapshot));
 const label=productLabel(sku);
 const dialog=element('dialog',undefined,'manage-dialog inventory-discard inventory-move');
 const heading=element('h2',`Pindahkan ${label}`);
 heading.id='inventory-move-title';dialog.setAttribute('aria-labelledby',heading.id);
 const form=element('form');
 const fromLine=element('p');
 const targetField=element('label','Gudang tujuan');
 const target=element('select');target.required=true;targetField.append(target);
 const field=element('label','Jumlah unit');
 const quantity=element('input');quantity.type='number';quantity.min='1';quantity.step='1';quantity.required=true;quantity.value='1';field.append(quantity);
 const preview=element('div',undefined,'inventory-move-preview');
 const status=element('p',undefined,'manage-note');status.setAttribute('role','status');
 const actions=element('div',undefined,'resource-actions');
 const cancel=button('Batal',()=>dialog.close());
 const submit=element('button','Konfirmasi pindah');submit.type='submit';
 let source:InventoryWarehouse|undefined;
 let destinations:InventoryWarehouse[]=[];
 let busy=false;
 const amount=(w:InventoryWarehouse|undefined)=>w&&Object.hasOwn(w.stock,sku)?w.stock[sku]:0;
 const count=()=>amount(source);
 const destination=()=>destinations.find(w=>w.key===target.value);
 const update=()=>{
  const to=destination(),n=quantity.valueAsNumber;
  const max=Math.min(count(),to?.free??0);
  quantity.max=String(max);quantity.disabled=!max||busy;
  target.disabled=busy||!source?.accessible||!count()||!destinations.some(w=>w.free>0);
  submit.disabled=target.disabled||!max||!quantity.validity.valid||!Number.isSafeInteger(n)||n<1||n>max;
  preview.replaceChildren();
  if(!to)return;
  const valid=!submit.disabled||busy;
  preview.append(line('Ruang kosong tujuan',`${fmt(to.free)} unit`));
  if(valid)preview.append(line('Stok barang di asal sesudah pindah',`${fmt(count()-n)} unit`),
   line('Stok barang di tujuan sesudah pindah',`${fmt(amount(to)+n)} unit`),
   line('Sisa ruang tujuan sesudah pindah',`${fmt(to.free-n)} unit`));
 };
 const load=()=>{
  const selected=target.value,warehouses=read();
  source=warehouses.find(w=>w.key===sourceKey);
  destinations=warehouses.filter(w=>w.active&&w.key!==sourceKey);
  fromLine.textContent=source?`Asal · ${roomLabel(source.room)} · ${fmt(count())} unit`:'Gudang asal sudah tidak tersedia.';
  target.replaceChildren();
  const hint=element('option',destinations.some(w=>w.free>0)?'Pilih gudang tujuan':'Belum ada gudang aktif dengan ruang kosong');
  hint.value='';target.append(hint);
  for(const w of destinations){
   const option=element('option',`${roomLabel(w.room)} · ${fmt(w.free)} ruang kosong`);
   option.value=w.key;option.disabled=!w.free;target.append(option);
  }
  if(destinations.some(w=>w.key===selected))target.value=selected;
  if(source&&!source.accessible)fromLine.textContent+=' · akses terputus';
  update();
 };
 target.onchange=()=>{status.textContent='';update();};
 quantity.oninput=()=>{status.textContent='';update();};
 actions.append(cancel,submit);form.append(targetField,field,preview,actions,status);
 dialog.append(heading,fromLine,form);
 dialog.oncancel=event=>{if(busy)event.preventDefault();};
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 form.onsubmit=async event=>{
  event.preventDefault();
  const to=destination(),origin=source;
  if(submit.disabled||!to||!origin)return;
  const op={action:'moveStock',from:origin.key,to:to.key,sku,quantity:quantity.valueAsNumber,expectedCount:count(),expectedFree:to.free};
  busy=true;cancel.disabled=true;update();
  status.textContent='Memindahkan barang…';
  try{
   if(await dispatch(op)){dialog.close();return;}
   status.textContent='Barang belum dipindahkan. Jumlah stok dan ruang kosong ditampilkan kembali di atas.';
  }finally{busy=false;cancel.disabled=false;if(dialog.open)load();}
 };
 document.getElementById('app')!.append(dialog);
 load();dialog.showModal();if(!target.disabled)target.focus();
}
function inventoryActions(c:View,w:InventoryWarehouse,sku:string,count:number,canMove:boolean){
 const actions=element('div',undefined,'inventory-actions');
 const dispatch=c.dispatch,label=productLabel(sku);
 if(!dispatch)return actions;
 if(canMove&&w.accessible){
  const move=button('Pindahkan',()=>openMove(sku,w.key,c));
  move.setAttribute('aria-label',`Pindahkan ${label} dari ${roomLabel(w.room)}`);
  move.dataset.focusKey=`move:${w.key}:${sku}`;actions.append(move);
 }
 const discard=button('Buang',()=>openDiscard(w.room,sku,label,count,dispatch));
 discard.setAttribute('aria-label',`Buang ${label} dari ${roomLabel(w.room)}`);
 discard.dataset.focusKey=`discard:${w.key}:${sku}`;actions.append(discard);
 return actions;
}
function showWarehouseList(warehouses:InventoryWarehouse[],c:Controls,docks:Room[]){
 const grid=element('div',undefined,'resource-grid');
 const rooms=element('details',undefined,'resource-room inventory-warehouses');
 rooms.dataset.disclosure='warehouses-by-room';
 rooms.append(element('summary','Kapasitas dan pengaturan per gudang'));
 for(const w of warehouses){
  const card=roomCard(w.room,c);
  const inventory=element('details',undefined,'resource-card-controls');inventory.dataset.disclosure='warehouse-items';
  inventory.append(element('summary',`Lihat isi · ${fmt(w.used)} / ${fmt(w.capacity)} unit`),warehouseInventory(w.room,c,warehouses));
  addCardControls(card,inventory);grid.append(card);
 }
 for(const r of docks)grid.append(roomCard(r,c));
 rooms.append(grid);
 return rooms;
}
function drawCombinedInventory(warehouses:InventoryWarehouse[],c:Controls){
 const block=element('section',undefined,'resource-room combined-inventory');
 block.append(title('Inventaris gedung','stock'));
 const products=combinedInventory(warehouses).sort((a,b)=>productLabel(a.sku).localeCompare(productLabel(b.sku),'id-ID'));
 if(!products.length)block.append(element('p','Belum ada barang tersimpan.','manage-note'));
 for(const {sku,total,active,locations} of products){
  const item=element('details',undefined,'inventory-product');
  item.dataset.disclosure='product:'+sku;
  const summary=element('summary');
  const name=element('span');
  name.append(element('strong',productLabel(sku)));
  const summaryText=total>active?`${fmt(active)} di gudang aktif · ${fmt(total-active)} di gudang nonaktif`:`${locations.length} gudang aktif`;
  name.append(element('small',summaryText,total>active?'inventory-inactive':undefined));
  summary.append(stockName(sku,name),element('strong',`${fmt(total)} unit`));item.append(summary);
  const list=element('ul',undefined,'inventory-locations');
  for(const {warehouse:w,count} of locations){
   const row=element('li');
   const details=element('div');
   details.append(element('strong',roomLabel(w.room)),
    element('small',`${fmt(count)} unit · ${w.active?'Aktif':w.accessible?'Nonaktif':'Nonaktif · akses terputus'}`),
    element('small',`${fmt(w.used)} / ${fmt(w.capacity)} unit terisi`));
   row.append(details);
   row.append(inventoryActions(c,w,sku,count,warehouses.some(to=>to.active&&to.key!==w.key&&to.free>0)));
   list.append(row);
  }
  item.append(list);block.append(item);
 }
 return block;
}

function warehouseInventory(warehouse:Room,c:View,warehouses=inventoryWarehouses(c.building,c.management,c.snapshot)){
 const block=element('section',undefined,'resource-stock warehouse-inventory');
 const w=warehouses.find(w=>w.key===resourceKey(warehouse));
 if(!w)return block;
 const items=Object.entries(w.stock).filter(([,count])=>count>0).sort(([a],[b])=>productLabel(a).localeCompare(productLabel(b),'id-ID'));
 block.append(element('h4','Daftar barang'),line('Isi gudang',`${fmt(w.used)} / ${fmt(w.capacity)} unit`));
 if(!items.length){block.append(element('p','Gudang kosong.','manage-note'));return block;}
 const canMove=warehouses.some(to=>to.active&&to.key!==w.key&&to.free>0);
 const list=element('ul',undefined,'inventory-items');
 for(const [sku,count] of items){
  const item=element('li');
  item.append(stockName(sku),element('strong',`${fmt(count)} unit`));
  if(c.dispatch)item.append(inventoryActions(c,w,sku,count,canMove));
  list.append(item);
 }
 block.append(list);
 return block;
}

function appendStockNeeds(body:HTMLElement,c:Controls){
 const plan=stockOrderPlan(c.building,c.management,c.snapshot,c.balance);
 const panel=element('section',undefined,'resource-room resource-stock-needs');
 panel.append(title('Stok habis','stock'));
 if(!plan.empty.length){
  panel.append(element('p','Semua toko yang dibuka masih memiliki stok.','manage-note'));
  body.append(panel);
  return;
 }
 const requested=new Map<string,number>();
 for(const {sku,missing} of plan.needs)if(missing)requested.set(sku,(requested.get(sku)??0)+missing);
 if(requested.size){
  const first=[...requested].slice(0,3).map(([sku,n])=>`${productLabel(sku)} · ${fmt(n)} unit`);
  if(requested.size>first.length)first.push(`+${requested.size-first.length} jenis lainnya`);
  panel.append(element('p',first.join(' / '),'manage-note'));
 }
 const summary=element('details',undefined,'resource-card-controls');
 summary.dataset.disclosure='empty-shops';
 summary.append(element('summary',`${plan.empty.length} toko menunggu stok`));
 const shops=element('ul',undefined,'resource-empty-shops');
 for(const need of plan.needs){
  const item=element('li');
  const goods=merchandise(need.room.type)!;
  const label=productLabel(need.sku);
  item.append(element('strong',roomLabel(need.room)),
   element('span',need.missing?`Butuh ${fmt(need.missing)} unit lagi · saran pesan ${label}`:'Kebutuhan sudah tercakup oleh kiriman'),
   element('small',`Target isi ulang ${fmt(need.target)} unit · ${fmt(need.incoming)} dialokasikan dari kiriman`));
  const alternative=goods.products.filter(product=>product.id!==need.sku).map(product=>product.label);
  if(alternative.length)item.append(element('small',`Alternatif yang cocok: ${alternative.join(', ')}`));
  const openOrder=c.openStockOrder;
  if(need.missing&&openOrder&&stockPage!=='orders')item.append(button(`Pesan ${label}`,()=>openOrder(need.sku)));
  shops.append(item);
 }
 summary.append(shops);
 panel.append(summary,element('p',plan.needed
  ?`${fmt(plan.needed)} unit dibutuhkan untuk mencapai target isi ulang, setelah memperhitungkan kiriman berjalan.`
  :'Kiriman yang sedang berjalan sudah mencukupi kebutuhan toko ini.','manage-note'));
 if(plan.units){
  const review=element('details',undefined,'resource-card-controls resource-order-review');
  review.dataset.disclosure='bulk-review';
  review.append(element('summary','Pesan semua'),line('Pengiriman',`${plan.trucks} truk · ${fmt(plan.units)} unit`));
  for(const item of plan.cargo)review.append(line(stockName(item.sku),`${fmt(item.quantity)} unit`));
  review.append(line('Total',`${ownCurrency().code} ${fmt(plan.cost)}`));
  if(plan.remaining)review.append(element('p',`${fmt(plan.remaining)} unit masih dibutuhkan. Pesanan ini memakai slot, ruang gudang, dan saldo yang tersedia.`,'manage-note'));
  const confirm=button('Konfirmasi pesanan',async()=>{
   confirm.disabled=true;
   try{await c.dispatch({action:'orderAllStock',signature:plan.signature});}
   finally{confirm.disabled=false;}
  });
  confirm.dataset.focusKey='stock:confirmBulk';
  review.append(confirm);
  panel.append(review);
 }else if(plan.needed){
  const reason=!plan.slots?'Tunggu slot truk kosong atau aktifkan loading dock.'
   :!plan.free?'Sediakan ruang di gudang aktif untuk menerima kiriman.':'Saldo lokal belum cukup untuk memesan.';
  panel.append(element('p',reason,'manage-note'));
 }
 body.append(panel);
}
function appendStock(body:HTMLElement,rooms:Room[],c:Controls,refresh:()=>void){
 const state=c.management.resources!,{storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const products=stockedProducts(c.building);
 const stores=rooms.filter(r=>merchandise(r.type));
 const stored=storage.reduce((sum,w)=>sum+Object.values(state.inventory[w.key]??{}).reduce((n,v)=>n+v,0),0);
 const capacity=storage.reduce((sum,w)=>sum+w.capacity,0);
 const incoming=state.orders.reduce((sum,o)=>sum+shipmentQuantity(o),0);
 const truckSlots=docks.length*TRUCKS_PER_DOCK;
 const metrics=element('div',undefined,'resource-metrics');
 metrics.append(metric('stock','Gudang aktif',`${fmt(stored)} / ${fmt(capacity)}`,'Unit tersimpan dari kapasitas',stored,capacity),
  metric('truck','Slot truk',`${state.orders.length} / ${truckSlots}`,`${fmt(incoming)} unit dalam pesanan`,state.orders.length,truckSlots));
 const pages=element('nav',undefined,'resource-subnav');
 pages.setAttribute('aria-label','Menu stok');
 for(const page of stockPages){
  const control=button(page.label,()=>{selectStockPage(page.id);refresh();});
  control.dataset.focusKey='stock:'+page.id;
  control.setAttribute('aria-pressed',String(page.id===stockPage));
  pages.append(control);
 }
 body.append(metrics,pages);
 if(stockPage==='warehouses'){
  const warehouses=inventoryWarehouses(c.building,c.management,c.snapshot);
  const loading=rooms.filter(r=>r.type==='util_loading_dock');
  if(warehouses.length)body.append(drawCombinedInventory(warehouses,c));
  else body.append(element('p','Bangun gudang dan loading dock untuk menerima persediaan.','resource-empty'));
  if(warehouses.length||loading.length)body.append(showWarehouseList(warehouses,c,loading));
  return;
 }
 if(stockPage==='shops'){
  appendStockNeeds(body,c);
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
 if(stores.length)appendStockNeeds(body,c);
 if(products.length){
  const orderPanel=element('section',undefined,'resource-room resource-order-entry');
  orderPanel.append(title('Pesan persediaan','truck'));
  const form=element('form',undefined,'resource-form');
  const itemLabel=element('label','Barang');
  const select=element('select');
  select.setAttribute('aria-label','Barang');
  for(const item of products){
   const option=element('option',`${item.label} · ${ownCurrency().code} ${fmt(item.price)} / unit`);
   option.value=item.id;
   select.append(option);
  }
  if(orderSku&&products.some(p=>p.id===orderSku))select.value=orderSku;
  const selectedItem=element('span',undefined,'stock-item-picker');
  const preview=stockIcon(select.value);
  selectedItem.append(preview,select);
  itemLabel.append(selectedItem);
  const quantityLabel=element('label','Jumlah unit');
  const quantity=element('input');
  quantity.setAttribute('aria-label','Jumlah unit');
  quantity.type='number';quantity.min='1';quantity.step='1';quantity.required=true;
  const free=orderSpace(state,storage);
  const limit=Math.min(100,free,Math.max(0,truckSlots-state.orders.length)*TRUCK_CAPACITY);
  quantity.max=String(Math.max(1,limit));
  quantity.value=String(Math.min(10,Number(quantity.max)));
  quantityLabel.append(quantity);
  const submit=element('button','Pesan barang');
  const quote=element('output');
  const update=()=>{
   const cost=(products.find(p=>p.id===select.value)?.price??0)*Number(quantity.value);
   const trucks=Math.ceil(Number(quantity.value)/TRUCK_CAPACITY);
   setMoneyText(quote,`${trucks} truk · ${ownCurrency().code} ${fmt(cost)}`);
   submit.disabled=!limit||cost>c.balance||!quantity.validity.valid||!quantity.value;
  };
  select.onchange=()=>{
   orderSku=select.value;
   preview.src=import.meta.env.BASE_URL+'assets/'+inventoryItemIcon(select.value);
   update();
  };
  quantity.oninput=update;
  update();
  form.append(itemLabel,quantityLabel,quote,submit);
  form.onsubmit=async e=>{
   e.preventDefault();
   if(submit.disabled)return;
   submit.disabled=true;
   try{await c.dispatch({action:'orderStock',sku:select.value,quantity:Number(quantity.value)});}
   finally{update();}
  };
  orderPanel.append(form,element('p',`Setiap truk mengangkut hingga ${TRUCK_CAPACITY} unit. Satu loading dock aktif menyediakan ${TRUCKS_PER_DOCK} slot.`,'manage-note'));
  if(!storage.length||!docks.length)orderPanel.append(element('p','Aktifkan loading dock di L1 dan minimal satu gudang.','manage-note'));
  else if(!free)orderPanel.append(element('p','Sediakan ruang gudang atau batalkan pesanan yang belum tiba.','manage-note'));
  else if(state.orders.length>=truckSlots)orderPanel.append(element('p','Semua slot truk terpakai. Tunggu pesanan tiba atau tambah loading dock.','manage-note'));
  body.append(orderPanel);
 }else body.append(element('p','Bangun toko agar persediaan yang bisa dipesan muncul.','resource-empty'));
 if(state.orders.length){
  const cards=element('div',undefined,'resource-grid');
  for(const order of state.orders){
   const card=element('div',undefined,'resource-room resource-shipment');
   const time=Math.max(0,Math.ceil((order.arrives-Date.now())/1000));
   card.append(line(`Truk #${order.id}`,`${fmt(shipmentQuantity(order))} unit tersisa`));
   for(const item of shipmentCargo(order))if(item.quantity)card.append(line(stockName(item.sku),`${fmt(item.quantity)} unit`));
   card.append(
    element('p',time?`Tiba dalam ${time} detik`:'Menunggu bongkar','resource-state is-inactive'),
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
  actions.append(button(`Jual hasil · ${ownCurrency().code} ${fmt(state.recycled*RECYCLED_PRICE)}`,()=>c.dispatch({action:'sellRecycled'}),!wasteCapacity||!state.recycled));
  if(state.recycled)body.append(element('p','Hasil daur ulang dari depo aktif otomatis membantu mengurangi biaya saat kamu memperbaiki unit.','manage-note'));
 }
 body.append(actions,cards,guide);
}
export function renderManagedStock(root:HTMLElement,r:Room,c:View){
 const facilityType=facility(roomType(r.type)!);
 if(facilityType?.kind==='storage'){root.append(warehouseInventory(r,c));return;}
 const stock=shopStockDetail(c.building,c.management,c.snapshot,r);
 if(!stock&&facilityType?.kind!=='loading')return;
 const block=element('section',undefined,'resource-stock');
 if(!stock){block.append(element('p','Truk dipesan dari Kelola → Stok → Pemesanan.','manage-note'));root.append(block);return;}
 const {starter,shelf,available,shortage,target,items}=stock;
 const shopStatus=c.snapshot.rooms.get(resourceKey(r));
 const empty=starter+shelf+available===0;
 const incoming=items.reduce((sum,item)=>sum+item.incoming,0);
 const inaccessible=items.reduce((sum,item)=>sum+item.unavailable,0);
 block.append(element('h4','Rincian persediaan'),
  line('Stok siap jual',`${fmt(starter+shelf)} unit · ${fmt(starter)} stok awal + ${fmt(shelf)} di rak`),
  line('Cadangan yang bisa dipakai',`${fmt(available)} unit`));
 if(!shopStatus?.active)block.append(element('p',`Toko belum beroperasi · ${shopStatus?.reason??'tidak aktif'}`,'manage-note'));
 const service=c.liveStores?.[resourceKey(r)];
 if(service?.serviceLimitReached)block.append(element('p','Batas pelayanan hari ini sudah tercapai.','manage-note'));
 if(empty){
  block.append(element('p','Stok habis · belum ada barang yang bisa dijual.','debt-notice'));
  if(inaccessible)block.append(element('p',`${fmt(inaccessible)} unit barang cocok tersimpan di gudang nonaktif. Aktifkan gudangnya untuk memakai stok.`,'manage-note'));
  else if(!stock.activeWarehouses)block.append(element('p','Aktifkan gudang untuk menerima kiriman dan mengisi rak.','manage-note'));
  if(stock.incompatible)block.append(element('p',`${fmt(stock.incompatible)} unit di gudang aktif adalah barang untuk toko lain.`,'manage-note'));
  if(incoming)block.append(element('p',`${fmt(incoming)} unit barang cocok masih dalam pesanan dan dapat dipakai bersama toko lain.`,'manage-note'));
 }else if(!starter&&!shelf)block.append(element('p','Rak bisa diisi ulang otomatis dari gudang aktif.','manage-note'));
 if(shortage)block.append(line(`Kurang dari target ${fmt(target)} unit`,`${fmt(shortage)} unit`));

 const list=element('ul',undefined,'inventory-items stock-compatibility');
 for(const item of items){
  if(item.sku.startsWith('legacy_')&&!item.available&&!item.unavailable&&!item.incoming)continue;
  const row=element('li');
  const count=element('span',`${fmt(item.available)} di gudang aktif`);
  if(item.unavailable)count.append(element('small',`${fmt(item.unavailable)} di gudang nonaktif`));
  if(item.incoming)count.append(element('small',`${fmt(item.incoming)} dipesan`));
  row.append(stockName(item.sku,element('strong',productLabel(item.sku))),count);
  list.append(row);
 }
 block.append(element('p','Barang yang cocok · setiap jenis bisa mengisi rak. Cadangan gudang dipakai bersama toko yang cocok.','manage-note'),list);
 const order=c.openStockOrder;
 if(shortage&&!incoming&&order){
  const item=merchandise(r.type)!.products[0];
  block.append(button(`Pesan ${item.label}`,()=>order(item.id)));
 }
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
function crewHelp(){
 const help=element('aside',undefined,'resource-room resource-crew-help');
 help.append(title('Cara mendapatkan petugas','operator'),
  element('p','Buka Bangun → Ruangan → Utilitas dan pilih Ruang kelistrikan. Hubungkan ruang itu ke lobi dan aktifkan. Setiap level menyediakan 2 slot operator dan 1 slot teknisi.'),
  element('p','Pilih Tempatkan operator pada genset dan pompa. Pompa juga memerlukan listrik dari genset.'),
  element('p',`Hanya genset dan pompa yang aus. Pilih Perbaiki untuk menugaskan teknisi, atau aktifkan Perbaikan otomatis pada unit. Pada kondisi ${REPAIR_WARNING}% atau lebih rendah, teknisi berangkat saat unit terjangkau, teknisi tersedia, dan saldo cukup. Biaya dibayar saat mulai dan unit berhenti selama 30–60 detik.`));
 return help;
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
 const panels:Panel[]=[{id:'housing',label:'Penduduk & Pegawai',note:'Penghuni, tenaga kerja distrik, dan penempatan pegawai',draw:c.drawPeople}];
 const add=(id:GameIcon,label:string,group:Room[],note:string,draw:Panel['draw'])=>{
  if(!group.length)return;
  const active=group.filter(r=>roomActive(c.snapshot,r)).length;
  panels.push({id,label,summary:`${active} / ${group.length} aktif`,note,draw});
 };
 if(state){
  add('power','Listrik',[...electric,...generators],'Operator, genset, dan perawatan',body=>{
   body.append(crewMetrics(c));
   appendPlants(body,generators,c,'power');
   const cards=element('div',undefined,'resource-grid');
   for(const r of electric)cards.append(roomCard(r,c));
   if(cards.childElementCount)body.append(title('Ruang kelistrikan','operator'),cards);
   body.append(crewHelp());
  });
  add('water','Perairan',pumps,'Pompa dan pasokan air',body=>{
   appendPlants(body,pumps,c,'water');
   body.append(crewHelp());
  });
  for(const [kind,label] of [['clean','Kebersihan'],['security','Keamanan']] as const){
   const group=rooms.filter(r=>r.type===kind);
   add(kind,label,group,'Pos dan jangkauan lantai',body=>appendPatrol(body,group,c,kind));
  }
  add('stock','Stok',logistics,'Pesanan, gudang, dan stok toko',body=>appendStock(body,logistics,c,refresh));
  add('waste','Sampah',waste,'Depo, angkut, dan daur ulang',body=>appendWaste(body,waste,c));
 }else if(logistics.length)panels.push({id:'stock',label:'Stok',summary:'Pasokan harian',note:'Ringkasan pasokan berjalan',draw:c.legacyStock});
 const operational=[...panels];
 panels.unshift({id:'overview',label:'Ikhtisar operasional',draw:body=>{
  if(electric.length&&state)body.append(crewMetrics(c));
  if(state&&!electric.length)body.append(crewHelp());
  const grid=element('div',undefined,'resource-overview');
  for(const panel of operational){
   const control=button('',()=>select(panel.id));
   control.className='resource-overview-card';
   const text=element('span');
   text.append(element('strong',panel.label),element('small',panel.note));
   if(panel.summary)text.append(element('span',panel.summary,'resource-overview-count'));
   control.append(gameIcon(panel.id),text,element('span','›','resource-chevron'));
   grid.append(control);
  }
  body.append(grid);
 }});
 panels.push({id:'settings',label:'Prioritas & lantai',draw:c.editLayout});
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
 const groups=[
  {label:'Utilitas',ids:['power','water','clean','security']},
  {label:'Stok & gudang',ids:['stock']},
  {label:'Penduduk & pegawai',ids:['housing']},
  {label:'Pengelolaan',ids:['overview','waste','settings']},
 ];
 const group=groups.find(item=>item.ids.includes(current.id))!;
 const groupTabs=element('nav',undefined,'resource-groups');
 groupTabs.setAttribute('aria-label','Bagian operasional');
 for(const item of groups){
  const available=panels.filter(p=>item.ids.includes(p.id));
  const control=button(item.label,()=>{if(available[0])select(available[0].id);},!available.length);
  control.setAttribute('aria-pressed',String(item===group));
  groupTabs.append(control);
 }
 const visiblePanels=panels.filter(p=>group.ids.includes(p.id));
 const tabs=element('div',undefined,'resource-tabs');
 tabs.setAttribute('role','tablist');
 tabs.setAttribute('aria-label','Manajemen gedung');
 const panel=element('section',undefined,'resource-section-body');
 panel.id='resource-panel';
 panel.dataset.panel=current.id;
 panel.setAttribute('role','tabpanel');
 panel.setAttribute('aria-labelledby',`resource-tab-${current.id}`);
 for(const [index,tab] of visiblePanels.entries()){
  const control=button('',()=>select(tab.id,true));
  control.id=`resource-tab-${tab.id}`;
  control.dataset.focusKey=control.id;
  control.setAttribute('role','tab');
  control.setAttribute('aria-controls',panel.id);
  control.setAttribute('aria-selected',String(tab.id===current.id));
  control.tabIndex=tab.id===current.id?0:-1;
  control.append(gameIcon(tab.id),element('span',tab.label));
  control.onkeydown=e=>{
   const next=e.key==='ArrowRight'?(index+1)%visiblePanels.length:e.key==='ArrowLeft'?(index+visiblePanels.length-1)%visiblePanels.length
    :e.key==='Home'?0:e.key==='End'?visiblePanels.length-1:undefined;
   if(next===undefined)return;
   e.preventDefault();select(visiblePanels[next].id,true);
  };
  tabs.append(control);
 }
 current.draw(panel);
 for(const details of panel.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]'))details.open=open.has(disclosureKey(details));
 root.replaceChildren(groupTabs,tabs,panel);
 tabs.hidden=visiblePanels.length<2;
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
