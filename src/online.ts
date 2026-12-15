import {gameIcon} from './building-ui';
import type {PremiumPackId,MarketPricing} from './market-pricing';
import {localMoney,ownCurrency,setCurrencyDistrict,setMoneyText} from './currency-ui';
import {renderDistrictProjects,renderProjectShortcuts,selectDistrictProject,updateProjectCountdowns} from './district-projects-ui';
import type {ProjectKind} from './district-projects';
import {mountChat,updateChatBadge} from './chat-ui';
import {renderJourney,resetJourney} from './first-journey';
import {BUILDING_PERMITS} from './building-permits';
import {permitArchivePanel,renderPermitNotice} from './permit-story';
import {mergeHistory} from './competitive-history';
import {refreshServerNotices} from './interface-ui';
import './final-release.css';
import {avatar,showOwnProfile} from './player-identity-ui';
import {refreshPresence,setPresence} from './player-presence-ui';
import {renderDistrictNeighbors,updateDistrictNeighborHours} from './district-neighbors-ui';
import {confirmMoneyAction} from './money-confirm-ui';
import type {PublicTower} from './competition';
import {districtImage} from './immersion-ui';
import {createClient} from '@supabase/supabase-js';
import {type Projection} from './world';
import {CATALOG,roomType} from './catalog';
import {readEnvelope,describeFailure,OnlineFailure} from './network';
import {markNavigation,setInterfacePath} from './interface-navigation';
import {renderJobMarket,type JobSelection} from './district-jobs-ui';
import {postableJobUnits} from './district-jobs';
import {roomKey} from './management';
const url=String(import.meta.env.VITE_SUPABASE_URL??'').replace(/\/$/,'');
const key=String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY??'');
const configured=/^https:\/\/[^/]+$/.test(url)&&!!key;
const client=configured?createClient(url,key):null;
export async function readPremiumStorePrices():Promise<MarketPricing['premium']>{
 if(!client)return;
 const catalog=await client.from('premium_topup_prices').select('package_id,coins,price_idr').eq('visible',true);
 if(catalog.error)return;
 return Object.fromEntries(catalog.data.map(row=>[row.package_id as PremiumPackId,{coins:row.coins,rupiah:row.price_idr,visible:true}]));
}
type HomeIntent='start'|'login'|'signup'|'forgot';
type LoginMode='login'|'signup'|'forgot'|'new-password';
const RECOVERY_SESSION='plaza-recovery-user';
const {hasRecoveryLink,rejectedAuthLink}=(()=>{
 const fragment=new URLSearchParams(location.hash.slice(1));
 return {
  hasRecoveryLink:fragment.get('type')==='recovery'&&fragment.has('access_token'),
  rejectedAuthLink:fragment.has('error_code')||new URLSearchParams(location.search).has('error_code'),
 };
})();
let recoveryUser:string|undefined;
let recoveryUiReady=false;
client?.auth.onAuthStateChange((event,session)=>{
 if(!hasRecoveryLink||event!=='PASSWORD_RECOVERY'||!session)return;
 recoveryUser=session.user.id;
 if(recoveryUiReady)showRecovery(recoveryUser);
});
let homeIntent:HomeIntent|undefined;
let authBusy=false;
let view:Projection|null=null,busy=false,enabled=false,timer:ReturnType<typeof setInterval>|undefined;
let channel:ReturnType<NonNullable<typeof client>['channel']>|undefined;let live=false,signalPending=false,signalTimer:ReturnType<typeof setTimeout>|undefined;
let browseDistrict:number|undefined;
export function setOnlineBrowseDistrict(next:number|undefined){
 if(browseDistrict===next)return;
 browseDistrict=next;
 if(enabled&&!busy)void remote({action:'snapshot'},true);
}
let visitNeighbor:(tower:PublicTower)=>void=()=>{};
let apply:(v:Projection)=>void=()=>{}, notify:(s:string,error?:boolean)=>void=()=>{};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string)=>{const e=document.createElement(tag);if(text!==undefined)setMoneyText(e,text);return e;};
const btn=(label:string,fn:()=>void,disabled=false)=>{const b=document.createElement('button');setMoneyText(b,label);b.disabled=disabled;b.onclick=fn;return b;};
const input=(type:string,placeholder:string)=>{const x=document.createElement('input');x.type=type;x.placeholder=placeholder;x.setAttribute('aria-label',placeholder);return x;};
const select=(options:{value:string;label:string}[])=>{const x=document.createElement('select');for(const o of options){const opt=document.createElement('option');opt.value=o.value;opt.textContent=o.label;x.append(opt);}return x;};
const fmt=(n:number)=>n.toLocaleString('id-ID');
export const onlineView=()=>enabled?view:null;
export const onlineBusy=()=>busy;
const syncWaiters=new Set<()=>void>();
export function waitForOnlineSync(){
 return busy?new Promise<void>(resolve=>syncWaiters.add(resolve)):Promise.resolve();
}
export const onlineMode=()=>enabled;
function status(s:string,showInService=true){
 setMoneyText($('onlineStatus'),s);
 setMoneyText($('serviceStatus'),showInService?s:'');
}
function dialog(){return $<HTMLDialogElement>('onlineDialog');}
function open(){dialog().classList.toggle('entry-screen',$<HTMLDialogElement>('homeDialog').open); $('localMode').textContent=$<HTMLDialogElement>('homeDialog').open?'Kembali ke beranda':'Kembali ke mode uji lokal';if(!dialog().open)dialog().showModal();}
type ServicePage='projects'|'neighbors'|'transfer'|'chat'|'jobs';
let servicePage:ServicePage='neighbors';let campaignSignature='';let chat:ReturnType<typeof mountChat>|undefined;let pendingService:ServicePage|undefined;
const serviceDialog=()=>$<HTMLDialogElement>('serviceDialog');
const serviceLabels:Record<ServicePage,string>={
 projects:'Proyek distrik',neighbors:'Tetangga',transfer:'Transfer Lokal',chat:'Obrolan publik',jobs:'Bursa Kerja',
};
let jobSelection:JobSelection={},jobSignature='';
export function openDistrictJobs(selection:{resident?:string;unit?:string;staff?:boolean}={}){
 jobSelection={...selection,page:selection.staff?'staff':selection.resident?'career':'openings',posting:!!selection.unit};
 openService('jobs');
}
function mallVacancies(v:Projection|null){
 const owner=v?.me;
 return postableJobUnits(enabled&&owner?.status==='active'&&owner.buildingPermit==='mall'&&
  !owner.economy.bankrupt&&!onlinePermitPending()?v?.jobMarket:undefined);
}
function updateMallVacancyAlert(v:Projection|null){
 const count=mallVacancies(v).reduce((sum,unit)=>sum+unit.slots,0);
 const label=$('mallVacancyCount'),text=`${fmt(count)} posisi kosong`;
 if(label.textContent!==text)label.textContent=text;
 $('mallVacancyOpen').hidden=!count;
}
const jobMarketSignature=(v:Projection)=>JSON.stringify([v.me?.id,v.me?.game.local,v.me?.economy.day,v.jobMarket,v.people?.residents.map(p=>[p.id,p.job,p.life?.profile,p.life?.class,p.career])]);
const walletDialog=()=>$<HTMLDialogElement>('economyDialog');
let transferRecipient:string|undefined;
let neighborsSignature='';
let showNeighborFlows=()=>{};
function returningToWallet(){return servicePage==='transfer'&&!transferRecipient&&walletDialog().open;}
const returningToNeighbors=()=>servicePage==='transfer'&&!!transferRecipient;
export function openService(page:ServicePage,recipient?:string){
 const panel=serviceDialog();
 const changed=panel.dataset.page!==page;
 transferRecipient=recipient;
 servicePage=page;
 if(enabled&&view?.me?.status==='active'&&pendingService===page){
  pendingService=undefined;
  if(dialog().open)dialog().close();
 }
 renderService();
 if(!panel.open){
  panel.showModal();
  $('serviceTitle').focus();
 }else if(changed&&page==='transfer')$('serviceTitle').focus();
 if(changed)$('serviceBody').scrollTop=0;
 if(page==='chat')chat?.scrollLatest();
}
function renderService(){
 const root=$('serviceBody'),panel=serviceDialog(),p=view?.me;
 const active=!!(enabled&&p?.status==='active'&&view);
 $('serviceTitle').textContent=servicePage==='transfer'||servicePage==='chat'?serviceLabels[servicePage]
  :active&&p&&view?'Layanan · '+view.districts[p.district].name:'Layanan distrik';
 panel.dataset.page=servicePage;
 $('serviceBack').hidden=!(returningToWallet()||returningToNeighbors());
 const closeLabel=servicePage==='chat'?'Tutup obrolan':'Tutup layanan';
 $('serviceClose').setAttribute('aria-label',closeLabel);
 $('serviceClose').title=closeLabel;
 $('serviceTabs').hidden=servicePage==='transfer'||servicePage==='chat';
 $('serviceRefresh').hidden=!active;
 document.querySelector<HTMLElement>('[data-service="jobs"]')!.hidden=!view?.jobMarket;
 markNavigation(document.querySelectorAll<HTMLButtonElement>('[data-service]'),tab=>tab.dataset.service===servicePage);
 setInterfacePath(panel,servicePage==='transfer'?(returningToNeighbors()?['Layanan Distrik','Tetangga']:['Ekonomi','Dompet']):
  []);
 if(!active||!p||!view){
  chat=undefined;root.replaceChildren(node('h3',serviceLabels[servicePage]));
  $('serviceStatus').textContent=configured?'Perlu gedung online aktif.':'Dunia online belum dikonfigurasi.';
  if(configured)root.append(node('p','Masuk untuk melanjutkan ke halaman ini.'),btn('Masuk ke akun',()=>{
   pendingService=servicePage;
   $('onlineOpen').click();
  }));
  else root.append(node('p','Layanan ini tersedia di dunia online.'));
  return;
 }
 if(servicePage==='chat'){
  if(!chat){root.replaceChildren();chat=mountChat(root,panel,view,remote);}
  else chat.update(view);
  return;
 }
 chat=undefined;
 const scroll=root.scrollTop;
 if(servicePage==='neighbors'){
  const focused=document.activeElement instanceof HTMLElement&&root.contains(document.activeElement)?document.activeElement.id:undefined;
  neighborsSignature=neighborSignature(view);
  renderDistrictNeighbors(root,view,{
   visit:visitNeighbor,
   flows:()=>{panel.close();showNeighborFlows();},
   jobs:()=>openDistrictJobs(),
   transfer:id=>openService('transfer',id),
   block:(id,blocked)=>void remote({action:blocked?'unblock':'block',to:id}),
  });
  if(focused)document.getElementById(focused)?.focus({preventScroll:true});
 }else if(servicePage==='transfer'){
  renderTransfer(root,view,p,transferRecipient);
 }else if(servicePage==='jobs'){
  jobSignature=jobMarketSignature(view);
  renderJobMarket(root,view,jobSelection,remote);
 }else{
  root.replaceChildren();
  campaignSignature=JSON.stringify(view.projects);
  renderDistrictProjects(root,view,remote);
 }
 root.scrollTop=scroll;
}

