import {floorName,type Building,type Room} from './building';
import {gameIcon,type GameIcon} from './building-ui';
import {roomType} from './catalog';
import {localMoney,setMoneyText} from './currency-ui';
import type {Economy} from './economy';
import {disclosure,save,select} from './housing-policy-ui';
import {MALL_GROUPS,MALL_RESTOCK_LEVELS,MALL_SHIFTS,STOCKOUT_MODES,mallPolicyAt,mallUnitPolicy,starterMallCounter,type MallPolicy} from './mall-policy';
import {roomKey,type Management} from './management';
import {managerAutomation} from './manager-catalog';
import {merchandise,orderSpace,resourceLayout,roomActive,stockOrderPlan,TRUCKS_PER_DOCK,warehouseShipments,type ResourceSnapshot} from './resources';
import {roomProfile,type MarketGroup} from './room-profile';
import './mall-policy.css';

type Controls={building:Building;management:Management;economy:Economy;snapshot:ResourceSnapshot;balance:number;
 editable:boolean;dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
 openSupplier:()=>void;openOrders:()=>void;openWarehouses:()=>void;openShops:()=>void;openManagers:()=>void};
const groups=Object.entries(MALL_GROUPS);
const shifts=Object.entries(MALL_SHIFTS);
const stockModes=Object.entries(STOCKOUT_MODES);
const agencyOptions=[['all','Semua kategori'],['none','Tenaga kerja distrik'],...groups] as const;
const stockEffects={
 open:'Toko tetap buka sesuai jadwal. Penjualan menunggu stok yang bisa dijual.',
 immediate:'Toko langsung masuk siaga saat stok habis.',
 hour:'Toko masuk siaga setelah kehabisan stok selama 1 jam virtual.',
};
let focusedRoom:string|undefined,selectedRoom:string|undefined,stockFocused=false,agencyFocused=false;
let selectedGroup:MarketGroup='food';
export function focusMallPolicy(room:Room){focusedRoom=roomKey(room);}
export function focusMallStock(){stockFocused=true;}
export function focusMallAgency(){agencyFocused=true;}

function text<K extends keyof HTMLElementTagNameMap>(tag:K,label:string,className=''){
 const element=document.createElement(tag);
 setMoneyText(element,label);
 element.className=className;
 return element;
}
function pending(card:HTMLDetailsElement,day:number,label='Aturan baru'){
 card.querySelector('.housing-summary-label')?.append(text('small',`Mulai H${day} · ${label}`,'mall-policy-pending'));
}

function shortcut(icon:GameIcon,label:string,status:string,open:()=>void){
 const button=text('button','','mall-stock-link secondary');
 button.type='button';button.onclick=open;button.dataset.focusKey=`stock-policy:${icon}`;
 const copy=text('span','');
 copy.append(text('strong',label),text('small',status));
 button.append(gameIcon(icon),copy);
 return button;
}

function stockLogistics(c:Controls){
 const state=c.management.resources;
 const {storage,docks}=resourceLayout(c.building,c.management,c.snapshot);
 const slots=Math.max(0,docks.length*TRUCKS_PER_DOCK-(state?warehouseShipments(state).length:0));
 const free=state?orderSpace(state,storage):0;
 const dockStatus=!docks.length?'Perlu dock aktif':slots?`${slots} slot truk kosong`:'Slot truk penuh';
 const warehouseStatus=!storage.length?'Perlu gudang aktif':free?`${free.toLocaleString('id-ID')} unit untuk kiriman baru`:'Ruang kiriman habis';
 return {state,storage,docks,slots,free,dockStatus,warehouseStatus};
}

function orderStatus(c:Controls,policy:Readonly<MallPolicy>,shops:Room[],spent:number,logistics:ReturnType<typeof stockLogistics>){
 const {state,storage,docks,slots,free}=logistics;
 if(!state)return 'Sistem persediaan belum aktif';
 if(!shops.length)return 'Belum ada toko yang memakai stok';
 if(!managerAutomation(c.management.managers,'restock'))return 'Perlu manajer dengan kemampuan pemesanan stok aktif';
 const allowed=(room:Room)=>policy.units[roomKey(room)]?.restock!==false;
 if(!shops.some(allowed))return 'Semua toko dikecualikan';
 if(!shops.some(room=>allowed(room)&&roomActive(c.snapshot,room)))return 'Belum ada toko aktif yang mengikuti aturan';
 const budget=policy.restock?.budget;
 if(budget===0)return 'Dijeda · Anggaran harian 0';
 if(budget!=null&&spent>=budget)return 'Anggaran otomatis hari ini habis';
 if(!docks.length||!storage.length)return `Perlu ${[!docks.length?'loading dock aktif':'',!storage.length?'gudang aktif':''].filter(Boolean).join(' dan ')}`;
 if(!slots)return 'Menunggu slot truk kosong';
 if(!free)return 'Menunggu ruang kosong di gudang';
 const available=budget==null?c.balance:Math.min(c.balance,budget-spent);
 const plan=stockOrderPlan(c.building,c.management,c.snapshot,available,true,{threshold:policy.restock?.threshold,allows:allowed});
 if(!plan.empty.length)return policy.restock?'Menunggu stok mencapai ambang pesan':'Menunggu cadangan gudang habis';
 if(!plan.needed)return 'Kebutuhan saat ini tercakup oleh kiriman';
 if(plan.units)return 'Siap memesan saat pengadaan berjalan';
 return available<c.balance?'Sisa anggaran otomatis belum cukup':'Saldo Lokal belum cukup';
}

