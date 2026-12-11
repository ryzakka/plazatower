import type {StockPage} from './resources-ui';
import {BLUEPRINT_FIELDS,LEGENDARY_BLUEPRINT,type BlueprintInventory} from './blueprints';
import {shopNode,shopTile} from './storefront-ui';
import {markNavigation,setInterfacePath} from './interface-navigation';
import {openGuide} from './player-guide';
import './inventory-ui.css';

type Page='items'|'blueprints'|StockPage;
type Options={
 renderItems:(root:HTMLElement)=>()=>void;
 renderBlueprints:(root:HTMLElement)=>()=>void;
 renderStock:(root:HTMLElement,page:StockPage,watch:(update:()=>void)=>void)=>void;
 hasStockPages:()=>boolean;
 defaultStockPage:()=>Exclude<StockPage,'orders'>;
 stockSignature:(page:StockPage)=>string;
};

export function initInventory(dialog:HTMLDialogElement,options:Options){
 const title=dialog.querySelector<HTMLElement>('#inventoryTitle')!;
 const guide=dialog.querySelector<HTMLButtonElement>('#inventoryGuide')!;
 guide.onclick=()=>openGuide('stock');
 const feedback=dialog.querySelector<HTMLElement>('#inventoryFeedback')!;
 const root=dialog.querySelector<HTMLElement>('#inventoryBody')!;
 const tabs=[...dialog.querySelectorAll<HTMLButtonElement>('[data-inventory]')];
 const stockNav=dialog.querySelector<HTMLElement>('#inventoryStockTabs')!;
 const stockTabs=[...stockNav.querySelectorAll<HTMLButtonElement>('[data-stock-page]')];
 let page:Page='items',stockPage:Exclude<StockPage,'orders'>|undefined,visited=false;
 let updateCollection:(()=>void)|undefined,updateProduct:(()=>void)|undefined;
 let previous='';

 function refresh(force=false){
  if(!dialog.open)return;
  stockNav.hidden=page==='items'||page==='blueprints'||page==='orders'||!options.hasStockPages();
  guide.hidden=page==='items'||page==='blueprints'||!options.hasStockPages();
  if(page==='items'||page==='blueprints'){
   if(updateCollection)updateCollection();
   else{
    root.replaceChildren();
    updateCollection=(page==='items'?options.renderItems:options.renderBlueprints)(root);
   }
   return;
  }
  const signature=options.stockSignature(page);
  if(!force&&signature===previous)return;
  previous=signature;
  const scroll=root.scrollTop;
  const expanded=new Set([...root.querySelectorAll<HTMLDetailsElement>('details[open][data-disclosure]')].map(disclosure));
  const active=document.activeElement;
  const key=active instanceof HTMLElement&&root.contains(active)?active.dataset.focusKey:undefined;
  const selection=active instanceof HTMLInputElement&&active.type==='search'&&key?[active.selectionStart,active.selectionEnd] as const:undefined;
  root.replaceChildren();
  options.renderStock(root,page,next=>{updateProduct=next;});
  focusCard()?.setAttribute('data-inventory-focus','');
  for(const detail of root.querySelectorAll<HTMLDetailsElement>('details[data-disclosure]'))detail.open=expanded.has(disclosure(detail));
  if(key){
   const next=root.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`);
   next?.focus({preventScroll:true});
   if(selection&&next instanceof HTMLInputElement)next.setSelectionRange(...selection);
  }
  root.scrollTop=scroll;
  updateProduct?.();
 }

 function focusCard(){
  const key=dialog.dataset.roomKey;
  return key?root.querySelector<HTMLElement>(`[data-room-key="${CSS.escape(key)}"]`):undefined;
 }
 function select(next:Page,room?:string){
  if(room)dialog.dataset.roomKey=room;
  else if(page!==next)delete dialog.dataset.roomKey;
  if(page!==next){
   page=next;updateCollection=updateProduct=undefined;root.replaceChildren();
   root.scrollTop=0;feedback.hidden=true;
  }
  const section=page==='items'||page==='blueprints'||page==='orders'?page:'stock';
  if(page!=='items'&&page!=='blueprints'&&page!=='orders')stockPage=page;
  dialog.dataset.page=page;
  markNavigation(tabs,tab=>tab.dataset.inventory===section);
  markNavigation(stockTabs,tab=>tab.dataset.stockPage===page);
  setInterfacePath(dialog,section==='stock'&&options.hasStockPages()?['Stok',stockTabs.find(tab=>tab.dataset.stockPage===page)?.textContent?.trim()??'Barang']:[]);
  refresh(true);
 }

 function open(next?:Page,room?:string){
  next??=visited?page:options.hasStockPages()?options.defaultStockPage():'items';
  visited=true;
  const wasOpen=dialog.open;
  const changeFromContents=page!==next&&root.contains(document.activeElement);
  if(!wasOpen)dialog.showModal();
  select(next,room);
  const card=room&&focusCard();
  if(card){
   const contents=card.querySelector<HTMLDetailsElement>('[data-disclosure="warehouse-items"]');
   if(contents){contents.open=true;contents.querySelector('summary')?.focus({preventScroll:true});}
   else{card.tabIndex=-1;card.focus({preventScroll:true});}
   card.scrollIntoView({block:'nearest'});
  }else if(changeFromContents){
   const activeTab=[...stockTabs,...tabs].find(tab=>!tab.parentElement?.hidden&&tab.getAttribute('aria-pressed')==='true');
   activeTab?.focus({preventScroll:true});
  }else if(!wasOpen)title.focus({preventScroll:true});
 }

 for(const tab of tabs)tab.onclick=()=>select(tab.dataset.inventory==='stock'?stockPage??options.defaultStockPage():tab.dataset.inventory as Page);
 for(const tab of stockTabs)tab.onclick=()=>select(tab.dataset.stockPage as StockPage);
 dialog.querySelector<HTMLButtonElement>('#inventoryClose')!.onclick=()=>dialog.close();
 return {open,refresh,close:()=>dialog.close()};
}

function disclosure(node:HTMLDetailsElement){
 return `${node.closest<HTMLElement>('[data-room-key]')?.dataset.roomKey??''}/${node.dataset.disclosure}`;
}

export function mountInventoryBlueprints(root:HTMLElement,state:()=>BlueprintInventory|undefined,openResearch:()=>void){
 const section=shopNode('section',undefined,'inventory-blueprints');
 const grid=shopNode('div',undefined,'store-grid');
 const empty=shopNode('p','Belum ada cetak biru di inventaris.','manage-note');
 const market=shopNode('button','Buka Pasar Riset','secondary');market.type='button';market.onclick=openResearch;
 section.append(empty,grid,market);
 root.append(section);
 let previous:string|undefined;
 function update(){
  const inventory=state();
  const entries=[...(Object.keys(BLUEPRINT_FIELDS) as (keyof typeof BLUEPRINT_FIELDS)[])
   .map(id=>({id,...BLUEPRINT_FIELDS[id],count:inventory?.ordinary[id]??0})),
   {id:'legendary',...LEGENDARY_BLUEPRINT,count:inventory?.legendary??0}].filter(item=>item.count>0);
  const next=JSON.stringify(entries.map(({id,count})=>[id,count]));
  if(previous===next)return;
  previous=next;
  grid.replaceChildren();
  empty.hidden=entries.length>0;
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