function neighborSignature(v:Projection){
 return JSON.stringify([v.me?.id,v.me?.buildingPermit,!!v.jobMarket,v.districts[v.me?.district??0]?.name,v.neighbors,v.rate,v.blocked,v.transferTargets,v.mobilityPolicy?.enabled,v.neighborRoutes,v.competition?.towers?.map(tower=>tower.id)]);
}
function renderTransfer(root:HTMLElement,v:Projection,p:NonNullable<Projection['me']>,recipient?:string){
 const targets=v.neighbors.filter(n=>n.id!==p.id&&!(v.blocked??[]).some(block=>block.id===n.id)&&(!v.transferTargets||v.transferTargets.includes(n.id)));
 const previous=root.querySelector<HTMLSelectElement>('select[data-transfer-target]')?.value;
 const previousAmount=root.querySelector<HTMLInputElement>('input[type=number]')?.value??'';
 const form=document.createElement('form');form.className='district-transfer';
 const to=select([{value:'',label:'Pilih tetangga'},...targets.map(n=>({value:n.id,label:n.identity.name}))]);
 to.required=true;to.dataset.transferTarget='';
 to.value=previous??recipient??'';
 const recipientLabel=node('label','Penerima');recipientLabel.append(to);
 const amount=input('number','Jumlah '+ownCurrency().code);amount.min='1';amount.step='1';amount.required=true;amount.inputMode='numeric';
 amount.value=previousAmount;
 const amountLabel=node('label','Jumlah transfer');amountLabel.append(amount);
 const preview=node('div');preview.className='profile-recipient';
 const submit=node('button','Kirim Lokal');submit.type='submit';
 submit.classList.add('labelled-action');
 submit.prepend(gameIcon('localTransfer'));
 const updateRecipient=()=>{
  const target=targets.find(n=>n.id===to.value);
  preview.replaceChildren(...(target?[avatar(target.playerProfile),node('strong',target.identity.name)]:[]));
  submit.disabled=!target;
 };
 to.onchange=updateRecipient;updateRecipient();
 form.append(preview,node('p',`Kuota tersisa musim ini · ${localMoney(v.quota)}`),recipientLabel,amountLabel,submit);
 if(recipient&&!targets.some(n=>n.id===recipient))form.append(node('p','Tetangga ini tidak dapat menerima transfer.'));
 else if(!targets.length)form.append(node('p','Belum ada tetangga yang dapat menerima transfer.'));
 form.onsubmit=async event=>{
  event.preventDefault();
  const target=targets.find(n=>n.id===to.value),quantity=amount.valueAsNumber;
  if(!target||!Number.isSafeInteger(quantity)||quantity<1||submit.disabled)return;
  submit.disabled=true;
  try{
   if(await confirmMoneyAction('Kirim Transfer Lokal',`Kirim ${localMoney(quantity)} kepada ${target.identity.name}?`,'Kirim')){
    amount.value='';
    if(!await remote({action:'transfer',to:target.id,amount:quantity})){
     const current=root.querySelector<HTMLInputElement>('input[type=number]');
     if(current)current.value=String(quantity);
    }
   }
  }finally{updateRecipient();}
 };
 root.replaceChildren(form);
}

