import {unitArt} from './unit-art';
import type {Projection} from './world';
import {roomType} from './catalog';
import {floorName,type Room} from './building';
import {localMoney,setMoneyText} from './currency-ui';
import {roomKey} from './management';
import {residentName} from './people';
import {personAvatar} from './people-ui';
import {gameIcon,gameImage,iconControl,setGameIcon,type GameIcon} from './building-ui';
import {markNavigation} from './interface-navigation';
import {postableJobUnits} from './district-jobs';
import {RESIDENT_CLASSES,RESIDENT_PROFILES} from './tower-operations';
import {SENIOR_XP,LEAD_BONUS,GRADUATE_DISCOUNT,jobProfession,PROFESSIONS,professionOf,trainingCost,type Profession} from './resident-career';
import './district-jobs.css';

type Market=NonNullable<Projection['jobMarket']>;
type Resident=NonNullable<Projection['people']>['residents'][number];
type Hire=Market['hires'][number];
type Opening=Market['openings'][number];
type BoardPage='openings'|'career'|'staff'|'relocation';
type Send=(command:Record<string,unknown>)=>Promise<boolean>;
type Submit=(command:Record<string,unknown>)=>void;
export type JobSelection={
 resident?:string;unit?:string;page?:BoardPage;posting?:boolean;
 draft?:{unit:string;slots:string;salary:string};pending?:boolean;
};
type Board={market:Market;member:NonNullable<Projection['me']>;selection:JobSelection;submit:Submit;now:number};

const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const el=document.createElement(tag);
 if(text)setMoneyText(el,text);
 if(cls)el.className=cls;
 return el;
};
const roomName=(room:Room)=>roomType(room.type)?.name??'Unit usaha';
const location=(room:Room)=>`${floorName(room.f)} · Blok ${room.x+1}`;
const jobStatuses:Record<string,{label:string;icon:GameIcon;tone:string}>={
 working:{label:'Bekerja',icon:'assignStaff',tone:'positive'},
 paused:{label:'Menunggu toko buka',icon:'operatingSchedule',tone:'warning'},
 scheduled:{label:'Mulai hari berikutnya',icon:'remainingTime',tone:'neutral'},
};

function label(icon:GameIcon,text:string,tone?:string){
 const element=node('span',text,'job-tag');
 element.prepend(gameIcon(icon));
 if(tone)element.dataset.tone=tone;
 return element;
}
function button(text:string,run:()=>void,appearance:'primary'|'secondary'='secondary',icon?:GameIcon,focus?:string){
 const b=node('button',text,`job-action job-${appearance}`);
 b.type='button';b.onclick=run;
 if(icon)b.prepend(gameIcon(icon));
 if(focus)b.dataset.jobFocus=focus;
 return b;
}
function submitButton(text:string){
 const b=node('button',text,'job-action job-primary');
 b.type='submit';return b;
}
function field(text:string,control:HTMLElement){
 const el=node('label',undefined,'job-field');
 el.append(node('span',text),control);
 return el;
}
function empty(icon:GameIcon,title:string,detail?:string){
 const el=node('div',undefined,'job-empty');
 el.append(gameIcon(icon),node('strong',title));
 if(detail)el.append(node('p',detail));
 return el;
}
function markList(){
 return node('div',undefined,'job-list');
}
function residentLine(id:string,description?:string){
 const line=node('div',undefined,'job-person');
 const text=node('div');
 text.append(node('strong',residentName(id)));
 if(description)text.append(node('small',description));
 line.append(personAvatar(id),text);
 return line;
}
function roomCard(room:Room,description:string){
 const card=node('article',undefined,'job-card');
 const portrait=node('div',undefined,'job-room-art');
 const info=node('div',undefined,'job-room-caption');
 const type=roomType(room.type),image=type&&unitArt(type.asset);
 if(image){
  const sprite=gameImage(image,'job-room-sprite');sprite.loading='lazy';portrait.append(sprite);
 }else portrait.append(gameIcon('business'));
 info.append(node('h4',roomName(room)),node('p',description));
 portrait.append(info);card.append(portrait);
 return card;
}
function offerMetrics(offer:Opening){
 const metrics=node('div',undefined,'job-metrics');
 const salary=node('strong',localMoney(offer.salary));
 salary.append(node('small',' / hari'));
 metrics.append(salary,label('vacantPosition',`${offer.slots} posisi kosong`));
 return metrics;
}
function hireCard(hire:Hire,board?:Board){
 const card=node('article',undefined,'job-hire');
 const status=jobStatuses[hire.status];
 card.append(residentLine(hire.resident,`${roomName(hire.room)} · ${hire.employer}`),
  label(status.icon,status.label,status.tone),node('strong',`${localMoney(hire.salary)} / hari`));
 if(board&&!hire.lead&&!hire.nextSalary)card.append(node('small','Pengalaman karier · '+hire.xp+' XP','job-note'));
 if(hire.lead)card.append(label('upgrade','Kepala sif · Produktivitas +'+LEAD_BONUS+'%','positive'));
 else if(hire.nextSalary)card.append(label('remainingTime','Besok · Kepala sif · '+localMoney(hire.nextSalary)+'/hari'));
 else if(board&&hire.promotion){
  const salary=hire.promotion;
  const choice=node('details',undefined,'job-promotion');
  const summary=node('summary','Promosi kepala sif');
  summary.prepend(gameIcon('upgrade'));
  const accept=button('Naikkan gaji · '+localMoney(salary)+'/hari',()=>board.submit({
   action:'promoteResident',...hire.room,resident:hire.resident,listing:hire.listing,expectedSalary:salary
  }),'primary','accept','lead:'+hire.resident);
  accept.disabled=board.member.game.local<salary;
  choice.append(summary,node('p','Mulai besok · Produktivitas +'+LEAD_BONUS+'% saat bertugas. Gaji naik '+localMoney(salary-hire.salary)+'/hari selama kontrak.','job-note'),accept);
  if(accept.disabled)choice.append(node('small','Saldo belum cukup untuk satu hari gaji.','job-note'));
  card.append(choice);
 }
 if(hire.seeking)card.append(node('small','Dapat mencari lowongan lain.','job-note'));
 return card;
}
function hiresList(hires:Hire[],board?:Board){
 const list=markList();
 for(const hire of hires)list.append(hireCard(hire,board));
 return hires.length?list:empty('operator',board?'Belum ada pegawai bursa':'Belum ada penempatan dari bursa');
}

