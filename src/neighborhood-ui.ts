import {gameIcon,type GameIcon} from './building-ui';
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
function card(title:string,sub=''){
 const row=text('article');
 row.append(text('strong',title));
 if(sub)row.append(text('p',sub));
 body.append(row);
 return row;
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
 const signature=JSON.stringify([p.id,day,tab,q,view.jobMarket?.hires,info.jobs,info.partner,info.calendar]);
 if(!reset&&last===signature)return;
 last=signature;
 const scroll=reset?0:body.scrollTop;
 const title=el('neighborhoodRank');
 const stars=c?.stars??1;
 title.replaceChildren(text('b','★'.repeat(stars)+'☆'.repeat(5-stars)),text('span',c?.next??(housing?'Tampung dua penghuni':'Raih 5 penjualan sehari')));
 title.firstElementChild!.setAttribute('aria-label',stars+' dari 5 bintang');
 tabs[1].replaceChildren(gameIcon(housing?'housing':'business'),housing?'Warga':'Gerai');
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
 body.replaceChildren();
 if(tab===0){
  if(q&&(q.later??0)<=day){
   const task=requests[q.kind],row=card(q.name);
   row.className='neighborhood-request';
   const portrait=document.createElement('img');
   portrait.alt='';portrait.src=import.meta.env.BASE_URL+'assets/tutorial/portraits/'+(housing?'calon-penyewa-dasar':'pengelola-kedai')+(q.accepted?'-reaksi':'-santai')+'.webp';
   row.prepend(portrait);
   row.append(text('p',q.accepted?'Terima kasih! Saya tunggu kabarnya.':task.speech),
    text('strong',task.goal+' · '+q.progress+'/'+task.target),meter(q.progress,task.target,task.goal),
    text('small',(housing?'Kenyamanan +2':'Undangan +2 per hari')+' selama 3 hari setelah penilaian harian.'));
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
   if(q.accepted&&q.kind==='crew')controls.append(jobs());
   controls.append(button('skip',q.accepted?'Batalkan':'Lewati',()=>void choose('skip')));
   row.append(controls,feedback);
  }else if(q)card('Ditunda hingga besok','Permintaan akan kembali pada hari virtual berikutnya.');
  if(c&&c.boostUntil>day)card('Hadiah aktif · '+(c.boostUntil-day)+' hari lagi',housing?'Kenyamanan +2':'Undangan +2 per hari');
  if(!c?.stories.length&&!q)card('Kisah pertama',housing?'Sambut penghuni pertama untuk memulai.':'Layani pembeli pertama untuk memulai.');
  for(const s of c?.stories??[]){
   const line=text('div','','neighborhood-story');
   line.append(text('b','H'+s.day),text('span',s.text));body.append(line);
  }
 }else if(tab===1&&housing){
  const people=p.economy.people?.residents??[];
  const links=householdLinks(people,c?.residents??{});
  if(!people.length)card('Belum ada penghuni','Terima kontrak untuk menyambut penghuni pertama.');
  for(const person of people){
   const id=person.id,bio=c?.residents[id],wallet=person.finance;
   const row=card(residentName(id),bio?.goal??'Baru pindah');
   row.prepend(personAvatar(id));
   if(bio){
    const role=view.jobMarket?.hires.find(h=>h.resident===id&&h.lead)?'Kepala sif'
     :bio.employed?bio.xp>=SENIOR_XP?'Senior':'Bekerja':'Tanpa tugas distrik';
    row.append(text('p','Energi '+bio.energy+' · Bahagia '+bio.joy+' · Betah '+bio.bond),
     text('small',(bio.graduate?'Pelatihan −'+GRADUATE_DISCOUNT+'% · ':'')+role+' · XP '+bio.xp));
    const link=links[id];
    if(link)row.append(text('p',(link.family?'Keluarga':'Pasangan')+' · '+residentName(link.partner)+' · Kenyamanan +'+householdComfort(link.family)));
    else if(bio.friend&&bio.socialDays>=4)row.append(text('p','Teman · '+residentName(bio.friend)));
    if(bio.favorite)row.append(text('p','Favorit · '+(bio.product??'')+' di '+bio.favorite));
   }
   if(wallet)row.append(text('p','Tabungan '+localMoney(wallet.bank)));
   if(wallet?.familyGiven)row.append(text('small','Membantu biaya keluarga · '+localMoney(wallet.familyGiven)));
   if(wallet?.familyReceived)row.append(text('small','Dibantu keluarga · '+localMoney(wallet.familyReceived)));
   row.append(jobs(id));
  }
 }else if(tab===1){
  if(!c||!Object.keys(c.shops).length)card('Belum ada rekap gerai','Nilai gerai diperbarui saat pergantian hari.');
  for(const [key,s] of Object.entries(c?.shops??{})){
   const [f,x,id]=key.split(':');
   const row=card(roomType(id)?.name+' · '+floorName(+f)+' / '+(+x+1),s.regulars+' pelanggan tetap · Keahlian tim +'+s.skill+'%');
   row.append(meter(s.popularity,100,'Popularitas'),text('small','Popularitas '+s.popularity+' / 100'));
   const staff=p.economy.people?.staff[key]??[];
   if(staff.length)row.append(text('p',staff.map(id=>residentName(id)+' · '+(c?.staff[personSeed(id)]??0)+' XP').join(' • ')));
   if(view.jobMarket?.hires.some(h=>roomKey(h.room)===key&&h.promotion)){
    row.append(button('upgrade','Tinjau promosi',()=>openLinkedPanel(modal,el('serviceDialog') as HTMLDialogElement,
     ()=>openDistrictJobs({staff:true}),'Kisah gedung')));
   }
   if(view.jobMarket?.units.some(u=>roomKey(u.room)===key&&(u.slots>0||u.hasOpening)))row.append(jobs(undefined,key));
  }
  if(c&&Object.keys(c.shops).length)body.append(text('small','Pelanggan tetap berbelanja di gerai yang sama pada hari berbeda. Popularitas dan langganan menarik lebih banyak pembeli.'));
 }else{
  const cal=info.calendar;
  const current=card(cal.name+' · '+(cal.rainy?'Hujan siang':'Siang cerah'),cal.group?'Tren · '+MALL_GROUPS[cal.group]:'Permintaan normal');
  if(cal.rainy)current.append(text('p','Pengunjung lebih memilih kuliner dan hiburan.'));
  current.append(text('small','Berikutnya · '+cal.next+' dalam '+cal.inDays+' hari'));
  const effect=housing?info.effects.comfort:info.effects.visits;
  if(effect)current.append(text('p',(housing?'Kenyamanan +':'Undangan tambahan +')+effect));
  const coop=card('Kerja sama · '+info.jobs+'/5', 'Pertahankan 5 kontrak kerja antar-menara saat festival. Bonus '+(housing?'kenyamanan':'undangan')+' selama 3 hari, +1 untuk distrik atau +2 untuk mitra.');
  coop.append(text('p',cal.festival?'Festival berlangsung': 'Festival dalam '+cal.festivalIn+' hari virtual'));
  coop.append(meter(info.jobs,5,'Kontrak kerja aktif'),text('small',(info.partner?'Mitra festival':'Belum berkontribusi')+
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
 el('noticeStories').hidden=hide||!r||!!r.accepted||(r.later??0)>(p?.economy.day??0);
 const label=el('manageStories').querySelector('span')!;
 const copy=!el('noticeStories').hidden?'Kisah gedung · Baru':'Kisah gedung · ★ '+(c?.stars??1);
 if(label.textContent!==copy)label.textContent=copy;
 if(modal.open){if(hide)modal.close();else render();}
}
el('neighborhoodClose').onclick=()=>modal.close();
el('manageStories').onclick=()=>openNeighborhood('manage','Kelola gedung');
el('noticeStories').onclick=()=>openNeighborhood('noticeDialog','Notifikasi');
tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render(true);});