export function openDistrictProject(kind?:ProjectKind){
 selectDistrictProject(kind);
 openService('projects');
}
function updateCampaignView(v:Projection|null){
 renderProjectShortcuts($('districtProjectShortcuts'),v,openDistrictProject);
 if(!v||!serviceDialog().open||servicePage!=='projects')return;
 const signature=JSON.stringify(v.projects);
 const old=campaignSignature;
 if(signature===old)return;
 campaignSignature=signature;
 const root=$('serviceBody'),amount=root.querySelector<HTMLInputElement>('.campaign-form input')?.value;
 const expanded=root.querySelector<HTMLDetailsElement>('.campaign-contributors')?.open;
 renderService();
 const input=root.querySelector<HTMLInputElement>('.campaign-form input');
 if(input&&amount){input.value=String(Math.max(Number(input.min),Math.min(Number(input.max),Number(amount))));}
 const list=root.querySelector<HTMLDetailsElement>('.campaign-contributors');
 if(list&&expanded)list.open=true;
}
const permitDialog=()=>$<HTMLDialogElement>('permitNoticeDialog');
let shownPermitNotice:string|undefined;
const readOnlyControls=new Set<HTMLElement>();
export function onlinePermitPending(){
 return enabled&&!!view?.permitCase;
}
function updatePermitReadOnly(){
 const overlay=$('permitReadOnly');
 const pending=onlinePermitPending();
 if(overlay.hidden===!pending)return;
 overlay.hidden=!pending;
 if(!pending){
  for(const control of readOnlyControls)control.inert=false;
  readOnlyControls.clear();
  return;
 }
 for(const control of Array.from($('app').children)){
  if(!(control instanceof HTMLElement)||control.matches('#world, #permitReadOnly, #loadingScreen, .camera, dialog')||control.inert)continue;
  control.inert=true;
  readOnlyControls.add(control);
 }
 for(const modal of document.querySelectorAll<HTMLDialogElement>('dialog[open]:not(#homeDialog, #onlineDialog, #permitNoticeDialog)'))modal.close();
}
function openPermitNotice(){
 const notice=view?.permitCase??view?.permitRegulation;
 if(!notice)return;
 const modal=permitDialog();
 if(modal.open)return;
 modal.dataset.noticeKind=notice.kind;
 $('permitNoticeTitle').textContent=notice.kind==='mixed'?'Surat pengambilalihan menara':notice.kind==='classified'?'Pemberitahuan perubahan regulasi':'Tetapkan izin menara';
 $('permitNoticeClose').hidden=onlinePermitPending();
 $('permitNoticeDefer').hidden=!onlinePermitPending();
 renderPermitNotice($('permitNoticeBody'),()=>view,remote,()=>modal.close(),()=>$('onlineStatus').textContent??'');
 modal.showModal();
}

