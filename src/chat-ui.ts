import type {Projection} from './world';
import {avatar} from './player-identity-ui';
import {gameIcon,iconControl} from './building-ui';
import {districtImage} from './immersion-ui';
import './chat.css';

export type ChatScope='district'|'global';
type ChatMessage=Projection['chat'][number];

export function unreadChat(messages:readonly ChatMessage[],owner:string,read:ReadonlySet<string>,scope?:ChatScope){
 return messages.filter(message=>message.sender!==owner&&!read.has(message.id)&&(scope===undefined||inScope(message,scope)));
}
const inScope=(message:ChatMessage,scope:ChatScope)=>scope==='global'?message.district===null:message.district!==null;
const storageKey=(id:string)=>'plaza-chat-read:'+id;
let readAccount:string|undefined,read=new Set<string>();
let scope:ChatScope='district';
const readIds=(id:string)=>{
 if(id===readAccount)return read;
 readAccount=id;
 read=new Set<string>();
 try{
  const saved:unknown=JSON.parse(localStorage.getItem(storageKey(id))??'[]');
  if(Array.isArray(saved))read=new Set(saved.filter((value):value is string=>typeof value==='string').slice(-160));
 }catch{}
 return read;
};
const countLabel=(count:number)=>count>99?'99+':String(count);
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const e=document.createElement(tag);
 if(text!==undefined)e.textContent=text;
 if(cls)e.className=cls;
 return e;
};
const button=(text:string,onClick:()=>void)=>{
 const b=make('button',text);b.type='button';b.onclick=onClick;
 return b;
};

export function updateChatBadge(v:Projection|null){
 const owner=v?.me?.status==='active'?v.me.id:undefined;
 const count=owner&&v?.chatEnabled?unreadChat(v.chat??[],owner,readIds(owner)).length:0;
 const launcher=document.getElementById('chatOpen')!;
 const badge=document.getElementById('chatUnread')!;
 launcher.hidden=!owner||!v?.chatEnabled;
 badge.textContent=countLabel(count);
 badge.hidden=!count;
 launcher.setAttribute('aria-label',count?`Obrolan publik · ${countLabel(count)} pesan belum dibaca`:'Obrolan publik');
}

function markRead(v:Projection,messages:readonly ChatMessage[],owner:string){
 const ids=readIds(owner),newMessages=unreadChat(messages,owner,ids);
 if(!newMessages.length)return;
 for(const message of newMessages)ids.add(message.id);
 read=new Set([...ids].slice(-160));
 try{localStorage.setItem(storageKey(owner),JSON.stringify([...read]));}catch{}
 updateChatBadge(v);
}

