import {unitArt} from './unit-art';
import type {MarketPricing} from './market-pricing';
import {openStoreDetail,shopTile} from './storefront-ui';
import {BLUEPRINT_FIELDS,LEGENDARY_BLUEPRINT} from './blueprints';
import {gameImage} from './building-ui';
import {roomType} from './catalog';
import {ownCurrency,setMoneyText} from './currency-ui';
import {inventoryItemIcon} from './inventory-item-icons';
import {GOLD_PACK_ART,PACK_OFFERS,PACK_RARITIES,type PackReward,type PackSize,type PublicPack} from './pack-catalog';
import {stockedProductName} from './resources';
import './pack-market-ui.css';

type State={housing:boolean;prices?:MarketPricing['packs'];balance:number;enabled:boolean;packs:PublicPack[]|undefined;warehouseFree:number;scope?:string};
const pendingPurchases=new Map<string,string>();
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function button(label:string,action:()=>void){
 const node=el('button',label);
 node.type='button';node.onclick=action;
 return node;
}

function rewardDetails(reward:PackReward){
 switch(reward.kind){
  case 'stock':return {asset:inventoryItemIcon(reward.sku),label:`${reward.quantity} ${stockedProductName(reward.sku)??reward.sku}`};
  case 'local':return {asset:'currency/finance/ledger.png',label:`${ownCurrency().code} ${reward.amount.toLocaleString('id-ID')}`};
  case 'blueprint':return {asset:BLUEPRINT_FIELDS[reward.field].asset,label:`${reward.quantity} Cetak Biru ${BLUEPRINT_FIELDS[reward.field].label}`};
  case 'legendary':return {asset:LEGENDARY_BLUEPRINT.asset,label:'1 Cetak Biru Legendaris'};
  case 'unit':return {asset:unitArt(roomType(reward.id)!.asset),label:roomType(reward.id)!.name};
 }
}

function packOdds(offer:typeof PACK_OFFERS[PackSize]){
 const details=el('details',undefined,'pack-odds store-detail-section');details.open=true;
 details.append(el('summary','Peluang per kartu'));
 for(const slot of offer.slots){
  const group=el('section'),list=el('ul');
  group.append(el('strong',slot.label));
  for(const [i,label] of PACK_RARITIES.entries()){
   if(slot.weights[i])list.append(el('li',`${label} ${slot.weights[i]}%`));
  }
  group.append(list);details.append(group);
 }
 return details;
}