function applyView(v:Projection){
 setPresence(v);
 const hud=$('playerProfileOpen');
 hud.replaceChildren(avatar(v.playerProfile,'small',v.me?.id));hud.hidden=v.me?.status!=='active';$('menuFallback').hidden=!hud.hidden;
 const before=view?.me?.status??'none',first=!view;
 if(v.competition&&Array.isArray(v.competition.history)){
  const previous=view?.me?.id===v.me?.id?view?.competition?.history??[]:[];
  v.competition.history=mergeHistory(previous,v.competition.history,v.competition.historyAfter,v.now);
 }
 view=v;
 setCurrencyDistrict(v.me?.district??v.relocation?.archive.district);
 updateMallVacancyAlert(v);
 updateCampaignView(v);updateChatBadge(v);refreshServerNotices();
 if(v.me?.status==='active')apply(v);
 else{
  if(v.relocation)apply(v);
  open();
 }
 updatePermitReadOnly();
 if(dialog().open&&(first||before!==(v.me?.status??'none')))render();
 if(serviceDialog().open){
  const editingJobs=!!document.activeElement?.closest('#serviceBody :is(input,select)');
  if(servicePage==='chat'||servicePage==='neighbors'&&neighborsSignature!==neighborSignature(v)||servicePage==='jobs'&&!editingJobs&&jobSignature!==jobMarketSignature(v))renderService();
  else if(servicePage==='neighbors')updateDistrictNeighborHours($('serviceBody'),v,Date.now());
 }
 if(v.me?.status==='active'&&pendingService&&dialog().open){const page=pendingService;queueMicrotask(()=>openService(page));}
 $('permitNoticeOpen').hidden=!v.permitRegulation;
 const districtLetter=v.permitCase??v.permitRegulation;
 const letter=permitDialog();
 if(letter.open&&letter.dataset.noticeKind!==districtLetter?.kind)letter.close();
 if(!districtLetter){
  shownPermitNotice=undefined;
 }else if(v.me){
  const noticeKey=JSON.stringify([v.me.id,v.me.joinedAt,v.permitsAt,districtLetter.kind]);
  if(shownPermitNotice!==noticeKey)requestAnimationFrame(()=>{
   if(shownPermitNotice===noticeKey||view!==v||$<HTMLDialogElement>('homeDialog').open)return;
   shownPermitNotice=noticeKey;
   openPermitNotice();
  });
 }
}

