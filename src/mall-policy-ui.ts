import {floorName,type Building,type Room} from './building';
import {roomType} from './catalog';
import {localMoney,setMoneyText} from './currency-ui';
import type {Economy} from './economy';
import {disclosure,save,select} from './housing-policy-ui';
import {MALL_GROUPS,MALL_RESTOCK_LEVELS,MALL_SHIFTS,STOCKOUT_MODES,mallPolicyAt,mallUnitPolicy,type MallPolicy} from './mall-policy';
import {roomKey,type Management} from './management';
import {managerAutomation} from './manager-catalog';
import {merchandise} from './resources';
import {roomProfile,type MarketGroup} from './room-profile';

type Controls={building:Building;management:Management;economy:Economy;editable:boolean;dispatch:(op:Record<string,unknown>)=>Promise<boolean>};
const groups=Object.entries(MALL_GROUPS);
const shifts=Object.entries(MALL_SHIFTS);
const stockModes=Object.entries(STOCKOUT_MODES);
const agencyOptions=[['all','Semua kategori'],['none','Tenaga kerja distrik'],...groups] as const;
let focusedRoom:string|undefined,selectedRoom:string|undefined;
let selectedGroup:MarketGroup='food';
export function focusMallPolicy(room:Room){focusedRoom=roomKey(room);}

function text<K extends keyof HTMLElementTagNameMap>(tag:K,label:string,className=''){
 const element=document.createElement(tag);
 setMoneyText(element,label);
 element.className=className;
 return element;
}
function pending(card:HTMLDetailsElement,day:number){
 card.querySelector('summary')?.append(text('span',`Mulai H${day}`,'housing-tag'));
}

