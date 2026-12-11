import {floorName,type Building,type Room} from './building';
import {gameIcon,iconValue,setGameIcon,type GameIcon} from './building-ui';
import {CATALOG,roomType,type RoomType} from './catalog';
import {setMoneyText,ownCurrency} from './currency-ui';
import {price,priceBounds,type Economy} from './economy';
import {AUTO_HAUL_COST,DEFAULT_HAUL_THRESHOLD,HAUL_THRESHOLDS,autoHaulThreshold,REPAIR_THRESHOLDS,SHARES,WIFI_COST,housingPolicyAt,housingShare,leaseOffer,wifiLevel,type HousingPolicy} from './housing-policy';
import {roomKey,type Management} from './management';
import './housing-policy.css';

type Controls={
 building:Building;management:Management;economy:Economy;research:Readonly<Record<string,number>>;
 operatingCost:number;editable:boolean;available:(id:string)=>boolean;
 dispatch:(op:Record<string,unknown>)=>Promise<boolean>;openMaintenance:()=>void;openWaste:()=>void;
};
type Option=readonly [string|number,string];
const money=(amount:number)=>`${ownCurrency().code} ${amount.toLocaleString('id-ID')}`;
const wifiNames=['Dasar','Standar','Cepat'];
let focusedRoom:string|undefined;
export function focusHousingRent(room?:Room){focusedRoom=room&&roomKey(room);}
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const node=document.createElement(tag);
 if(text!==undefined)setMoneyText(node,text);
 if(cls)node.className=cls;
 return node;
}
function button(label:string,action:()=>void|Promise<void>,disabled=false,primary=false){
 const control=el('button',label,primary?'housing-save':'secondary');
 control.type='button';control.disabled=disabled;control.onclick=()=>void action();
 return control;
}
export function select(label:string,values:readonly Option[],selected:string|number,disabled=false){
 const control=document.createElement('select');
 for(const [value,text] of values)control.add(new Option(text,String(value)));
 control.value=String(selected);control.disabled=disabled;
 control.setAttribute('aria-label',label);
 control.dataset.focusKey='housing:'+label;
 const field=el('label',label,'housing-field');
 field.append(control);
 return {field,control};
}
export function disclosure(id:string,icon:GameIcon,title:string,status:string|HTMLElement){
 const card=el('details',undefined,'housing-disclosure');
 card.dataset.disclosure=id;
 const summary=el('summary',undefined,'housing-card-summary');
 const lines=el('span',undefined,'housing-summary-label');
 const summaryStatus=el('small',typeof status==='string'?status:undefined);
 if(typeof status!=='string')summaryStatus.append(status);
 lines.append(el('strong',title),summaryStatus);
 summary.append(gameIcon(icon),lines);
 const body=el('div',undefined,'housing-card-body');
 card.append(summary,body);
 return {card,body};
}
export function save(label:string,apply:()=>Promise<boolean>,disabled=false){
 const control=button('Simpan',async()=>{
  control.disabled=true;
  try{await apply();}
  finally{if(control.isConnected)control.disabled=disabled;}
 },disabled,true);
 control.setAttribute('aria-label',label);
 setGameIcon(control,'accept');
 return control;
}
function section<K extends keyof HousingPolicy>(root:HTMLElement,c:Controls,key:K,icon:GameIcon,title:string,status:string|HTMLElement){
 const {card,body}=disclosure('housing-policy:'+key,icon,title,status);
 const pending=c.management.housingPolicy?.pending;
 const day=c.economy.day+1;
 const next=pending&&pending.day>day&&pending.policy[key];
 const active=housingPolicyAt(c.management.housingPolicy,day)[key];
 if(next&&JSON.stringify(active)!==JSON.stringify(next)){
  const summary=card.querySelector('summary')!;
  summary.append(el('span',`Hari ${pending.day}`,'housing-tag'));
 }
 root.append(card);
 return {body,current:next||active,commit:(value:HousingPolicy[K])=>c.dispatch({action:'housingPolicy',section:key,value})};
}
export function renderHousingPolicy(root:HTMLElement,c:Controls,scope:'housing'|'shared'='housing'){
 const panel=el('section',undefined,'housing-panels');
 const terms=housingPolicyAt(c.management.housingPolicy,c.economy.day+1);
 const next=housingPolicyAt(c.management.housingPolicy,c.economy.day+2);
 const disabled=!c.editable;
 panel.append(el('h3',scope==='shared'?'Layanan gedung':'Layanan penyewa'));
 if(scope==='housing')panel.append(el('p','Porsi iuran penyewa lama berlaku saat perpanjangan.','housing-hint'));
 const grid=el('div',undefined,'housing-grid');
 panel.append(grid);

 if(scope==='housing'){
 const share=[...SHARES.map(n=>[n,n?`Penyewa ${n}%`:'Ditanggung gedung'] as const)];
 const shares=el('span');
 shares.append(iconValue('power','Porsi listrik penyewa',`${terms.utilities.power}%`),' · ',
  iconValue('water','Porsi air penyewa',`${terms.utilities.water}%`),' penyewa');
 const utility=section(grid,c,'utilities','power','Listrik & air',shares);
 const power=select('Porsi listrik',share,utility.current.power,disabled),water=select('Porsi air',share,utility.current.water,disabled);
 const usage=c.economy.liveDay?.report??c.economy.report;
 const total=Object.values(usage?.rooms??{}).reduce((n,r)=>n+(r.housing?.billing?.power??0)+(r.housing?.billing?.water??0),0);
 utility.body.append(power.field,water.field,el('small',`Pemakaian unit tercatat · ${money(total)}. Utilitas bersama ditanggung gedung.`),
  save('Simpan pembagian',()=>utility.commit({power:Number(power.control.value),water:Number(water.control.value)}),disabled));

 const wifi=section(grid,c,'wifi','wifi','Wi-Fi',`${wifiNames[wifiLevel(terms,c.research.housingWifi??0)]} · ${terms.wifi.bill?'Iuran terpisah':'Termasuk sewa'}`);
 const speeds:Option[]=[['research','Ikuti tingkat riset']];
 wifiNames.forEach((label,index)=>{if(index<=(c.research.housingWifi??0))speeds.push([index,label]);});
 const plan=select('Paket Wi-Fi',speeds,wifi.current.level??'research',disabled);
 const invoice=select('Tagihan Wi-Fi',[['included','Termasuk sewa'],['separate','Iuran terpisah']],wifi.current.bill?'separate':'included',disabled);
 const wifiInfo=el('small');
 const normalWifi=()=>({level:plan.control.value==='research'?null:Number(plan.control.value) as 0|1|2,bill:invoice.control.value==='separate'});
 const wifiEstimate=()=>{
  const level=wifiLevel({...next,wifi:normalWifi()},c.research.housingWifi??0);
  setMoneyText(wifiInfo,`${money(Math.round(WIFI_COST[level]*c.operatingCost))} per unit aktif berpenghuni / hari.`);
 };
 plan.control.onchange=wifiEstimate;wifiEstimate();
 wifi.body.append(plan.field,invoice.field,wifiInfo,save('Simpan Wi-Fi',()=>wifi.commit(normalWifi()),disabled));


 }else{
 const waste=section(grid,c,'waste','waste','Sampah & kebersihan',autoHaulThreshold(terms.waste)?`Angkut otomatis · ${autoHaulThreshold(terms.waste)}%`:'Pengangkutan manual');
 const floors:Option[]=[['all','Semua lantai merata'],...[...new Set(c.building.cells.map(p=>p.f))].sort((a,b)=>a-b).map(f=>[f,
  `${floorName(f)} · ${c.management.resources?.floorWaste[f]??0} sampah`] as const)];
 const floor=select('Lantai prioritas angkut',floors,waste.current.floor??'all',disabled);
 const toggle=el('input');
 toggle.type='checkbox';toggle.setAttribute('role','switch');
 toggle.dataset.focusKey='housing:auto-haul';
 toggle.checked=!!autoHaulThreshold(waste.current);toggle.disabled=disabled;
 const auto=el('label',undefined,'housing-toggle');
 auto.append(toggle,el('span','Panggil truk sampah otomatis'));
 const haul=select('Ambang angkut',HAUL_THRESHOLDS.filter(n=>n>0).map(n=>[n,`Depo ${n}% penuh`]),waste.current.haul||DEFAULT_HAUL_THRESHOLD,disabled||!toggle.checked);
 toggle.onchange=()=>{haul.control.disabled=disabled||!toggle.checked;};
 waste.body.append(floor.field,auto,haul.field,el('small',`Depo ${c.management.resources?.waste??0} unit · ${money(AUTO_HAUL_COST)} per angkut otomatis`),
  save('Simpan pengelolaan',()=>waste.commit({floor:floor.control.value==='all'?null:Number(floor.control.value),haul:Number(haul.control.value),auto:toggle.checked}),disabled),
  button('Buka pengelolaan sampah',c.openWaste));

 const modeNames={perUnit:'Mengikuti unit',manual:'Manual',auto:'Otomatis'};
 const repairs=section(grid,c,'maintenance','technician','Aturan perawatan',modeNames[terms.maintenance.mode]+
  (terms.maintenance.mode==='auto'?` · Kondisi ≤ ${terms.maintenance.threshold}%`:''));
 const mode=select('Cara perbaikan',Object.entries(modeNames),repairs.current.mode,disabled);
 const threshold=select('Ambang kondisi',REPAIR_THRESHOLDS.map(n=>[n,`≤ ${n}%`]),repairs.current.threshold,disabled);
 const priority=select('Prioritas teknisi',[['condition','Kondisi terendah'],['utilities','Genset & pompa'],['transport','Lift & eskalator']],repairs.current.priority,disabled);
 const repairMode=()=>{threshold.control.disabled=disabled||mode.control.value!=='auto';priority.control.disabled=disabled||mode.control.value==='manual';};
 mode.control.onchange=repairMode;repairMode();
 repairs.body.append(mode.field,threshold.field,priority.field,save('Simpan perawatan',()=>repairs.commit({
  mode:mode.control.value as HousingPolicy['maintenance']['mode'],threshold:Number(threshold.control.value),
  priority:priority.control.value as HousingPolicy['maintenance']['priority'],
 }),disabled),button('Buka panel Perawatan',c.openMaintenance));

 }
 if(scope==='housing'){
 const arrears=section(grid,c,'arrears','rentArrears','Tunggakan',`${terms.arrears.grace} hari tenggang · ${terms.arrears.installments?'Cicilan':'Pelunasan'}`);
 const grace=select('Masa tenggang',[0,1,2,3,4].map(n=>[n,`${n} hari virtual`]),arrears.current.grace,disabled);
 const repayment=select('Pelunasan',[['installments','Cicilan'],['full','Bayar sekaligus']],arrears.current.installments?'installments':'full',disabled);
 const debt=(c.economy.people?.residents??[]).reduce((n,p)=>n+(p.finance?.arrears??0),0);
 arrears.body.append(grace.field,repayment.field,el('small',`Tunggakan penghuni · ${money(debt)}. Cicilan dibatasi 25% dari sewa harian.`),
  save('Simpan tunggakan',()=>arrears.commit({grace:Number(grace.control.value),installments:repayment.control.value==='installments'}),disabled));
 }
 root.append(panel);
}