export async function remote(op:Record<string,unknown>,quiet=false){
 const mutation=op.action!=='snapshot';
 if(!client||!enabled){if(!quiet)notify('Mode online belum aktif.',true);return false;}
 if(mutation&&onlinePermitPending()&&op.action!==(view?.permitCase?.kind==='mixed'?'claimPermitCompensation':'chooseBuildingPermit')){
  if(!quiet)notify('Gedung dalam mode lihat. Sepakati surat distrik untuk melanjutkan.',true);
  return false;
 }
 if(busy){if(!quiet){status('Sinkronisasi sedang berlangsung. Coba kembali.');notify('Sinkronisasi sedang berlangsung. Coba kembali.',true);}return false;}
 busy=true;const requestedDistrict=browseDistrict;const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000);
 try{
  const {data}=await client.auth.getSession();if(!data.session)throw new OnlineFailure('Sesi berakhir. Keluar akun lalu masuk kembali.');
  const presence=!mutation&&!document.hidden&&(!$<HTMLDialogElement>('homeDialog').open||homeIntent==='start');
  const response=await fetch(url+'/functions/v1/plaza-world',{method:'POST',headers:{'Content-Type':'application/json',apikey:key,Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({...op,presence,browseDistrict:requestedDistrict,historyAfter:view?.competition?.history?.at(-1)?.at,requestId:crypto.randomUUID()}),signal:controller.signal});
  const dataOut=readEnvelope(response.status,await response.text());
  if(dataOut.view&&typeof dataOut.view==='object'&&Array.isArray((dataOut.view as Projection).districts))applyView(dataOut.view as Projection);
  else if(dataOut.ok)throw new OnlineFailure('Snapshot server tidak lengkap.',true);
  if(!dataOut.ok){const reason=typeof dataOut.reason==='string'?dataOut.reason:'Permintaan gagal';status(reason);if(!quiet){notify(reason,true);if(serviceDialog().open&&dataOut.view&&servicePage!=='projects')renderService();}return false;}
  status('Tersinkron dengan server.',false);finishHomeEntry();if(!quiet){notify(mutation?'Tindakan diterima server.':'Data berhasil diperbarui.');if(dialog().open)render();if(serviceDialog().open&&servicePage!=='projects')renderService();}return true;
 }catch(e){const msg=describeFailure(e,mutation);status(msg);if(!quiet)notify(msg,true);return false;}finally{
  clearTimeout(timeout);busy=false;
  for(const resolve of syncWaiters)resolve();
  syncWaiters.clear();
  if(!mutation&&requestedDistrict!==undefined){
   document.dispatchEvent(new CustomEvent('plaza:district-snapshot',{
    detail:{district:requestedDistrict,available:view?.visitDistrict?.id===requestedDistrict},
   }));
  }
  if(enabled&&requestedDistrict!==browseDistrict)queueMicrotask(()=>void remote({action:'snapshot'},true));
 }
}
function startPolling(){if(timer)clearInterval(timer);timer=setInterval(()=>{if(enabled&&!document.hidden)void remote({action:'snapshot'},true);},view?.liveSalesEnabled?10000:live?30000:15000);}
function signalRefresh(){signalPending=true;if(signalTimer||!enabled||document.hidden)return;signalTimer=setTimeout(()=>{signalTimer=undefined;if(!enabled||document.hidden)return;if(busy){signalRefresh();return;}if(signalPending){signalPending=false;void remote({action:'snapshot'},true);}},900);}
function startLive(){if(!client||channel)return;channel=client.channel('plaza-revision-v1').on('postgres_changes',{event:'UPDATE',schema:'public',table:'plaza_signal_v1'},()=>signalRefresh()).subscribe((status:string)=>{live=status==='SUBSCRIBED';if(enabled)startPolling();});}
function stopLive(){enabled=false;setPresence();updatePermitReadOnly();shownPermitNotice=undefined;permitDialog().close();setCurrencyDistrict();updateCampaignView(null);updateChatBadge(null);updateMallVacancyAlert(null);live=false;signalPending=false;if(timer)clearInterval(timer);if(signalTimer)clearTimeout(signalTimer);timer=undefined;signalTimer=undefined;if(client&&channel)void client.removeChannel(channel);channel=undefined;}

function finishHomeEntry(){if(!homeIntent||view?.me?.status!=='active')return;const intent=homeIntent;homeIntent=undefined;if(dialog().open)dialog().close();document.dispatchEvent(new CustomEvent('plaza:home-ready',{detail:{start:intent==='start'}}));}
export async function homeAccountStatus():Promise<'signed-in'|'signed-out'|'unconfigured'|'unknown'>{if(!client)return 'unconfigured';try{const {data}=await client.auth.getSession();return data.session?'signed-in':'signed-out';}catch{return 'unknown';}}
export async function openOnlineFromHome(intent:HomeIntent){
 if(authBusy||busy)return;
 homeIntent=intent;
 open();
 $('onlineBody').replaceChildren();
 status('Memeriksa sesi akun…');
 if(!client){render();status('Dunia online belum dikonfigurasi.');return;}
 authBusy=true;
 try{
  const {data}=await client.auth.getSession();
  if(recoveryUser){renderLogin('new-password');return;}
  if(intent==='forgot'){renderLogin('forgot');status('');return;}
  if(data.session){
   if(intent==='login'){
    homeIntent=undefined;
    if(!enabled||!view)await enter();
    else{render();status('Akun tersambung.');}
    document.dispatchEvent(new Event('plaza:home-session'));
   }else await enter();
  }else{
   if(enabled){stopLive();view=null;}
   renderLogin(intent==='signup'?'signup':'login');
   status('');
  }
 }catch{status('Sesi akun tidak dapat diperiksa. Coba kembali.');}
 finally{authBusy=false;}
}
async function enter(){enabled=true;sessionStorage.setItem('plaza-online','yes');status('Menghubungkan ke server…');await remote({action:'snapshot'},true);render();startPolling();startLive();}
function closeOnlineFromHome(){if(recoveryUser){void cancelRecovery(true);return true;}if(!$<HTMLDialogElement>('homeDialog').open)return false;if(busy||authBusy){status('Permintaan sedang berlangsung.');return true;}homeIntent=undefined;pendingService=undefined;resetJourney();if(view?.me?.status!=='active'){stopLive();view=null;sessionStorage.removeItem('plaza-online');}dialog().close();document.dispatchEvent(new Event('plaza:home-session'));return true;}

