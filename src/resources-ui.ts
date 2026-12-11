import {effectStock} from './building-effect-shop';
import type {BuildingPermit} from './building-permits';
import {renderSupplierCart,stockSearchKey,type SupplierDraft} from './supplier-cart-ui';
import {ownCurrency,setMoneyText} from './currency-ui';
import {buildingEffects,gameIcon,gameImage,iconControl,iconField,iconValue,type GameIcon} from './building-ui';
import {inventoryItemIcon} from './inventory-item-icons';
import {floorName,type Building,type Room} from './building';
import {roomType} from './catalog';
import {patrolStatus} from './patrol-status';
import {crowdPressure,FLOOR_COMFORT_BONUS,WASTE_ALERT_LOAD} from './floor-services';
import {facility,facilityUnits} from './facilities';
import {setInterfacePath} from './interface-navigation';
import {providerOutput,setting,type Management,type simulate} from './management';
import {renderUnitUpgrade,unitUpgrade} from './unit-upgrade-ui';
import {
 autoRepairOn,BURNER,canRepair,combinedInventory,conditionOf,crewCapacity,DEPOT,ELECTRICAL,merchandise,quoteStockCart,RECYCLED_PRICE,RECYCLER,REPAIR_WARNING,repairOf,repairQuote,techniciansBusy,
 inventoryWarehouses,orderSpace,resourceKey,resourceLayout,roomActive,shipmentCargo,shipmentQuantity,shopStockDetail,stockedProductName,stockedProducts,stockOrderPlan,
 TRUCK_CAPACITY,TRUCKS_PER_DOCK,warehouseShipments,WASTE_FACILITIES,type InventoryWarehouse,type StockCartItem,
} from './resources';
import {GOODS_LABEL,type Commodity,type StoreSupply} from './supply-chain';
import {incomingStock,shipmentEta} from './shipment-ui';
import {openStoreDetail,shopTile} from './storefront-ui';
import type {HousingPolicy} from './housing-policy';

