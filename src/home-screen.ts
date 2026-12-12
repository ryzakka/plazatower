import {homeAccountStatus,openOnlineFromHome,onlineMode,onlineView} from './online';
import {setUnitArtStyle,unitArtStyle} from './unit-art';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const dialog=(id:string)=>$<HTMLDialogElement>(id);

export function initHome(startWorld:()=>void,refreshUnitArt:()=>void){
 const home=dialog('homeDialog');
 const resume=$<HTMLButtonElement>('homeResume');
 const online=$<HTMLButtonElement>('homeStartOnline');
 const local=$<HTMLButtonElement>('homeLocalPlay');
 const art=$<HTMLSelectElement>('unitArtStyle');
 art.value=unitArtStyle();
 art.onchange=()=>{if(setUnitArtStyle(art.value))refreshUnitArt();};
 let played=false;
 let request=0;
 let session:Awaited<ReturnType<typeof homeAccountStatus>>|'checking'='checking';

 const resumable=()=>played&&(!onlineMode()||onlineView()?.me?.status==='active');
 function renderHome(){
  const canResume=resumable();
  const signed=session==='signed-in';
  const checking=session==='checking';
  const offline=session==='unconfigured';
  resume.hidden=!canResume;
  online.hidden=checking||offline||(canResume&&onlineMode());
  online.textContent=signed?'Main online':'Masuk untuk main online';
  local.hidden=canResume&&!onlineMode();
  const primary=[resume,online,local].find(button=>!button.hidden);
  for(const button of [resume,online,local])button.classList.toggle('title-start',button===primary);
  $('homeProfile').hidden=!onlineView();
  $('homeOnline').hidden=!signed||(canResume&&!onlineMode());
  $('homeSignup').hidden=session!=='signed-out';
  $('homeForgot').hidden=session!=='signed-out';
  $('homeAuth').hidden=$('homeSignup').hidden&&$('homeForgot').hidden&&$('homeProfile').hidden&&$('homeOnline').hidden;
  $('homeSession').textContent=canResume&&!onlineMode()?'Mode uji lokal sedang berjalan.'
   :signed?'Akun online tersambung.'
   :offline?'Mode uji lokal tersedia.'
   :checking?'Memeriksa sesi…'
   :session==='unknown'?'Sesi akun belum dapat diperiksa.'
   :'Masuk untuk menyimpan progres.';
 }
 async function refresh(){
  const id=++request;
  const state=await homeAccountStatus();
  if(id!==request)return;
  session=state;
  renderHome();
 }
 function show(){
  document.title='Plaza Tower — Beranda';
  renderHome();
  if(!home.open){
   home.showModal();
   $('titleName').focus({preventScroll:true});
  }
  void refresh();
 }
 function play(){
  try{startWorld();}
  catch{$('homeSession').textContent='Gim gagal dimuat. Coba muat ulang halaman.';return;}
  played=true;
  if(home.open)home.close();
  document.title='Plaza Tower — Gedung';
 }
 function playLocal(confirmMode=false){
  if((confirmMode||onlineMode())&&!confirm('Masuk mode uji lokal? Progres online tetap tersimpan.'))return;
  if(dialog('homeOptionsDialog').open)dialog('homeOptionsDialog').close();
  if(onlineMode()){
   sessionStorage.removeItem('plaza-online');
   sessionStorage.setItem('plaza-start-local','yes');
   location.reload();
  }else play();
 }
 function open(id:string){
  if(!dialog(id).open)dialog(id).showModal();
 }
 function settings(){
  $('reset').hidden=onlineMode()||!played;
  $('homeTest').hidden=played&&!onlineMode();
  open('homeOptionsDialog');
 }
 $('playerHome').onclick=()=>{dialog('playerMenu').close();show();};
 $('playerSettings').onclick=settings;
 online.onclick=()=>void openOnlineFromHome('start');
 local.onclick=()=>playLocal();
 resume.onclick=()=>{if(resumable())play();};
 $('homeOnline').onclick=()=>void openOnlineFromHome('login');
 $('homeSignup').onclick=()=>void openOnlineFromHome('signup');
 $('homeForgot').onclick=()=>void openOnlineFromHome('forgot');
 $('homeOptions').onclick=settings;
 $('homeOptionsClose').onclick=()=>dialog('homeOptionsDialog').close();
 $('homeGuide').onclick=()=>open('guideDialog');
 $('homeAbout').onclick=()=>open('homeAboutDialog');
 $('homeAboutClose').onclick=()=>dialog('homeAboutDialog').close();
 $('homeTest').onclick=()=>playLocal(true);
 home.addEventListener('cancel',event=>{
  event.preventDefault();
  if(resumable())play();
 });
 document.addEventListener('plaza:home-session',()=>void refresh());
 document.addEventListener('plaza:home-ready',event=>{
  void refresh();
  if((event as CustomEvent<{start:boolean}>).detail.start)play();
 });
 if(sessionStorage.getItem('plaza-start-local')==='yes'){
  sessionStorage.removeItem('plaza-start-local');
  play();
 }else show();
}