function restockLabel(rule:MallPolicy['restock']){
 if(!rule)return 'Ambang bawaan manajer';
 const cap=rule.budget===null?'mengikuti saldo':`${localMoney(rule.budget)}/hari`;
 return `≤ ${rule.threshold} unit · ${cap}`;
}

export function renderMallPolicies(root:HTMLElement,c:Controls){
 const {economy,management}=c,day=economy.day+1;
 const active=mallPolicyAt(management.mallPolicy,day,management.agencyOptOut);
 const next=mallPolicyAt(management.mallPolicy,day+1,management.agencyOptOut);
 const disabled=!c.editable;
 const panel=text('section','','housing-panels mall-policies');
 const supply=text('section','','mall-policy-section');
 const stockRules=text('div','','housing-grid');
 const stockTitle=text('h3','Stok & pasokan');
 stockTitle.tabIndex=-1;
 supply.append(stockTitle,stockRules);
 const operations=text('section','','mall-policy-section');
 const grid=text('div','','housing-grid');
 operations.append(text('h3','Jam toko & tenaga kerja'),grid);
 panel.append(supply,operations);
 const outlets=c.building.rooms.filter(r=>{
  const type=roomType(r.type);
  return type?.kind==='business'&&!roomProfile(type).office;
 });
 const stockOutlets=outlets.filter(r=>merchandise(r.type));
 const submit=(section:string,value:unknown,extra?:Record<string,unknown>)=>c.dispatch({action:'mallPolicy',section,value,...extra});
 const mark=(card:HTMLDetailsElement,key:keyof MallPolicy,label?:string)=>{
  if(JSON.stringify(active[key])!==JSON.stringify(next[key]))pending(card,day+1,label);
 };

 const stock=disclosure('mall:stockout','standby','Respons saat stok habis',`${STOCKOUT_MODES[active.stockout]} · Tanpa manajer`);
 const stockMode=select('Tindakan untuk toko kehabisan stok',stockModes,next.stockout,disabled);
 const stockHint=text('p',stockEffects[next.stockout],'housing-hint');
 stockMode.control.onchange=()=>{stockHint.textContent=stockEffects[stockMode.control.value as keyof typeof stockEffects];};
 stock.body.append(text('p','Aturan toko ini tetap berlaku tanpa loading dock.','housing-hint'),stockMode.field,stockHint,
  text('p','Saat siaga, antrean berhenti dan biaya agensi berkurang. Biaya tetap masih berjalan. Toko kembali buka jika stok tersedia dan jadwal mengizinkan.','housing-hint'),
  save('Simpan aturan stok',()=>submit('stockout',stockMode.control.value),disabled));
 mark(stock.card,'stockout',STOCKOUT_MODES[next.stockout]);stockRules.append(stock.card);

 const logistics=stockLogistics(c);
 const spent=logistics.state?.managerOrders?.day===day?logistics.state.managerOrders.spent:0;
 const order=disclosure('mall:restock','ledger','Pemesanan otomatis',orderStatus(c,active,stockOutlets,spent,logistics));
 const mode=select('Aturan pemesanan manajer',[['default','Saat cadangan gudang habis'],['custom','Ambang & anggaran khusus']],next.restock?'custom':'default',disabled);
 const defaultHint=text('p','Manajer memesan saat barang yang cocok di gudang aktif habis. Belanja mengikuti saldo Lokal.','housing-hint');
 const threshold=select('Pesan saat persediaan toko tersisa',MALL_RESTOCK_LEVELS.map(n=>[n,`${n} unit atau kurang`] as const),next.restock?.threshold??0,disabled);
 const thresholdHint=text('p','Ambang menghitung stok siap jual dan barang yang cocok di gudang aktif. Kiriman yang sedang berjalan mengurangi jumlah pesanan baru.','housing-hint');
 const limit=select('Belanja otomatis',[['none','Mengikuti saldo Lokal'],['limit','Batasi per hari virtual']],next.restock?.budget!=null?'limit':'none',disabled);
 const budgetLabel=text('label','Anggaran per hari virtual dalam mata uang Lokal','housing-field');
 const pauseHint=text('p','Isi 0 untuk menjeda pesanan otomatis. Pemesanan manual tetap tersedia.','housing-hint');
 const budget=document.createElement('input');
 budget.type='number';budget.inputMode='numeric';budget.min='0';budget.max='1000000';budget.step='1';budget.required=true;
 budget.dataset.focusKey='mall:restock:budget';
 budget.value=String(next.restock?.budget??1000);budgetLabel.append(budget);
 const showBudget=()=>{
  const custom=mode.control.value==='custom';
  defaultHint.hidden=custom;
  threshold.field.hidden=thresholdHint.hidden=limit.field.hidden=!custom;
  budgetLabel.hidden=pauseHint.hidden=!custom||limit.control.value==='none';
  budget.disabled=disabled||budgetLabel.hidden;
 };
 mode.control.onchange=limit.control.onchange=showBudget;showBudget();
 const orderHead=text('div','','mall-order-current');
 orderHead.append(text('strong',`Berlaku · ${restockLabel(active.restock)}`),text('small',`Belanja otomatis hari ini ${localMoney(spent)}`));
 order.body.append(orderHead,shortcut('operator','Lihat manajer',managerAutomation(management.managers,'restock')?'Kemampuan pemesanan stok aktif':'Perlu kemampuan pemesanan stok',c.openManagers),
  mode.field,defaultHint,threshold.field,thresholdHint,limit.field,budgetLabel,pauseHint,
  save('Simpan pemesanan',()=>{
   if(mode.control.value==='default')return submit('restock',null);
   if(!budget.disabled&&!budget.reportValidity())return Promise.resolve(false);
   return submit('restock',{threshold:Number(threshold.control.value),budget:budget.disabled?null:budget.valueAsNumber});
  },disabled));
 mark(order.card,'restock',restockLabel(next.restock));stockRules.append(order.card);

 if(logistics.state){
  const flow=text('div','','mall-stock-flow');
  flow.setAttribute('role','group');flow.setAttribute('aria-label','Alur pasokan stok');
  flow.append(shortcut('stock',c.editable?'Pesan stok manual':'Katalog pemasok','Tanpa manajer',c.openSupplier),
   shortcut('dock','Kiriman & dock',logistics.dockStatus,c.openOrders),
   shortcut('warehouse','Gudang',logistics.warehouseStatus,c.openWarehouses),
   shortcut('market','Stok toko',`${stockOutlets.length} toko memakai stok`,c.openShops));
  supply.append(flow,text('p',starterMallCounter(c.building)
   ?'Kedai tunggal bisa memesan paket lobi. Kiriman truk dibongkar di loading dock dan disimpan di gudang.'
   :'Kiriman truk dibongkar di loading dock dan disimpan di gudang untuk toko yang cocok.','housing-hint'));
 }

 const agency=disclosure('mall:agency','operator','Pegawai agensi',active.agency==='all'?'Semua kategori':
  active.agency==='none'?'Tenaga kerja distrik':MALL_GROUPS[active.agency]);
 const category=select('Izin pegawai agensi',agencyOptions,next.agency,disabled);
 agency.body.append(category.field,text('p','Tenaga kerja distrik diprioritaskan. Agensi mengisi sebagian lowongan dengan biaya sesuai lama jam buka.','housing-hint'),
  save('Simpan aturan agensi',()=>submit('agency',category.control.value),disabled));
 mark(agency.card,'agency');grid.append(agency.card);

 const hours=disclosure('mall:shift','clock','Jadwal toko per kategori',Object.keys(active.shifts).length?
  `${Object.keys(active.shifts).length} kategori punya jadwal khusus`:'Jam bawaan tiap toko');
 const group=select('Kategori toko',groups,selectedGroup,disabled);
 const shift=select('Jadwal kategori',shifts,next.shifts[selectedGroup]??'standard',disabled);
 group.control.onchange=()=>{
  selectedGroup=group.control.value as MarketGroup;
  shift.control.value=next.shifts[selectedGroup]??'standard';
 };
 hours.body.append(group.field,shift.field,text('p','Jadwal unit dapat menggantikan jadwal kategori. Toko hanya melayani publik selama jam akses gedung.','housing-hint'),
  save('Simpan jadwal',()=>submit('shift',shift.control.value,{group:group.control.value}),disabled));
 mark(hours.card,'shifts');grid.append(hours.card);

 panel.append(unitPolicies(outlets,next,active,c,submit,day));
 root.append(panel);
 if(agencyFocused){
  agencyFocused=false;
  agency.card.open=true;
  requestAnimationFrame(()=>{
   agency.card.querySelector('summary')?.focus({preventScroll:true});
   agency.card.scrollIntoView({block:'nearest'});
  });
 }
 if(stockFocused){
  stockFocused=false;
  requestAnimationFrame(()=>{
   if(!stockTitle.isConnected)return;
   stockTitle.focus({preventScroll:true});stockTitle.scrollIntoView({block:'nearest'});
  });
 }
}
function unitPolicies(outlets:Room[],next:Readonly<MallPolicy>,active:Readonly<MallPolicy>,c:Controls,
 submit:(section:string,value:unknown,extra?:Record<string,unknown>)=>Promise<boolean>,day:number){
 const count=Object.keys(active.units).length;
 const {card,body}=disclosure('mall:units','build','Aturan khusus per toko',count?`${count} toko punya aturan khusus`:'Semua toko mengikuti kebijakan gedung');
 if(JSON.stringify(active.units)!==JSON.stringify(next.units))pending(card,day+1);
 if(!outlets.length){
  body.append(text('p','Bangun toko untuk menetapkan pengecualian unit.','housing-hint'));
  return card;
 }
 const disabled=!c.editable;
 const known=outlets.find(r=>roomKey(r)===focusedRoom);
 const roomOptions=outlets.map(r=>[roomKey(r),`${roomType(r.type)!.name} · ${floorName(r.f)} · blok ${r.x+1}`] as const);
 selectedRoom=roomKey(known??outlets.find(r=>roomKey(r)===selectedRoom)??outlets[0]);
 const chosen=select('Unit toko',roomOptions,selectedRoom);
 const editor=text('div','','mall-unit-rules');
 const counter=starterMallCounter(c.building);
 function draw(){
  const room=outlets.find(r=>roomKey(r)===chosen.control.value)!;
  const key=roomKey(room),unit=next.units[key],rules=mallUnitPolicy(active,key,roomProfile(roomType(room.type)!).group);
  const stock=select('Aturan saat stok habis',[['inherit','Ikuti gedung'],...stockModes],unit?.stockout??'inherit',disabled);
  const restock=select('Pemesanan otomatis',[['inherit','Ikuti kebijakan gedung'],['no','Lewati toko ini']],unit?.restock===false?'no':'inherit',disabled);
  const agency=select('Pegawai agensi',[['inherit','Ikuti gedung'],['yes','Izinkan'],['no','Tenaga kerja distrik']],
   unit?.agency===undefined?'inherit':unit.agency?'yes':'no',disabled);
  const owner=select('Petugas kedai',[['staff','Pakai pegawai'],['owner','Jaga sendiri']],unit?.owner?'owner':'staff',disabled);
  const eligible=room===counter;
  const updateAgency=()=>{agency.control.disabled=disabled||eligible&&owner.control.value==='owner';};
  owner.control.onchange=updateAgency;updateAgency();
  const hours=select('Jadwal unit',[['inherit','Ikuti kategori'],...shifts],unit?.shift??'inherit',disabled);
  const hasStock=!!merchandise(room.type);
  const effective=[MALL_SHIFTS[rules.shift],eligible&&rules.owner?'Dijaga sendiri':rules.agency?'Agensi diizinkan':'Tenaga kerja distrik'];
  if(hasStock)effective.push(STOCKOUT_MODES[rules.stockout],rules.restock?'Ikut pengadaan otomatis':'Dilewati manajer');
  editor.replaceChildren(text('p',`Berlaku · ${effective.join(' · ')}`,'housing-hint'));
  if(hasStock)editor.append(stock.field,restock.field,text('p','Toko yang dilewati masih bisa menerima stok dari pesanan manual.','housing-hint'));
  if(eligible)editor.append(owner.field,text('small','Saat dijaga sendiri, pemilik melayani selama jam buka dengan satu loket dan kapasitas lebih kecil.','housing-hint'));
  editor.append(agency.field,hours.field,save('Simpan aturan unit',()=>submit('unit',{
   ...(hasStock&&stock.control.value!=='inherit'?{stockout:stock.control.value}:undefined),
   ...(hasStock&&restock.control.value==='no'?{restock:false}:undefined),
   ...(agency.control.value!=='inherit'?{agency:agency.control.value==='yes'}:undefined),
   ...(eligible&&owner.control.value==='owner'?{owner:true}:undefined),
   ...(hours.control.value!=='inherit'?{shift:hours.control.value}:undefined),
  },{x:room.x,f:room.f,type:room.type}),disabled));
 }
 chosen.control.onchange=()=>{selectedRoom=chosen.control.value;draw();};draw();
 body.append(text('p','Ubah jam, akses ke agensi, atau aturan stok untuk satu toko.','housing-hint'),chosen.field,editor);
 if(known){
  focusedRoom=undefined;
  card.open=true;card.dataset.housingFocused='true';
  requestAnimationFrame(()=>{
   if(!card.isConnected)return;
   card.querySelector('summary')?.focus({preventScroll:true});card.scrollIntoView({block:'nearest'});
  });
 }
 return card;
}