type View={
 building:Building;
 management:Management;
 snapshot:ReturnType<typeof simulate>;
 liveStores?:Record<string,StoreSupply>;
 dispatch?:(op:Record<string,unknown>)=>Promise<boolean>;
 openStockOrder?:(sku:string)=>void;
 openRoomSupplier?:(r:Room,recommend?:boolean)=>void;
 openOrders?:()=>void;
 openSupplier?:(items?:StockCartItem[])=>void;
 openStockPolicies?:()=>void;
 counter?:Room;
 editable?:boolean;
 latestWarehouses?:()=>InventoryWarehouse[];
};
type RoomControls=View&{
 balance:number;
 maintenanceMode?:HousingPolicy['maintenance']['mode'];
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
 upgradeRoom:(r:Room,level:number)=>Promise<void>;
 toggleRoom:(r:Room)=>void;
 openRepair:(r:Room)=>void;
};
type Controls=RoomControls&{
 permit?:BuildingPermit;
 editLayout:(root:HTMLElement)=>void;
 drawPeople:(root:HTMLElement)=>void;
 drawShops:(root:HTMLElement)=>void;
 drawApplications?:(root:HTMLElement)=>void;
 drawOperationsOffice:(root:HTMLElement)=>void;
 openWaste:(room?:Room)=>void;
 buildFacility:(id:string)=>void;
 drawMaintenance:(root:HTMLElement)=>void;
 drawPolicy?:(root:HTMLElement)=>void;
 drawHousingRents?:(root:HTMLElement)=>void;
 openInventory:()=>void;
 openShipments:()=>void;
 openManagers:()=>void;
};
type StockControls=RoomControls&{
 openSupplier:(items?:StockCartItem[])=>void;
 legacyStock:(root:HTMLElement)=>void;
 stockSearch:{value:string};
 watchProduct:(update:()=>void)=>void;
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
function stockAction(label:string,icon:GameIcon,open:()=>void,compact=false){
 const control=button(compact?'':label,open);
 control.dataset.focusKey=`stock-action:${icon}`;
 if(compact)return iconControl(control,icon,label);
 control.classList.add('labelled-action');
 control.prepend(gameIcon(icon));
 return control;
}
function title(text:string,icon:GameIcon){
 const header=element('h3',undefined,'resource-heading');
 header.append(gameIcon(icon),element('span',text));
 return header;
}
function metric(icon:GameIcon,label:string,value:string|HTMLElement,detail:string,used?:number,max?:number){
 const card=element('div',undefined,'resource-metric');
 const header=element('div',undefined,'resource-metric-head');
 header.append(gameIcon(icon),element('span',label));
 const amount=element('strong',typeof value==='string'?value:undefined);
 if(typeof value!=='string')amount.append(value);
 card.append(header,amount);
 if(detail)card.append(element('small',detail));
 if(used!==undefined&&max!==undefined&&max>0){
  const meter=element('progress');
  meter.max=max;meter.value=Math.min(used,max);
  meter.setAttribute('aria-label',label);
  card.append(meter);
 }
 return card;
}
function roomCard(r:Room,c:RoomControls){
 const type=roomType(r.type)!;
 const card=element('article',undefined,'resource-room');
 card.dataset.roomKey=resourceKey(r);
 const status=c.snapshot.rooms.get(resourceKey(r));
 const condition=conditionOf(c.management.resources!,r);
 const config=setting(c.management,r);
 const head=element('header',undefined,'resource-room-head');
 const text=element('div');
 text.append(element('h4',type.name),element('small',`${location(r)} · Level ${config.level}`),
  element('span',status?.reason??'Tidak aktif',`resource-state ${status?.active?'is-active':'is-inactive'}`));
 const maintenance=maintenanceStatus(c.management,r);
 if(maintenance&&!status?.repairing)text.append(maintenance);
 if(maintenance&&status?.repairing)text.lastElementChild?.replaceWith(maintenance);
 head.append(gameImage(type.asset,'resource-room-sprite'),text);
 card.append(head);
 const upgrade=unitUpgrade(r,c.management,c.balance,c.editable!==false);
 if(upgrade)card.append(renderUnitUpgrade(upgrade,level=>c.upgradeRoom(r,level)));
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
 operations.append(button(config.off?'Aktifkan':'Nonaktifkan',()=>c.toggleRoom(r),c.editable===false));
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
 control.classList.add('labelled-action');
 control.prepend(gameIcon('assignStaff'));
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
function supplyMetric(c:View,k:'power'|'water',label:string){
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
 if(!rooms.length){
  body.append(button(k==='power'?'Bangun genset':'Bangun ruang pompa',()=>c.buildFacility(k),c.editable===false));
  return;
 }
 const cards=element('div',undefined,'resource-grid');
 for(const r of rooms){
  const card=roomCard(r,c);
  const type=roomType(r.type)!,level=setting(c.management,r).level;
  const boost=c.snapshot.rooms.get(resourceKey(r))?.generatorBoost??0;
  const max=providerOutput(type,k,level,100,boost);
  const current=roomActive(c.snapshot,r)?providerOutput(type,k,level,conditionOf(c.management.resources!,r),boost):0;
  const actions=element('div',undefined,'resource-actions');
  actions.append(operatorAction(r,c));
  if(c.maintenanceMode&&c.maintenanceMode!=='perUnit')
   actions.append(element('small',c.maintenanceMode==='auto'?'Otomatis sesuai kebijakan gedung':'Manual sesuai kebijakan gedung'));
  else actions.append(automaticRepairAction(r,c));
  addCardControls(card,line(k==='power'?'Daya tersedia':'Air tersedia',`${current} / ${max}`));
  if(boost)addCardControls(card,line('Bonus Ruang Kelistrikan',`+${boost}%`));
  addCardControls(card,actions);
  cards.append(card);
 }
 body.append(title(k==='power'?'Genset terpasang':'Pompa terpasang',k),cards);
}
export function renderPatrolDuty(body:HTMLElement,post:Room,c:View&Pick<Controls,'openWaste'|'dispatch'>){
 const {wasteCapacity}=resourceLayout(c.building,c.management,c.snapshot);
 const duty=patrolStatus(c.building,c.management,c.snapshot,post,wasteCapacity);
 const settings=duty.settings;
 const manual=!!settings;
 const floorList=(floors:number[])=>floors.length?floors.map(floorName).join(', '):'—';
 const panel=element('section',undefined,'patrol-duty');
 const facts=element('div',undefined,'patrol-facts');
 facts.append(iconValue('floorRange',`Jangkauan aktif · ${floorList(duty.floors)}`,`${fmt(duty.floors.length)} lantai`));
 panel.append(title(post.type==='clean'?'Petugas kebersihan':'Satpam',post.type==='clean'?'clean':'security'),
  element('small',duty.status,'patrol-state'),facts);
 if(roomActive(c.snapshot,post)&&duty.unreachable.length)facts.append(iconValue('access','Jalur terputus',floorList(duty.unreachable)));
 if(post.type==='clean'){
  facts.append(iconValue('waste','Sampah di jangkauan',`${fmt(duty.backlog)} unit`));
  facts.append(iconControl(button('',()=>c.openWaste(duty.destination)),'waste',duty.destination?'Lihat depo':'Pengelolaan depo'));
 }
 body.append(panel);
 if(c.editable===false){
  facts.append(iconValue(manual?'floorRange':'refresh','Mode patroli',manual?'Lantai khusus':'Otomatis'));
  return;
 }
 const key=resourceKey(post);
 const floors=[...new Set(c.building.cells.map(cell=>cell.f))].sort((a,b)=>a-b);
 const form=element('form',undefined,'patrol-form');
 const modes=element('div',undefined,'patrol-modes');
 modes.setAttribute('role','group');
 modes.setAttribute('aria-label','Mode patroli');
 const radios=(['auto','manual'] as const).map(mode=>{
  const label=element('label');
  const radio=element('input',undefined,'icon-label');
  radio.type='radio';radio.name=`patrol:${key}`;radio.value=mode;
  radio.dataset.focusKey=`patrol:${key}:${mode}`;
  radio.checked=mode===(manual?'manual':'auto');
  label.append(radio,gameIcon(mode==='auto'?'refresh':'floorRange'),mode==='auto'?'Otomatis':'Lantai khusus');
  modes.append(label);
  return radio;
 });
 const range=element('div',undefined,'patrol-range');
 const builtRange=floors.filter(f=>settings&&f>=settings.from&&f<=settings.to);
 const fields=(['from','to'] as const).map(field=>{
  const label=element('label',field==='from'?'Dari':'Sampai');
  const select=element('select');
  select.setAttribute('aria-label',field==='from'?'Dari lantai':'Sampai lantai');
  select.dataset.focusKey=`patrol:${key}:${field}`;
  for(const f of floors)select.add(new Option(floorName(f),String(f)));
  select.value=String((field==='from'?builtRange.at(0):builtRange.at(-1))??post.f);
  label.append(select);range.append(label);
  return select;
 });
 const save=iconControl(element('button'),'accept','Simpan patroli');
 save.type='submit';save.dataset.focusKey=`patrol:${key}:save`;
 form.append(modes,range,save);
 let saving=false;
 const update=()=>{
  const custom=radios[1].checked;
  range.hidden=!custom;
  for(const field of fields)field.disabled=!custom||saving;
  for(const choice of radios)choice.disabled=saving;
  const [from,to]=fields.map(field=>Number(field.value));
  const unchanged=custom?settings?.from===from&&settings.to===to:!settings;
  fields[1].setCustomValidity(custom&&from>to?'Lantai akhir harus sama atau lebih tinggi.':'');
  save.disabled=saving||unchanged;
 };
 form.onchange=update;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(save.disabled)return;
  const [from,to]=fields.map(field=>Number(field.value));
  const assignment=radios[1].checked?{mode:'manual',from,to}:{mode:'auto'};
  saving=true;update();
  try{await c.dispatch({action:'assignPatrol',key,...assignment});}
  finally{saving=false;update();}
 };
 update();panel.append(form);
}

function appendPatrol(body:HTMLElement,rooms:Room[],c:Controls,k:'clean'|'security'){
 const metrics=element('div',undefined,'resource-metrics');
 const active=rooms.filter(r=>roomActive(c.snapshot,r)).length;
 const coverage=[...c.snapshot.floorServices].sort(([a],[b])=>a-b);
 const served=coverage.filter(([,floor])=>floor[k].coverage>0).length;
 const reached=new Set(rooms.flatMap(r=>c.snapshot.rooms.get(resourceKey(r))?.patrolFloors??[]));
 metrics.append(metric('floorRange','Bonus lantai',served?`${fmt(served)} lantai`:'Layanan dasar',`Maks. +${FLOOR_COMFORT_BONUS[k]} per unit`),
  metric(k,'Pos layanan',rooms.length?`${active} / ${rooms.length} aktif`:'0 pos',''));
 body.append(metrics);
 if(rooms.length){
  const cards=element('div',undefined,'resource-grid');
  for(const r of rooms){
   const card=roomCard(r,c),duty=element('div');
   renderPatrolDuty(duty,r,c);
   addCardControls(card,duty);
   cards.append(card);
  }
  body.append(cards);
 }else body.append(button(k==='clean'?'Tambah ruang kebersihan':'Tambah ruang keamanan',()=>c.buildFacility(k),c.editable===false));
 if(coverage.length){
  const floors=element('section',undefined,'resource-grid');
  for(const [f,floor] of coverage){
   const name=c.management.floorNames[f];
   const label=name?`${floorName(f)} · ${name}`:floorName(f);
   const bonus=Math.round(FLOOR_COMFORT_BONUS[k]*floor[k].coverage);
   const issue=k==='clean'&&floor.waste>=WASTE_ALERT_LOAD?`${fmt(floor.waste)} unit sampah menumpuk`:
    k==='security'&&crowdPressure(floor)?'Lantai sedang ramai':undefined;
   const value=bonus?iconValue('relax','Bonus kenyamanan',`+${bonus}`):reached.has(f)?'Dalam jangkauan':'Layanan dasar';
   const card=metric('floorRange',label,value,issue??'');
   if(issue)card.classList.add('resource-warning');
   floors.append(card);
  }
  body.append(title('Kondisi per lantai','floorRange'),floors);
 }
}
export type StockPage='goods'|'warehouses'|'shops'|'orders';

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
 const cancel=iconControl(button('',()=>dialog.close()),'cancel','Batal');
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
 const cancel=iconControl(button('',()=>dialog.close()),'cancel','Batal');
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
 if(!dispatch||c.editable===false)return actions;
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
function showWarehouseList(warehouses:InventoryWarehouse[],c:StockControls){
 const grid=element('div',undefined,'resource-grid inventory-warehouses');
 for(const w of warehouses){
  const card=roomCard(w.room,c);
  const inventory=element('details',undefined,'resource-card-controls');inventory.dataset.disclosure='warehouse-items';
  inventory.append(element('summary',`Lihat isi · ${fmt(w.used)} / ${fmt(w.capacity)} unit`),warehouseInventory(w.room,c,warehouses));
  addCardControls(card,inventory);grid.append(card);
 }
 return grid;
}
function drawCombinedInventory(warehouses:InventoryWarehouse[],c:StockControls){
 const block=element('section',undefined,'inventory-goods');
 const search=element('input');
 search.type='search';search.placeholder='Cari barang';search.value=c.stockSearch.value;
 search.setAttribute('aria-label','Cari barang di inventaris');search.dataset.focusKey='inventory-search';
 const tools=element('div',undefined,'inventory-goods-toolbar');
 const supplier=stockAction('Buka pemasok','orderStock',()=>c.openSupplier());
 supplier.disabled=c.editable===false;
 tools.append(iconField(search,'search'),supplier);
 if(c.openStockPolicies)tools.append(stockAction('Kebijakan stok','policy',c.openStockPolicies,true));
 const grid=element('div',undefined,'store-grid');
 block.append(tools,grid);
 const products=combinedInventory(warehouses).sort((a,b)=>productLabel(a.sku).localeCompare(productLabel(b.sku),'id-ID'));
 const draw=()=>{
  grid.replaceChildren();
  const query=stockSearchKey(search.value.trim());
  for(const {sku,total,active} of products){
   const name=productLabel(sku);
   if(!stockSearchKey(name).includes(query))continue;
   const tile=shopTile({id:`inventory-${sku}`,name,art:inventoryItemIcon(sku),tone:'stock',
    price:total===active?`${fmt(active)} di gudang`:`${fmt(active)} aktif · ${fmt(total-active)} nonaktif`});
   tile.trigger.dataset.focusKey=`inventory:${sku}`;
   tile.trigger.onclick=()=>inspectInventory(sku,tile.trigger,c);
   grid.append(tile.root);
  }
  if(!grid.childElementCount)grid.append(element('p',products.length?'Barang tidak ditemukan.':'Belum ada barang tersimpan.','manage-note'));
 };
 search.oninput=()=>{c.stockSearch.value=search.value;draw();};
 draw();
 return block;
}
function inspectInventory(sku:string,trigger:HTMLElement,c:StockControls){
 const detail=openStoreDetail(trigger,{name:productLabel(sku),art:inventoryItemIcon(sku),tone:'stock'});
 const update=()=>{
  if(!detail.modal.open)return;
  const warehouses=c.latestWarehouses?.()??inventoryWarehouses(c.building,c.management,c.snapshot);
  const stock=combinedInventory(warehouses).find(item=>item.sku===sku);
  const focus=document.activeElement instanceof HTMLElement&&detail.body.contains(document.activeElement)?document.activeElement.dataset.focusKey:undefined;
  detail.body.replaceChildren(line('Gudang aktif',`${fmt(stock?.active??0)} unit`),
   line('Gudang nonaktif',`${fmt((stock?.total??0)-(stock?.active??0))} unit`));
  const list=element('ul',undefined,'inventory-locations');
  for(const {warehouse:w,count} of stock?.locations??[]){
   const row=element('li');
   const info=element('div');
   info.append(element('strong',roomLabel(w.room)),
    element('small',`${fmt(count)} unit · ${w.active?'Aktif':w.accessible?'Nonaktif':'Nonaktif · akses terputus'}`),
    element('small',`${fmt(w.used)} / ${fmt(w.capacity)} unit terisi`));
   row.append(info,inventoryActions(c,w,sku,count,warehouses.some(to=>to.active&&to.key!==w.key&&to.free>0)));
   list.append(row);
  }
  detail.body.append(list);
  if(focus)detail.body.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focus)}"]`)?.focus({preventScroll:true});
 };
 const order=c.openStockOrder;
 if(order&&c.editable!==false&&stockedProducts(c.building).some(item=>item.id===sku))
  detail.actions.append(button('Pesan lagi',()=>{detail.close(false);order(sku);}));
 update();
 c.watchProduct(update);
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

