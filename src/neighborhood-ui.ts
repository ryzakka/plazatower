import {immersionPath} from './immersion';
import {unitArt} from './unit-art';
import {gameIcon,gameImage,type GameIcon} from './building-ui';
import {floorName} from './building';
import {roomType} from './catalog';
import {localMoney} from './currency-ui';
import {openLinkedPanel} from './interface-navigation';
import {MALL_GROUPS} from './mall-policy';
import {GRADUATE_DISCOUNT,SENIOR_XP} from './resident-career';
import {householdLinks,householdComfort,requests} from './neighborhood';
import {onlineView,openDistrictJobs,remote,waitForOnlineSync} from './online';
import {roomKey} from './management';
import {personSeed,residentName} from './people';
import {personAvatar} from './people-ui';
import './neighborhood.css';

const el=(id:string)=>document.getElementById(id)!;
const modal=el('neighborhood') as HTMLDialogElement;
const body=el('neighborhoodBody');
const tabs=[...el('neighborhoodTabs').querySelectorAll('button')];
let tab=0,last='',busy=false;
function text(tag:string,value='',cls=''){
 const node=document.createElement(tag);
 node.textContent=value;node.className=cls;
 return node;
}
function button(icon:GameIcon,title:string,click:()=>void){
 const b=document.createElement('button');
 b.type='button';b.append(gameIcon(icon),title);b.onclick=click;
 return b;
}
function line(icon:GameIcon,label:string,cls=''){
 const item=text('div','','journal-line '+cls);
 item.append(gameIcon(icon),text('span',label));
 return item;
}
function card(cls:string){
 const row=text('article','',cls);
 body.append(row);
 return row;
}
function note(icon:GameIcon,title:string,sub:string){
 const row=card('journal-note');
 const words=text('div');
 words.append(text('strong',title),text('p',sub));
 row.append(gameIcon(icon),words);
}
function reward(housing:boolean,remaining?:number){
 const row=text('div','',remaining?'quest-prize active':'quest-prize');
 const copy=text('div');
 copy.append(text('small',remaining?'Hadiah aktif':'Hadiah'),text('strong',housing?'Kenyamanan +2':'+2 undangan per hari'));
 row.append(gameImage('inventory-items/umum/kotak_hadiah.webp','gift'),copy,
  line('clock',(remaining??3)+' hari'+(remaining?' lagi':'')));
 return row;
}
function gauge(icon:GameIcon,label:string,value:number,goal=100){
 const box=text('div','','journal-stat');
 const top=line(icon,label);
 top.append(text('b',goal===100?String(value):value+' / '+goal));
 box.append(top,meter(value,goal,label));
 return box;
}
function scenery(district:number,rainy:boolean){
 const scene=text('div','',rainy?'district-scene rain':'district-scene');
 for(const layer of ['far','grove'])scene.append(gameImage(immersionPath(layer,district),layer));
 return scene;
}
function jobs(resident?:string,unit?:string){
 return button('operator','Bursa kerja',()=>openLinkedPanel(modal,el('serviceDialog') as HTMLDialogElement,
  ()=>openDistrictJobs({resident,unit}),'Kisah gedung'));
}
function meter(value:number,goal:number,label:string){
 const bar=document.createElement('progress');
 bar.max=goal;bar.value=value;
 bar.setAttribute('aria-label',label);
 return bar;
}
function render(reset=false){
 const view=onlineView(),info=view?.neighborhood,p=view?.me;
 if(!info||!p){modal.close();return;}
 const c=p.community,day=p.economy.day,q=c?.request,housing=p.buildingPermit==='housing';
 const signature=JSON.stringify([p.id,day,tab,q,c?.at,c?.boostUntil,c?.offerAt,tab===2&&info,
  tab===1&&[view.jobMarket?.hires,view.jobMarket?.units]]);
 if(!reset&&last===signature)return;
 last=signature;
 const scroll=reset?0:body.scrollTop;
 const expanded=new Set(reset?[]:[...body.querySelectorAll('details[open]')].map(d=>d.id));
 const rank=el('neighborhoodRank'),stars=c?.stars??1;
 const badges=text('div','','journal-stars');
 badges.setAttribute('role','img');
 badges.setAttribute('aria-label',stars+' dari 5 bintang');
 for(let i=0;i<5;i++)badges.append(i<stars?gameIcon('items'):gameImage('paket_ui_apartemen_jilid2_HUD/ikon/bintang_kosong.png','game-icon'));
 const target=text('div');
 target.append(text('small',stars<5?'Bintang berikutnya':'Bintang maksimal'),
  text('b',c?.next||(housing?'Tampung dua penghuni':'Raih 5 penjualan sehari')));
 rank.replaceChildren(badges,target);
 tabs[1].replaceChildren(gameIcon(housing?'housing':'business'),housing?'Warga':'Gerai');
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
 body.replaceChildren();
 if(tab===0){
  if(q&&(q.later??0)<=day){
   const task=requests[q.kind],row=card('neighborhood-request');
   const scene=text('div','','quest-scene');
   const portrait=text('div','','quest-portrait');
   if(q.resident){
    portrait.append(personAvatar(q.resident));
    if(q.accepted)portrait.append(gameIcon('relax'));
   }else{
    portrait.append(gameImage('tutorial/portraits/pengelola-kedai'+(q.accepted?'-reaksi':'-santai')+'.webp','quest-manager'));
   }
   const bubble=text('div','','quest-speech');
   bubble.append(text('strong',q.name),text('p',q.accepted?'Terima kasih! Saya tunggu kabarnya, ya.':task.speech));
   scene.append(portrait,bubble);
   const goal=text('div','','quest-goal');
   const status=q.progress>=task.target?'Menunggu penilaian':'Sedang berjalan';
   const heading=q.accepted?line('clock',status):line('ledger','Permintaan baru');
   heading.append(text('b',q.progress+' / '+task.target));
   goal.append(heading,text('strong',task.goal),meter(q.progress,task.target,task.goal),
    text('small','Dinilai tiap pergantian hari virtual.'));
   row.append(scene,goal,reward(housing));
   const controls=text('div','','neighborhood-choices');
   const feedback=text('small');
   feedback.setAttribute('role','status');
   feedback.hidden=true;
   const choose=async(choice:string)=>{
    if(busy)return;
    busy=true;
    const buttons=[...controls.querySelectorAll('button')];
    buttons.forEach(b=>b.disabled=true);
    feedback.hidden=false;feedback.textContent='Menyimpan pilihan…';
    try{
     await waitForOnlineSync();
     const current=onlineView()?.me;
     if(!modal.open||!row.isConnected||current?.id!==p.id||current.joinedAt!==p.joinedAt||current.community?.request?.id!==q.id)return;
     const ok=await remote({action:'communityRequest',id:q.id,choice});
     if(ok&&modal.open&&tab===0){render(true);body.focus({preventScroll:true});}
     else if(!ok)feedback.textContent=el('onlineStatus').textContent||'Coba lagi.';
    }finally{busy=false;buttons.forEach(b=>b.disabled=false);}
   };
   if(!q.accepted)controls.append(button('accept','Terima',()=>void choose('accept')),button('remainingTime','Besok',()=>void choose('later')));
   else if(q.kind==='crew')controls.append(jobs());
   else controls.append(button(housing?'housing':'business',housing?'Lihat warga':'Lihat gerai',()=>{tabs[1].focus();tabs[1].click();}));
   const skip=button('skip',q.accepted?'Batalkan':'Lewati',()=>void choose('skip'));
   skip.title='Jeda permintaan selama 3 hari virtual';
   controls.append(skip);
   row.append(controls,feedback);
  }else if(q)note('calendar','Sampai besok!',q.name+' akan kembali pada hari virtual berikutnya.');
  else if(c&&c.boostUntil>day)body.append(reward(housing,c.boostUntil-day));
  else if(c&&c.offerAt>day)note('clock','Jeda permintaan','Peluang berikutnya dalam '+(c.offerAt-day)+' hari virtual.');
  else if(!c?.firstSuccess)note(housing?'housing':'business','Kisah pertama',housing?'Sambut penghuni pertama untuk memulai.':'Layani pembeli pertama untuk memulai.');
  if(c?.stories.length)body.append(line('ledger','Catatan gedung','journal-title'));
  let date:number|undefined;
  for(const s of c?.stories??[]){
   const entry=text('div','','journal-event');
   entry.append(text('b',date===s.day?'':'H'+s.day),text('span',s.text));
   body.append(entry);
   date=s.day;
  }
 }else if(tab===1&&housing){
  const people=p.economy.people?.residents??[];
  const links=householdLinks(people,c?.residents??{});
  if(!people.length)note('housing','Belum ada penghuni','Terima kontrak untuk menyambut penghuni pertama.');
  for(const person of people){
   const id=person.id,bio=c?.residents[id],wallet=person.finance;
   const row=card('journal-profile');
   const name=text('div');
   name.append(text('strong',residentName(id)),text('p',bio?.goal??'Baru pindah'));
   const profile=text('div','','journal-person');
   profile.append(personAvatar(id),name);
   row.append(profile);
   const details=document.createElement('details');
   details.id='resident-story-'+id;
   details.open=expanded.has(details.id);
   const summary=document.createElement('summary');
   summary.textContent='Profil';
   details.append(summary);
   if(bio){
    const role=view.jobMarket?.hires.find(h=>h.resident===id&&h.lead)?'Kepala sif'
     :bio.employed?bio.xp>=SENIOR_XP?'Senior':'Bekerja':'Tanpa tugas distrik';
    const stats=text('div','','journal-stats');
    stats.append(gauge('power','Energi',bio.energy),gauge('relax','Bahagia',bio.joy),gauge('housing','Betah',bio.bond));
    row.append(stats);
    details.append(line('operator',role+' · '+bio.xp+' XP'));
    if(bio.graduate)details.append(line('upgrade','Pelatihan −'+GRADUATE_DISCOUNT+'%'));
    const link=links[id];
    if(link)details.append(line('neighbors',(link.family?'Keluarga':'Pasangan')+' · '+residentName(link.partner)+' · Kenyamanan +'+householdComfort(link.family)));
    else if(bio.friend&&bio.socialDays>=4)details.append(line('neighbors','Teman · '+residentName(bio.friend)));
    if(bio.favorite)details.append(line('business','Favorit · '+(bio.product??'')+' di '+bio.favorite));
   }
   if(wallet)details.append(line('bank','Tabungan '+localMoney(wallet.bank)));
   if(wallet?.familyGiven)details.append(line('salary','Membantu biaya keluarga · '+localMoney(wallet.familyGiven)));
   if(wallet?.familyReceived)details.append(line('salary','Dibantu keluarga · '+localMoney(wallet.familyReceived)));
   if(bio||wallet)row.append(details);
   row.append(jobs(id));
  }
 }else if(tab===1){
  if(!c||!Object.keys(c.shops).length)note('business','Belum ada rekap gerai','Nilai gerai diperbarui saat pergantian hari.');
  for(const [key,s] of Object.entries(c?.shops??{})){
   const [f,x,id]=key.split(':'),type=roomType(id);
   const row=card('journal-shop');
   const banner=text('div','','journal-person');
   const name=text('div');
   name.append(text('strong',type?.name??id),text('p',floorName(+f)+' · Blok '+(+x+1)));
   banner.append(type?gameImage(unitArt(type.asset),'shop-front'):gameIcon('business'),name);
   row.append(banner,gauge('items','Popularitas',s.popularity));
   const numbers=text('div','','shop-stats');
   numbers.append(line('neighbors',s.regulars+' pelanggan tetap'),line('upgrade','Keahlian tim +'+s.skill+'%'));
   row.append(numbers);
   for(const id of p.economy.people?.staff[key]??[]){
    const worker=text('div','','shop-worker');
    worker.append(personAvatar(id),text('b',residentName(id)),text('span',(c?.staff[personSeed(id)]??0)+' XP'));
    row.append(worker);
   }
   if(view.jobMarket?.hires.some(h=>roomKey(h.room)===key&&h.promotion)){
    row.append(button('upgrade','Tinjau promosi',()=>openLinkedPanel(modal,el('serviceDialog') as HTMLDialogElement,
     ()=>openDistrictJobs({staff:true}),'Kisah gedung')));
   }
   if(view.jobMarket?.units.some(u=>roomKey(u.room)===key&&(u.slots>0||u.hasOpening)))row.append(jobs(undefined,key));
  }
  if(c&&Object.keys(c.shops).length)body.append(text('small','Pelanggan tetap berbelanja di gerai yang sama pada hari berbeda. Popularitas dan langganan menarik lebih banyak pembeli.'));
 }else{
  const cal=info.calendar;
  const current=card('district-now');
  const scene=scenery(p.district,cal.rainy);
  const banner=text('div');
  banner.append(text('small',cal.rainy?'Hujan siang':'Siang cerah'),text('strong',cal.name));
  scene.append(banner);
  current.append(scene,line('business',cal.group?'Tren · '+MALL_GROUPS[cal.group]:'Permintaan normal'));
  if(cal.rainy)current.append(text('p','Pengunjung lebih memilih kuliner dan hiburan.'));
  current.append(line('calendar',cal.next+' dalam '+cal.inDays+' hari'));
  const effect=housing?info.effects.comfort:info.effects.visits;
  if(effect)current.append(line(housing?'relax':'neighbors',(housing?'Kenyamanan +':'Undangan tambahan +')+effect));
  const coop=card('district-coop');
  coop.append(line('trophy',cal.festival?'Festival berlangsung':'Festival dalam '+cal.festivalIn+' hari virtual','journal-title'),
   gauge('operator','Kontrak antar-menara',info.jobs,5),
   text('p','Pertahankan 5 kontrak saat festival untuk bonus '+(housing?'kenyamanan':'undangan')+' selama 3 hari. Distrik +1, mitra +2.'),
   line('neighbors',(info.partner?'Mitra festival':'Belum berkontribusi')+
    ((info.festivalUntil??0)>=p.economy.nextAt?' · Bonus aktif':'')),jobs());
 }
 body.scrollTop=scroll;
}
export function openNeighborhood(source:string,label:string){
 tab=0;
 openLinkedPanel(el(source) as HTMLDialogElement,modal,()=>{render(true);modal.showModal();},label);
}
export function refreshNeighborhood(hidden:boolean){
 const view=onlineView(),p=view?.me,c=p?.community,r=c?.request;
 const hide=hidden||!view?.neighborhood||!p;
 el('manageStories').hidden=hide;
 el('playerStories').hidden=hide;
 el('noticeStories').hidden=hide||!r||!!r.accepted||(r.later??0)>(p?.economy.day??0);
 const label=el('manageStories').querySelector('span')!;
 const fresh=!el('noticeStories').hidden;
 const copy=fresh?'Baru':'★ '+(c?.stars??1);
 el('manageStories').classList.toggle('new-request',fresh);
 if(label.textContent!==copy)label.textContent=copy;
 if(modal.open){if(hide)modal.close();else render();}
}
el('neighborhoodClose').onclick=()=>modal.close();
el('playerStories').onclick=()=>openNeighborhood('playerMenu','Menu pemain');
el('manageStories').onclick=()=>openNeighborhood('manage','Kelola gedung');
el('noticeStories').onclick=()=>openNeighborhood('noticeDialog','Notifikasi');
tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render(true);});