function rentEditor(c:Controls,type:RoomType,value:number,mark:string,apply:(value:number|null)=>Promise<boolean>,reset:string){
 const field=el('div',undefined,'housing-rent-fields');
 const bounds=priceBounds(type,1);
 const input=el('input');
 input.type='number';input.min=String(bounds.min);input.max=String(bounds.max);
 input.value=String(value);input.step='1';input.required=true;input.setAttribute('aria-label',mark);input.dataset.focusKey='housing:rent:'+mark;
 input.disabled=!c.editable;
 const submit=save('Simpan',async()=>{
  if(!input.reportValidity()||!input.value.trim())return false;
  return apply(input.valueAsNumber);
 },!c.editable);
 field.append(input,submit,button(reset,async()=>{await apply(null);},!c.editable));
 return {field,input};
}
function offerText(c:Controls,r:Room,rent:number){
 const {economy:e}=c,key=roomKey(r),flow=(e.liveDay?.report??e.report)?.rooms[key];
 const policy=housingPolicyAt(c.management.housingPolicy,e.day+2),level=wifiLevel(policy,c.research.housingWifi??0);
 const lease=leaseOffer(key,rent,policy,level,c.operatingCost);
 const people=e.people?.residents.filter(person=>person.home===key)??[];
 const wifiCost=Math.round(WIFI_COST[level]*c.operatingCost);
 const usage={power:flow?.housing?.billing?.power??0,water:flow?.housing?.billing?.water??0,wifi:wifiCost};
 const fee=housingShare(usage,lease,people.length||flow?.occupants||1);
 const parts=[`Penawaran ${money(rent+Math.round(fee))} / orang / hari`];
 if(!flow?.housing?.billing)parts.push('Pemakaian listrik dan air belum tercatat');
 else parts.push(`Iuran estimasi ${money(Math.round(fee))}`);
 const rentNow=people.flatMap(person=>person.lease?.home===key?[person.lease.rent]:[]);
 if(rentNow.length&&rentNow.some(n=>n!==rent)){
  const low=Math.min(...rentNow),high=Math.max(...rentNow);
  parts.push(`Sewa berjalan ${money(low)}${low===high?'':'–'+money(high)}`);
 }
 return parts.join(' · ');
}
export function renderHousingRents(root:HTMLElement,c:Controls){
 const panel=el('section',undefined,'housing-panels');
 panel.append(el('p','Per orang per hari virtual. Penyewa lama menilai tarif baru saat perpanjangan. Unit baru mengikuti tarif standar jenisnya.','housing-hint'));
 const byType=new Map<string,Room[]>();
 const e=c.economy;
 const report=e.liveDay?.report??e.report;
 for(const room of c.building.rooms.filter(r=>roomType(r.type)?.kind==='housing').sort((a,b)=>a.f-b.f||a.x-b.x)){
  const group=byType.get(room.type)??[];group.push(room);byType.set(room.type,group);
 }
 for(const id of Object.keys(e.housingRents??{}))if(!byType.has(id))byType.set(id,[]);
 const other=CATALOG.filter(t=>t.kind==='housing'&&!byType.has(t.id)&&c.available(t.id));
 if(other.length){
  const catalog=disclosure('housing:future','build','Atur jenis lain','Tarif standar untuk unit yang akan dibangun');
  const choice=select('Jenis hunian',other.map(t=>[t.id,t.name]),other[0].id,!c.editable);
  const editor=el('div');
  const update=()=>{
   const type=roomType(choice.control.value)!;
   editor.replaceChildren(rentEditor(c,type,priceBounds(type,1).base,`Tarif standar ${type.name}`,
    value=>c.dispatch({action:'housingRentType',type:type.id,value}),'Pakai tarif dasar').field);
  };
  choice.control.onchange=update;update();
  catalog.body.append(choice.field,editor);panel.append(catalog.card);
 }
 for(const [id,rooms] of byType){
  const type=roomType(id)!;
  const standard=e.housingRents?.[id]??priceBounds(type,1).base;
  const occupied=rooms.filter(r=>(report?.rooms[roomKey(r)]?.occupants??e.residents[roomKey(r)]?.reduce((a,b)=>a+b,0)??0)>0).length;
  const group=disclosure('housing:type:'+id,'housing',type.name,`${rooms.length} unit · ${occupied} terisi · ${money(standard)} standar`);
  if(rooms.some(r=>roomKey(r)===focusedRoom))group.card.dataset.housingFocused='true';
  group.body.append(el('strong','Tarif standar jenis'),rentEditor(c,type,standard,`Tarif standar ${type.name}`,
   value=>c.dispatch({action:'housingRentType',type:id,value}),'Pakai tarif dasar').field);
  for(const room of rooms){
   const key=roomKey(room),value=price(e,c.management,room),custom=e.prices[key]!==undefined;
   const loc=`${floorName(room.f)} · Blok ${room.x+1}`;
   const unit=disclosure('housing:unit:'+key,'money',loc,`${money(value)} · ${custom?'Tarif khusus':'Ikuti jenis'}`);
   if(key===focusedRoom)unit.card.dataset.housingFocused='true';
   const editor=rentEditor(c,type,value,`Tarif ${type.name} ${loc}`,
    value=>c.dispatch({action:'housingRentUnit',x:room.x,f:room.f,type:room.type,value}),'Ikuti jenis');
   const estimate=el('small',offerText(c,room,value));
   editor.input.oninput=()=>setMoneyText(estimate,offerText(c,room,Number.isFinite(editor.input.valueAsNumber)?editor.input.valueAsNumber:value));
   unit.body.append(editor.field,estimate);
   group.body.append(unit.card);
  }
  panel.append(group.card);
 }
 root.append(panel);
 if(focusedRoom){
  focusedRoom=undefined;
  requestAnimationFrame(()=>{
   if(!root.isConnected)return;
   const marked=root.querySelectorAll<HTMLDetailsElement>('[data-housing-focused=true]');
   for(const card of marked)card.open=true;
   marked[marked.length-1]?.scrollIntoView({block:'nearest'});
  });
 }
}