function openPlayerProfile(){
 const p=onlineView()?.me;
 if(!enabled||!view){
  showOwnProfile(undefined,'Gedung uji lokal','Mode uji lokal');
  return;
 }
 const summary=p?`${view.districts[p.district].name} · Lahan ${p.slot+1} · ${fmt(p.economy.report?.population??0)} jiwa`:'Belum bergabung ke distrik';
 showOwnProfile(view.playerProfile,p?.identity.name??'Akun Plaza Tower',summary,data=>remote({action:'playerProfile',...data},true),p?.id);
}
function clearRecovery(){
 recoveryUser=undefined;
 sessionStorage.removeItem(RECOVERY_SESSION);
}
function showRecovery(user:string){
 recoveryUser=user;
 sessionStorage.setItem(RECOVERY_SESSION,user);
 homeIntent=undefined;
 open();
 status('');
 renderLogin('new-password');
}
async function cancelRecovery(close=false){
 if(!client||authBusy)return;
 authBusy=true;
 try{
  const {error}=await client.auth.signOut({scope:'local'});
  if(error){status('Sesi pemulihan belum bisa ditutup. Coba kembali.');return;}
  clearRecovery();
  if(close)dialog().close();
  else renderLogin();
  status('');
  document.dispatchEvent(new Event('plaza:home-session'));
 }catch{status('Sesi pemulihan belum bisa ditutup. Coba kembali.');}
 finally{authBusy=false;}
}
function initPasswordRecovery(){
 if(!client)return;
 recoveryUiReady=true;
 if(recoveryUser){showRecovery(recoveryUser);return;}
 const auth=client.auth;
 const storedUser=sessionStorage.getItem(RECOVERY_SESSION);
 if(hasRecoveryLink||rejectedAuthLink){
  void auth.initialize().then(({error})=>{
   if(!error&&!rejectedAuthLink)return;
   clearRecovery();
   const clean=new URL(location.href);
   for(const key of ['error','error_code','error_description'])clean.searchParams.delete(key);
   clean.hash='';
   history.replaceState(history.state,'',clean);
   open();
   renderLogin();
   status('Tautan akun kedaluwarsa atau tidak berlaku. Minta tautan baru lewat Lupa sandi.');
  });
 }else if(storedUser){
  void auth.getSession().then(({data})=>{
   if(data.session?.user.id===storedUser)showRecovery(storedUser);
   else clearRecovery();
  });
 }
}

