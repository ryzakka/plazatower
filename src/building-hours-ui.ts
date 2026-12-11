import {buildingHoursAt,buildingOpenAt,clockHour,hoursLabel,type OperatingHours} from './building-hours';
import type {Economy} from './economy';
import {disclosure,save,select} from './housing-policy-ui';
import type {Management} from './management';

const hourOptions=Array.from({length:24},(_,hour)=>[hour,clockHour(hour)] as const);
let focused=false;
export function focusBuildingHours(){focused=true;}

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className=''){
 const element=document.createElement(tag);
 element.textContent=text;
 element.className=className;
 return element;
}

export function renderBuildingHours(root:HTMLElement,options:{
 management:Management;economy:Economy;editable:boolean;hour:number;dispatch:(op:Record<string,unknown>)=>Promise<boolean>;
}){
 const {economy,management,dispatch}=options,day=economy.day+1,schedule=management.buildingHours;
 const active=buildingHoursAt(schedule,day),next=buildingHoursAt(schedule,day+1);
 const open=buildingOpenAt(active,options.hour);
 const {card,body}=disclosure('tower:hours','operatingSchedule','Jam operasional gedung',hoursLabel(active));
 card.classList.add('building-hours-card');
 if(schedule?.pending&&schedule.pending.day>day)card.querySelector('summary')?.append(node('span',`H${schedule.pending.day}`,'housing-tag'));
 if(focused){
  focused=false;card.open=true;
  requestAnimationFrame(()=>{if(card.isConnected)card.querySelector('summary')?.focus({preventScroll:true});});
 }
 const badge=node('p',open?'Buka untuk umum':'Tutup untuk umum','building-hours-badge');
 badge.dataset.open=String(open);
 const preview=node('div','','building-hours-preview');
 const track=node('div','','building-hours-track');
 track.setAttribute('aria-hidden','true');
 for(let hour=0;hour<24;hour++)track.append(node('span'));
 const scale=node('div','','building-hours-scale');
 for(const label of ['00.00','06.00','12.00','18.00','24.00'])scale.append(node('span',label));
 const estimate=node('p','','housing-hint');
 estimate.setAttribute('aria-live','polite');
 preview.append(estimate,track,scale);
 const disabled=!options.editable;
 const mode=select('Akses publik',[
  ['open','Buka 24 jam'],['schedule','Jadwal harian'],['closed','Tutup untuk umum'],
 ],next.hours===24?'open':next.hours===0?'closed':'schedule',disabled);
 const openHour=select('Jam buka gedung',hourOptions,next.hours>0&&next.hours<24?next.start:8,disabled);
 const closeHour=select('Jam tutup gedung',hourOptions,next.hours>0&&next.hours<24?(next.start+next.hours)%24:22,disabled);
 const times=node('div','','building-hours-fields');
 times.append(openHour.field,closeHour.field);
 const draft=():OperatingHours=>{
  if(mode.control.value==='closed')return {start:0,hours:0};
  if(mode.control.value==='open')return {start:0,hours:24};
  const start=Number(openHour.control.value),end=Number(closeHour.control.value);
  return {start,hours:(end-start+24)%24};
 };
 const apply=save('Simpan jam gedung',()=>dispatch({action:'buildingHours',value:draft()}),disabled);
 const update=()=>{
  const hours=draft();
  const custom=mode.control.value==='schedule';
  const valid=!custom||hours.hours>0;
  const overnight=custom&&hours.start+hours.hours>=24;
  times.hidden=!custom;
  estimate.textContent=valid?`Pratinjau · ${hoursLabel(hours)}${overnight?' · sampai hari berikutnya':''}`:
   'Pilih jam tutup yang berbeda dari jam buka.';
  [...track.children].forEach((slot,hour)=>slot.classList.toggle('open',valid&&buildingOpenAt(hours,hour)));
  apply.disabled=disabled||!valid;
 };
 mode.control.onchange=openHour.control.onchange=closeHour.control.onchange=update;
 update();
 body.append(badge,mode.field,times,preview,
  node('p','Jam gedung membatasi toko dan akses publik. Penghuni tetap bisa masuk ke unitnya. Utilitas dan layanan internal tetap berjalan.','housing-hint'),
  apply);
 const wrapper=node('section','','housing-panels building-hours-panel');
 wrapper.append(card);
 root.append(wrapper);
}