export function mountPackMarket(root:HTMLElement,state:()=>State,submit:(op:Record<string,unknown>)=>Promise<boolean>){
 const balance=el('p',undefined,'pack-balance');
 const offers=el('section',undefined,'store-grid');
 const feedback=el('p',undefined,'pack-feedback');feedback.setAttribute('role','status');
 function rewardGuide(housing:boolean){
 const guide=el('details',undefined,'pack-odds store-detail-section');
 guide.append(el('summary','Isi hadiah dan aturan duplikat'));
 const contents=el('ul');
 for(const entry of [
  'Umum · 8–12 stok atau 100–200 uang Lokal.',
  'Tidak Umum · 14–20 stok, 250–400 uang Lokal, atau 1–2 Cetak Biru bidang.',
  'Langka · 24–32 stok atau 3 Cetak Biru bidang.',
  'Epik · 5 Cetak Biru bidang atau hak bangun unit riset yang memenuhi syarat.',
  housing?'Legendaris · 1 Cetak Biru Legendaris.':'Legendaris · 1 Cetak Biru Legendaris. Pada hadiah utama Paket Besar, peluangnya 70% Cetak Biru Legendaris dan 30% Kedai Tengah Malam.',
  'Stok mengikuti toko yang Anda miliki. Klaim setelah ada ruang di gudang aktif.',
  'Unit yang sudah dimiliki atau sedang diteliti diganti 5 Cetak Biru bidang yang sama.',
 ]){const line=el('li');setMoneyText(line,entry);contents.append(line);}
 guide.append(contents);
 return guide;
 }
 const collection=el('section',undefined,'pack-collection');
 const packList=el('div',undefined,'pack-list');
 collection.append(el('h3','Paket dan hadiah Anda'),packList);
 root.append(balance,offers,feedback,collection);

 let pending=false,lastSignature='',animatePack:number|undefined,viewedPack:number|undefined;
 async function run(op:Record<string,unknown>,success:string,onSuccess?:()=>void){
  if(pending)return;
  pending=true;feedback.textContent='';render(true);
  try{
   const ok=await submit(op);
   if(ok)onSuccess?.();
   feedback.textContent=ok?success:'Permintaan belum selesai. Periksa status terbaru atau coba kembali.';
  }finally{pending=false;render(true);}
 }
 let updateDetail:(()=>void)|undefined;
 const tiles=Object.entries(PACK_OFFERS).map(([key,offer])=>{
  const size=key as PackSize;
  const tile=shopTile({id:'pack-'+size,name:offer.name,art:offer.asset,price:`G ${offer.price}`,mark:`${offer.slots.length} kartu`,tone:'packs'});
  tile.root.dataset.packSize=size;
  tile.trigger.onclick=()=>{
   feedback.textContent='';
   const detail=openStoreDetail(tile.trigger,{name:offer.name,art:offer.asset,tone:'packs'});
   detail.body.append(packOdds(offer),rewardGuide(state().housing));
   let shownPrice:number=offer.price;
   const buy=button('',()=>{
    if(pending)return;
    const key=`${state().scope??''}/${size}`;
    const purchaseId=pendingPurchases.get(key)??crypto.randomUUID();
    pendingPurchases.set(key,purchaseId);
    void run({action:'buyRewardPack',size,expectedGlobal:shownPrice,purchaseId},'Paket tersedia untuk dibuka.',()=>{
     pendingPurchases.delete(key);
     const latest=state().packs?.at(-1);
     if(latest)viewedPack=latest.id;
     detail.close(false);
    }).then(()=>{if(detail.modal.open)update();});
   });
   detail.actions.append(buy);
   function update(){
    const current=state();
    shownPrice=current.prices?.[size]??offer.price;
    setMoneyText(buy,`Beli · G ${shownPrice.toLocaleString('id-ID')}`);
    buy.disabled=pending||!current.enabled||current.packs===undefined||current.balance<shownPrice;
    detail.status.textContent=feedback.textContent||(current.packs===undefined?'Masuk ke gedung online untuk membeli paket.'
     :current.balance<shownPrice?'Saldo G belum cukup.':'');
   }
   updateDetail=update;
   detail.modal.addEventListener('close',()=>{if(updateDetail===update)updateDetail=undefined;},{once:true});
   update();
  };
  offers.append(tile.root);
  return {size,offer,tile};
 });
 function drawSealed(card:HTMLElement,pack:PublicPack){
  const offer=PACK_OFFERS[pack.size];
  const action=()=>void run({action:'revealRewardPack',id:pack.id},'Paket telah dibuka.',()=>{
   animatePack=pack.id;viewedPack=pack.id;
  });
  const tear=button('',action);
  tear.className='pack-tear';tear.dataset.packFocus='open:'+pack.id;
  tear.setAttribute('aria-label',`Sobek ${offer.name} nomor ${pack.id}`);
  tear.disabled=pending||!state().enabled;
  const artwork=gameImage(offer.asset,'pack-art');
  artwork.draggable=false;
  tear.ondragstart=event=>event.preventDefault();
  tear.append(artwork,el('strong','Sobek kartu'),el('small','Geser ke samping atau ketuk'));
  let start:number|undefined;
  tear.onpointerdown=event=>{start=event.clientX;tear.setPointerCapture(event.pointerId);};
  tear.onpointercancel=()=>{start=undefined;};
  tear.onpointerup=event=>{
   if(start!==undefined&&Math.abs(event.clientX-start)>=32){event.preventDefault();action();}
   start=undefined;
  };
  card.append(tear);
 }

 function drawOpened(card:HTMLElement,pack:PublicPack,rewards:readonly PackReward[],current:State){
  const list=el('ul',undefined,'pack-rewards');
  const gold=rewards.some(reward=>reward.rarity===4);
  for(const [index,reward] of rewards.entries()){
   const item=el('li',undefined,'pack-reward');
   item.dataset.rarity=String(reward.rarity);
   const {label,asset}=rewardDetails(reward);
   const name=el('strong');setMoneyText(name,label);
   const text=el('div');
   text.append(el('small',PACK_RARITIES[reward.rarity]),name);
   if(reward.kind==='unit')text.append(el('small',reward.exclusive?'Unit eksklusif · tersedia di katalog bangun':'Riset unit terbuka'));
   if(reward.kind==='blueprint'&&reward.duplicateOf)text.append(el('small',`Pengganti ${roomType(reward.duplicateOf)?.name??reward.duplicateOf}`));
   if(reward.kind==='unit'||reward.kind==='stock')item.append(gameImage(asset,'pack-reward-icon'));
   else item.classList.add('pack-reward-amount');
   item.append(text);
   if(reward.kind==='stock'){
    const claim=button(reward.claimed?'Sudah diklaim':'Klaim ke gudang',()=>void run({action:'claimPackStock',id:pack.id,index},'Stok masuk gudang.'));
    claim.dataset.packFocus=`claim:${pack.id}:${index}`;
    claim.disabled=pending||!current.enabled||!!reward.claimed||current.warehouseFree<reward.quantity;
    if(!reward.claimed&&current.warehouseFree<reward.quantity)text.append(el('small',`Perlu ${reward.quantity} ruang gudang aktif`));
    item.append(claim);
   }
   list.append(item);
  }
  if(animatePack===pack.id){
   const art=gold?GOLD_PACK_ART:PACK_OFFERS[pack.size].asset;
   const tearing=el('div',undefined,'pack-reveal');
   tearing.setAttribute('aria-hidden','true');
   for(const side of ['left','right'])tearing.append(gameImage(art,'pack-tear-piece '+side));
   card.append(tearing);animatePack=undefined;
  }else if(gold)card.append(gameImage(GOLD_PACK_ART,'pack-gold'));
  card.append(list);
 }

 function render(force=false){
  const current=state(),signature=JSON.stringify(current);
  if(!force&&lastSignature===signature)return;
  lastSignature=signature;
  setMoneyText(balance,current.packs===undefined?'Masuk ke gedung online untuk membeli paket.':`Saldo G ${current.balance.toLocaleString('id-ID')}`);
  for(const {size,offer,tile} of tiles)tile.setPrice(`G ${(current.prices?.[size]??offer.price).toLocaleString('id-ID')}`);
  updateDetail?.();
  const focused=packList.querySelector<HTMLElement>(':focus')?.dataset.packFocus;
  const expanded=new Set([...packList.querySelectorAll<HTMLDetailsElement>('details[open]')].map(item=>item.dataset.pack));
  packList.replaceChildren();
  if(!current.packs?.length)packList.append(el('p','Belum ada paket tersimpan.'));
  for(const pack of [...(current.packs??[])].reverse()){
   const card=el('details',undefined,'pack-owned');card.dataset.pack=String(pack.id);
   card.open=expanded.has(card.dataset.pack)||viewedPack===pack.id;
   const awaiting=pack.rewards?.filter(reward=>reward.kind==='stock'&&!reward.claimed).length;
   const status=pack.rewards?(awaiting?`${awaiting} hadiah menunggu klaim`:'Sudah dibuka'):'Tersegel';
   card.append(el('summary',`#${pack.id} · ${PACK_OFFERS[pack.size].name} · ${status}`));
   if(pack.rewards)drawOpened(card,pack,pack.rewards,current);else drawSealed(card,pack);
   packList.append(card);
   if(viewedPack===pack.id&&!pending){
    viewedPack=undefined;
    queueMicrotask(()=>{if(card.isConnected){card.querySelector('summary')?.focus({preventScroll:true});card.scrollIntoView({block:'nearest'});}});
   }
  }
  if(focused)packList.querySelector<HTMLButtonElement>(`[data-pack-focus="${CSS.escape(focused)}"]:not([disabled])`)?.focus({preventScroll:true});
 }
 render();
 return render;
}
