import {homeAccountStatus,openOnlineFromHome,onlineMode,onlineView} from './online';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const dialog=(id:string)=>$<HTMLDialogElement>(id);
export function initHome(startWorld:()=>void){
 const home=dialog('homeDialog');let played=false,request=0;
 const refresh=async()=>{$('homeProfile').hidden=!onlineView()?.me;const id=++request;const state=await homeAccountStatus();if(id!==request)return;const signed=state==='signed-in';$('homeSession').textContent=signed?'Akun tersambung':state==='unconfigured'?'Online belum dikonfigurasi':state==='unknown'?'Sesi belum dapat diperiksa':'Belum masuk';$('homeOnline').textContent=signed?'Akun':'Masuk';$('homeSignup').hidden=signed;$('homeStartHint').textContent=signed?'Lanjutkan dunia online':'Masuk untuk bermain online';};
 const show=()=>{document.title='Plaza Tower — Beranda';if(!home.open)home.showModal();$('homeResume').hidden=!played;void refresh();};
 const play=()=>{try{startWorld();}catch{$('homeSession').textContent='Gim gagal dimuat. Coba muat ulang halaman.';return;}played=true;if(home.open)home.close();document.title='Plaza Tower — Gedung';};
 const sub=(id:string)=>{if(!dialog(id).open)dialog(id).showModal();};
 const settings=()=>{
  $('reset').hidden=onlineMode()||!played;
  $('homeTest').hidden=played&&!onlineMode();
  sub('homeOptionsDialog');
 };
 $('playerHome').onclick=()=>{dialog('playerMenu').close();show();};
 $('playerSettings').onclick=settings;
 $('homeLocal').onclick=()=>void openOnlineFromHome('start');
 $('homeOnline').onclick=()=>void openOnlineFromHome('login');
 $('homeSignup').onclick=()=>void openOnlineFromHome('signup');
 $('homeResume').onclick=()=>{if(!onlineMode()||onlineView()?.me?.status==='active')play();};
 $('homeOptions').onclick=settings;
 $('homeOptionsClose').onclick=()=>dialog('homeOptionsDialog').close();
 $('homeGuide').onclick=()=>sub('guideDialog');
 $('homeAbout').onclick=()=>sub('homeAboutDialog');
 $('homeAboutClose').onclick=()=>dialog('homeAboutDialog').close();
 $('homeTest').onclick=()=>{if(!confirm('Masuk mode uji lokal? Progres online tidak diubah.'))return;dialog('homeOptionsDialog').close();if(onlineMode()){sessionStorage.removeItem('plaza-online');sessionStorage.setItem('plaza-start-local','yes');location.reload();}else play();};
 home.addEventListener('cancel',e=>{e.preventDefault();if(played&&(!onlineMode()||onlineView()?.me?.status==='active'))play();});
 document.addEventListener('plaza:home-session',()=>void refresh());
 document.addEventListener('plaza:home-ready',e=>{void refresh();if((e as CustomEvent<{start:boolean}>).detail.start)play();});
 if(sessionStorage.getItem('plaza-start-local')==='yes'){sessionStorage.removeItem('plaza-start-local');play();}else show();
}
