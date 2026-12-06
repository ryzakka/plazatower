import {openGuide} from './player-guide';
import {floorName,type Building,type Room} from './building';
import {roomType} from './catalog';
import {facility,facilityUnits} from './facilities';
import {providerCapacity,setting,upgradeCost,type Management,type simulate} from './management';
import {
 availableGoods,BURNER,canRepair,conditionOf,crewCapacity,DEPOT,ELECTRICAL,merchandise,patrolOf,RECYCLED_PRICE,RECYCLER,
 resourceKey,resourceLayout,roomActive,starterLeft,stockedProducts,WASTE_FACILITIES,
} from './resources';
import {GOODS_LABEL,warehouseCapacity,type Commodity} from './supply-chain';

type View={building:Building;management:Management;snapshot:ReturnType<typeof simulate>};
type Controls=View&{
 balance:number;
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
 upgradeRoom:(r:Room)=>void;
 toggleRoom:(r:Room)=>void;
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
function section(id:string,title:string,open:boolean){
 const el=element('details',undefined,'resource-section');
 el.dataset.resourceSection=id;
 el.open=open;
 el.append(element('summary',title));
 const body=element('div',undefined,'resource-section-body');
 el.append(body);
 return {el,body};
}
function roomCard(r:Room,c:Controls){
 const card=element('article',undefined,'resource-room');
 const status=c.snapshot.rooms.get(resourceKey(r));
 const condition=conditionOf(c.management.resources!,r);
 const config=setting(c.management,r);
 const cost=upgradeCost(c.management,r);
 const operations=element('div',undefined,'resource-actions');
 operations.append(
  button(config.off?'Aktifkan':'Nonaktifkan',()=>c.toggleRoom(r)),
  button(config.level===3?'Level maksimum':`Tingkatkan · L ${fmt(cost)}`,()=>c.upgradeRoom(r),config.level===3||c.balance<cost),
 );
 card.append(element('h4',roomLabel(r)),element('p',`${status?.reason??'Tidak aktif'} · Level ${config.level}${r.type===ELECTRICAL?'':` · Kondisi ${condition}%`}`),operations);
 return card;
}
function assignment(r:Room,role:'operator'|'technician',c:Controls){
 const key=resourceKey(r), assigned=c.management.resources!.crew[key]?.[role]??false;
 const label=role==='operator'?'operator':'teknisi';
 return button(assigned?`Lepas ${label}`:`Tempatkan ${label}`,()=>c.dispatch({action:'assignCrew',key,role,assigned:!assigned}));
}
function meter(body:HTMLElement,c:View,k:'power'|'water'|'clean'|'security'){
 body.append(line('Terpakai / kapasitas',`${fmt(c.snapshot.used[k])} / ${fmt(c.snapshot.capacity[k])}`),line('Permintaan',fmt(c.snapshot.requested[k])));
}
function appendPlants(body:HTMLElement,rooms:Room[],c:Controls,k:'power'|'water'){
 meter(body,c,k);
 body.append(element('p',k==='power'?'Ruang kelistrikan menyediakan operator dan teknisi. Tempatkan satu operator pada setiap genset yang ingin dijalankan.':'Tempatkan operator pada setiap pompa yang ingin dijalankan dan pastikan ada daya dari genset.','manage-note'));
 body.append(line(k==='power'?'Genset terpasang':'Pompa terpasang',String(rooms.length)));
 for(const r of rooms){
  const card=roomCard(r,c);
  const max=providerCapacity(roomType(r.type)!,k,setting(c.management,r).level);
  card.append(line(k==='power'?'Daya tersedia':'Air tersedia',`${roomActive(c.snapshot,r)?Math.ceil(max*conditionOf(c.management.resources!,r)/100):0} / ${max}`));
  const actions=element('div',undefined,'resource-actions');
  actions.append(assignment(r,'operator',c),assignment(r,'technician',c));
  card.append(actions);
  body.append(card);
 }
}
function appendPatrol(body:HTMLElement,rooms:Room[],c:Controls,k:'clean'|'security'){
 meter(body,c,k);
 body.append(element('p','Pilih lantai awal dan akhir jangkauan petugas. Untuk fokus di satu lantai, pilih lantai yang sama di kedua kolom.','manage-note'));
 const floors=[...new Set(c.building.cells.map(cell=>cell.f))].sort((a,b)=>a-b);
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
  card.append(form);
  body.append(card);
 }
}
function appendStock(body:HTMLElement,rooms:Room[],c:Controls){
 const state=c.management.resources!, {storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const products=stockedProducts(c.building);
 body.append(element('p','Stok awal hanya tersedia sekali. Pesanan dari loading dock masuk ke gudang, lalu toko mengambil barang yang cocok secara otomatis saat rak kosong.','manage-note'),
  button('Panduan stok',()=>openGuide('stock')));
 const stockLabel=(sku:string)=>products.find(p=>p.id===sku)?.label
  ??(sku.startsWith('legacy_')?`Pasokan lama · ${GOODS_LABEL[sku.slice(7) as Commodity]??sku}`:sku.replaceAll('_',' '));
 const warehouseRooms=rooms.filter(r=>facility(roomType(r.type)!)?.kind==='storage');
 const stores=rooms.filter(r=>merchandise(r.type));
 for(const r of rooms.filter(r=>r.type==='util_loading_dock'))body.append(roomCard(r,c));
 for(const r of warehouseRooms){
  const card=roomCard(r,c), stock=state.inventory[resourceKey(r)]??{};
  const limit=warehouseCapacity(facilityUnits(facility(roomType(r.type)!)!,setting(c.management,r).level));
  card.append(line('Isi / kapasitas gudang',`${fmt(Object.values(stock).reduce((n,v)=>n+v,0))} / ${fmt(limit)} unit`));
  for(const [sku,count] of Object.entries(stock))if(count)card.append(line(stockLabel(sku),fmt(count)));
  body.append(card);
 }
 if(products.length){
  const form=element('form',undefined,'resource-form');
  const productLabel=element('label','Barang');
  const select=element('select');
  select.setAttribute('aria-label','Barang');
  for(const item of products){
   const option=element('option',`${item.label} · L ${fmt(item.price)} / unit`);
   option.value=item.id;
   select.append(option);
  }
  productLabel.append(select);
  const quantityLabel=element('label','Jumlah unit');
  const quantity=element('input');
  quantity.setAttribute('aria-label','Jumlah unit');
  quantity.type='number';quantity.min='1';quantity.max='100';quantity.step='1';quantity.value='10';quantity.required=true;
  quantityLabel.append(quantity);
  const submit=element('button');
  submit.textContent='Pesan truk';
  submit.disabled=!storage.length||!docks.length;
  const quote=element('output');
  const update=()=>{quote.textContent=`Total L ${fmt((products.find(p=>p.id===select.value)?.price??0)*Number(quantity.value))}`;};
  select.onchange=quantity.oninput=update;
  update();
  form.append(productLabel,quantityLabel,quote,submit);
  form.onsubmit=async e=>{
   e.preventDefault();
   if(submit.disabled)return;
   submit.disabled=true;
   try{await c.dispatch({action:'orderStock',sku:select.value,quantity:Number(quantity.value)});}
   finally{submit.disabled=!storage.length||!docks.length;}
  };
  body.append(element('h4','Pesan persediaan'),form);
  if(!storage.length||!docks.length)body.append(element('p','Aktifkan loading dock di L1 dan minimal satu gudang untuk memesan barang.','manage-note'));
 }
 if(state.orders.length){
  body.append(element('h4','Truk pasokan'));
  for(const order of state.orders){
   const card=element('div',undefined,'resource-room');
   const time=Math.max(0,Math.ceil((order.arrives-Date.now())/1000));
   card.append(line(stockLabel(order.sku),`${order.quantity} unit · ${time?`${time} dtk menuju gedung`:'Menunggu bongkar'}`),button('Batalkan pesanan',()=>c.dispatch({action:'cancelStock',id:order.id})));
   body.append(card);
  }
 }
 if(stores.length)body.append(element('h4','Persediaan toko'));
 for(const r of stores){
  const card=element('article',undefined,'resource-room');
  card.append(element('h4',roomLabel(r)));
  renderManagedStock(card,r,c);
  body.append(card);
 }
}
function appendWaste(body:HTMLElement,rooms:Room[],c:Controls){
 const state=c.management.resources!,{wasteCapacity}=resourceLayout(c.building,c.management,c.snapshot);
 body.append(element('p','Petugas kebersihan membawa sampah dari lantai tugas ke depo. Atur penempatan mereka di bagian Kebersihan.','manage-note'),
  button('Panduan sampah',()=>openGuide('waste')));
 const uncollected=Object.values(state.floorWaste).reduce((n,v)=>n+v,0);
 body.append(line('Sampah di lantai',`${fmt(uncollected)} unit`),line('Isi / kapasitas depo aktif',`${fmt(state.waste)} / ${fmt(wasteCapacity)} unit`));
 for(const r of rooms){
  const card=roomCard(r,c);
  const level=setting(c.management,r).level;
  const limit=r.type===DEPOT?80:r.type===BURNER?20:12;
  card.append(line(r.type===DEPOT?'Kapasitas tampung':'Daya olah per hari',`${limit*level} unit`));
  body.append(card);
 }
 if(!rooms.some(r=>r.type===DEPOT))return;
 const actions=element('div',undefined,'resource-actions');
 actions.append(button('Jadwalkan truk sampah',()=>c.dispatch({action:'haulWaste'}),!wasteCapacity||!state.waste||state.haulAt!==undefined));
 if(state.haulAt!==undefined)body.append(line('Jadwal pengangkutan',state.haulAt>Date.now()?'Truk dalam perjalanan':'Truk menunggu depo aktif'));
 if(state.lastHaul)body.append(line('Pengangkutan terakhir',`${state.lastHaul} unit`));
 if(rooms.some(r=>r.type===RECYCLER)||state.recycled){
  body.append(line('Hasil daur ulang',`${fmt(state.recycled)} unit`));
  actions.append(button(`Jual hasil · L ${fmt(state.recycled*RECYCLED_PRICE)}`,()=>c.dispatch({action:'sellRecycled'}),!wasteCapacity||!state.recycled));
  const damaged=c.building.rooms.filter(r=>canRepair(r)&&conditionOf(state,r)<100);
  if(damaged.length&&state.recycled&&wasteCapacity){
   const label=element('label','Fasilitas yang diperbaiki');
   const select=element('select');
   for(const r of damaged){
    const option=element('option',roomLabel(r));
    option.value=resourceKey(r);
    select.append(option);
   }
   label.append(select);
   actions.append(label,button('Pakai hasil untuk perbaikan',()=>c.dispatch({action:'reuseRecycled',key:select.value})));
  }
 }
 body.append(actions);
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
export function renderResources(root:HTMLElement,c:Controls,openSections:ReadonlySet<string>){
 const rooms=c.building.rooms;
 const state=c.management.resources!;
 const navigation=element('nav',undefined,'resource-actions resource-navigation');
 navigation.setAttribute('aria-label','Bagian manajemen sumber daya');
 const add=(id:string,title:string,group:Room[],fill:(body:HTMLElement)=>void)=>{
  if(!group.length)return;
  const {el,body}=section(id,title,openSections.has(id));
  fill(body);
  root.append(el);
  navigation.append(button(title,()=>{el.open=true;el.scrollIntoView({block:'start'});}));
 };
 const electric=rooms.filter(r=>r.type===ELECTRICAL);
 const generators=rooms.filter(r=>r.type==='power');
 const pumps=rooms.filter(r=>r.type==='water');
 add('power','Listrik dan petugas',[...generators,...electric],body=>{
  appendPlants(body,generators,c,'power');
  const capacity=crewCapacity(c.building,c.management,r=>roomActive(c.snapshot,r));
  body.append(line('Penempatan operator / slot aktif',`${Object.values(state.crew).filter(x=>x.operator).length} / ${capacity.operator}`),
   line('Penempatan teknisi / slot aktif',`${Object.values(state.crew).filter(x=>x.technician).length} / ${capacity.technician}`));
  if(!electric.length)body.append(element('p','Bangun ruang kelistrikan untuk menempatkan operator dan teknisi.','manage-note'));
  for(const r of electric)body.append(roomCard(r,c));
  const service=rooms.filter(r=>canRepair(r)&&!['power','water',ELECTRICAL].includes(r.type));
  if(electric.length&&service.length){
   body.append(element('h4','Perawatan fasilitas'));
   for(const r of service)body.append(line(roomLabel(r),`${conditionOf(state,r)}%`),assignment(r,'technician',c));
  }
 });
 add('water','Perairan',pumps,body=>appendPlants(body,pumps,c,'water'));
 for(const [kind,label] of [['clean','Kebersihan'],['security','Keamanan']] as const){
  const group=rooms.filter(r=>r.type===kind);
  add(kind,label,group,body=>appendPatrol(body,group,c,kind));
 }
 const logistics=rooms.filter(r=>merchandise(r.type)||['storage','loading'].includes(facility(roomType(r.type)!)?.kind??''));
 add('stock','Stok dan logistik',logistics,body=>appendStock(body,logistics,c));
 const waste=rooms.filter(r=>WASTE_FACILITIES.includes(r.type));
 add('waste','Sampah dan daur ulang',waste,body=>appendWaste(body,waste,c));
 if(navigation.children.length)root.prepend(navigation);
 else root.append(element('p','Fasilitas dan toko akan muncul di sini setelah pembangunan selesai.','manage-note'));
}
