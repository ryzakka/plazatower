import {iconControl} from './building-ui';

export function markNavigation(buttons:Iterable<HTMLButtonElement>,isCurrent:(button:HTMLButtonElement)=>boolean){
 for(const button of buttons){
  const active=isCurrent(button);
  button.setAttribute('aria-pressed',String(active));
  if(active)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
}

export function setInterfacePath(dialog:HTMLDialogElement,labels:readonly string[]){
 const header=dialog.querySelector<HTMLElement>(':scope > header');
 if(!header)return;
 let path=header.nextElementSibling as HTMLElement|null;
 if(!path?.classList.contains('interface-path')){
  path=document.createElement('p');
  path.className='interface-path';
  header.after(path);
 }
 const name=labels.join(' › ');
 if(path.textContent!==name)path.textContent=name;
 path.hidden=labels.length===0;
}

const linkedSources=new WeakMap<HTMLDialogElement,HTMLDialogElement>();

export function closeLinkedPanels(source:HTMLDialogElement){
 let panel:HTMLDialogElement|undefined=source;
 while(panel?.open){
  const parent=linkedSources.get(panel);
  panel.close();
  panel=parent;
 }
}

// A task opened from another panel keeps the source and its scroll position available.
export function openLinkedPanel(source:HTMLDialogElement,target:HTMLDialogElement,open:()=>void,label:string){
 if(source!==target&&source.open&&target.open){
  let current:HTMLDialogElement|undefined=source;
  while(current?.open&&current!==target){
   current.close();
   current=linkedSources.get(current);
  }
 }
 const canReturn=source!==target&&source.open&&!target.open;
 const origin=document.activeElement;
 open();
 if(!canReturn||!source.open||!target.open)return;
 const header=target.querySelector<HTMLElement>(':scope > header');
 if(!header)return;
 const back=document.createElement('button');
 back.type='button';back.className='interface-linked-back secondary';
 iconControl(back,'back',`Kembali ke ${label}`);
 back.onclick=()=>target.close();
 header.prepend(back);
 linkedSources.set(target,source);
 target.classList.add('interface-linked');
 source.classList.add('interface-underlay');
 target.addEventListener('close',()=>{
  linkedSources.delete(target);
  target.classList.remove('interface-linked');
  source.classList.remove('interface-underlay');
  back.remove();
  if(source.open&&origin instanceof HTMLElement&&source.contains(origin))origin.focus({preventScroll:true});
 },{once:true});
}