function renderPosting(root:HTMLElement,c:Board){
 const units=postableJobUnits(c.market);
 if(!units.length)return;
 const sheet=node('details',undefined,'job-posting');
 sheet.open=!!c.selection.posting;
 const title=node('summary','Terbitkan lowongan');title.prepend(gameIcon('openings'));
 title.dataset.jobFocus='post';
 const form=node('form',undefined,'job-form');
 const select=node('select');
 select.dataset.jobFocus='unit';
 for(const unit of units)select.add(new Option(`${roomName(unit.room)} · ${location(unit.room)}`,roomKey(unit.room)));
 if(c.selection.unit&&units.some(unit=>roomKey(unit.room)===c.selection.unit))select.value=c.selection.unit;
 const salary=node('input'),slots=node('input');
 salary.type=slots.type='number';salary.required=slots.required=true;
 salary.dataset.jobFocus='salary';slots.dataset.jobFocus='slots';
 const estimate=node('p',undefined,'job-note');
 const unitNow=()=>units.find(unit=>roomKey(unit.room)===select.value);
 const draft=()=>{c.selection.draft={unit:select.value,slots:slots.value,salary:salary.value};};
 const update=()=>{
  const unit=unitNow();
  if(!unit)return;
  const existing=c.selection.draft?.unit===select.value?c.selection.draft:undefined;
  c.selection.unit=select.value;
  salary.min=String(unit.range.min);salary.max=String(unit.range.max);salary.value=existing?.salary??String(unit.range.base);
  slots.min='1';slots.max=String(unit.slots);slots.value=existing?.slots??'1';
  setMoneyText(estimate,`${unit.slots} posisi kosong · Gaji ${localMoney(unit.range.min)}–${localMoney(unit.range.max)} / hari`);
 };
 select.onchange=update;salary.oninput=slots.oninput=draft;update();
 const publish=submitButton('Pasang lowongan');publish.dataset.jobFocus='publish';
 form.append(field('Unit usaha',select),field('Jumlah posisi',slots),field('Gaji lokal per hari',salary),estimate,publish);
 form.onsubmit=event=>{
  event.preventDefault();
  const unit=unitNow();
  if(unit)c.submit({action:'postJob',...unit.room,slots:Number(slots.value),salary:Number(salary.value)});
 };
 sheet.ontoggle=()=>{if(sheet.isConnected)c.selection.posting=sheet.open;};
 sheet.append(title,form);root.append(sheet);
}
function renderEmployer(root:HTMLElement,c:Board){
 renderPosting(root,c);
 if(!c.market.openings.length){
  root.append(empty('openings','Papan lowongan masih kosong',c.market.units.some(unit=>unit.slots>0)?
   'Terbitkan lowongan dari posisi yang tersedia.':'Lowongan tersedia saat unit usaha aktif memiliki posisi kosong.'));
  return;
 }
 const listings=markList();
 for(const offer of c.market.openings){
  const card=roomCard(offer.room,location(offer.room));
  const profession=jobProfession(roomType(offer.room.type)!);
  const content=node('div',undefined,'job-card-content');
  content.append(offerMetrics(offer));
  if(!offer.active)content.append(label('clock','Toko tutup sementara','warning'));
  const applicants=node('section',undefined,'job-applicants');
  const applicantHeading=node('h5',offer.applications.length?`${offer.applications.length} pelamar`:'Belum ada pelamar');
  applicantHeading.classList.add('panel-icon-text');
  applicantHeading.prepend(gameIcon('incomingJobApplication'));
  applicants.append(applicantHeading);
  for(const app of offer.applications.slice().sort((a,b)=>Number(b.profession===profession)-Number(a.profession===profession))){
   const row=node('div',undefined,'job-applicant');
   row.append(residentLine(app.resident,`${app.origin} · ${PROFESSIONS[app.profession]}`));
   if(app.profession===profession)row.append(label('items','Bidang sesuai','positive'));
   const actions=node('div',undefined,'job-actions');
   const accept=button('Terima',()=>c.submit({action:'decideJob',listing:offer.id,resident:app.resident,accept:true}),'primary','accept',`accept:${offer.id}:${app.resident}`);
   accept.setAttribute('aria-label','Terima pelamar');
   accept.disabled=!offer.active||offer.slots<1;
   const decline=button('Tolak',()=>c.submit({action:'decideJob',listing:offer.id,resident:app.resident,accept:false}),'secondary','reject',`decline:${offer.id}:${app.resident}`);
   actions.append(accept,decline);
   row.append(actions);applicants.append(row);
  }
  const footer=node('footer',undefined,'job-card-footer');
  footer.append(button('Tutup lowongan',()=>c.submit({action:'closeJob',listing:offer.id}),'secondary',undefined,`close:${offer.id}`));
  content.append(applicants,footer);card.append(content);listings.append(card);
 }
 root.append(listings);
}

