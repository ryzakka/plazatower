import type {BrandStoryEvent} from './brand-licenses';
import {setMoneyText} from './currency-ui';
import {openGuide} from './player-guide';
import {closeLinkedPanels} from './interface-navigation';
import {districtImage} from './immersion-ui';
import {gameIcon,type GameIcon} from './building-ui';
import type {Projection} from './world';
type Warning={message:string;icon?:GameIcon;open?:()=>void};
type Options={
 brandStory?:(event:BrandStoryEvent)=>void;
 markRead:(ids:string[])=>Promise<boolean>;
 view:()=>Projection|null;
 warnings:()=>Warning[];
 identity:()=>{name:string;subtitle:string;emblem:string;color:string};
};
type Notice={message:string;error:boolean;at:number;read:boolean};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const dialog=(id:string)=>$<HTMLDialogElement>(id);
const el=(tag:string,txt?:string,cls?:string)=>{const e=document.createElement(tag);if(txt!==undefined)setMoneyText(e,txt);if(cls)e.className=cls;return e;};
const image=(path:string)=>{const im=document.createElement('img');im.src=import.meta.env.BASE_URL+'assets/'+path;im.alt='';return im;};
const hud='paket_ui_apartemen_jilid2_HUD/ikon/';
let options:Options|undefined,notices:Notice[]=[],scope='local';
function currentNotices(){return options?.view()?.notices??notices;}
let dailyUnread=false,applicationCount=0;
export function setApplicationNotice(count:number){
 if(applicationCount===count)return;
 applicationCount=count;unread();
}
export function setDailyNotice(unseen:boolean){dailyUnread=unseen;unread();}
function unread(){
 const count=currentNotices().filter(n=>!n.read).length+Number(dailyUnread)+Number(applicationCount>0);
 const dot=$('menuNoticeDot');
 if(dot)dot.hidden=count===0;
 for(const id of ['noticeCount','playerNoticeTotal']){
  const badge=$(id);
  if(!badge)continue;
  badge.hidden=count===0;
  badge.textContent=String(count);
 }
}
export function refreshNoticeScope(next:string){if(next===scope)return;scope=next;notices=[];dailyUnread=false;applicationCount=0;unread();if(dialog('noticeDialog')?.open)renderNotices();}
export function refreshServerNotices(){unread();if(dialog('noticeDialog')?.open)renderNotices();}
export function recordNotice(message:string,error=false){if(options?.view())return;if(!message||/^\s*(?:L\d+|B\d+) · Blok \d+ · (?:Struktur kosong|Belum dibangun)$/.test(message)||message==='Tidak ada tangga/eskalator pada posisi ini.'||message.startsWith('Pilih blok')||message.startsWith('Pilih lokasi')||message.startsWith('Pilih ruangan')||message.startsWith('Pilih objek'))return;const last=notices[0],now=Date.now();if(last?.message===message&&now-last.at<30000)return;notices.unshift({message,error,at:now,read:false});notices=notices.slice(0,40);unread();if(dialog('noticeDialog')?.open)renderNotices();}
function renderNotices(){
 if(!options)return;
 const root=$('noticeBody'),v=options.view();
 const warnings:Warning[]=v&&v.me?.status!=='active'?[{message:'Gedung belum aktif.'}]:options.warnings();
 const list=currentNotices();
 const history=root.querySelector('details');
 const expanded=history?.open??false;
 const focus=document.activeElement===history?.querySelector('summary');
 root.replaceChildren();
 if(warnings.length){
  const current=el('section',undefined,'notice-current');
  current.append(el('h3','Perlu perhatian'));
  for(const warning of warnings){
   const line=el('div',undefined,'notice-line');
   line.append(warning.icon?gameIcon(warning.icon):image(hud+'peringatan.png'));
   if(warning.open){
    const button=document.createElement('button');
    button.type='button';button.textContent=warning.message;
    button.onclick=()=>{closeLinkedPanels(dialog('noticeDialog'));warning.open?.();};
    line.append(button);
   }else line.append(el('span',warning.message));
   current.append(line);
  }
  root.append(current);
 }
 const unreadCount=list.filter(n=>!n.read).length;
 if(unreadCount)root.append(el('h3','Belum dibaca · '+unreadCount));
 const archive=document.createElement('details');
 const summary=el('summary','Sudah dibaca · '+(list.length-unreadCount));
 archive.append(summary);
 archive.open=expanded;
 for(const n of list){
  const line=el('article',undefined,'notice-line '+(n.read?'read':'unread'));
  const message=el('div');
  message.append(el('strong',n.message),el('small',new Date(n.at).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})));
  line.append(image(hud+('error' in n&&n.error?'gagal.png':'informasi.png')),message);
  if('brandStory' in n&&n.brandStory){
   const event=n.brandStory,open=document.createElement('button');
   open.type='button';open.append(gameIcon('chat'),'Percakapan');
   open.onclick=()=>options?.brandStory?.(event);message.append(open);
  }
  (n.read?archive:root).append(line);
 }
 if(!warnings.length&&!unreadCount)root.append(el('p','Tidak ada pesan baru.','notice-quiet'));
 if(archive.childElementCount>1)root.append(archive);
 if(focus&&summary.isConnected)summary.focus({preventScroll:true});
 $('noticeRead').hidden=!unreadCount&&!dailyUnread;
}
function show(id:string){const d=dialog(id);if(!d.open)d.showModal();}
function renderPlayerMenu(){
 if(!options)return;
 const identity=options.identity(),hero=$('playerMenuIdentity');
 hero.style.setProperty('--identity',identity.color);
 const info=el('div');
 info.append(el('strong',identity.name),el('small',identity.subtitle));
 hero.replaceChildren(el('span',identity.emblem,'hub-emblem'),info);
 const district=options.view()?.me?.district;
 if(district!==undefined){
  const icon=districtImage('icon',district);
  icon.classList.add('hub-district-icon');
  hero.append(icon);
 }
}
export function initInterface(o:Options){
 options=o;
 $('menuOpen').onclick=()=>{renderPlayerMenu();show('playerMenu');};
 $('playerMenuClose').onclick=()=>dialog('playerMenu').close();
 $('playerAccount').onclick=()=>$('onlineOpen').click();
 $('playerGuide').onclick=()=>openGuide('start');
 $('noticeOpen').onclick=()=>{renderNotices();show('noticeDialog');};
 $('noticeClose').onclick=()=>dialog('noticeDialog').close();
 $('noticeRead').onclick=async()=>{
  const v=o.view(),button=$<HTMLButtonElement>('noticeRead');
  if(v){
   const ids=(v.notices??[]).filter(n=>!n.read).map(n=>n.id);
   button.disabled=true;
   try{if(ids.length&&!await o.markRead(ids))return;}
   finally{button.disabled=false;}
  }else notices.forEach(n=>n.read=true);
  dailyUnread=false;
  unread();renderNotices();
  if(button.hidden&&dialog('noticeDialog').open)$('noticeClose').focus({preventScroll:true});
 };
 unread();
}
