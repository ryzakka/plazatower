import {gameImage} from './building-ui';
import {setMoneyText} from './currency-ui';
import './storefront-ui.css';

export function shopNode<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const element=document.createElement(tag);
 if(text!==undefined)setMoneyText(element,text);
 if(cls)element.className=cls;
 return element;
}
export function shopButton(label:string,activate:()=>void,cls?:string){
 const button=shopNode('button',label,cls);
 button.type='button';button.onclick=activate;
 return button;
}
type Artwork=string|(()=>HTMLElement);
function artWell(art:Artwork,wide?:boolean){
 const well=shopNode('span',undefined,'store-art'+(wide?' store-art-wide':''));
 const image=typeof art==='string'?gameImage(art,'store-art-image'):art();
 if(image instanceof HTMLImageElement){image.loading='lazy';image.draggable=false;}
 well.append(image);
 return well;
}

export function shopTile({id,name,art,price,mark,wide,tone}:{id:string;name:string;art:Artwork;price?:string;mark?:string;wide?:boolean;tone?:string}){
 const root=shopNode('article',undefined,'store-slot');
 const trigger=shopButton('',()=>{},'store-trigger');
 trigger.dataset.storeKey=id;
 trigger.setAttribute('aria-haspopup','dialog');
 if(tone)root.dataset.tone=tone;
 const info=shopNode('span',undefined,'store-slot-caption');
 const priceNode=shopNode('span',undefined,'store-price');
 const badge=shopNode('span',undefined,'store-stock');
 const setPrice=(value?:string)=>{priceNode.hidden=!value;setMoneyText(priceNode,value??'');};
 const setMark=(value?:string)=>{badge.hidden=!value;badge.textContent=value??'';};
 info.append(shopNode('strong',name,'store-name'),priceNode);
 trigger.append(artWell(art,wide),info,badge);
 root.append(trigger);
 setPrice(price);setMark(mark);
 return {root,trigger,setMark,setPrice};
}
let detailId=0;
export function openStoreDetail(trigger:HTMLElement,{name,art,wide,tone}:{name:string;art:Artwork;wide?:boolean;tone?:string}){
 const parent=trigger.closest('dialog');
 const key=trigger.dataset.storeKey;
 const modal=shopNode('dialog',undefined,'store-detail');
 if(tone)modal.dataset.tone=tone;
 const title=shopNode('h2',name);
 title.id='store-detail-'+ ++detailId;
 modal.setAttribute('aria-labelledby',title.id);
 const head=shopNode('header',undefined,'store-detail-header');
 let restoreFocus=true;
 const close=(restore=true)=>{
  if(!modal.open)return;
  restoreFocus=restore;
  modal.close();
 };
 const back=shopButton('×',()=>close(),'store-detail-close');
 back.setAttribute('aria-label','Tutup rincian');
 head.append(title,back);
 const viewport=shopNode('div',undefined,'store-detail-scroll');
 const body=shopNode('div',undefined,'store-detail-body');
 viewport.append(artWell(art,wide),body);
 const footer=shopNode('footer',undefined,'store-detail-footer');
 const status=shopNode('p',undefined,'store-detail-status');
 status.setAttribute('role','status');
 const actions=shopNode('div',undefined,'store-detail-actions');
 footer.append(status,actions);
 modal.append(head,viewport,footer);
 modal.addEventListener('close',()=>{
  modal.remove();
  const replacement=key&&parent?.querySelector<HTMLElement>(`[data-store-key="${CSS.escape(key)}"]`);
  if(!restoreFocus||parent&&!parent.open)return;
  (trigger.isConnected?trigger:replacement||undefined)?.focus({preventScroll:true});
 },{once:true});
 (document.getElementById('app')??document.body).append(modal);
 modal.showModal();
 back.focus({preventScroll:true});
 return {modal,body,actions,status,close};
}