function residentChoice(residents:Resident[],current:Resident,change:(id:string)=>void){
 const box=node('div',undefined,'job-character');
 box.append(personAvatar(current.id));
 const identity=node('div',undefined,'job-character-identity');
 const select=node('select');
 select.dataset.jobFocus='resident';
 for(const person of residents)select.add(new Option(residentName(person.id),person.id));
 select.value=current.id;
 select.onchange=()=>change(select.value);
 identity.append(field('Pilih penghuni',select));
 const traits=node('div',undefined,'job-tags');
 traits.append(label('operator',PROFESSIONS[professionOf(current)]));
 if(current.life)traits.append(label('housing',`${RESIDENT_PROFILES[current.life.profile].label} · ${RESIDENT_CLASSES[current.life.class]}`));
 identity.append(traits);box.append(identity);
 return box;
}
function renderResidentOpenings(root:HTMLElement,c:Board,person:Resident){
 const applied=c.market.openings.find(offer=>offer.applications.some(app=>app.resident===person.id));
 const scheduled=c.market.hires.find(hire=>hire.resident===person.id&&hire.status==='scheduled');
 if(applied){
  const note=node('article',undefined,'job-tracked');
  const text=node('div');
  text.append(label('clock','Menunggu keputusan','warning'),node('p',`${roomName(applied.room)} · ${applied.employer}`));
  note.append(text,button('Tarik lamaran',()=>c.submit({action:'withdrawJob',listing:applied.id,resident:person.id}),'secondary',undefined,'withdraw'));
  root.append(note);
 }
 if(scheduled)root.append(hireCard(scheduled));
 if(!c.market.openings.length){
  root.append(empty('openings','Belum ada lowongan di distrik.'));
  return;
 }
 const listing=markList();
 const profession=professionOf(person);
 const matches=(offer:Opening)=>jobProfession(roomType(offer.room.type)!)===profession;
 const offers=c.market.openings.slice().sort((a,b)=>Number(matches(b))-Number(matches(a))||b.salary-a.salary);
 for(const offer of offers){
  const type=roomType(offer.room.type)!;
  const card=roomCard(offer.room,offer.employer);
  const content=node('div',undefined,'job-card-content');
  const tags=node('div',undefined,'job-tags');
  tags.append(label('business',PROFESSIONS[jobProfession(type)]));
  if(matches(offer))tags.append(label('items','Bidang sesuai','positive'));
  if(!offer.active)tags.append(label('clock','Toko tutup sementara','warning'));
  const apply=button('Lamar',()=>c.submit({action:'applyJob',listing:offer.id,resident:person.id,expectedLocal:offer.salary}),'primary','ledger',`apply:${offer.id}`);
  apply.disabled=!!scheduled||!!applied||!offer.active||offer.slots<1||c.member.game.local<offer.salary;
  apply.setAttribute('aria-label',`Lamar ${type.name} di ${offer.employer}`);
  const cost=node('small',`Biaya penempatan ${localMoney(offer.salary)}`,'job-note');
  const foot=node('footer',undefined,'job-card-footer');
  foot.append(cost,apply);
  content.append(offerMetrics(offer),tags,foot);card.append(content);listing.append(card);
 }
 root.append(listing,node('p','Biaya penempatan dipotong saat lamaran diterima.','job-note'));
}
function renderCareer(root:HTMLElement,c:Board,person:Resident){
 const bio=c.member.community?.residents[person.id];
 if(bio)root.append(label('operator',(bio.xp>=SENIOR_XP?'Senior':'Pengalaman')+' · '+bio.xp+' XP'));
 const roles=c.market.hires.filter(hire=>hire.resident===person.id);
 if(roles.length)root.append(hiresList(roles));
 else if(person.job){
  root.append(label('operator',`Bekerja di ${roomName(person.job.room)}`,'positive'));
 }else if(person.career?.outside){
  root.append(label('money',`Pemasukan luar distrik · ${localMoney(person.career.outside)} / hari`,'positive'));
 }
 const panel=node('section',undefined,'job-training');
 const heading=node('h4','Pelatihan karier');heading.prepend(gameIcon('build'));panel.append(heading);
 const training=person.career?.training;
 const graduate=bio?.graduate??person.career?.graduate;
 const costFor=(job:Profession)=>trainingCost(job,graduate);
 if(graduate)panel.append(label('upgrade','Lulusan · Pelatihan −'+GRADUATE_DISCOUNT+'%','positive'));
 if(training){
  const days=Math.max(1,Math.ceil((training.endsAt-c.now)/(c.member.economy.dayLengthMs??300_000)));
  panel.append(label('clock',`${PROFESSIONS[training.profession]} · ${days} hari virtual tersisa`,'warning'));
 }else{
  const form=node('form',undefined,'job-form'),select=node('select');
  select.dataset.jobFocus='profession';
  for(const [id,name] of Object.entries(PROFESSIONS))if(id!==professionOf(person))select.add(new Option(name,id));
  const start=submitButton('Latih');start.dataset.jobFocus='train';
  const update=()=>{
   const cost=costFor(select.value as Profession);
   setMoneyText(start,`Latih · ${localMoney(cost)}`);
   start.disabled=c.member.game.local<cost;
  };
  select.onchange=update;update();
  form.append(field('Bidang baru',select),label('clock','2 hari virtual'),start);
  form.onsubmit=event=>{event.preventDefault();c.submit({action:'trainResident',resident:person.id,profession:select.value,expectedLocal:costFor(select.value as Profession)});};
  panel.append(form);
 }
 root.append(panel);
}
function renderRelocations(root:HTMLElement,c:Board){
 const list=markList();
 for(const applicant of c.market.relocations){
  const card=node('article',undefined,'job-hire');
  card.append(residentLine(applicant.resident,PROFESSIONS[applicant.profession]));
  if(applicant.scheduled)card.append(label('clock','Pindah pada pergantian hari virtual','positive'));
  else if(c.market.relocationUnits.length){
   const form=node('form',undefined,'job-form'),select=node('select');
   select.dataset.jobFocus=`home:${applicant.resident}`;
   for(const {room,rent} of c.market.relocationUnits)select.add(new Option(`${roomName(room)} · ${location(room)} · ${localMoney(rent)}`,roomKey(room)));
   const confirm=submitButton('Terima relokasi');
   setGameIcon(confirm,'accept');
   form.append(field('Unit pengganti',select),confirm);
   form.onsubmit=event=>{
    event.preventDefault();
    const unit=c.market.relocationUnits.find(item=>roomKey(item.room)===select.value);
    if(unit)c.submit({action:'houseDisplacedResident',resident:applicant.resident,...unit.room,expectedRent:unit.rent});
   };
   card.append(form);
  }else card.append(label('housing','Perlu unit aktif dengan tempat kosong','warning'));
  list.append(card);
 }
 root.append(list);
}

