import type {StockPage} from './resources-ui';
import {BLUEPRINT_FIELDS,LEGENDARY_BLUEPRINT,type BlueprintInventory} from './blueprints';
import {shopNode,shopTile} from './storefront-ui';
import './inventory-ui.css';

type Page='items'|StockPage;
type Options={
 renderItems:(root:HTMLElement)=>()=>void;
 renderStock:(root:HTMLElement,page:StockPage,select:(page:StockPage)=>void,watch:(update:()=>void)=>void)=>void;
 stockSignature:(page:StockPage)=>string;
};

export function initInventory(dialog:HTMLDialogElement,options:Options){
 const title=dialog.querySelector<HTMLElement>('#inventoryTitle')!;
 const feedback=dialog.querySelector<HTMLElement>('#inventoryFeedback')!;
 const root=dialog.querySelector<HTMLElement>('#inventoryBody')!;
 const tabs=[...dialog.querySelectorAll<HTMLButtonElement>('[data-inventory]')];
 let page:Page='items',stockPage:StockPage='goods';
 let updateItems:(()=>void)|undefined,updateProduct:(()=>void)|undefined;
 let previous='';

 function refresh(force=false){
  if(!dialog.open)return;
  if(page==='items'){
   if(updateItems)updateItems();
   else{root.replaceChildren();updateItems=options.renderItems(root);}
   return;
  }
  const signature=options.stockSignature(page);
  if(!force&&signature===previous)return;
  previous=signature;
  const expanded=new Set([...root.querySelectorAll<HTMLDetailsElement>('details[open][data-disclosure]')].map(disclosure));
  const active=document.activeElement;
  const key=active instanceof HTMLElement&&root.contains(active)?active.dataset.focusKey:undefined;
  const selection=active instanceof HTMLInputElement&&active.type==='search'&&key?[active.selectionStart,active.selectionEnd] as const:undefined;
  root.replaceChildren();
  options.renderStock(root,page,next=>{
   select(next);
   root.querySelector<HTMLElement>(`[data-focus-key="stock:${next}"]`)?.focus({preventScroll:true});
  },next=>{updateProduct=next;});
  for(const detail of root.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]'))detail.open=expanded.has(disclosure(detail));
  if(key){
   const next=root.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`);
   next?.focus({preventScroll:true});
   if(selection&&next instanceof HTMLInputElement)next.setSelectionRange(...selection);
  }
  updateProduct?.();
 }

 function select(next:Page){
  if(page!==next){
   page=next;updateItems=updateProduct=undefined;root.replaceChildren();
   root.scrollTop=0;feedback.hidden=true;
  }
  if(page!=='items')stockPage=page;
  dialog.dataset.page=page;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.inventory===(page==='items'?'items':'stock')));
  refresh(true);
 }

 function open(next:Page=page,warehouse?:string){
  const wasOpen=dialog.open;
  if(!wasOpen)dialog.showModal();
  select(next);
  const card=warehouse&&root.querySelector<HTMLElement>(`[data-room-key="${CSS.escape(warehouse)}"]`);
  if(card){
   const contents=card.querySelector<HTMLDetailsElement>('[data-disclosure="warehouse-items"]');
   if(contents){contents.open=true;contents.querySelector('summary')?.focus({preventScroll:true});}
   card.scrollIntoView({block:'nearest'});
  }else if(!wasOpen)title.focus({preventScroll:true});
 }

 for(const tab of tabs)tab.onclick=()=>select(tab.dataset.inventory==='items'?'items':stockPage);
 dialog.querySelector<HTMLButtonElement>('#inventoryClose')!.onclick=()=>dialog.close();
 return {open,refresh,close:()=>dialog.close()};
}

function disclosure(node:HTMLDetailsElement){
 return `${node.closest<HTMLElement>('[data-room-key]')?.dataset.roomKey??''}/${node.dataset.disclosure}`;
}

export function mountInventoryBlueprints(root:HTMLElement,state:()=>BlueprintInventory|undefined,openResearch:()=>void){
 const section=shopNode('section',undefined,'inventory-blueprints');
 const grid=shopNode('div',undefined,'store-grid');
 section.append(shopNode('h3','Bahan riset'),grid);
 root.append(section);
 let previous='';
 function update(){
  const inventory=state();
  const entries=[...(Object.keys(BLUEPRINT_FIELDS) as (keyof typeof BLUEPRINT_FIELDS)[])
   .map(id=>({id,...BLUEPRINT_FIELDS[id],count:inventory?.ordinary[id]??0})),
   {id:'legendary',...LEGENDARY_BLUEPRINT,count:inventory?.legendary??0}].filter(item=>item.count>0);
  const next=JSON.stringify(entries.map(({id,count})=>[id,count]));
  if(previous===next)return;
  previous=next;
  grid.replaceChildren();
  section.hidden=!entries.length;
  for(const {id,label,asset,count} of entries){
   const tile=shopTile({id:`inventory-blueprint-${id}`,name:`Cetak Biru ${label}`,art:asset,price:`${count.toLocaleString('id-ID')} lembar`,tone:'research'});
   tile.trigger.removeAttribute('aria-haspopup');
   tile.trigger.onclick=openResearch;
   grid.append(tile.root);
  }
 }
 update();
 return update;
}
