import {districtCurrency,formatCurrency,GLOBAL_CURRENCY} from './currency';
import {currencyIcon,setMoneyText} from './currency-ui';
import {COLORS,EMBLEMS,districtCapacity,type Projection} from './world';
import {PORTRAITS,BACKGROUNDS,playerIdentity,portraitPath,backgroundPath,type PlayerIdentity} from './player-identity';
import {districtImage} from './immersion-ui';
import {avatar} from './player-identity-ui';
import {BUILDING_PERMITS,type BuildingPermit} from './building-permits';
import {permitArchivePanel,permitChoices,permitDistrictContext,renderPermitLine,welcomeScene} from './permit-story';
const asset=(s:string)=>import.meta.env.BASE_URL+'assets/'+s;
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text:string,fn:()=>void,cls='',disabled=false)=>{const b=el('button',text,cls);b.type='button';b.disabled=disabled;b.onclick=fn;return b;};
type Draft={step:number;permit?:BuildingPermit;speech:number;district:number;slot:number;name:string;color:string;emblem:string;profile:PlayerIdentity;tab:'portrait'|'background'};
let draft:Draft|undefined;export function resetJourney(){draft=undefined;}
export function renderJourney(root:HTMLElement,getView:()=>Projection|null,join:(op:Record<string,unknown>,profile:PlayerIdentity)=>Promise<boolean>,logout:()=>void){
 const v=getView();if(!v)return;
 const relocation=v.relocation,rules=v.permitsAt!==undefined;
 const steps=rules?['Distrik','Izin Menara','Lahan','Identitas','Foto profil']:['Distrik','Lahan','Identitas','Foto profil'];
 const plotStep=steps.indexOf('Lahan'),firstStep=relocation&&rules?1:0;
 const old=relocation?.archive;
 const s=draft??={step:firstStep,speech:0,district:old?.district??-1,slot:-1,name:old?.identity.name??'',
  color:old?.identity.color??COLORS[0],emblem:old?.identity.emblem??EMBLEMS[0],profile:playerIdentity(v.playerProfile),tab:'portrait'};
 let saving=false;
 const eligibleDistrict=(d:Projection['districts'][number])=>relocation?d.id===old?.district&&d.count<districtCapacity(d.id):d.joinable;
 const validDistrict=()=>getView()?.districts.find(d=>d.id===s.district&&eligibleDistrict(d));
 const validPlot=()=>{const d=validDistrict();return !!d&&s.slot>=0&&s.slot<districtCapacity(d.id)&&!d.slots.includes(s.slot);};
 const titles:Record<string,[string,string]>={
  Distrik:['Pilih distrik Anda','Pilih distrik yang pendaftarannya dibuka dan masih punya lahan kosong.'],
  'Izin Menara':['Kantor Perizinan Distrik','Pilih kegiatan utama yang akan dijalankan di menara Anda.'],
  Lahan:['Temukan lahan kosong','Pilih salah satu lahan kosong. Ketersediaan akan diperiksa lagi oleh server.'],
  Identitas:['Beri nama gedung Anda','Nama, warna, dan lambang berlaku selama Anda memiliki gedung ini.'],
  'Foto profil':['Wajah pemilik gedung','Padukan karakter dan latar. Foto profil dapat diganti kapan saja.'],
 };
 function draw(notice=''){
 root.replaceChildren();root.classList.add('journey-screen');
 const current=steps[s.step],last=current==='Foto profil';
 const title=el('div','','journey-intro');
 title.append(el('small',`${relocation?'PENEMPATAN KEMBALI':'PERJALANAN PERTAMA'} · ${s.step+1-firstStep}/${steps.length-firstStep}`),
  el('h3',titles[current][0]),el('p',titles[current][1]));
 root.append(title);
 const trail=el('ol','','journey-steps');trail.style.setProperty('--journey-step-count',String(steps.length-firstStep));steps.forEach((t,i)=>{if(i<firstStep)return;const n=el('li',`${i+1-firstStep}. ${t}`);if(i===s.step)n.setAttribute('aria-current','step');if(i<s.step)n.classList.add('done');trail.append(n);});root.append(trail);const content=el('section','','journey-content');root.append(content);let next:HTMLButtonElement;
 const update=()=>{if(next)next.disabled=saving||(current==='Distrik'?!validDistrict():current==='Izin Menara'?!s.permit:current==='Lahan'?!validPlot():!validPlot()||s.name.trim().length<3);};
 if(current==='Distrik'){
  const row=el('div','','journey-districts');
  const districts=getView()!.districts;
  for(const district of districts){
   const eligible=eligibleDistrict(district),occupied=district.plotCount??district.count,capacity=districtCapacity(district.id);
   const select=button('',()=>{
    if(s.district!==district.id){
     s.district=district.id;
     s.slot=-1;
     s.permit=undefined;
     s.speech=0;
    }
    draw();
   },'journey-district',!eligible);
   select.dataset.district=String(district.id);
   select.setAttribute('aria-pressed',String(s.district===district.id));
   const status=occupied>=capacity?'Penuh':eligible?'Tersedia':district.registrationOpen===false?'Pendaftaran ditutup':'Belum tersedia';
   const currency=districtCurrency(district.id);
   select.setAttribute('aria-label',`${district.name}, ${occupied} dari ${capacity} lahan terisi, ${currency.name}, ${status}`);
   const logo=districtImage('logo',district.id);logo.alt='';
   const coin=el('small','','journey-currency');coin.append(currencyIcon(currency),`${currency.name} · ${currency.code}`);
   select.append(logo,el('strong',district.name),coin,el('small',`${occupied}/${capacity} lahan terisi`),el('small',status,'journey-district-status'));
   row.append(select);
  }
  content.append(row);
  if(!districts.some(eligibleDistrict))content.append(el('p','Tidak ada distrik yang tersedia saat ini. Kembali nanti dan periksa ketersediaan.'));
 }
 if(current==='Izin Menara'){
  const district=getView()?.districts.find(d=>d.id===s.district);
  const name=district?.name??'';
  const scene=welcomeScene(name);
  if(relocation){
   const local=formatCurrency(relocation.local,districtCurrency(relocation.archive.district));
   const global=formatCurrency(relocation.global,GLOBAL_CURRENCY);
   const balance=el('p','','permit-relocation');
   setMoneyText(balance,`Lahan lama telah dikosongkan. Saldo siap digunakan di Distrik ${name}: ${local} · ${global}`);
   const archive=el('details','','permit-archive-summary');
   archive.append(el('summary','Arsip gedung lama'),permitArchivePanel(relocation.archive,name));
   content.append(balance,archive);
  }
  if(!relocation&&s.speech<scene.lines.length){
   content.append(renderPermitLine(scene,s.speech,name,()=>{s.speech++;draw();},()=>{s.speech--;draw();},()=>{s.speech=scene.lines.length;draw();},s.profile));
   const actions=el('div','','journey-nav');
   actions.append(button('Kembali ke distrik',()=>{s.step--;draw();}));
   root.append(actions,button('Keluar akun',logout,'journey-logout'));
   return;
  }
  if(district)content.append(permitDistrictContext(district));
  content.append(permitChoices(s.permit,permit=>{s.permit=permit;update();}),
   el('p','Toilet, ATM, tempat duduk, dan utilitas tersedia untuk kedua izin.','permit-shared-facilities'));
 }
 if(current==='Lahan'){const d=getView()!.districts.find(d=>d.id===s.district);if(d){const label=el('div','','journey-region');label.append(districtImage('icon',d.id),el('strong',d.name));content.append(label);const plots=el('div','','journey-plots');for(let i=0;i<districtCapacity(d.id);i++){const occupied=d.slots.includes(i);const b=button('',()=>{s.slot=i;draw();},'journey-plot',occupied||!eligibleDistrict(d));b.setAttribute('aria-label',`Lahan ${i+1}, ${occupied?'terisi':'kosong'}`);b.setAttribute('aria-pressed',String(s.slot===i));b.append(el('span',occupied?'▥':'♧','plot-symbol'),el('strong',`Lahan ${i+1}`),el('small',occupied?'Terisi':'Kosong'));plots.append(b);}content.append(plots);}}
 if(current==='Identitas'){const preview=el('div','','journey-building');const symbol=el('span',s.emblem);const namePreview=el('strong',s.name||'Nama gedung Anda');preview.append(symbol,namePreview);preview.style.setProperty('--chosen',s.color);content.append(preview);const label=el('label','Nama gedung');const name=el('input');name.type='text';name.maxLength=32;name.minLength=3;name.value=s.name;name.placeholder='Contoh: Hanaruka Tower';name.autocomplete='off';name.oninput=()=>{s.name=name.value;namePreview.textContent=s.name.trim()||'Nama gedung Anda';update();};label.append(name);content.append(label);for(const [title,values,isColor] of [['Warna identitas',COLORS,true],['Lambang gedung',EMBLEMS,false]] as const){content.append(el('h4',title));const choices=el('div','','journey-swatches');for(const value of values){const b=button(isColor?'':value,()=>{if(isColor){s.color=value;preview.style.setProperty('--chosen',value);}else{s.emblem=value;symbol.textContent=value;}for(const child of choices.querySelectorAll('button'))child.setAttribute('aria-pressed',String(child.dataset.value===value));},'journey-swatch');b.dataset.value=value;b.setAttribute('aria-label',isColor?`Warna ${value}`:`Lambang ${value}`);b.setAttribute('aria-pressed',String(value===(isColor?s.color:s.emblem)));if(isColor)b.style.setProperty('--swatch',value);choices.append(b);}content.append(choices);}}
 if(last){const hero=el('div','','journey-profile');hero.append(avatar(s.profile,'large'),el('strong',s.name.trim()),el('small',`${validDistrict()?.name??'Distrik tidak tersedia'} · Lahan ${s.slot+1}${s.permit?' · '+BUILDING_PERMITS[s.permit]:''}`));content.append(hero);const tabs=el('div','','journey-profile-tabs');for(const t of ['portrait','background'] as const){const b=button(t==='portrait'?'Karakter':'Latar belakang',()=>{s.tab=t;draw();});b.setAttribute('aria-pressed',String(s.tab===t));tabs.append(b);}content.append(tabs);const choices=el('div','','journey-avatar-choices');const ids=s.tab==='portrait'?PORTRAITS:BACKGROUNDS;ids.forEach((id,i)=>{const b=button('',()=>{s.profile=s.tab==='portrait'?{...s.profile,avatarId:id as PlayerIdentity['avatarId']}:{...s.profile,avatarBackgroundId:id as PlayerIdentity['avatarBackgroundId']};draw();});b.setAttribute('aria-label',`${s.tab==='portrait'?'Karakter':'Latar belakang'} ${i+1}`);b.setAttribute('aria-pressed',String(id===(s.tab==='portrait'?s.profile.avatarId:s.profile.avatarBackgroundId)));const img=el('img');img.alt='';img.src=asset((s.tab==='portrait'?portraitPath(id as PlayerIdentity['avatarId']):backgroundPath(id as PlayerIdentity['avatarBackgroundId'])).replace('player/','player/display/'));b.append(img);choices.append(b);});content.append(choices);}
 const message=el('p',notice,'journey-message');message.setAttribute('role','status');
 const reselect=()=>{
  if(validPlot())return false;
  const district=validDistrict();
  s.slot=-1;s.step=district?plotStep:firstStep;
  draw(district?'Lahan tadi sudah terisi. Pilih lahan kosong lain di distrik ini.':relocation?'Distrik asal sedang penuh. Saldo tetap tersimpan sampai ada lahan kosong.':'Distrik tadi sudah penuh atau pendaftarannya ditutup. Pilih distrik yang tersedia.');
  return true;
 };
 const nav=el('div','','journey-nav');
 const back=button('Kembali',()=>{s.step--;draw();},'',s.step===firstStep);
 next=button(last?'Konfirmasi & mulai':'Lanjut',async()=>{
  if(saving)return;
  if(s.step>plotStep&&reselect())return;
  if((current==='Izin Menara'||current==='Lahan')&&!validDistrict()){reselect();return;}
  if(!last){s.step++;draw();return;}
  if(!confirm(`Buat ${s.name.trim()} di ${validDistrict()!.name}, lahan ${s.slot+1}${s.permit?' dengan izin '+BUILDING_PERMITS[s.permit]:''}?`))return;
  saving=true;
  const controls=[...root.querySelectorAll<HTMLButtonElement>('button')].filter(b=>!b.disabled);
  controls.forEach(b=>b.disabled=true);
  message.textContent='Menyiapkan profil dan gedung…';
  try{
   if(await join({action:'join',district:s.district,slot:s.slot,name:s.name.trim(),color:s.color,emblem:s.emblem,permit:s.permit},s.profile)){resetJourney();return;}
   saving=false;
   if(!reselect())message.textContent='Belum berhasil. Periksa pesan server di atas, lalu coba lagi.';
  }finally{saving=false;controls.forEach(b=>b.disabled=false);update();}
 },'journey-primary');
 nav.append(back,next);root.append(message,nav,button('Keluar akun',logout,'journey-logout'));update();}
 draw();
}
