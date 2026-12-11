import {BUILDING_EFFECT_ICONS,RESEARCH_ACTIVITY_ICON} from './activity-icons';
import {GAME_ICONS} from './ui-icon-catalog';
import {avatar} from './player-identity-ui';
import {shopNode,shopTile} from './storefront-ui';
import {setInterfacePath} from './interface-navigation';
import './shop-hub-ui.css';

const departments=[
 {name:'Pasokan & petugas',shops:[
  {id:'supplier',name:'Katalog Pemasok',art:GAME_ICONS.orderStock,tone:'stock'},
  {id:'managers',name:'Bursa Manajer',art:()=>avatar({avatarId:'arsitek-lk',avatarBackgroundId:'01'},'large'),tone:'manager'},
 ]},
 {name:'Riset & lisensi',shops:[
  {id:'research',name:'Pasar Riset',art:RESEARCH_ACTIVITY_ICON,tone:'research'},
  {id:'licenses',name:'Lisensi Jenama',art:'specialty-stores/brand/lenovo.webp',tone:'license',wide:true},
 ]},
 {name:'Efek & tampilan',shops:[
  {id:'effects',name:'Toko Efek Gedung',art:BUILDING_EFFECT_ICONS.discount,tone:'effect'},
  {id:'customization',name:'Toko Kustomisasi',art:'exterior/facades/balkon-tanaman-lebar-2x1.png',wide:true,tone:'facade'},
 ]},
 {name:'Paket & saldo',shops:[
  {id:'packs',name:'Pasar Paket',art:'pack-market/biru.webp',tone:'packs'},
  {id:'premium',name:'Top Up Premium',art:'currency/premium/tier-4.webp',tone:'premium'},
 ]},
] as const;
export type ShopPage=(typeof departments)[number]['shops'][number]['id'];
type PageMount=(root:HTMLElement,page:ShopPage)=>void|(()=>void);

export function initShopHub(dialog:HTMLDialogElement,trigger:HTMLButtonElement,mount:PageMount,available:(page:ShopPage)=>boolean){
 const title=dialog.querySelector<HTMLHeadingElement>('#shopTitle')!;
 const back=dialog.querySelector<HTMLButtonElement>('#shopBack')!;
 const close=dialog.querySelector<HTMLButtonElement>('#shopClose')!;
 const body=dialog.querySelector<HTMLElement>('#shopBody')!;
 let page:ShopPage|undefined,update:(()=>void)|void;
 let opener:HTMLElement|undefined;

 function open(next?:ShopPage){
  if(!dialog.open){
   opener=document.activeElement instanceof HTMLElement?document.activeElement:undefined;
   dialog.showModal();
  }
  const previous=page;
  page=next;
  body.replaceChildren();
  update=undefined;
  back.hidden=!next;
  title.textContent='Toko';
  setInterfacePath(dialog,[]);
  if(next){
   const department=departments.find(group=>group.shops.some(shop=>shop.id===next))!;
   const shop=department.shops.find(shop=>shop.id===next)!;
   title.textContent=shop.name;
   setInterfacePath(dialog,['Toko',department.name]);
   const storefront=shopNode('section');
   body.append(storefront);
   update=mount(storefront,next);
  }else{
   const directory=shopNode('div',undefined,'shop-directory');
   for(const group of departments){
    const shops=group.shops.filter(shop=>available(shop.id));
    if(!shops.length)continue;
    const section=shopNode('section',undefined,'shop-department');
    const heading=shopNode('h3',group.name);
    const grid=shopNode('div',undefined,'shop-directory-grid');
    for(const shop of shops){
     const tile=shopTile({...shop,wide:'wide' in shop&&shop.wide});
     tile.trigger.removeAttribute('aria-haspopup');
     tile.trigger.onclick=()=>open(shop.id);
     grid.append(tile.root);
    }
    section.append(heading,grid);directory.append(section);
   }
   body.append(directory);
  }
  body.scrollTop=0;
  const restored=!next&&previous?body.querySelector<HTMLElement>(`[data-store-key="${previous}"]`):undefined;
  (restored??title).focus();
 }
 function dismiss(){dialog.close();}
 trigger.onclick=()=>open();
 back.onclick=()=>open();
 close.onclick=dismiss;
 dialog.addEventListener('cancel',event=>{
  if(!page||dialog.classList.contains('interface-linked'))return;
  event.preventDefault();
  back.click();
 });
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  body.replaceChildren();
  update=undefined;
  page=undefined;
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=undefined;
 });
 return {
  open,
  close:dismiss,
  refresh(){if(dialog.open)update?.();},
 };
}