export function renderJobMarket(root:HTMLElement,view:Projection,selection:JobSelection,send:Send){
 const previous=root.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.jobFocus:undefined;
 const market=view.jobMarket,member=view.me;
 root.replaceChildren();
 if(!member||!market){
  root.append(empty('operator','Bursa kerja tersedia untuk menara berizin.'));
  return;
 }
 const mall=member.buildingPermit==='mall';
 const pages:{id:BoardPage;title:string;icon:GameIcon;count?:number}[]=[
  {id:'openings',title:'Lowongan',icon:'openings',count:mall?market.openings.reduce((n,entry)=>n+entry.applications.length,0):undefined},
  mall?{id:'staff',title:'Pegawai',icon:'operator',count:market.hires.length}:{id:'career',title:'Karier',icon:'build'},
 ];
 if(!mall&&market.relocations.length)pages.push({id:'relocation',title:'Relokasi',icon:'relocation',count:market.relocations.length});
 const nav=node('nav',undefined,'job-tabs');
 nav.setAttribute('aria-label','Bagian Bursa Kerja');
 const body=node('div',undefined,'job-board-content');
 const feedback=node('p',undefined,'job-feedback');feedback.setAttribute('role','status');
 if(selection.pending)feedback.textContent='Menyimpan pilihan…';
 const residents=view.people?.residents??[];
 const submit:Submit=async op=>{
  if(selection.pending)return;
  selection.pending=true;
  const update=(message:string)=>{const status=root.querySelector('.job-feedback');if(status)status.textContent=message;};
  update('Menyimpan pilihan…');
  try{
   const saved=await send(op);
   if(saved&&op.action==='postJob'){
    selection.draft=undefined;selection.posting=false;
    const sheet=root.querySelector<HTMLDetailsElement>('.job-posting');
    if(sheet)sheet.open=false;
   }
   update(saved?'Pilihan tersimpan.':'Pilihan belum tersimpan.');
  }finally{selection.pending=false;}
 };
 const c:Board={market,member,selection,submit,now:view.now};
 function render(){
  const page=pages.find(item=>item.id===selection.page)?.id??'openings';
  selection.page=page;
  markNavigation(nav.querySelectorAll('button'),b=>b.dataset.page===page);
  body.replaceChildren();
  if(page==='relocation'){renderRelocations(body,c);return;}
  if(page==='staff'){
   if(c.market.hires.length)body.append(node('p','Satu kepala sif per gerai · Pegawai aktif dengan '+SENIOR_XP+' XP.','job-note'));
   body.append(hiresList(c.market.hires,c));return;
  }
  if(mall){renderEmployer(body,c);return;}
  const person=residents.find(entry=>entry.id===selection.resident)??residents[0];
  if(!person){body.append(empty('housing','Belum ada penghuni','Penghuni akan muncul setelah pindah masuk.'));return;}
  selection.resident=person.id;
  body.append(residentChoice(residents,person,id=>{
   selection.resident=id;render();
   body.querySelector<HTMLSelectElement>('[data-job-focus="resident"]')?.focus({preventScroll:true});
  }));
  if(page==='career')renderCareer(body,c,person);
  else renderResidentOpenings(body,c,person);
 }
 for(const item of pages){
  const tab=button(item.title,()=>{selection.page=item.id;render();root.scrollTop=0;},'secondary',item.icon,`tab:${item.id}`);
  tab.dataset.page=item.id;
  if(item.count)tab.append(node('span',String(item.count),'job-tab-count'));
  nav.append(tab);
 }
 root.append(nav,feedback,body);render();
 if(previous){
  (root.querySelector<HTMLElement>(`[data-job-focus="${CSS.escape(previous)}"]`)??nav.querySelector<HTMLElement>('[aria-current="page"]'))?.focus({preventScroll:true});
 }
}
