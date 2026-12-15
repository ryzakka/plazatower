import {roomKey} from './management';
import {floorName,type Room} from './building';
import {roomType} from './catalog';
import {unitArt} from './unit-art';
import {merchandise} from './resources';
import {roomProfile} from './room-profile';
import type {HousingApplication} from './housing-applications';
import {npcBackgroundPosition,NPC_ASSET,residentNpc} from './npc';
import {residentName,type PeopleView,type Resident} from './people';
import {localMoney,setMoneyText} from './currency-ui';
import {HOUSING_ISSUES,LEASE_DAYS,RESIDENT_CLASSES,RESIDENT_PROFILES,RESIDENT_PRIORITIES} from './tower-operations';
import {PROFESSIONS,professionOf} from './resident-career';
import type {JobMarketView} from './district-jobs';
import {gameIcon,gameImage,iconControl,iconField,iconValue,type GameIcon} from './building-ui';
import './people.css';

const pages=[['residents','Penghuni','housing'],['shops','Daftar gerai','business'],['district','Tenaga kerja distrik','district']] as const;
type Page=typeof pages[number][0];
type Person=PeopleView['shops'][number]['staff'][number];
type Shop=PeopleView['shops'][number];
export type HousingApplicationControls={entries:HousingApplication[];deadline:(entry:HousingApplication)=>number;active:(room:Room)=>boolean;
 respond:(room:Room,id:string,decision:'accept'|'skip')=>Promise<void>;canAcceptAll:boolean;acceptAll:()=>Promise<void>};
type Controls={
 view:PeopleView;viewer:string;day:number;online:boolean;editable:boolean;
 locate:(building:string,room:Room|string)=>void;
 edit:(room:Room,action:string,resident?:string)=>Promise<boolean>;
 openFlows?:()=>void;
 career?:{market:JobMarketView;monitoring:boolean;openResident:(id:string,source:HTMLDialogElement)=>void;openShop:(room:Room)=>void};
 section?:'residents'|'shops';
 openShopStock?:(r:Room)=>void;
 openShopSchedule?:(r:Room)=>void;
 openShopPrice?:(r:Room)=>void;
 shopStock?:(r:Room)=>{label:string;empty:boolean}|undefined;
 orderShopStock?:(r:Room)=>void;
 operations:{label:string;status:string;room:Room}[];
};
let page:Page='residents',shopKey='',focusUnit='',scope='';
let refreshResidentProfile:((controls:Controls)=>void)|undefined;
const fmt=(n:number)=>n.toLocaleString('id-ID');
const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
function button(text:string,run:()=>void){
 const control=node('button',text,'secondary');
 control.type='button';
 control.onclick=run;
 return control;
}
const roomTitle=(r:Room)=>roomType(r.type)?.name??'Ruangan';
const roomLocation=(r:Room)=>`${floorName(r.f)} · Blok ${r.x+1}`;
export function personAvatar(id:string){
 const icon=node('span',undefined,'people-avatar');
 icon.style.backgroundImage=`url("${import.meta.env.BASE_URL}assets/${NPC_ASSET}")`;
 icon.style.backgroundPosition=npcBackgroundPosition(residentNpc(id),'front',48);
 icon.setAttribute('aria-hidden','true');
 return icon;
}
export type LeaseSummary={
 renewal:string;
 tenure:string;
 cost?:{label:string;amount:number};
 complaint?:string;
};
export function residentLeaseSummary(person:Resident):LeaseSummary|undefined{
 const {life,finance,lease}=person;
 if(!life)return;
 const now=Date.now();
 const renewal=life.renewalAt===undefined?'Menunggu jadwal kontrak'
  :life.renewalAt<=now?'Menunggu perpanjangan otomatis'
  :new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'}).format(life.renewalAt);
 const hours=Math.floor(Math.max(0,now-(life.tenancyStartedAt??now))/3_600_000);
 const days=Math.floor(hours/24),remainingHours=hours%24;
 const tenure=life.tenancyStartedAt===undefined?'Awal sewa belum tercatat'
  :days?`${fmt(days)} hari${remainingHours?` ${remainingHours} jam`:''}`:hours?`${hours} jam`:'Kurang dari 1 jam';
 const rent=finance?.rentDue;
 const fees=finance?.feesDue;
 const cost=rent!==undefined&&fees!==undefined?{label:'Tagihan sewa + iuran terakhir',amount:rent+fees}
  :lease?.rent!==undefined?{label:'Sewa per hari virtual',amount:lease.rent}
  :rent!==undefined?{label:'Sewa terakhir',amount:rent}:undefined;
 const complaint=life.complaints?(life.mainIssue?HOUSING_ISSUES[life.mainIssue]:'Keluhan belum dirinci'):undefined;
 return {renewal,tenure,cost,complaint};
}
export function leaseSummaryCard(summary:LeaseSummary){
 const box=node('section',undefined,'resident-lease');
 const title=node('h4','Kontrak sewa');
 title.prepend(gameIcon('leaseDeadline'));box.append(title);
 const list=node('dl');
 function add(label:string,value:string,icon:GameIcon,money=false){
  const line=node('div');const name=node('dt',label),amount=node('dd');
  if(money)setMoneyText(amount,value);
  else {name.prepend(gameIcon(icon));amount.textContent=value;}
  line.append(name,amount);list.append(line);
 }
 add('Lama mengontrak',summary.tenure,'clock');
 add('Durasi per kontrak',`${LEASE_DAYS} hari nyata`,'lease');
 add('Perpanjangan',summary.renewal,'leaseDeadline');
 if(summary.cost)add(summary.cost.label,localMoney(summary.cost.amount),'money',true);
 add('Keluhan utama',summary.complaint??'Belum ada keluhan aktif','relax');
 box.append(list);
 return box;
}