export function renderMallPolicies(root:HTMLElement,c:Controls){
 const {economy,management}=c,day=economy.day+1;
 const active=mallPolicyAt(management.mallPolicy,day,management.agencyOptOut);
 const next=mallPolicyAt(management.mallPolicy,day+1,management.agencyOptOut);
 const disabled=!c.editable;
 const panel=text('section','','housing-panels');
 const grid=text('div','','housing-grid');
 panel.append(text('h3','Operasional Mall'),grid);
 const hasManager=managerAutomation(management.managers,'restock');
 const outlets=c.building.rooms.filter(r=>{
  const type=roomType(r.type);
  return type?.kind==='business'&&!roomProfile(type).office;
 });
 const stockOutlets=outlets.filter(r=>merchandise(r.type));
 const submit=(section:string,value:unknown,extra?:Record<string,unknown>)=>c.dispatch({action:'mallPolicy',section,value,...extra});
 const mark=(card:HTMLDetailsElement,key:keyof MallPolicy)=>{
  if(JSON.stringify(active[key])!==JSON.stringify(next[key]))pending(card,day+1);
 };

 const stock=disclosure('mall:stockout','stock','Saat stok habis',STOCKOUT_MODES[active.stockout]);
 const stockMode=select('Tindakan untuk toko kehabisan stok',stockModes,next.stockout,disabled);
 const report=economy.liveDay?.supply??economy.report?.supply;
 const empty=stockOutlets.filter(r=>report?.stores[roomKey(r)]?.outOfStock).length;
 stock.body.append(stockMode.field,text('p',`${stockOutlets.length} toko memakai stok. ${empty} tercatat kehabisan stok.`,'housing-hint'),
  text('p','Saat siaga, toko berhenti menerima antrean dan beban pegawai agensi berkurang. Biaya tetap unit masih berjalan. Toko buka kembali saat stok siap jual dan jam operasional mengizinkan.','housing-hint'),
  save('Simpan aturan stok',()=>submit('stockout',stockMode.control.value),disabled));
 mark(stock.card,'stockout');grid.append(stock.card);

 const order=disclosure('mall:restock','truck','Pemesanan otomatis',!hasManager?'Perlu manajer pengadaan':active.restock?
  `Stok ≤ ${active.restock.threshold} · ${active.restock.budget===null?'Tanpa batas':localMoney(active.restock.budget)} / hari`:'Aturan manajer bawaan');
 const mode=select('Mode pemesanan',[['default','Aturan manajer bawaan'],['custom','Atur ambang & anggaran']],next.restock?'custom':'default',disabled);
 const threshold=select('Pesan bila stok tersisa',MALL_RESTOCK_LEVELS.map(n=>[n,`${n} unit atau kurang`] as const),next.restock?.threshold??0,disabled);
 const limit=select('Batas belanja otomatis',[['none','Tanpa batas'],['limit','Pakai anggaran harian']],next.restock?.budget!=null?'limit':'none',disabled);
 const budgetLabel=text('label','Anggaran harian dalam mata uang lokal','housing-field');
 const budget=document.createElement('input');
 budget.type='number';budget.inputMode='numeric';budget.min='0';budget.max='1000000';budget.step='1';budget.required=true;
 budget.value=String(next.restock?.budget??1000);budgetLabel.append(budget);
 const showBudget=()=>{
  const custom=mode.control.value==='custom';
  threshold.field.hidden=limit.field.hidden=!custom;
  budgetLabel.hidden=!custom||limit.control.value==='none';
  budget.disabled=disabled||budgetLabel.hidden;
 };
 mode.control.onchange=limit.control.onchange=showBudget;showBudget();
 const spent=management.resources?.managerOrders?.day===day?management.resources.managerOrders.spent:0;
 order.body.append(mode.field,threshold.field,limit.field,budgetLabel,
  text('p',`Belanja otomatis hari ini ${localMoney(spent)}. Manajer memeriksa saldo, gudang aktif, dan slot loading dock sebelum memesan.`,'housing-hint'),
  save('Simpan pemesanan',()=>{
   if(mode.control.value==='default')return submit('restock',null);
   if(!budget.disabled&&!budget.reportValidity())return Promise.resolve(false);
   return submit('restock',{threshold:Number(threshold.control.value),budget:budget.disabled?null:budget.valueAsNumber});
  },disabled));
 mark(order.card,'restock');grid.append(order.card);

 const agency=disclosure('mall:agency','operator','Pegawai agensi',active.agency==='all'?'Semua kategori':
  active.agency==='none'?'Tenaga kerja distrik':MALL_GROUPS[active.agency]);
 const category=select('Izin pegawai agensi',agencyOptions,next.agency,disabled);
 agency.body.append(category.field,text('p','Agensi mengisi sebagian lowongan dengan biaya lebih tinggi. Tenaga kerja distrik tetap diprioritaskan.','housing-hint'),
  save('Simpan aturan agensi',()=>submit('agency',category.control.value),disabled));
 mark(agency.card,'agency');grid.append(agency.card);

 const hours=disclosure('mall:shift','settings','Jadwal toko per kategori',Object.keys(active.shifts).length?
  `${Object.keys(active.shifts).length} kategori punya jadwal khusus`:'Jam bawaan tiap toko');
 const group=select('Kategori toko',groups,selectedGroup,disabled);
 const shift=select('Jadwal kategori',shifts,next.shifts[selectedGroup]??'standard',disabled);
 group.control.onchange=()=>{
  selectedGroup=group.control.value as MarketGroup;
  shift.control.value=next.shifts[selectedGroup]??'standard';
 };
 hours.body.append(group.field,shift.field,text('p','Jam buka memengaruhi waktu pelayanan dan kapasitas penjualan. Jadwal unit khusus punya prioritas.','housing-hint'),
  save('Simpan jadwal',()=>submit('shift',shift.control.value,{group:group.control.value}),disabled));
 mark(hours.card,'shifts');grid.append(hours.card);

 panel.append(unitPolicies(outlets,next,active,c,submit,day));
 root.append(panel);
}
function unitPolicies(outlets:Room[],next:Readonly<MallPolicy>,active:Readonly<MallPolicy>,c:Controls,
 submit:(section:string,value:unknown,extra?:Record<string,unknown>)=>Promise<boolean>,day:number){
 const count=Object.keys(active.units).length;
 const {card,body}=disclosure('mall:units','build','Pengecualian per unit',count?`${count} unit punya aturan khusus`:'Semua toko mengikuti aturan gedung');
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
 function draw(){
  const room=outlets.find(r=>roomKey(r)===chosen.control.value)!;
  const key=roomKey(room),unit=next.units[key],rules=mallUnitPolicy(active,key,roomProfile(roomType(room.type)!).group);
  const stock=select('Aturan saat stok habis',[['inherit','Ikuti gedung'],...stockModes],unit?.stockout??'inherit',disabled);
  const restock=select('Pesanan manajer',[['inherit','Ikuti gedung'],['no','Lewati unit ini']],unit?.restock===false?'no':'inherit',disabled);
  const agency=select('Pegawai agensi',[['inherit','Ikuti gedung'],['yes','Izinkan'],['no','Tenaga kerja distrik']],
   unit?.agency===undefined?'inherit':unit.agency?'yes':'no',disabled);
  const hours=select('Jadwal unit',[['inherit','Ikuti kategori'],...shifts],unit?.shift??'inherit',disabled);
  const hasStock=!!merchandise(room.type);
  editor.replaceChildren(text('p',`Aktif · ${MALL_SHIFTS[rules.shift]}${hasStock?' · '+STOCKOUT_MODES[rules.stockout]:''}`,'housing-hint'));
  if(hasStock)editor.append(stock.field,restock.field);
  editor.append(agency.field,hours.field,save('Simpan aturan unit',()=>submit('unit',{
   ...(hasStock&&stock.control.value!=='inherit'?{stockout:stock.control.value}:undefined),
   ...(hasStock&&restock.control.value==='no'?{restock:false}:undefined),
   ...(agency.control.value!=='inherit'?{agency:agency.control.value==='yes'}:undefined),
   ...(hours.control.value!=='inherit'?{shift:hours.control.value}:undefined),
  },{x:room.x,f:room.f,type:room.type}),disabled));
 }
 chosen.control.onchange=()=>{selectedRoom=chosen.control.value;draw();};draw();
 body.append(chosen.field,editor);
 if(known){
  focusedRoom=undefined;
  card.open=true;card.dataset.housingFocused='true';
  requestAnimationFrame(()=>{if(card.isConnected)card.scrollIntoView({block:'nearest'});});
 }
 return card;
}