function appendStockNeeds(body:HTMLElement,c:StockControls){
 const plan=stockOrderPlan(c.building,c.management,c.snapshot,c.balance);
 const panel=element('section',undefined,'resource-room resource-stock-needs');
 panel.append(title('Stok habis','shelfStock'));
 if(!plan.empty.length){
  panel.append(element('p','Semua toko yang dibuka masih memiliki stok.','manage-note'));
  body.append(panel);
  return;
 }
 const {storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const counter=c.counter;
 if(counter&&plan.empty.includes(counter)&&(!storage.length||!docks.length)){
  const order=c.management.resources!.orders.find(order=>order.counter===resourceKey(counter));
  panel.append(element('p',order?`${fmt(shipmentQuantity(order))} unit sedang dikirim ke rak kedai.`:'Kedai bisa menerima paket kecil langsung di rak.','manage-note'));
  if(c.editable!==false){
   if(order&&c.openOrders)panel.append(stockAction('Pantau kiriman','truck',c.openOrders));
  }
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
  const alternative=goods.dishMenu?[]:goods.products.filter(product=>product.id!==need.sku).map(product=>product.label);
  if(alternative.length)item.append(element('small',`Alternatif yang cocok: ${alternative.join(', ')}`));
  const openOrder=c.openStockOrder;
  if(need.missing&&goods.dishMenu&&c.openRoomSupplier)item.append(button('Pesan stok',()=>c.openRoomSupplier?.(need.room)));
  else if(need.missing&&openOrder)item.append(button(`Pesan ${label}`,()=>openOrder(need.sku)));
  shops.append(item);
 }
 summary.append(shops);
 panel.append(summary,element('p',plan.needed
  ?`${fmt(plan.needed)} unit masih dibutuhkan setelah memperhitungkan kiriman.`
  :'Kiriman yang sedang berjalan sudah mencukupi kebutuhan toko ini.','manage-note'));
 if(plan.units&&c.editable!==false){
  const use=button('Isi keranjang dari saran',()=>c.openSupplier(plan.cargo));
  use.dataset.focusKey='stock:fillCart';
  panel.append(use,element('small',`${fmt(plan.units)} unit · ${plan.trucks} truk bisa dimasukkan ke keranjang.`,'manage-note'));
 }else if(plan.needed&&c.editable!==false){
  const reason=!docks.length?'Aktifkan loading dock untuk menerima kiriman.'
   :!storage.length?'Aktifkan gudang untuk menyimpan barang.'
   :!plan.slots?'Tunggu slot truk kosong.':!plan.free?'Kosongkan ruang untuk kiriman baru.':'Saldo Lokal belum cukup untuk memesan.';
  panel.append(element('p',reason,'manage-note'));
 }
 body.append(panel);
}
export function renderSupplierStore(body:HTMLElement,c:View&{
 balance:number;
 draft:SupplierDraft;
 dispatch:Controls['dispatch'];
 refreshCart:()=>void;
 openOrders:()=>void;
}){
 const state=c.management.resources;
 const actions=element('div',undefined,'resource-actions');
 actions.append(stockAction('Pantau kiriman','truck',c.openOrders));
 if(c.openStockPolicies)actions.append(stockAction('Kebijakan stok','policy',c.openStockPolicies,true));
 body.append(actions);
 if(!state){
  body.append(element('p','Pemesanan truk tersedia saat sistem stok gedung aktif.','resource-empty'));
  return;
 }
 const products=stockedProducts(c.building);
 if(!products.length){
  body.append(element('p','Bangun toko agar persediaan yang bisa dipesan muncul.','resource-empty'));
  return;
 }
 const {storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const slots=Math.max(0,docks.length*TRUCKS_PER_DOCK-warehouseShipments(state).length);
 const free=orderSpace(state,storage);
 const dock=docks.length?`${slots} slot truk kosong`:'Perlu loading dock aktif';
 const warehouse=storage.length?`${fmt(free)} unit ruang kiriman`:'Perlu gudang aktif';
 const defaultCounter=!!c.counter&&(!docks.length||!storage.length);
 body.append(element('p',defaultCounter?'Paket lobi dikirim langsung ke rak kedai.':`Truk pemasok · ${dock} · ${warehouse}`,'manage-note'));
 const orderPanel=element('section',undefined,'resource-order-entry');
 const warehouses=inventoryWarehouses(c.building,c.management,c.snapshot);
 const stock=new Map(combinedInventory(warehouses).map(item=>[item.sku,item.active]));
 const room=c.building.rooms.find(r=>resourceKey(r)===c.draft.roomKey&&merchandise(r.type));
 if(!room)delete c.draft.roomKey;
 renderSupplierCart(orderPanel,{
  products:products.sort((a,b)=>a.label.localeCompare(b.label,'id-ID')),
  shops:[...new Set(c.building.rooms.filter(room=>merchandise(room.type)).map(room=>room.type))],
  stock,incoming:incomingStock(state.orders),shipmentWaiting:unloadingStatus(c,warehouses),
  room:room&&{type:room.type,label:roomLabel(room)},draft:c.draft,extraAvailable:effectStock(c.management.effects,'truck'),
  counter:c.counter&&{default:defaultCounter},
  quote:(items,useExtra,useCounter)=>quoteStockCart(c.building,c.management,c.snapshot,items,c.balance,useExtra,useCounter?c.counter:undefined),
  checkout:c.dispatch,track:c.openOrders,refresh:c.refreshCart,
 });
 body.append(orderPanel);
}

function unloadingStatus(c:View,warehouses=inventoryWarehouses(c.building,c.management,c.snapshot)){
 if(!c.building.rooms.some(r=>r.type==='util_loading_dock'&&roomActive(c.snapshot,r)))return 'Menunggu loading dock aktif';
 if(!warehouses.some(w=>w.active))return 'Menunggu gudang aktif';
 if(!warehouses.some(w=>w.active&&w.free>0))return 'Menunggu ruang gudang';
 return 'Menunggu bongkar';
}

function shipmentList(c:View,emptyReason?:string){
 const panel=element('section',undefined,'resource-room shipment-panel');
 const orders=c.management.resources!.orders;
 if(!orders.length){
  panel.append(title('Belum ada kiriman','truck'));
  if(emptyReason)panel.append(element('p',emptyReason,'manage-note'));
  return panel;
 }
 panel.append(title(`Kiriman aktif · ${fmt(orders.length)}`,'truck'));
 const waiting=unloadingStatus(c);
 for(const order of [...orders].sort((a,b)=>a.arrives-b.arrives||a.id-b.id)){
  const card=element('details',undefined,'resource-shipment');
  card.dataset.disclosure=`truck:${order.id}`;
  const overview=element('summary');
  const heading=element('span',undefined,'shipment-heading');
  const counter=order.counter&&c.building.rooms.find(room=>resourceKey(room)===order.counter);
  const destination=order.counter?counter?roomLabel(counter):'Rak kedai':'Gudang lewat loading dock';
  heading.append(element('strong',`${order.counter?'Paket lobi':'Truk'} #${order.id}`),
   element('small',`${fmt(shipmentQuantity(order))} unit · ${destination}`));
  overview.append(heading,shipmentEta(order.arrives,order.counter?'Menunggu kedai aktif atau ruang di rak':waiting));
  card.append(overview);
  if(order.extraUnits)card.append(element('small',`Pasokan Ekstra · kapasitas ${TRUCK_CAPACITY+order.extraUnits} unit`,'manage-note'));
  for(const item of shipmentCargo(order))if(item.quantity)card.append(line(stockName(item.sku),`${fmt(item.quantity)} unit`));
  const dispatch=c.dispatch;
  if(dispatch&&c.editable!==false){
   const cancel=button('Batalkan pesanan',()=>dispatch({action:'cancelStock',id:order.id}));
   cancel.dataset.focusKey=`truck:cancel:${order.id}`;
   card.append(cancel);
  }
  panel.append(card);
 }
 return panel;
}

export function renderInventoryStock(body:HTMLElement,c:StockControls,stockPage:StockPage){
 const state=c.management.resources;
 if(!state){
  if(stockPage==='orders')body.append(element('p','Pelacakan kiriman tersedia saat sistem persediaan gedung aktif.','resource-empty'));
  else c.legacyStock(body);
  return;
 }
 const rooms=c.building.rooms,{storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const metrics=element('div',undefined,'resource-metrics');
 if(stockPage==='goods'||stockPage==='warehouses'){
  const stored=storage.reduce((sum,w)=>sum+Object.values(state.inventory[w.key]??{}).reduce((n,v)=>n+v,0),0);
  const capacity=storage.reduce((sum,w)=>sum+w.capacity,0);
  metrics.append(metric('warehouse','Gudang aktif',`${fmt(stored)} / ${fmt(capacity)} unit`,
   `${fmt(orderSpace(state,storage))} unit ruang bebas untuk kiriman`,stored,capacity));
  body.append(metrics);
 }
 if(state.relocationStock&&stockPage==='goods'){
  const reserve=element('details',undefined,'permit-archive-summary');
  const entries=Object.entries(state.relocationStock);
  const count=entries.reduce((sum,[,quantity])=>sum+quantity,0);
  reserve.append(element('summary',`Cadangan relokasi · ${fmt(count)} unit`),
   element('p','Stok akan masuk secara otomatis ketika gudang aktif memiliki ruang.'));
  const list=element('ul');
  for(const [sku,quantity] of entries)list.append(element('li',`${productLabel(sku)} · ${fmt(quantity)}`));
  reserve.append(list);
  body.append(reserve);
 }
 if(stockPage==='goods'){
  body.append(drawCombinedInventory(inventoryWarehouses(c.building,c.management,c.snapshot),c));
  return;
 }
 if(stockPage==='warehouses'){
  const warehouses=inventoryWarehouses(c.building,c.management,c.snapshot);
  if(c.openStockPolicies)body.append(stockAction('Kebijakan stok','policy',c.openStockPolicies,true));
  body.append(element('p','Gudang aktif menyimpan barang untuk toko. Buka isi gudang untuk memeriksa atau memindahkan barang.','manage-note'));
  if(!warehouses.length)body.append(element('p','Bangun gudang untuk menyimpan persediaan.','resource-empty'));
  else body.append(showWarehouseList(warehouses,c));
  return;
 }
 if(stockPage==='shops'){
  if(c.openStockPolicies)body.append(stockAction('Kebijakan stok','policy',c.openStockPolicies,true));
  appendStockNeeds(body,c);
  const cards=element('div',undefined,'resource-grid');
  for(const r of rooms.filter(room=>merchandise(room.type))){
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
 const truckSlots=docks.length*TRUCKS_PER_DOCK;
 if(truckSlots)metrics.append(metric('dock','Slot truk kosong',`${fmt(Math.max(0,truckSlots-warehouseShipments(state).length))} / ${fmt(truckSlots)}`,''));
 if(metrics.childElementCount)body.append(metrics);
 const links=element('div',undefined,'resource-actions');
 if(c.editable!==false)links.append(stockAction('Pesan stok','orderStock',()=>c.openSupplier()));
 if(c.openStockPolicies)links.append(stockAction('Kebijakan stok','policy',c.openStockPolicies,true));
 body.append(links);
 const loading=rooms.filter(r=>r.type==='util_loading_dock');
 const emptyReason=c.counter?'Paket lobi yang dipesan akan muncul di sini.'
  :docks.length?undefined:loading.length?'Aktifkan loading dock untuk menerima barang.':'Bangun loading dock untuk menerima barang.';
 body.append(shipmentList(c,emptyReason));
 if(loading.length){
  const dockSection=element('section',undefined,'inventory-docks');
  dockSection.append(title('Loading dock','dock'));
  const grid=element('div',undefined,'resource-grid');
  for(const r of loading)grid.append(roomCard(r,c));
  dockSection.append(grid);
  body.append(dockSection);
 }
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
 if(!rooms.some(r=>r.type===DEPOT)){
  body.append(button('Bangun depo sampah',()=>c.buildFacility(DEPOT),c.editable===false),cards);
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
 body.append(actions,cards);
}
export function renderManagedStock(root:HTMLElement,r:Room,c:View){
 const facilityType=facility(roomType(r.type)!);
 if(facilityType?.kind==='storage'){root.append(warehouseInventory(r,c));return;}
 if(facilityType?.kind==='loading'){
  const panel=shipmentList(c);
  const docks=resourceLayout(c.building,c.management,c.snapshot).docks;
  const slots=docks.length*TRUCKS_PER_DOCK;
  panel.insertBefore(line('Slot truk seluruh gedung',`${warehouseShipments(c.management.resources!).length} / ${slots}`),panel.children[1]);
  const open=c.openSupplier;
  if(open)panel.append(button('Pesan stok manual',()=>open()));
  root.append(panel);
  return;
 }
 const stock=shopStockDetail(c.building,c.management,c.snapshot,r);
 if(!stock)return;
 const block=element('section',undefined,'resource-stock');
 const {starter,shelf,available,shortage,target,items}=stock;
 const shopStatus=c.snapshot.rooms.get(resourceKey(r));
 const empty=starter+shelf+available===0;
 const incoming=items.reduce((sum,item)=>sum+item.incoming,0);
 const inaccessible=items.reduce((sum,item)=>sum+item.unavailable,0);
 block.append(element('h4','Persediaan toko'),
  line('Stok siap jual',`${fmt(starter+shelf)} unit · ${fmt(starter)} stok awal + ${fmt(shelf)} di rak`),
  line('Cadangan di gudang aktif',`${fmt(available)} unit`),line('Barang dalam kiriman',`${fmt(incoming)} unit`));
 if(incoming){
  const skus=new Set(items.filter(item=>item.incoming>0).map(item=>item.sku));
  const matching=c.management.resources!.orders.filter(order=>shipmentCargo(order).some(item=>item.quantity&&skus.has(item.sku)));
  const next=[...matching].sort((a,b)=>a.arrives-b.arrives)[0];
  const eta=element('div',undefined,'info-row');
  if(next){
   eta.append(element('span',next.counter?'Paket lobi':'Kiriman terdekat'),shipmentEta(next.arrives,next.counter?'Menunggu ruang di rak':unloadingStatus(c)));
   block.append(eta);
  }
 }
 const open=c.editable===false?undefined:c.openRoomSupplier,track=c.openOrders;
 const lobby=c.counter===r&&(!stock.activeWarehouses||!resourceLayout(c.building,c.management,c.snapshot).docks.length);
 if(open||incoming&&track){
  const actions=element('div',undefined,'resource-actions stock-supply-actions');
  if(open)actions.append(stockAction(lobby?'Pesan paket lobi':'Pesan stok',lobby?'lobbyParcel':'orderStock',()=>open(r,empty)));
  if(incoming&&track)actions.append(stockAction('Pantau kiriman','truck',track,true));
  block.append(actions);
 }
 if(!shopStatus?.active)block.append(element('p',`Toko belum beroperasi · ${shopStatus?.reason??'tidak aktif'}`,'manage-note'));
 const service=c.liveStores?.[resourceKey(r)];
 if(service?.serviceLimitReached)block.append(element('p','Batas pelayanan hari ini sudah tercapai.','manage-note'));
 if(empty){
  block.append(element('p','Stok habis · belum ada barang yang bisa dijual.','debt-notice'));
  if(inaccessible)block.append(element('p',`${fmt(inaccessible)} unit barang cocok tersimpan di gudang nonaktif. Aktifkan gudangnya untuk memakai stok.`,'manage-note'));
  else if(!stock.activeWarehouses&&!lobby)block.append(element('p','Gudang aktif diperlukan untuk menerima kiriman truk.','manage-note'));
  if(stock.incompatible)block.append(element('p',`${fmt(stock.incompatible)} unit di gudang aktif adalah barang untuk toko lain.`,'manage-note'));
 }else if(!starter&&!shelf&&!stock.dishMenu)block.append(element('p','Rak bisa diisi ulang otomatis dari gudang aktif.','manage-note'));
 if(shortage)block.append(line(`Kurang dari target ${fmt(target)} unit`,`${fmt(shortage)} unit`));

 const list=element('ul',undefined,'inventory-items stock-compatibility');
 for(const item of items){
  if((stock.dishMenu||item.sku.startsWith('legacy_'))&&!item.available&&!item.unavailable&&!item.incoming)continue;
  const row=element('li');
  const count=element('span',`${fmt(item.available)} di gudang aktif`);
  if(item.unavailable)count.append(element('small',`${fmt(item.unavailable)} di gudang nonaktif`));
  if(item.incoming)count.append(element('small',`${fmt(item.incoming)} dipesan`));
  row.append(stockName(item.sku,element('strong',productLabel(item.sku))),count);
  list.append(row);
 }
 if(list.childElementCount){
  const details=element('details',undefined,'resource-card-controls');
  details.dataset.disclosure='compatible-stock';
  details.append(element('summary','Barang cocok'),element('small',stock.dishMenu?'Satu porsi dipakai per transaksi.':'Cadangan gudang dipakai bersama toko yang cocok.','manage-note'),list);
  block.append(details);
 }
 const order=c.openStockOrder;
 if(c.editable!==false&&!open&&shortage&&!incoming&&order){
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
 const running={operator:[...c.snapshot.rooms.values()].filter(status=>status.operatorPost&&status.active).length,technician:techniciansBusy(state)};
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
const operationGroups=[
 {label:'Utilitas',panels:['power','water']},
 {label:'Layanan lantai',panels:['clean','security','waste']},
 {label:'Petugas gedung',panels:['operator']},
 {label:'Lantai',panels:['settings']},
] as const;
const housingPanels=['lease','housing','housingRents'] as const;
const disclosureKey=(node:HTMLDetailsElement)=>`${node.closest<HTMLElement>('[data-room-key]')?.dataset.roomKey??''}/${node.dataset.disclosure}`;

export function renderResources(root:HTMLElement,c:Controls,requested?:GameIcon){
 const rooms=c.building.rooms;
 const state=c.management.resources;
 const electric=rooms.filter(r=>r.type===ELECTRICAL);
 const generators=rooms.filter(r=>r.type==='power');
 const pumps=rooms.filter(r=>r.type==='water');
 const waste=rooms.filter(r=>WASTE_FACILITIES.includes(r.type));
 const panels:Panel[]=[
  {id:'technician',label:'Perawatan',draw:c.drawMaintenance},
  {id:'operator',label:'Kantor Operasional',note:'Penugasan operator',draw:c.drawOperationsOffice},
  {id:'housing',label:c.permit==='housing'?'Penghuni':'Penduduk & Pegawai',draw:c.drawPeople},
  {id:'business',label:c.permit==='housing'?'Usaha pendukung':'Gerai',draw:c.drawShops},
 ];
 if(c.drawApplications)panels.push({id:'lease',label:'Kontrak masuk',draw:c.drawApplications});
 if(c.drawPolicy)panels.push({id:'housingPolicy',label:'Kebijakan gedung',note:'Aturan operasional dan layanan gedung',draw:c.drawPolicy});
 if(c.drawHousingRents)panels.push(
  {id:'housingRents',label:'Tarif Sewa',note:'Tarif standar per jenis dan tarif khusus per unit',draw:c.drawHousingRents},
 );
 const add=(id:GameIcon,label:string,group:Room[],note:string,draw:Panel['draw'])=>{
  const active=group.filter(r=>roomActive(c.snapshot,r)).length;
  panels.push({id,label,summary:group.length?`${active} / ${group.length} aktif`:id==='clean'||id==='security'?'Layanan dasar':'Belum dibangun',note,draw});
 };
 if(state){
  add('power','Listrik',[...electric,...generators],'Operator, genset, dan perawatan',body=>{
   appendPlants(body,generators,c,'power');
   const cards=element('div',undefined,'resource-grid');
   for(const r of electric)cards.append(roomCard(r,c));
   if(cards.childElementCount)body.append(title('Ruang kelistrikan','power'),cards);
  });
  add('water','Air',pumps,'Pompa dan pasokan air',body=>appendPlants(body,pumps,c,'water'));
  for(const [kind,label] of [['clean','Kebersihan'],['security','Keamanan']] as const){
   const group=rooms.filter(r=>r.type===kind);
   add(kind,label,group,'Peningkatan kualitas per lantai',body=>appendPatrol(body,group,c,kind));
  }
  add('waste','Sampah',waste,'Depo, angkut, dan daur ulang',body=>appendWaste(body,waste,c));
 }
 panels.push({id:'settings',label:'Prioritas & tema',note:'Distribusi utilitas dan nama lantai',draw:c.editLayout});
 panels.unshift({id:'overview',label:'Ikhtisar operasional',draw:body=>{
  const sections=[
   ...operationGroups.map(group=>({label:group.label,entries:[
    ...panels.filter(panel=>group.panels.some(id=>id===panel.id)).map(panel=>({...panel,open:()=>select(panel.id)})),
    ...(group.label==='Petugas gedung'?[{id:'neighbors' as const,label:'Manajer',note:'Efek dan penugasan',open:c.openManagers}]:[]),
   ]})),
   ...(c.permit==='mall'?[]:[{label:c.permit==='housing'?'Usaha pendukung':'Penghuni & usaha',entries:[
    {id:c.permit==='housing'?'business' as const:'housing' as const,label:c.permit==='housing'?'Gerai pendukung':'Penduduk & Pegawai',
     note:c.permit==='housing'?'Status gerai dan pegawai':'Penghuni dan tenaga kerja',open:()=>select(c.permit==='housing'?'business':'housing')},
   ]}]),
   {label:'Pasokan',entries:[
    {id:'shelfStock' as const,label:'Stok toko',note:'Rak, barang, dan gudang',open:c.openInventory},
    {id:'truck' as const,label:'Kiriman',note:'Paket lobi, truk, dan loading dock',open:c.openShipments},
   ]},
  ];
  for(const group of sections){
   if(!group.entries.length)continue;
   const section=element('section',undefined,'resource-overview-group');
   const grid=element('div',undefined,'resource-overview');
   for(const entry of group.entries){
    const control=button('',entry.open);
    control.className='resource-overview-card';
    control.dataset.focusKey='operational:'+entry.id;
    const text=element('span');
    text.append(element('strong',entry.label),element('small',entry.note));
    if('summary' in entry&&entry.summary)text.append(element('span',entry.summary,'resource-overview-count'));
    const arrow=element('span','›','resource-chevron');
    arrow.setAttribute('aria-hidden','true');
    control.append(gameIcon(entry.id),text,arrow);
    grid.append(control);
   }
   section.append(element('h3',group.label),grid);
   if(state&&group.entries.some(entry=>entry.id==='operator'))section.append(crewMetrics(c));
   body.append(section);
  }
 }});

 const select=(id:GameIcon,focus=false)=>{
  renderResources(root,c,id);
  if(focus)root.querySelector<HTMLButtonElement>('[role=tablist]:not([hidden]) [aria-selected="true"],.resource-subpage button')?.focus();
 };
 const previous=root.querySelector<HTMLElement>('[role=tabpanel]');
 const oldScroll=previous?.scrollTop??0;
 const tabsScroll=root.querySelector<HTMLElement>('[role=tablist]')?.scrollLeft??0;
 const open=new Set([...root.querySelectorAll<HTMLDetailsElement>('details[open][data-disclosure]')].map(disclosureKey));
 const oldFocus=document.activeElement;
 const focusKey=oldFocus instanceof HTMLElement&&root.contains(oldFocus)?oldFocus.dataset.focusKey:undefined;
 const application=oldFocus instanceof HTMLElement?oldFocus.closest<HTMLElement>('[data-application]')?.dataset.application:undefined;
 selectedPanel=requested??selectedPanel;
 const current=panels.find(panel=>panel.id===selectedPanel)??panels[0];
 selectedPanel=current.id;
 const policies=current.id==='housingPolicy';
 const housing=c.permit==='housing'&&housingPanels.some(id=>id===current.id);
 const mall=c.permit==='mall'&&current.id==='business';
 const group=operationGroups.find(group=>group.panels.some(id=>id===current.id));
 const related=housing?housingPanels:group?.panels??[current.id];
 const visiblePanels=related.flatMap(id=>panels.filter(panel=>panel.id===id));
 const dialog=root.closest<HTMLDialogElement>('dialog');
 if(dialog)setInterfacePath(dialog,housing?['Hunian',current.label]:mall||policies||current.id==='technician'||current.id==='overview'?[]:['Operasional',...(group?[group.label]:[]),current.label]);
 const header=element('div',undefined,'resource-subpage');
 if(!housing&&!mall&&!policies&&current.id!=='overview'&&current.id!=='technician'){
  const back=button('',()=>{
   select('overview');
   root.querySelector<HTMLButtonElement>(`[data-focus-key="operational:${current.id}"]`)?.focus();
  });
  header.append(iconControl(back,'back','Kembali ke Operasional'));
 }
 const tabs=element('div',undefined,housing?'resource-tabs housing-resource-tabs':'resource-tabs');
 tabs.setAttribute('role','tablist');
 tabs.setAttribute('aria-label',housing?'Hunian':group?.label??'Operasional gedung');
 const panel=element('section',undefined,'resource-section-body');
 panel.id='resource-panel';
 panel.dataset.panel=current.id;
 panel.setAttribute('role','tabpanel');
 if(visiblePanels.length>1)panel.setAttribute('aria-labelledby',`resource-tab-${current.id}`);
 else panel.setAttribute('aria-label',current.label);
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
 for(const details of panel.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]'))details.open=details.open||open.has(disclosureKey(details));
 root.replaceChildren(...(header.childElementCount?[header]:[]),tabs,panel);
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
  const controls=[...root.querySelectorAll<HTMLElement>('[data-focus-key]')];
  const match=controls.find(node=>node.dataset.focusKey===focusKey&&
   (!application||node.closest<HTMLElement>('[data-application]')?.dataset.application===application));
  if(match&&!match.matches(':disabled'))match.focus({preventScroll:true});
  else if(application)(panel.querySelector<HTMLElement>('.people-application-actions button:not(:disabled)')??activeTab)?.focus({preventScroll:true});
 }
}
