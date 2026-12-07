import {ownCurrency,setMoneyText} from './currency-ui';
import {openGuide} from './player-guide';
import {districtImage} from './immersion-ui';
import type {Projection} from './world';
type EconomyPage='market'|'exchange'|'statistics'|'topUp';
type ServicePage='research'|'projects'|'neighbors'|'transfer'|'chat';
type Options={markRead:(ids:string[])=>Promise<boolean>;openEconomy:(page:EconomyPage)=>void;openService:(page:ServicePage)=>void;view:()=>Projection|null;warnings:()=>string[];identity:()=>{name:string;subtitle:string;local:number;global:number;emblem:string;color:string}};
type Notice={message:string;error:boolean;at:number;read:boolean};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const dialog=(id:string)=>$<HTMLDialogElement>(id);
const el=(tag:string,txt?:string,cls?:string)=>{const e=document.createElement(tag);if(txt!==undefined)setMoneyText(e,txt);if(cls)e.className=cls;return e;};
const image=(path:string)=>{const im=document.createElement('img');im.src=import.meta.env.BASE_URL+'assets/'+path;im.alt='';return im;};
const hud='paket_ui_apartemen_jilid2_HUD/ikon/',ui4='paket_ui_apartemen_jilid4/ikon/',ui5='paket_ui_apartemen_jilid5/ikon/';
let options:Options|undefined,notices:Notice[]=[],scope='local';
function currentNotices(){return options?.view()?.notices??notices;}
function unread(){const count=currentNotices().filter(n=>!n.read).length;const badge=$('noticeCount');if(badge){badge.hidden=count===0;badge.textContent=String(count);}}
export function refreshNoticeScope(next:string){if(next===scope)return;scope=next;notices=[];unread();if(dialog('noticeDialog')?.open)renderNotices();}
export function refreshServerNotices(){unread();if(dialog('noticeDialog')?.open)renderNotices();}
export function recordNotice(message:string,error=false){if(options?.view())return;if(!message||/^\s*(?:L\d+|B\d+) · Blok \d+ · (?:Struktur kosong|Belum dibangun)$/.test(message)||message==='Tidak ada tangga/eskalator pada posisi ini.'||message.startsWith('Pilih blok')||message.startsWith('Pilih lokasi')||message.startsWith('Pilih ruangan')||message.startsWith('Pilih objek'))return;const last=notices[0],now=Date.now();if(last?.message===message&&now-last.at<30000)return;notices.unshift({message,error,at:now,read:false});notices=notices.slice(0,40);unread();if(dialog('noticeDialog')?.open)renderNotices();}
function renderNotices(){if(!options)return;const root=$('noticeBody');root.replaceChildren(el('p',options.view()?'Riwayat akun · maksimal 60 catatan selama 30 hari.':'Catatan sesi perangkat ini.','manage-note'));const current=el('section',undefined,'notice-current');current.append(el('h3','Kondisi saat ini'));const v=options.view();const warnings=v&&v.me?.status!=='active'?['Gedung tidak aktif atau belum dimiliki.']:options.warnings();if(!warnings.length)current.append(el('p','Tidak ada peringatan operasional saat ini.'));else for(const w of warnings){const line=el('div',undefined,'notice-line');line.append(image(hud+'peringatan.png'),el('span',w));current.append(line);}root.append(current,el('h3','Aktivitas terbaru'));const list=currentNotices();if(!list.length)root.append(el('p','Belum ada aktivitas tercatat.'));for(const n of list){const line=el('article',undefined,'notice-line '+(n.read?'read':'unread'));const text=el('div');text.append(el('strong',n.message),el('small',new Date(n.at).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})));line.append(image(hud+('error' in n&&n.error?'gagal.png':'informasi.png')),text);root.append(line);}}
function show(id:string){const d=dialog(id);if(!d.open)d.showModal();}
function renderHub(){if(!options)return;const o=options,identity=o.identity(),hero=$('hubIdentity'),root=$('hubGrid');hero.replaceChildren();hero.style.setProperty('--identity',identity.color);const glyph=el('span',identity.emblem,'hub-emblem'),info=el('div');info.append(el('strong',identity.name),el('small',identity.subtitle),el('small',`${ownCurrency().code} ${identity.local.toLocaleString('id-ID')} · G ${identity.global.toLocaleString('id-ID')}`));hero.append(glyph,info);const district=o.view()?.me?.district;if(district!==undefined){const icon=districtImage('icon',district);icon.classList.add('hub-district-icon');hero.append(icon);}root.replaceChildren();const cards:{name:string;desc:string;icon:string;go:()=>void;online?:boolean}[]=[
{name:'Penelitian',desc:'Teknologi, ekonomi & ruangan',icon:ui5+'cetak_biru.png',go:()=>o.openService('research'),online:true},
{name:'Proyek distrik',desc:'Pendanaan landmark',icon:ui5+'gulungan_rencana.png',go:()=>o.openService('projects'),online:true},
{name:'Bursa',desc:`Tukar ${ownCurrency().code} dan G`,icon:'currency/exchange/exchange.png',go:()=>o.openEconomy('exchange')},
{name:'Top Up',desc:'Paket mata uang lokal',icon:'currency/finance/bank.png',go:()=>o.openEconomy('topUp')},
{name:'Statistik',desc:'Sumber daya, penduduk dan distrik',icon:'paket_ui_apartemen_36/kontrol/statistik.png',go:()=>o.openEconomy('statistics')},
{name:'Pasar',desc:'Permintaan & kapasitas',icon:ui4+'keranjang.png',go:()=>o.openEconomy('market')},
{name:'Transfer Lokal',desc:`Kirim ${ownCurrency().code} dalam distrik`,icon:'currency/finance/wallet.png',go:()=>o.openService('transfer'),online:true},
{name:'Tetangga',desc:'Anggota dan blokir pemain',icon:ui4+'teman.png',go:()=>o.openService('neighbors'),online:true},
{name:'Percakapan',desc:'Distrik & global · dimoderasi',icon:ui4+'pesan.png',go:()=>o.openService('chat'),online:true},
{name:'Notifikasi',desc:'Aktivitas dan peringatan',icon:ui4+'pesan.png',go:()=>{$('noticeOpen').click();}},
{name:'Manajemen',desc:'Sumber daya gedung',icon:hud+'pemeliharaan.png',go:()=>{$('manageOpen').click();}},
{name:'Panduan bermain',desc:'Konstruksi, operasional, dan ekonomi',icon:hud+'informasi.png',go:()=>openGuide('start')},
{name:'Akun online',desc:'Sesi, keanggotaan & akses',icon:ui4+'distrik.png',go:()=>{$('onlineOpen').click();}}
];for(const card of cards){const b=document.createElement('button');b.className='hub-card';b.type='button';b.append(image(card.icon));const text=el('div');text.append(el('strong',card.name),el('small',card.online&&o.view()?.me?.status!=='active'?'Perlu gedung online':card.desc));b.append(text);b.onclick=()=>{dialog('hubDialog').close();card.go();};root.append(b);}}
export function initInterface(o:Options){options=o;const openHub=()=>{renderHub();show('hubDialog');};$('hubOpen').onclick=openHub;$('hubClose').onclick=()=>dialog('hubDialog').close();$('economyBack').onclick=()=>{dialog('economyDialog').close();openHub();};$('serviceBack').onclick=()=>{dialog('serviceDialog').close();openHub();};$('homeHub').onclick=()=>{dialog('homeDialog').close();openHub();};$('noticeOpen').onclick=()=>{renderNotices();show('noticeDialog');};$('noticeClose').onclick=()=>dialog('noticeDialog').close();$('noticeRead').onclick=async()=>{const v=o.view();if(v){const b=$<HTMLButtonElement>('noticeRead');b.disabled=true;try{await o.markRead((v.notices??[]).filter(n=>!n.read).map(n=>n.id));}finally{b.disabled=false;}}else notices.forEach(n=>n.read=true);unread();renderNotices();};unread();}