function renderLogin(mode:LoginMode='login',savedEmail=''){
 const root=$('onlineBody');
 root.classList.remove('journey-screen');
 root.classList.add('auth-screen');
 root.replaceChildren();
 const signup=mode==='signup',forgot=mode==='forgot',recovery=mode==='new-password';
 const logo=document.createElement('img');
 logo.className='login-brand';
 logo.src=import.meta.env.BASE_URL+'assets/icon/icon-texthorizontal.png';
 logo.alt='Plaza Tower';
 const title=node('h3',{login:'Masuk ke akun',signup:'Buat akun baru',forgot:'Lupa sandi','new-password':'Atur kata sandi baru'}[mode]);
 const email=input('email','Email');
 email.value=savedEmail;
 email.autocomplete='email';
 email.required=true;
 const password=input('password','Minimal 8 karakter');
 password.minLength=8;
 password.autocomplete=signup||recovery?'new-password':'current-password';
 password.required=true;
 const repeat=input('password','Ulangi kata sandi baru');
 repeat.autocomplete='new-password';
 repeat.required=true;
 const form=node('form');
 form.className='title-auth-form';
 const field=(label:string,control:HTMLInputElement)=>{
  control.setAttribute('aria-label',label);
  const wrapper=node('label',label);
  wrapper.append(control);form.append(wrapper);
 };
 if(!recovery)field('Alamat email',email);
 if(!forgot)field(recovery?'Kata sandi baru':'Kata sandi',password);
 if(recovery)field('Ulangi kata sandi baru',repeat);
 const submit=btn({login:'Masuk',signup:'Daftar akun',forgot:'Kirim tautan pemulihan','new-password':'Simpan kata sandi'}[mode],()=>{});
 submit.type='submit';
 form.append(submit);
 const changeMode=(next:LoginMode)=>{
  status('');
  renderLogin(next,email.value);
  root.querySelector('input')?.focus();
 };
 const back=btn(signup?'Sudah punya akun? Masuk':forgot?'Kembali ke Masuk':recovery?'Batalkan pemulihan':'Belum punya akun? Daftar',
  ()=>recovery?void cancelRecovery():changeMode(signup||forgot?'login':'signup'));
 back.type='button';
 if(mode==='login'){
  const reset=btn('Lupa sandi?',()=>changeMode('forgot'));
  reset.type='button';
  form.append(reset);
 }
 form.append(back);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!client||authBusy)return;
  if(recovery&&password.value!==repeat.value){status('Kata sandi baru dan ulangannya harus sama.');repeat.focus();return;}
  const auth=client.auth;
  const address=email.value.trim();
  const controls=[...form.querySelectorAll('button')];
  authBusy=true;controls.forEach(control=>control.disabled=true);
  try{
   if(forgot){
    status('Mengirim tautan pemulihan…');
    const redirectTo=location.origin+location.pathname;
    const {error}=await auth.resetPasswordForEmail(address,{redirectTo});
    if(error?.status===429){status('Terlalu banyak percobaan. Tunggu sebentar sebelum meminta tautan lagi.');return;}
    if(error&&(!error.status||error.status>=500)){status('Tautan belum dikirim. Coba kembali.');return;}
    renderLogin('login',address);
    status('Jika alamat ini terdaftar, tautan pemulihan akan dikirim. Periksa kotak masuk atau folder spam.');
    return;
   }
   if(recovery){
    const {data}=await auth.getSession();
    if(!recoveryUser||data.session?.user.id!==recoveryUser){
     clearRecovery();renderLogin('forgot');
     status('Sesi pemulihan berakhir. Minta tautan baru.');return;
    }
    const {error}=await auth.updateUser({password:password.value});
    if(error){status(error.message);return;}
    clearRecovery();
    const {error:signOutError}=await auth.signOut({scope:'local'});
    if(signOutError){
     status('Kata sandi tersimpan. Tutup halaman ini lalu masuk kembali.');
     renderLogin();return;
    }
    renderLogin();
    status('Kata sandi sudah diperbarui. Masuk dengan kata sandi baru.');
    document.dispatchEvent(new Event('plaza:home-session'));
    return;
   }
   const credentials={email:address,password:password.value};
   status(signup?'Mendaftarkan akun…':'Memeriksa akun…');
   const {error}=signup?await auth.signUp(credentials):await auth.signInWithPassword(credentials);
   if(error){status(error.message);return;}
   if(signup){
    const {data}=await auth.getSession();
    if(!data.session){
     renderLogin('login',address);
     status('Periksa email untuk konfirmasi akun, kemudian masuk kembali.');
     return;
    }
   }
   await enter();
  }catch{status('Tidak dapat terhubung. Coba kembali.');}
  finally{authBusy=false;controls.forEach(control=>control.disabled=false);}
 };
 root.append(logo,title);
 if(forgot)root.append(node('p','Masukkan email yang Anda pakai untuk akun Plaza Tower.'));
 root.append(form);
 if(signup)root.append(node('p','Gunakan email yang dapat Anda akses untuk konfirmasi.'));
}
function render(){const root=$('onlineBody');root.classList.remove('auth-screen','journey-screen');root.replaceChildren();if(!configured){root.append(node('p','Supabase belum dikonfigurasi. Isi .env.local sesuai README-04.md, lalu mulai ulang Vite. Mode lokal tetap tersedia.'));return;}if(!view){if(enabled){root.append(node('p','Belum ada data server.'),btn('Coba sinkron ulang',()=>void remote({action:'snapshot'})),btn('Keluar akun',logout));}else renderLogin();return;}const p=view.me;
 if(!p){renderJourney(root,()=>view,async(op,profile)=>{
  const relocating=!!view?.relocation;
  if(!await remote({action:'playerProfile',...profile},true))return false;
  if($<HTMLDialogElement>('homeDialog').open)homeIntent='start';
  const ok=await remote(op);
  if(ok&&relocating&&dialog().open)dialog().close();
  return ok;
 },logout);return;}
 resetJourney();
 const profile=btn('Lihat profil saya',openPlayerProfile);
 profile.id='accountProfile';
 if(p.status!=='active'){
  root.append(node('h3',p.status==='dormant'?'Gedung dorman':'Gedung bangkrut'),
   node('p',p.status==='dormant'?'Kembali selama masa pemulihan jika distrik masih memiliki slot.':'Mulai ulang dari nol untuk bergabung kembali.'),profile);
  if(p.status==='dormant')root.append(btn('Pulihkan gedung',()=>void remote({action:'resume'})));
  root.append(btn('Lepas gedung dan mulai ulang',()=>{
   if(confirm('Seluruh progres gedung online akan hilang. Lanjut?'))void remote({action:'resign'});
  }),btn('Keluar akun',logout));
  return;
 }
 const summary=node('section');
 summary.className='online-account-summary';
 const districtLogo=districtImage('logo',p.district);
 districtLogo.classList.add('account-district-logo');
 const details=node('div');
 details.append(node('h3',p.identity.name),node('p',`${view.districts[p.district].name} · Lahan ${p.slot+1}`),
  node('p',live?'Sinkronisasi langsung aktif.':'Sinkronisasi berkala aktif.'));
 if(p.buildingPermit)details.append(node('p',BUILDING_PERMITS[p.buildingPermit]));
 summary.append(districtLogo,details);
 const actions=node('div');
 actions.className='online-account-actions';
 actions.append(profile,btn('Segarkan data',()=>void remote({action:'snapshot'})),btn('Keluar akun',logout));
 const membership=node('details');
 membership.className='online-account-membership';
 membership.append(node('summary','Keanggotaan distrik'),
  node('p','Mengundurkan diri akan menghapus progres gedung online secara permanen.'),
  btn('Mengundurkan diri',()=>{
   if(confirm('Seluruh progres gedung online akan hilang secara permanen. Lanjut?'))void remote({action:'resign'}).then(ok=>{if(ok)location.reload();});
  }));
 if(view.permitCase||view.permitRegulation)actions.append(btn('Baca surat distrik',openPermitNotice));
 root.append(summary,actions);
 if(p.permitArchive){
  const archive=node('details');
  archive.className='permit-archive-summary';
  archive.append(node('summary','Arsip gedung lama'),permitArchivePanel(p.permitArchive,view.districts[p.permitArchive.district].name));
  root.append(archive);
 }
 root.append(membership);
}
async function logout(){resetJourney();stopLive();if(client)await client.auth.signOut();sessionStorage.removeItem('plaza-online');location.reload();}
document.addEventListener('visibilitychange',()=>{if(enabled&&!document.hidden){signalRefresh();chat?.acknowledge();}});
window.setInterval(()=>{
 const now=Date.now();
 updateProjectCountdowns(now);
 refreshPresence();
 if(view&&servicePage==='neighbors'&&serviceDialog().open)updateDistrictNeighborHours($('serviceBody'),view,now);
},1000);
export function initOnline(onView:(v:Projection)=>void,onMessage:(s:string,error?:boolean)=>void,onVisit:(tower:PublicTower)=>void,onNeighborFlows:()=>void){apply=onView;notify=onMessage;visitNeighbor=onVisit;showNeighborFlows=onNeighborFlows;queueMicrotask(initPasswordRecovery);$('homeProfile').onclick=$('playerProfileAction').onclick=openPlayerProfile;$('servicesOpen').onclick=()=>openService(servicePage==='transfer'||servicePage==='chat'?'neighbors':servicePage);
 $('chatOpen').onclick=()=>openService('chat');
 $('mallVacancyOpen').onclick=()=>{
  const unit=mallVacancies(view)[0];
  if(unit)openDistrictJobs({unit:roomKey(unit.room)});
 };
 $('permitNoticeOpen').onclick=openPermitNotice;
 $('permitReadOnlyOpen').onclick=openPermitNotice;
 $('permitNoticeClose').onclick=()=>{if(!onlinePermitPending())permitDialog().close();};
 $('permitNoticeViewOnly').onclick=()=>{
  permitDialog().close();
  $('permitReadOnlyOpen').focus();
 };
 permitDialog().addEventListener('cancel',event=>{if(onlinePermitPending())event.preventDefault();});
 const back=()=>{
  if(returningToNeighbors()){
   const recipient=transferRecipient;openService('neighbors');
   document.getElementById(`neighbor-profile-${recipient}`)?.focus({preventScroll:true});
   return;
  }
  serviceDialog().close();
  walletDialog().querySelector<HTMLButtonElement>('[data-wallet-action="transfer"]')?.focus({preventScroll:true});
 };
 $('serviceBack').onclick=back;
 serviceDialog().addEventListener('cancel',event=>{
  if(!(returningToWallet()||returningToNeighbors()))return;
  event.preventDefault();
  back();
 });
 $('serviceClose').onclick=()=>serviceDialog().close();$('serviceRefresh').onclick=()=>void remote({action:'snapshot'});document.querySelectorAll<HTMLButtonElement>('[data-service]').forEach(b=>b.onclick=()=>openService(b.dataset.service as ServicePage));$('onlineOpen').onclick=async()=>{open();if(!client){render();return;}const {data}=await client.auth.getSession();if(data.session&&!enabled)await enter();else render();};$('onlineClose').onclick=()=>{if(closeOnlineFromHome())return;pendingService=undefined;if(enabled&&!view?.me){sessionStorage.removeItem('plaza-online');location.reload();}else if(!enabled||view?.me?.status==='active')dialog().close();else status('Pulihkan atau lepaskan gedung dahulu, atau pilih mode lokal.');};$('localMode').onclick=()=>{if(closeOnlineFromHome())return;sessionStorage.removeItem('plaza-online');location.reload();};dialog().addEventListener('cancel',e=>{if($<HTMLDialogElement>('homeDialog').open){e.preventDefault();closeOnlineFromHome();}else if(enabled&&view?.me?.status!=='active')e.preventDefault();else pendingService=undefined;});}
