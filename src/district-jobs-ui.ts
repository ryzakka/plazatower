import type {Projection} from './world';
import {roomType} from './catalog';
import {floorName,type Room} from './building';
import {localMoney,setMoneyText} from './currency-ui';
import {roomKey} from './management';
import {residentName} from './people';
import {jobProfession,PROFESSIONS,professionOf,trainingCost,type Profession} from './resident-career';
import './district-jobs.css';

const roomName=(room:Room)=>roomType(room.type)!.name;
const location=(room:Room)=>`${floorName(room.f)} · Blok ${room.x+1}`;
const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const element=document.createElement(tag);
 if(text)setMoneyText(element,text);
 if(cls)element.className=cls;
 return element;
};
type Send=(command:Record<string,unknown>)=>Promise<boolean>;
type JobSelection={resident?:string;unit?:string};
const jobStatuses={working:'Bekerja',paused:'Menunggu toko buka',scheduled:'Mulai hari virtual berikutnya'} as const;
export function renderJobMarket(root:HTMLElement,view:Projection,selection:JobSelection,send:Send){
 root.replaceChildren();
 const market=view.jobMarket,member=view.me;
 if(!member||!market){root.append(node('p','Bursa kerja tersedia untuk menara berizin.','manage-note'));return;}
 const pending=node('p',undefined,'manage-note');pending.setAttribute('role','status');
 const heading=node('h3',member.buildingPermit==='mall'?'Lowongan gedung':'Pekerjaan untuk penghuni');
 root.append(heading,pending);
 let sending=false;
 async function submit(op:Record<string,unknown>){
  if(sending)return;
  sending=true;pending.textContent='Menyimpan pilihan…';
  try{const saved=await send(op);if(pending.isConnected)pending.textContent=saved?'Pilihan tersimpan.':'Pilihan belum tersimpan.';}
  finally{sending=false;}
 }
 const button=(text:string,action:()=>void)=>{
  const b=node('button',text,'secondary');b.type='button';b.onclick=action;return b;
 };
 const field=(label:string,control:HTMLElement)=>{const l=node('label');l.append(node('span',label),control);return l;};
 const commit=(text:string)=>{const b=node('button',text);b.type='submit';return b;};
 const statusRows=node('section',undefined,'job-assignments');
 for(const hire of market.hires){
  const line=node('article',undefined,'people-card');
  line.append(node('strong',residentName(hire.resident)),node('p',`${roomName(hire.room)} · ${hire.employer}`),
   node('p',`${jobStatuses[hire.status as keyof typeof jobStatuses]} · ${localMoney(hire.salary)} / hari`));
  if(hire.seeking)line.append(node('p','Dapat mencari lowongan lain.','manage-note'));
  statusRows.append(line);
 }
 if(member.buildingPermit==='mall'){
  const form=node('form',undefined,'job-form people-card');
  const units=market.units.filter(unit=>unit.slots>0&&!unit.hasOpening);
  const select=node('select');
  for(const unit of units)select.add(new Option(`${roomName(unit.room)} · ${location(unit.room)}`,roomKey(unit.room)));
  if(units.some(unit=>roomKey(unit.room)===selection.unit))select.value=selection.unit!;
  const salary=node('input'),slots=node('input');
  salary.type=slots.type='number';salary.required=slots.required=true;
  const update=()=>{
   const unit=units.find(unit=>roomKey(unit.room)===select.value);
   if(!unit)return;
   selection.unit=select.value;
   salary.min=String(unit.range.min);salary.max=String(unit.range.max);salary.value=String(unit.range.base);
   slots.min='1';slots.max=String(unit.slots);slots.value='1';
  };
  select.onchange=update;update();
  form.append(field('Unit usaha',select),field('Jumlah posisi',slots),field('Gaji lokal per hari',salary),commit('Terbitkan lowongan'));
  form.onsubmit=event=>{
   event.preventDefault();
   const unit=units.find(unit=>roomKey(unit.room)===select.value);
   if(unit)void submit({action:'postJob',...unit.room,slots:Number(slots.value),salary:Number(salary.value)});
  };
  if(units.length)root.append(form);
  else root.append(node('p','Posisi kosong di unit usaha aktif bisa diterbitkan di sini.','manage-note'));
  const listings=node('div',undefined,'job-list');
  for(const offer of market.openings){
   const card=node('article',undefined,'people-card job-card');
   const profession=jobProfession(roomType(offer.room.type)!);
   const header=node('header',undefined,'job-card-header');
   header.append(node('h4',roomName(offer.room)),button('Tutup lowongan',()=>void submit({action:'closeJob',listing:offer.id})));
   card.append(header,node('p',`${location(offer.room)} · ${offer.slots} posisi · ${localMoney(offer.salary)} / hari`));
   if(!offer.active)card.append(node('p','Unit sedang tutup. Lamaran tersimpan.','manage-note'));
   for(const app of offer.applications.slice().sort((a,b)=>Number(b.profession===profession)-Number(a.profession===profession))){
    const row=node('div',undefined,'job-applicant');
    row.append(node('strong',residentName(app.resident)),
     node('p',`${app.origin} · ${PROFESSIONS[app.profession]}`));
    if(app.profession===profession)row.append(node('small','Bidang sesuai lowongan'));
    const decisions=node('div',undefined,'job-actions');
    const accept=button('Terima pelamar',()=>void submit({action:'decideJob',listing:offer.id,resident:app.resident,accept:true}));
    accept.disabled=!offer.active||offer.slots<1;
    decisions.append(accept,button('Tolak',()=>void submit({action:'decideJob',listing:offer.id,resident:app.resident,accept:false})));
    row.append(decisions);card.append(row);
   }
   if(!offer.applications.length)card.append(node('p','Belum ada lamaran.','manage-note'));
   listings.append(card);
  }
  root.append(listings,statusRows);
  return;
 }
 const residents=view.people?.residents??[];
 if(market.relocations?.length){
  const relocation=node('section',undefined,'job-list');
  root.append(node('h4','Penghuni mencari unit pengganti'),relocation);
  for(const applicant of market.relocations){
   const card=node('article',undefined,'people-card job-card');
   card.append(node('strong',residentName(applicant.resident)),node('p',PROFESSIONS[applicant.profession]));
   if(applicant.scheduled)card.append(node('p','Pindah saat pergantian hari virtual.','manage-note'));
   else if(market.relocationUnits.length){
    const form=node('form',undefined,'job-form'),select=node('select');
    for(const {room,rent} of market.relocationUnits)select.add(new Option(`${roomName(room)} · ${location(room)} · ${localMoney(rent)}`,roomKey(room)));
    form.append(field('Unit pengganti',select),commit('Terima relokasi'));
    form.onsubmit=event=>{
     event.preventDefault();
     const unit=market.relocationUnits.find(item=>roomKey(item.room)===select.value);
     if(unit)void submit({action:'houseDisplacedResident',resident:applicant.resident,...unit.room,expectedRent:unit.rent});
    };
    card.append(form);
   }else card.append(node('p','Unit aktif dengan kapasitas kosong diperlukan.','manage-note'));
   relocation.append(card);
  }
 }
 if(!residents.length){root.append(node('p','Penghuni yang sudah tinggal di gedung akan muncul di sini.','manage-note'));return;}
 const select=node('select');
 for(const person of residents)select.add(new Option(residentName(person.id),person.id));
 if(residents.some(person=>person.id===selection.resident))select.value=selection.resident!;
 const sections=node('section');
 const render=()=>{
  const person=residents.find(person=>person.id===select.value)!;
  selection.resident=person.id;
  sections.replaceChildren();
  const ownHire=market.hires.find(hire=>hire.resident===person.id&&hire.status==='scheduled');
  const applied=market.openings.find(o=>o.applications.some(a=>a.resident===person.id));
  const current=market.hires.find(hire=>hire.resident===person.id&&hire.status!=='scheduled');
  const career=node('section',undefined,'people-card job-card');
  career.append(node('h4',PROFESSIONS[professionOf(person)]));
  if(person.career?.outside&&!current&&!person.job)career.append(node('p',`Pemasukan luar distrik · ${localMoney(person.career.outside)} / hari`));
  if(person.career?.training){
   const training=person.career.training;
   const days=Math.max(1,Math.ceil((training.endsAt-view.now)/(member.economy.dayLengthMs??300_000)));
   career.append(node('p',`Pelatihan ${PROFESSIONS[training.profession]} · ${days} hari virtual tersisa`));
  }else{
   const form=node('form',undefined,'job-form');
   const training=node('select');
   for(const [id,label] of Object.entries(PROFESSIONS))if(id!==professionOf(person))training.add(new Option(label,id));
   const train=commit('Mulai pelatihan');
   const update=()=>{
    const cost=trainingCost(training.value as Profession);
    setMoneyText(train,`Latih · ${localMoney(cost)}`);
    train.disabled=member.game.local<cost;
   };
   training.onchange=update;update();
   form.append(field('Pelatihan 2 hari virtual',training),train);
   form.onsubmit=event=>{event.preventDefault();void submit({action:'trainResident',resident:person.id,profession:training.value,expectedLocal:trainingCost(training.value as Profession)});};
   const options=node('details',undefined,'job-training');
   options.append(node('summary','Pelatihan karier'),form);
   career.append(options);
  }
  sections.append(career);
  if(applied){
   const application=node('article',undefined,'people-card job-card');
   application.append(node('h4','Menunggu keputusan'),node('p',`${roomName(applied.room)} · ${applied.employer}`),
    button('Tarik lamaran',()=>void submit({action:'withdrawJob',listing:applied.id,resident:person.id})));
   sections.append(application);
  }
  const offers=node('div',undefined,'job-list');
  const profession=professionOf(person);
  for(const offer of market.openings.slice().sort((a,b)=>Number(jobProfession(roomType(b.room.type)!)===profession)-Number(jobProfession(roomType(a.room.type)!)===profession)||b.salary-a.salary)){
   const type=roomType(offer.room.type)!;
   const card=node('article',undefined,'people-card job-card');
   card.append(node('h4',type.name),node('p',offer.employer),node('p',`${offer.slots} posisi · ${localMoney(offer.salary)} / hari`),
    node('small',offer.active?PROFESSIONS[jobProfession(type)]:'Toko sedang tutup'));
   const apply=button(`Lamar · ${localMoney(offer.salary)}`,()=>void submit({action:'applyJob',listing:offer.id,resident:person.id,expectedLocal:offer.salary}));
   apply.disabled=!!ownHire||!!applied||!offer.active||offer.slots<1||member.game.local<offer.salary;
   card.append(apply);offers.append(card);
  }
  sections.append(node('h4','Lowongan distrik'),node('p','Biaya penempatan dibayar saat lamaran diterima. Besarnya setara satu hari gaji.','manage-note'));
  if(offers.childElementCount)sections.append(offers);
  else sections.append(node('p','Belum ada lowongan di distrik.','manage-note'));
 };
 select.onchange=render;
 root.append(field('Pilih penghuni',select),sections,statusRows);
 render();
}
