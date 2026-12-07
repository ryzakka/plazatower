import {districtCurrency} from './currency';
import {currencyIcon} from './currency-ui';
import {COLORS,EMBLEMS,type Projection} from './world';
import {PORTRAITS,BACKGROUNDS,playerIdentity,portraitPath,backgroundPath,type PlayerIdentity} from './player-identity';
import {districtImage} from './immersion-ui';
import {avatar} from './player-identity-ui';
const asset=(s:string)=>import.meta.env.BASE_URL+'assets/'+s;
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text:string,fn:()=>void,cls='',disabled=false)=>{const b=el('button',text,cls);b.type='button';b.disabled=disabled;b.onclick=fn;return b;};
type Draft={step:number;district:number;slot:number;name:string;color:string;emblem:string;profile:PlayerIdentity;tab:'portrait'|'background'};
let draft:Draft|undefined;export function resetJourney(){draft=undefined;}
export function renderJourney(root:HTMLElement,getView:()=>Projection|null,join:(op:Record<string,unknown>,profile:PlayerIdentity)=>Promise<boolean>,logout:()=>void){
 const v=getView();if(!v)return;const s=draft??={step:0,district:-1,slot:-1,name:'',color:COLORS[0],emblem:EMBLEMS[0],profile:playerIdentity(v.playerProfile),tab:'portrait'};let saving=false;const steps=['Distrik','Lahan','Identitas','Foto profil'];
 const validDistrict=()=>getView()?.districts.find(d=>d.id===s.district&&d.joinable);const validPlot=()=>{const d=validDistrict();return !!d&&s.slot>=0&&s.slot<10&&!d.slots.includes(s.slot);};
 function draw(notice=''){root.replaceChildren();root.classList.add('journey-screen');const title=el('div','','journey-intro');title.append(el('small',`PERJALANAN PERTAMA · ${s.step+1}/4`),el('h3',['Pilih distrik Anda','Temukan lahan pertama','Beri nama gedung Anda','Wajah pemilik gedung'][s.step]),el('p',['Pilih distrik yang pendaftarannya dibuka dan masih punya lahan kosong.','Pilih salah satu lahan kosong. Ketersediaan akan diperiksa lagi oleh server.','Nama, warna, dan lambang berlaku selama Anda memiliki gedung ini.','Padukan karakter dan latar. Foto profil dapat diganti kapan saja.'][s.step]));root.append(title);
 const trail=el('ol','','journey-steps');steps.forEach((t,i)=>{const n=el('li',`${i+1}. ${t}`);if(i===s.step)n.setAttribute('aria-current','step');if(i<s.step)n.classList.add('done');trail.append(n);});root.append(trail);const content=el('section','','journey-content');root.append(content);let next:HTMLButtonElement;
 const update=()=>{if(next)next.disabled=saving||(s.step===0?!validDistrict():s.step===1?!validPlot():s.step===2?s.name.trim().length<3:!validPlot()||s.name.trim().length<3);};
 if(s.step===0){const row=el('div','','journey-districts');for(const d of getView()!.districts){const b=button('',()=>{s.district=d.id;s.slot=-1;draw();},'journey-district',!d.joinable);b.dataset.district=String(d.id);b.setAttribute('aria-pressed',String(s.district===d.id));const status=d.joinable?'Tersedia':d.registrationOpen===false?'Pendaftaran ditutup':d.count>=10?'Penuh':'Belum tersedia';
 const currency=districtCurrency(d.id);
 b.setAttribute('aria-label',`${d.name}, ${d.count} dari 10 lahan terisi, ${currency.name}, ${status}`);
 const logo=districtImage('logo',d.id);logo.alt='';
 const coin=el('small','','journey-currency');coin.append(currencyIcon(currency),`${currency.name} · ${currency.code}`);
 b.append(logo,el('strong',d.name),coin,el('small',`${d.count}/10 lahan terisi`),el('small',status,'journey-district-status'));row.append(b);}content.append(row);if(!getView()!.districts.some(d=>d.joinable))content.append(el('p','Tidak ada distrik yang tersedia saat ini. Kembali nanti dan periksa ketersediaan.'));}
 if(s.step===1){const d=getView()!.districts.find(d=>d.id===s.district);if(d){const label=el('div','','journey-region');label.append(districtImage('icon',d.id),el('strong',d.name));content.append(label);const plots=el('div','','journey-plots');for(let i=0;i<10;i++){const occupied=d.slots.includes(i);const b=button('',()=>{s.slot=i;draw();},'journey-plot',occupied||!d.joinable);b.setAttribute('aria-label',`Lahan ${i+1}, ${occupied?'terisi':'kosong'}`);b.setAttribute('aria-pressed',String(s.slot===i));b.append(el('span',occupied?'▥':'♧','plot-symbol'),el('strong',`Lahan ${i+1}`),el('small',occupied?'Terisi':'Kosong'));plots.append(b);}content.append(plots);}}
 if(s.step===2){const preview=el('div','','journey-building');const symbol=el('span',s.emblem);const namePreview=el('strong',s.name||'Nama gedung Anda');preview.append(symbol,namePreview);preview.style.setProperty('--chosen',s.color);content.append(preview);const label=el('label','Nama gedung');const name=el('input');name.type='text';name.maxLength=32;name.minLength=3;name.value=s.name;name.placeholder='Contoh: Hanaruka Tower';name.autocomplete='off';name.oninput=()=>{s.name=name.value;namePreview.textContent=s.name.trim()||'Nama gedung Anda';update();};label.append(name);content.append(label);for(const [title,values,isColor] of [['Warna identitas',COLORS,true],['Lambang gedung',EMBLEMS,false]] as const){content.append(el('h4',title));const choices=el('div','','journey-swatches');for(const value of values){const b=button(isColor?'':value,()=>{if(isColor){s.color=value;preview.style.setProperty('--chosen',value);}else{s.emblem=value;symbol.textContent=value;}for(const child of choices.querySelectorAll('button'))child.setAttribute('aria-pressed',String(child.dataset.value===value));},'journey-swatch');b.dataset.value=value;b.setAttribute('aria-label',isColor?`Warna ${value}`:`Lambang ${value}`);b.setAttribute('aria-pressed',String(value===(isColor?s.color:s.emblem)));if(isColor)b.style.setProperty('--swatch',value);choices.append(b);}content.append(choices);}}
 if(s.step===3){const hero=el('div','','journey-profile');hero.append(avatar(s.profile,'large'),el('strong',s.name.trim()),el('small',`${validDistrict()?.name??'Distrik tidak tersedia'} · Lahan ${s.slot+1}`));content.append(hero);const tabs=el('div','','journey-profile-tabs');for(const t of ['portrait','background'] as const){const b=button(t==='portrait'?'Karakter':'Latar belakang',()=>{s.tab=t;draw();});b.setAttribute('aria-pressed',String(s.tab===t));tabs.append(b);}content.append(tabs);const choices=el('div','','journey-avatar-choices');const ids=s.tab==='portrait'?PORTRAITS:BACKGROUNDS;ids.forEach((id,i)=>{const b=button('',()=>{s.profile=s.tab==='portrait'?{...s.profile,avatarId:id as PlayerIdentity['avatarId']}:{...s.profile,avatarBackgroundId:id as PlayerIdentity['avatarBackgroundId']};draw();});b.setAttribute('aria-label',`${s.tab==='portrait'?'Karakter':'Latar belakang'} ${i+1}`);b.setAttribute('aria-pressed',String(id===(s.tab==='portrait'?s.profile.avatarId:s.profile.avatarBackgroundId)));const img=el('img');img.alt='';img.src=asset((s.tab==='portrait'?portraitPath(id as PlayerIdentity['avatarId']):backgroundPath(id as PlayerIdentity['avatarBackgroundId'])).replace('player/','player/display/'));b.append(img);choices.append(b);});content.append(choices);}
 const message=el('p',notice,'journey-message');message.setAttribute('role','status');
 const reselect=()=>{
  if(validPlot())return false;
  const district=validDistrict();
  s.slot=-1;s.step=district?1:0;
  draw(district?'Lahan tadi sudah terisi. Pilih lahan kosong lain di distrik ini.':'Distrik tadi sudah penuh atau pendaftarannya ditutup. Pilih distrik yang tersedia.');
  return true;
 };
 const nav=el('div','','journey-nav');
 const back=button('Kembali',()=>{s.step--;draw();},'',s.step===0);
 next=button(s.step===3?'Konfirmasi & mulai':'Lanjut',async()=>{
  if(saving)return;
  if(s.step>0&&!validPlot()&&reselect())return;
  if(s.step<3){s.step++;draw();return;}
  if(!confirm(`Buat ${s.name.trim()} di ${validDistrict()!.name}, lahan ${s.slot+1}? Nama, warna dan lambang berlaku selama memiliki gedung.`))return;
  saving=true;
  const controls=[...root.querySelectorAll<HTMLButtonElement>('button')].filter(b=>!b.disabled);
  controls.forEach(b=>b.disabled=true);
  message.textContent='Menyiapkan profil dan gedung…';
  try{
   if(await join({action:'join',district:s.district,slot:s.slot,name:s.name.trim(),color:s.color,emblem:s.emblem},s.profile)){resetJourney();return;}
   saving=false;
   if(!reselect())message.textContent='Belum berhasil. Periksa pesan server di atas, lalu coba lagi.';
  }finally{saving=false;controls.forEach(b=>b.disabled=false);update();}
 },'journey-primary');
 nav.append(back,next);root.append(message,nav,button('Keluar akun',logout,'journey-logout'));update();}
 draw();
}