export function mountChat(root:HTMLElement,dialog:HTMLDialogElement,initial:Projection,send:(op:Record<string,unknown>)=>Promise<boolean>){
 let view=initial;
 const section=make('section',undefined,'chat-panel');
 section.setAttribute('aria-label','Percakapan publik');
 root.append(section);
 const channels=make('nav',undefined,'chat-channels');channels.setAttribute('aria-label','Kanal chat');
 const notes=make('div',undefined,'chat-notes'),rules=make('small'),pending=make('small');
 const list=make('div',undefined,'release-chat-lines chat-feed');
 list.setAttribute('role','log');list.setAttribute('aria-label','Pesan chat');list.setAttribute('aria-live','polite');
 list.tabIndex=0;
 const jump=button('Ke pesan terbaru ↓',()=>scrollLatest());jump.className='chat-latest';jump.hidden=true;
 const form=make('form',undefined,'chat-composer'),draft=make('input');
 draft.type='text';draft.maxLength=240;draft.required=true;draft.autocomplete='off';draft.placeholder='Tulis pesan…';
 draft.setAttribute('aria-label','Tulis pesan');
 const submit=make('button','Kirim');submit.type='submit';
 form.append(draft,submit);
 const muted=make('details',undefined,'chat-muted'),unmute=make('div');
 muted.append(make('summary','Akun dibisukan'),unmute);
 const channelButtons=(['district','global'] as const).map(room=>{
  const label=room==='district'?'Distrik':'Global';
  const unread=make('span',undefined,'chat-channel-count');
  const control=button(label,()=>{
   if(room===scope)return;
   scope=room;visibleScope=undefined;render();
  });
  control.prepend(gameIcon(room==='district'?'district':'globe'));
  control.append(unread);channels.append(control);
  return {room,label,control,unread};
 });
 notes.append(rules,pending);section.append(channels,notes,list,jump,form,muted);
 let visibleScope:ChatScope|undefined,lastMessages='',lastMuted='',lastOwner='',sending=false;
 const rendered=new Map<string,HTMLElement>();

 function messageRow(message:ChatMessage,owner:string){
  const article=make('article',undefined,'release-chat-line'),body=make('div');
  const line=make('header');
  line.append(make('strong',message.name));
  if(message.district===null){
   const district=view.districts.find(d=>d.id===message.senderDistrict);
   const origin=make('small',district?.name??'Distrik tidak tercatat','chat-origin');
   if(district){
    const icon=districtImage('icon',district.id);
    icon.alt='';
    origin.prepend(icon);
    origin.style.setProperty('--chat-district-color',district.color);
    origin.classList.toggle('other-district',district.id!==view.me?.district);
   }
   line.append(origin);
  }
  line.append(make('small',new Date(message.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})));
  body.append(line,make('p',message.text));
  if(message.sender!==owner){
   const options=make('details'),reason=make('select');
   reason.setAttribute('aria-label','Alasan laporan');
   for(const [id,text] of [['gangguan','Gangguan'],['informasi-pribadi','Informasi pribadi'],['spam','Spam']])reason.add(new Option(text,id));
   options.append(make('summary','Opsi'),button('Bisukan',()=>void send({action:'mute',to:message.sender})),
    button('Blokir',()=>void send({action:'block',to:message.sender})),reason,
    button('Laporkan',()=>void send({action:'report',id:message.id,reason:reason.value})));
   body.append(options);
  }
  article.append(avatar(message.playerProfile),body);
  return article;
 }
 const atBottom=()=>list.scrollHeight-list.clientHeight-list.scrollTop<24;
 const messages=()=>view.chat.filter(m=>inScope(m,scope));
 function renderCounts(){
  const owner=view.me?.id;
  if(!owner)return;
  const ids=readIds(owner);
  for(const {room,label,control,unread} of channelButtons){
   const count=unreadChat(view.chat,owner,ids,room).length;
   control.setAttribute('aria-pressed',String(room===scope));
   control.setAttribute('aria-label',count?`${label} · ${count} pesan belum dibaca`:label);
   unread.hidden=!count;unread.textContent=countLabel(count);
  }
  const count=unreadChat(view.chat,owner,ids,scope).length;
  jump.textContent=count?`${count} pesan baru ↓`:'Ke pesan terbaru ↓';
 }
 function acknowledge(){
  if(!section.isConnected||!dialog.open||document.hidden||!view.chatEnabled)return;
  jump.hidden=atBottom();
  if(jump.hidden&&view.me)markRead(view,messages(),view.me.id);
  renderCounts();
 }
 function scrollLatest(){list.scrollTop=list.scrollHeight;acknowledge();}
 list.onscroll=acknowledge;
 form.onsubmit=async event=>{
  event.preventDefault();
  const text=draft.value.trim();
  if(sending||!text)return;
  sending=true;submit.disabled=true;
  try{
   if(await send({action:'chat',scope,text})){
    if(draft.value.trim()===text)draft.value='';
    scrollLatest();
   }
  }finally{sending=false;submit.disabled=false;}
 };

 function render(){
  const owner=view.me?.id??'';
  const allowed=!!owner&&view.chatEnabled;
  channels.hidden=!allowed;form.hidden=!allowed;jump.hidden=true;
  rules.textContent=allowed?(view.chatMode==='direct'?'Jaga privasi. Pesan dapat ditinjau moderator.':'Pesan diperiksa moderator sebelum terbit. Jaga privasi.'):
   'Percakapan publik belum dibuka.';
  const mode=view.chatMode==='direct'?'direct':'moderated';
  if(submit.dataset.mode!==mode){
   submit.dataset.mode=mode;
   if(mode==='moderated'){
    submit.classList.remove('icon-control');
    submit.removeAttribute('aria-label');submit.removeAttribute('title');
    submit.replaceChildren('Ajukan pesan');
   }else{
    submit.replaceChildren();
    iconControl(submit,'forward','Kirim');
   }
  }
  pending.textContent=allowed&&view.pendingChatCount?`${view.pendingChatCount} pesan menunggu moderasi`:'';
  list.hidden=!allowed;
  muted.hidden=!allowed||!view.muted.length;
  if(!allowed)return;
  if(lastOwner!==owner){lastOwner=owner;rendered.clear();list.replaceChildren();draft.value='';visibleScope=undefined;}
  const current=messages();
  const signature=JSON.stringify(current);
  const scopeChanged=visibleScope!==scope;
  const follow=scopeChanged||atBottom();
  if(scopeChanged||signature!==lastMessages){
   const previousTop=list.scrollTop;
   const firstVisible=follow?undefined:[...rendered.values()].find(row=>row.getBoundingClientRect().bottom>=list.getBoundingClientRect().top);
   const topBefore=firstVisible?.getBoundingClientRect().top;
   if(scopeChanged){list.replaceChildren();rendered.clear();}
   const active=new Set(current.map(m=>m.id));
   for(const [id,element] of rendered)if(!active.has(id)){element.remove();rendered.delete(id);}
   list.querySelector('.chat-empty')?.remove();
   let anchor:ChildNode|null=list.firstChild;
   for(const message of current){
    const row=rendered.get(message.id)??messageRow(message,owner);
    rendered.set(message.id,row);
    if(row!==anchor)list.insertBefore(row,anchor);
    anchor=row.nextSibling;
   }
   if(!current.length)list.append(make('p','Belum ada pesan.','chat-empty'));
   if(!follow&&firstVisible?.isConnected&&topBefore!==undefined)
    list.scrollTop+=firstVisible.getBoundingClientRect().top-topBefore;
   else if(!follow)list.scrollTop=previousTop;
   lastMessages=signature;visibleScope=scope;
  }
  const mutedSignature=JSON.stringify(view.muted);
  if(mutedSignature!==lastMuted){
   lastMuted=mutedSignature;unmute.replaceChildren();
   if(view.muted.length){
    const accounts=make('select');
    accounts.setAttribute('aria-label','Akun yang dibisukan');
    for(const [i,id] of view.muted.entries())accounts.add(new Option(view.neighbors.find(n=>n.id===id)?.identity.name??`Akun ${i+1}`,id));
    unmute.append(accounts,button('Buka bisukan',()=>void send({action:'unmute',to:accounts.value})));
   }
  }
  renderCounts();
  if(follow)scrollLatest();else acknowledge();
 }
 render();
 return {update(v:Projection){view=v;render();},acknowledge,scrollLatest};
}
