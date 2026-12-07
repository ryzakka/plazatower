import {ownCurrency,setMoneyText} from './currency-ui';
import {renderPlayerGuide} from './player-guide';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const iconRoot='/assets/paket_ui_apartemen_jilid2_HUD/ikon/';
const create=(tag:string,text?:string,cls?:string)=>{const el=document.createElement(tag);if(text!==undefined)setMoneyText(el,text);if(cls)el.className=cls;return el;};
const dialog=(id:string)=>$<HTMLDialogElement>(id);
const open=(id:string)=>{if(!dialog(id).open)dialog(id).showModal();};
export type AchievementRow={id:string;name:string;description:string;target:number;progress:number;local:number;global:number;earned:boolean;claimed:boolean;available:boolean};
let claimOnly=false;
export function renderAchievements(entries:AchievementRow[],claim:(id:string)=>void|Promise<void>,note:string){const root=$('achievementBody');root.replaceChildren(create('p',note,'manage-note'),create('p',`${entries.filter(x=>x.claimed).length} / ${entries.length} hadiah diklaim`,'achievement-count'));const tabs=create('nav',undefined,'achievement-filters');
 for(const [text,filter] of [['Progres',false],['Hadiah siap diklaim',true]] as const){
  const control=document.createElement('button');control.textContent=text;control.type='button';
  control.setAttribute('aria-pressed',String(claimOnly===filter));
  control.onclick=()=>{claimOnly=filter;renderAchievements(entries,claim,note);root.querySelector<HTMLButtonElement>('.achievement-filters [aria-pressed=true]')?.focus();};
  tabs.append(control);
 }
 root.prepend(tabs);
 const gallery=create('section',undefined,'badge-gallery');const icons:Record<string,string>={foundation:'konstruksi',tower5:'jumlah_lantai',rooms12:'ekspansi_lantai',population50:'populasi',quality5:'bintang_isi',tax10000:'mata_uang_lokal',research5:'mahkota',contribution500:'distrik'};gallery.setAttribute('aria-label','Koleksi lencana gedung');for(const a of entries){const card=create('div',undefined,'badge-item '+(a.earned?'earned':'locked'));const badge=document.createElement('img');badge.src=iconRoot+(icons[a.id]??'piala')+'.png';badge.alt='';card.append(badge,create('strong',a.name),create('small',a.claimed?'Diklaim':a.earned?'Diraih':'Terkunci'));gallery.append(card);}if(!claimOnly)root.append(create('h3','Koleksi lencana'),gallery,create('h3','Hadiah pencapaian'));
 const visible=entries.filter(a=>!claimOnly||a.available);
 if(claimOnly&&!visible.length)root.append(create('p','Belum ada hadiah yang siap diklaim.','manage-note'));
 for(const a of visible){const row=create('article',undefined,'achievement-row');const img=document.createElement('img');img.src=iconRoot+(a.claimed?'piala.png':a.earned?'berhasil.png':'terkunci.png');img.alt='';const text=create('div');text.append(create('strong',a.name),create('p',a.description.replace('10.000 L',`${ownCurrency().code} 10.000`)),create('small',`${a.earned?a.target:a.progress} / ${a.target} · ${ownCurrency().code} ${a.local.toLocaleString('id-ID')}${a.global?` + G ${a.global}`:''}`));const progress=document.createElement('progress');progress.max=a.target;progress.value=a.earned?a.target:a.progress;progress.setAttribute('aria-label',a.name);text.append(progress);const button=document.createElement('button');button.textContent=a.claimed?'Diklaim':a.available?'Klaim':'Terkunci';button.disabled=!a.available;button.onclick=async()=>{button.disabled=true;try{await claim(a.id);}finally{if(button.isConnected)button.disabled=!a.available;}};row.append(img,text,button);root.append(row);}}
export function initPolish(refresh:()=>void,_homeCamera:()=>void,_isOnline:()=>boolean){renderPlayerGuide($('guideBody'));$('guideClose').onclick=()=>dialog('guideDialog').close();$('achievementOpen').onclick=()=>{refresh();open('achievementDialog');};$('achievementClose').onclick=()=>dialog('achievementDialog').close();const panel=document.querySelector<HTMLElement>('.panel')!;
 new ResizeObserver(()=>document.documentElement.style.setProperty('--build-height',`${Math.ceil(panel.getBoundingClientRect().height)}px`)).observe(panel);
}