function personRow(person:Person,description:string,open:()=>void){
 const control=button('',open);
 control.className='people-person';
 const text=node('span');
 text.append(node('strong',residentName(person.id)),node('small',description));
 control.append(personAvatar(person.id),text);
 return control;
}
function popup(title:string,fill:(body:HTMLElement,close:()=>void)=>void){
 const dialog=node('dialog',undefined,'manage-dialog people-popup');
 dialog.setAttribute('aria-label',title);
 const header=node('header',undefined,'dialog-head');
 const close=()=>dialog.close();
 const dismiss=button('×',close);
 dismiss.setAttribute('aria-label','Tutup '+title.toLowerCase());
 header.append(node('h2',title),dismiss);
 const body=node('div',undefined,'people-popup-body');
 fill(body,close);
 dialog.append(header,body);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();
 return dialog;
}
function origin(c:Controls,person:Person){
 if(person.building!==c.viewer)return c.view.district.find(site=>site.id===person.building)?.name??'Gedung distrik';
 const home=c.view.homes.find(r=>roomKey(r)===person.home);
 return home?`${floorName(home.f)} · Unit ${home.x+1} · Gedung sendiri`:'Gedung sendiri';
}
function profile(c:Controls,p:Person,shop?:Shop){
 const own=c.view.residents.find(person=>person.id===p.id);
 let refresh:((controls:Controls)=>void)|undefined;
 const dialog=popup('Profil penduduk',(body,close)=>{
  function title(icon:GameIcon,text:string){
   const h=node('h4',text);
   h.prepend(gameIcon(icon));
   return h;
  }
  const identity=node('header',undefined,'resident-nameplate');
  const identityText=node('div');
  identityText.append(node('h3',residentName(p.id)));
  if(own?.life)identityText.append(node('p',RESIDENT_PROFILES[own.life.profile].label+' · '+RESIDENT_CLASSES[own.life.class]));
  identity.append(personAvatar(p.id),identityText);
  body.append(identity);
  const homeUnit=c.view.homes.find(room=>roomKey(room)===p.home);
  const home=node('section',undefined,'resident-sheet resident-home');
  home.append(title('housing','Tempat tinggal'),node('p',origin(c,p)));
  if(homeUnit){
   const type=roomType(homeUnit.type);
   if(type)home.append(gameImage(unitArt(type.asset),'resident-home-sprite'));
  }
  if(p.building===c.viewer)home.append(iconControl(button('',()=>{close();c.locate(p.building,p.home);}),'locate','Lihat unit hunian'));
  const job=node('section',undefined,'resident-sheet resident-work');
  const jobDetails=node('div',undefined,'resident-work-detail');
  job.append(title('operator','Pekerjaan'),jobDetails);
  if(own&&c.career){
   const career=button('Bantu karier',()=>c.career!.openResident(own.id,body.closest('dialog')!));
   career.classList.add('resident-primary');career.prepend(gameIcon('build'));
   job.append(career);
  }
  const quick=node('div',undefined,'resident-overview');
  quick.append(home,job);body.append(quick);
  let displayedJob='';
  function renderJob(controls:Controls){
   const resident=controls.view.residents.find(person=>person.id===p.id);
   const current=resident?.job??(shop?{building:c.viewer,room:shop.room}:undefined);
   const destination=current&&controls.view.district.find(site=>site.id===current.building)?.name;
   const hires=controls.career?.market.hires.filter(entry=>entry.resident===p.id);
   const placement=hires?.find(entry=>entry.status==='scheduled')??hires?.[0];
   const profession=resident&&PROFESSIONS[professionOf(resident)];
   const reserved=resident?.pending||controls.view.shops.some(s=>s.manual.some(person=>person.id===p.id));
   const details=placement?.status==='paused'||placement?.status==='scheduled'
    ?placement.employer+' · '+(placement.status==='paused'?'Menunggu toko buka':'Mulai hari virtual berikutnya')
    :current?roomTitle(current.room)+' · '+(destination??'Gedung sendiri')
    :reserved?'Dijadwalkan mulai hari virtual berikutnya':resident?.career?.outside?'Pemasukan luar distrik':
     resident&&!resident.eligible?'Di luar tenaga kerja aktif':'Mencari kerja';
   const signature=JSON.stringify([profession,details,current]);
   if(signature===displayedJob)return;
   displayedJob=signature;jobDetails.replaceChildren();
   if(profession)jobDetails.append(node('strong',profession));
   jobDetails.append(node('p',details));
   if(current)jobDetails.append(button('Lihat tempat kerja',()=>{close();controls.locate(current.building,current.room);}));
  }
  renderJob(c);
  if(!own)return;
  const welfare=node('section',undefined,'resident-sheet resident-welfare');
  const satisfaction=node('strong');
  const meter=node('progress');meter.max=100;meter.setAttribute('aria-label','Kepuasan penghuni');
  const comfort=node('div',undefined,'resident-comfort');
  comfort.append(title('relax','Kepuasan'),satisfaction);
  const outlook=node('p',undefined,'resident-outlook');
  const priorities=node('div',undefined,'resident-priorities');
  const leaseSlot=node('div',undefined,'resident-lease-slot');
  if(own.life){
   welfare.append(comfort,meter,outlook,priorities);
   const living=node('div',undefined,'resident-overview');
   living.append(welfare,leaseSlot);body.append(living);
  }
  const history=node('details',undefined,'resident-disclosure resident-history');
  const timeline=node('ul');
  const historyTitle=node('summary','Riwayat tinggal');historyTitle.prepend(gameIcon('clock'));
  history.append(historyTitle,timeline);history.hidden=true;
  body.append(history);
  const finance=node('details',undefined,'resident-disclosure');
  const financeTitle=node('summary','Keuangan');financeTitle.prepend(gameIcon('money'));
  const facts=node('dl',undefined,'resident-finance');
  const missing=node('p','Belum ada catatan keuangan untuk penghuni ini.','manage-note');
  const amounts:HTMLElement[]=[];
  for(const label of ['Gaji harian','Saldo rekening','Tunai','Dicadangkan untuk belanja','Sewa dibayar','Iuran dibayar','Tunggakan','Pembayaran tunggakan']){
   const value=node('dd');
   const name=node('dt',label);
   if(label==='Tunggakan'){name.classList.add('panel-icon-text');name.prepend(gameIcon('rentArrears'));}
   facts.append(name,value);
   amounts.push(value);
  }
  const assistance=node('p',undefined,'manage-note');assistance.hidden=true;
  finance.append(financeTitle,facts,assistance,missing);body.append(finance);
  let displayed='',displayedLease='',displayedHistory='',displayedProfile='';
  refresh=controls=>{
   renderJob(controls);
   const person=controls.view.residents.find(resident=>resident.id===p.id);
   const lease=person&&residentLeaseSummary(person);
   const signatureLease=JSON.stringify(lease);
   if(signatureLease!==displayedLease){
    displayedLease=signatureLease??'';
    leaseSlot.replaceChildren(...(lease?[leaseSummaryCard(lease)]:[]));
   }
   const life=person?.life;
   const account=person?.finance;
   if(life){
    const risk=life.complaints>=(controls.career?.monitoring?3:2)||!!account?.arrearsDays&&account.arrearsDays>(person.lease?.grace??3);
    const outlookLabel=risk?'Berisiko pindah':life.satisfaction>=68?'Cenderung bertahan':'Masih mempertimbangkan';
    const reason=life.mainIssue?HOUSING_ISSUES[life.mainIssue]:undefined;
    const profile=JSON.stringify([life.satisfaction,life.profile,outlookLabel,reason]);
    if(profile!==displayedProfile){
     displayedProfile=profile;
     satisfaction.textContent=life.satisfaction+'/100';meter.value=life.satisfaction;
     outlook.dataset.tone=risk?'warning':life.satisfaction>=68?'positive':'neutral';
     outlook.textContent=outlookLabel+(reason?' · '+reason:'');
     priorities.replaceChildren(...RESIDENT_PRIORITIES[life.profile].values.map(value=>node('span',value)));
    }
    const historySignature=JSON.stringify(life.history);
    if(historySignature!==displayedHistory){
     displayedHistory=historySignature??'';
     history.hidden=!life.history?.length;
     timeline.replaceChildren(...(life.history??[]).slice().reverse().map(entry=>{
      const event=node('li');
      event.append(node('strong','H'+entry.day),node('span','♥ '+entry.satisfaction+(entry.issue?' · '+HOUSING_ISSUES[entry.issue]:'')));
      return event;
     }));
    }
   }
   facts.hidden=!account;missing.hidden=!!account;
   assistance.hidden=!account?.familyReceived&&!account?.familyGiven;
   if(!assistance.hidden)setMoneyText(assistance,(account?.familyGiven?'Bantuan diberikan · ':'Bantuan diterima · ')+localMoney(account?.familyReceived??account?.familyGiven??0));
   if(!account)return;
   const values=[account.salary,account.bank,account.cash,account.bankHeld+account.cashHeld,account.rentPaid,account.feesPaid??0,account.arrears??0,account.arrearsPaid??0];
   const signature=values.join(',');
   if(signature===displayed)return;
   displayed=signature;
   amounts.forEach((value,index)=>setMoneyText(value,localMoney(values[index])));
  };
  refresh(c);
 });
 dialog.classList.add('resident-profile-dialog');
 refreshResidentProfile=refresh;
 dialog.addEventListener('close',()=>{if(refreshResidentProfile===refresh)refreshResidentProfile=undefined;},{once:true});
}
function renderResidents(root:HTMLElement,c:Controls){
 const groups=new Map<string,PeopleView['residents']>();
 for(const person of c.view.residents){
  const rows=groups.get(person.home)??[];
  rows.push(person);groups.set(person.home,rows);
 }
 const own=c.view.district.find(site=>site.id===c.viewer);
 root.append(node('h3',`${fmt(c.view.residents.length)} penduduk`),
  node('p',`${fmt(own?.employed??0)} bekerja · ${fmt(own?.available??0)} tersedia bekerja`,'manage-note'));
 for(const room of c.view.homes){
  const key=roomKey(room),residents=groups.get(key)??[];
  const unit=node('details',undefined,'people-card');
  unit.dataset.disclosure='residents:'+key;
  const summary=node('summary',undefined,'people-unit-summary');
  summary.append(node('strong',`Unit ${room.x+1} · ${floorName(room.f)}`),node('span',`${residents.length} penghuni`));
  unit.append(summary);
  const contents=node('div',undefined,'people-unit');
  unit.append(contents);
  unit.ontoggle=()=>{
   if(!unit.open||contents.childElementCount)return;
   contents.append(node('p',roomTitle(room),'manage-note'));
   for(const person of residents){
    const job=person.job;
    const work=job?`Bekerja di ${roomTitle(job.room)}`:person.pending?'Penempatan dijadwalkan':person.eligible?'Tersedia bekerja':'Di luar tenaga kerja aktif';
    const life=person.life;
    const description=life?`${RESIDENT_PROFILES[life.profile].label} · ${RESIDENT_CLASSES[life.class]} · ${work}`:work;
    contents.append(personRow(person,description,()=>profile(c,person)));
   }
   contents.append(button('Lihat unit',()=>c.locate(c.viewer,room)));
  };
  root.append(unit);
 }
 if(!c.view.homes.length)root.append(node('p','Hunian yang selesai dibangun akan muncul di sini.','resource-empty'));
 if(focusUnit){
  const target=[...root.querySelectorAll('details')].find(el=>el.dataset.disclosure==='residents:'+focusUnit);
  if(target)requestAnimationFrame(()=>{target.open=true;target.scrollIntoView({block:'nearest'});});
  focusUnit='';
 }
}
export function updateHousingApplicationClocks(now:number,root:ParentNode=document){
 for(const label of root.querySelectorAll<HTMLTimeElement>('[data-application-deadline]')){
  const minutes=Math.max(0,Math.ceil((Number(label.dataset.applicationDeadline)-now)/60_000));
  const text=minutes>=60?`Tersisa ${Math.floor(minutes/60)} j ${minutes%60} mnt`:minutes?`Tersisa ${minutes} mnt`:'Tawaran berakhir';
  if(label.textContent!==text)label.textContent=text;
 }
}
export function renderHousingApplications(root:HTMLElement,rooms:Room[],applications:HousingApplicationControls,editable:boolean,preferredHome?:string){
 const {entries,deadline,active:unitActive,respond}=applications;
 const homes=new Map(rooms.map(room=>[roomKey(room),room]));
 const offers=entries.filter(entry=>homes.has(entry.lease.home))
  .sort((a,b)=>Number(b.lease.home===preferredHome)-Number(a.lease.home===preferredHome)||Number(!!a.accepted)-Number(!!b.accepted)||Number(!!b.expiresAt)-Number(!!a.expiresAt)||deadline(a)-deadline(b));
 if(!offers.length){
  root.append(node('p',homes.size?'Belum ada penawaran kontrak.':'Bangun hunian aktif untuk menerima kontrak.','resource-empty'));
  return;
 }
 if(editable&&offers.some(entry=>!entry.accepted)){
  const toolbar=node('div',undefined,'people-application-toolbar');
  const acceptAll=button('Terima semua',async()=>{
   acceptAll.disabled=true;
   try{await applications.acceptAll();}
   finally{acceptAll.disabled=!applications.canAcceptAll;}
  });
  acceptAll.className='labelled-action';
  acceptAll.prepend(gameIcon('accept'));
  acceptAll.disabled=!applications.canAcceptAll;
  acceptAll.dataset.focusKey='applications:accept-all';
  toolbar.append(acceptAll,node('p','Kontrak yang masih berlaku diterima selama unit aktif dan memiliki ruang kosong.','manage-note'));
  root.append(toolbar);
 }
 const list=node('div',undefined,'people-applications');
 for(const entry of offers){
  const lease=entry.lease,room=homes.get(lease.home)!,active=unitActive(room);
  const card=node('article',undefined,'people-card people-contract-card');
  card.dataset.application=entry.id;
  card.dataset.applicationHome=lease.home;
  card.dataset.state=entry.accepted?'accepted':'pending';
  const intro=node('header',undefined,'people-application-profile');
  const profile=node('div'),name=node('h4',residentName(entry.id));
  profile.append(name,node('p',`${RESIDENT_PROFILES[entry.profile].label} · ${RESIDENT_CLASSES[entry.class]}`));
  intro.append(personAvatar(entry.id),profile);
  card.append(intro,node('p',`${roomTitle(room)} · ${roomLocation(room)}`));
  const price=node('p',undefined,'people-application-rent');
  setMoneyText(price,`${localMoney(lease.rent)} / hari virtual`);
  const due=node('p',undefined,'people-application-due');
  if(entry.accepted)due.append(gameIcon('accept'),active?'Masuk hari berikutnya':'Menunggu unit aktif');
  else{
   const clock=node('time');
   const expiresAt=deadline(entry);
   const date=new Date(expiresAt);
   if(Number.isFinite(date.getTime())){
    clock.dateTime=date.toISOString();
    clock.title=date.toLocaleString('id-ID');
   }
   clock.dataset.applicationDeadline=String(expiresAt);
   due.append(gameIcon('leaseDeadline'),clock);
  }
  card.append(price,due);
  const details=node('details');
  details.dataset.disclosure=`contract:${entry.id}`;
  details.append(node('summary','Rincian kontrak'));
  const facts=node('dl');
  function fact(label:string,value:string){facts.append(node('dt',label),node('dd',value));}
  const preferences=RESIDENT_PRIORITIES[entry.profile];
  fact('Preferensi',preferences.values.join(' · '));
  fact('Sensitif terhadap',preferences.sensitive);
  fact('Durasi',`${LEASE_DAYS} hari nyata · perpanjangan otomatis`);
  fact('Iuran listrik',`${lease.power}% dari tagihan unit`);
  fact('Iuran air',`${lease.water}% dari tagihan unit`);
  fact('Iuran Wi-Fi',lease.wifi?`${localMoney(lease.wifi)} / hari, dibagi penghuni`:'Ditanggung gedung');
  fact('Tenggang tunggakan',`${lease.grace} hari virtual`);
  fact('Cicilan tunggakan',lease.installments?'Tersedia':'Bayar penuh');
  details.append(facts);
  if(!entry.accepted&&editable){
   const controls=node('div',undefined,'people-application-actions');
   const accept=button('Terima kontrak',()=>void decide('accept'));
   accept.classList.add('labelled-action');
   accept.prepend(gameIcon('accept'));
   const skip=button('Lewati',()=>void decide('skip'));
   skip.classList.add('labelled-action');
   skip.prepend(gameIcon('skip'));
   accept.dataset.focusKey='application:accept';
   skip.dataset.focusKey='application:skip';
   accept.classList.remove('secondary');
   accept.disabled=!active;
   if(!active)accept.title='Unit harus aktif untuk menerima kontrak';
   async function decide(decision:'accept'|'skip'){
    if(Date.now()>=deadline(entry))return;
    accept.disabled=skip.disabled=true;
    try{await respond(room,entry.id,decision);}
    finally{accept.disabled=!active;skip.disabled=false;}
   }
   controls.append(accept,skip);card.append(controls);
  }
  card.append(details);
  list.append(card);
 }
 root.append(list);
 updateHousingApplicationClocks(Date.now(),list);
}
function renderDistrict(root:HTMLElement,c:Controls){
 const totals=c.view.district.reduce((total,site)=>({population:total.population+site.population,available:total.available+site.available}),{population:0,available:0});
 root.append(node('h3',`${fmt(totals.available)} tersedia bekerja`),
  node('p',c.online?`Dari ${fmt(totals.population)} penduduk di ${c.view.district.length} gedung aktif.`:'Mode uji lokal memakai tenaga kerja dari hunian gedung ini.','manage-note'));
 const list=node('ul',undefined,'people-sites');
 for(const site of [...c.view.district].sort((a,b)=>Number(b.id===c.viewer)-Number(a.id===c.viewer)||b.available-a.available||a.name.localeCompare(b.name))){
  const entry=node('li',undefined,'people-card people-site');
  const name=node('div');
  name.append(node('strong',site.name),node('small',`${fmt(site.population)} penduduk · ${fmt(site.employed)} bekerja`));
  if(site.id===c.viewer)name.append(node('small','Gedung sendiri'));
  entry.append(name,node('span',`${fmt(site.available)} tersedia`,'people-available'));
  list.append(entry);
 }
 root.append(list);
 if(c.openFlows){
  const flow=button('Arus distrik',c.openFlows);
  flow.classList.add('labelled-action');flow.prepend(gameIcon('district'));
  root.append(flow);
 }
}
function chooseResident(c:Controls,shop:Shop){
 popup('Pilih pegawai',(body,close)=>{
  const search=node('input');
  search.type='search';
  search.placeholder='Cari nama atau gedung';
  search.setAttribute('aria-label','Cari nama atau gedung');
  search.autofocus=true;
  const feedback=node('p',undefined,'manage-note');
  feedback.setAttribute('role','status');
  const list=node('div',undefined,'people-candidates');
  let shown=20,pending=false;
  const render=()=>{
   const query=search.value.trim().toLocaleLowerCase('id-ID');
   const matches=c.view.candidates.filter(p=>(residentName(p.id)+' '+origin(c,p)).toLocaleLowerCase('id-ID').includes(query));
   const visible=matches.slice(0,shown);
   list.replaceChildren();
   for(const p of visible)list.append(personRow(p,origin(c,p),async()=>{
    if(pending)return;
    pending=true;
    try{
     if(await c.edit(shop.room,'assignShopStaff',p.id))close();
     else feedback.textContent='Pilihan belum tersimpan. Periksa ketersediaan terbaru sebelum mencoba lagi.';
    }finally{pending=false;}
   }));
   if(matches.length>shown)list.append(button('Tampilkan lebih banyak',()=>{shown+=20;render();}));
   if(!matches.length)list.append(node('p','Tidak ada calon yang cocok.','resource-empty'));
  };
  search.addEventListener('input',()=>{shown=20;render();});
  body.append(node('p',`${roomTitle(shop.room)} · ${roomLocation(shop.room)}`),
   node('p',shop.staff.length>=shop.need?'Jika posisi terisi, pilihan manual menggantikan satu penempatan otomatis mulai hari virtual berikutnya.':'Pilihan diprioritaskan mulai hari virtual berikutnya.','manage-note'),
   iconField(search,'search'),feedback,list);
  render();
 });
}
function renderShopDetail(root:HTMLElement,c:Controls,shop:Shop){
 const staff=new Set(shop.staff.map(p=>p.id));
 const manual=new Set(shop.manual.map(p=>p.id));
 const needed=Math.max(0,shop.need-shop.staff.length);
 root.append(node('h3',roomTitle(shop.room)),node('p',roomLocation(shop.room),'manage-note'));
 if(!shop.active||needed){
  const staffStatus=node('p',shop.active?`${needed} posisi kosong`:shop.reason,'people-vacancy panel-icon-text');
  if(shop.active)staffStatus.prepend(gameIcon('vacantPosition'));
  root.append(staffStatus);
 }
 const stock=c.shopStock?.(shop.room);
 if(stock){
  const status=node('p',stock.label,'manage-note panel-icon-text');
  status.prepend(gameIcon('shelfStock'));
  root.append(status);
  if(stock.empty&&shop.active&&c.editable&&c.orderShopStock){
   const order=button('Pesan stok',()=>c.orderShopStock?.(shop.room));
   order.className='labelled-action shop-primary-action';
   order.prepend(gameIcon('orderStock'));
   root.append(order);
  }
 }
 for(const person of [...shop.staff,...shop.manual.filter(p=>!staff.has(p.id))]){
  const line=node('div',undefined,'people-staff');
  const pinned=manual.has(person.id);
  const status=pinned?(staff.has(person.id)?'Pilihan manual':shop.active?'Dijadwalkan':'Prioritas tersimpan'):'Otomatis';
  line.append(personRow(person,`${origin(c,person)} · ${status}`,()=>profile(c,person,staff.has(person.id)?shop:undefined)));
  if(c.editable&&shop.active)line.append(button(pinned?'Lepas pilihan':'Tetapkan',
   ()=>void c.edit(shop.room,pinned?'releaseShopStaff':'assignShopStaff',person.id)));
  root.append(line);
 }
 const actions=node('div',undefined,'people-actions');
 actions.setAttribute('role','group');actions.setAttribute('aria-label','Tindakan gerai');
 const shortcut=(key:GameIcon,text:string,open:()=>void)=>{
  const control=iconControl(button('',open),key,text);
  control.dataset.focusKey='shop-action:'+key;
  actions.append(control);
 };
 shortcut('locate','Lihat toko',()=>c.locate(c.viewer,shop.room));
 if(c.openShopStock&&merchandise(shop.room.type))shortcut('shelfStock','Stok gerai',()=>c.openShopStock?.(shop.room));
 if(c.editable&&c.openShopPrice)shortcut('setPrice','Atur harga',()=>c.openShopPrice?.(shop.room));
 if(c.editable&&c.openShopSchedule&&!roomProfile(roomType(shop.room.type)!).office)shortcut('operatingSchedule','Jadwal gerai',()=>c.openShopSchedule?.(shop.room));
 if(c.editable&&c.career?.market.units.some(unit=>roomKey(unit.room)===shop.key))
  shortcut('openings','Buka lowongan',()=>c.career!.openShop(shop.room));
 if(c.editable&&shop.active&&shop.manual.length<shop.need){
  if(c.view.candidates.length)shortcut('assignStaff','Pilih pegawai',()=>chooseResident(c,shop));
  else root.append(node('p','Belum ada calon pegawai yang tersedia.','manage-note'));
 }
 if(c.editable&&shop.manual.length)actions.append(button('Kembalikan ke otomatis',()=>void c.edit(shop.room,'resetShopStaff')));
 root.append(actions);
}
function renderShops(root:HTMLElement,c:Controls){
 const active=c.view.shops.filter(s=>s.active);
 if(c.view.shops.length>1)root.append(node('p',`${active.reduce((n,s)=>n+s.staff.length,0)} pegawai · ${active.reduce((n,s)=>n+s.need-s.staff.length,0)} posisi kosong di gerai aktif`,'people-vacancy'));
 const multiple=c.view.shops.length>1;
 const layout=node('div',undefined,multiple?'people-shops':'people-shops people-shop-single');
 const list=node('div',undefined,'people-shop-list');
 const detail=node('section',undefined,'people-card people-shop-detail');
 const selected=c.view.shops.find(s=>s.key===shopKey)??active[0]??c.view.shops[0];
 function select(shop:Shop,move=false){
  shopKey=shop.key;
  for(const control of list.querySelectorAll('button'))control.setAttribute('aria-pressed',String(control.dataset.shop===shop.key));
  detail.replaceChildren();
  renderShopDetail(detail,c,shop);
  if(move){
   detail.tabIndex=-1;
   detail.focus({preventScroll:true});
   detail.scrollIntoView({block:'nearest'});
  }
 }
 for(const shop of multiple?c.view.shops:[]){
  const control=button('',()=>select(shop,true));
  control.dataset.shop=shop.key;
  control.dataset.focusKey='people-shop:'+shop.key;
  control.append(node('strong',roomTitle(shop.room)),node('small',roomLocation(shop.room)),
   node('span',shop.active?`${shop.staff.length}/${shop.need} pegawai`:'Nonaktif'));
  list.append(control);
 }
 if(selected){
  if(multiple)layout.append(list);
  layout.append(detail);root.append(layout);select(selected);
 }
 else root.append(node('p','Daftar akan terisi saat toko pertama selesai dibangun.','resource-empty'));
 if(c.section)return;
 const operations=node('details',undefined,'people-card people-operations');
 operations.dataset.disclosure='building-operations';
 operations.append(node('summary','Operasional gedung'),node('p','Pos dan tugas utilitas dikelola dari panel fasilitas masing-masing.','manage-note'));
 for(const {label,status,room} of c.operations){
  const post=button('',()=>c.locate(c.viewer,room));
  post.append(node('strong',label),node('small',`${roomTitle(room)} · ${roomLocation(room)} · ${status}`));
  operations.append(post);
 }
 if(!c.operations.length)operations.append(node('p','Belum ada tugas utilitas atau patroli.','manage-note'));
 root.append(operations);
}
export function openPeoplePage(viewer:string,tab:Page,room?:Room){
 scope=viewer;page=tab;
 if(room&&tab==='residents')focusUnit=roomKey(room);
 if(room&&tab==='shops')shopKey=roomKey(room);
}
export function renderPeople(root:HTMLElement,c:Controls){
 refreshResidentProfile?.(c);
 if(scope!==c.viewer){scope=c.viewer;page='residents';shopKey='';focusUnit='';}
 const available=pages.filter(([id])=>c.section==='residents'?id==='residents':c.section==='shops'?id!=='residents':true);
 if(!available.some(([id])=>id===page))page=available[0][0];
 root.classList.add('people-panel');
 const nav=node('nav',undefined,'resource-subnav people-nav');
 nav.setAttribute('aria-label','Penduduk dan pegawai');
 const content=node('section',undefined,'people-content');
 const show=()=>{
  for(const control of nav.querySelectorAll('button'))control.setAttribute('aria-pressed',String(control.dataset.page===page));
  content.replaceChildren();
  if(page==='residents')renderResidents(content,c);
  else if(page==='district')renderDistrict(content,c);
  else renderShops(content,c);
 };
 for(const [id,label,icon] of available){
  const control=button(label,()=>{page=id;show();});
  control.prepend(gameIcon(icon));
  control.dataset.page=id;control.dataset.focusKey='people-tab:'+id;
  nav.append(control);
 }
 if(available.length>1)root.append(nav);
 root.append(content);show();
}
