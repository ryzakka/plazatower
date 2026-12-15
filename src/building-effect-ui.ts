import {gameImage} from './building-ui';
import type {MarketPricing} from './market-pricing';
import {BUILDING_EFFECT_ICONS} from './activity-icons';
import {floorName} from './building';
import {BUILDING_EFFECTS,FEVER_SECONDS,VISITOR_PROMO_RATE,effectDuration,effectStock,isMallEvent,type BuildingEffectId,type BuildingEffectState,type CampaignEffect} from './building-effect-shop';
import {ownCurrency,setMoneyText} from './currency-ui';
import {openStoreDetail,shopButton,shopNode,shopTile} from './storefront-ui';
import './building-effect-ui.css';

type Target={id:string;label:string;floor?:number;x?:number;saving?:number};
type View={
 prices?:MarketPricing['effects'];balance:number;day:number;effects?:BuildingEffectState;enabled:boolean;transit:boolean;housing?:boolean;mall:boolean;
 fever:{active?:boolean;reason?:string};
 estimate:{known:boolean;arrivals:number;spare:number};
 targets:Partial<Record<BuildingEffectId,Target[]>>;
};
const format=(value:number)=>value.toLocaleString('id-ID');
const price=(value:number)=>`${ownCurrency().code} ${format(value)}`;
const unavailable=(id:BuildingEffectId,view:View)=>id==='fever'?!view.mall:!!view.housing&&isMallEvent(id);
function targetLabel(option:Target){
 if(option.floor===undefined)return option.label;
 return option.x===undefined?floorName(option.floor):`${option.label} · ${floorName(option.floor)} · blok ${option.x+1}`;
}

export function mountBuildingEffectShop(root:HTMLElement,state:()=>View,submit:(op:Record<string,unknown>)=>Promise<boolean>,openSupplier:()=>void,openShop?:()=>void){
 const balance=shopNode('p',undefined,'effects-shop-balance');
 const grid=shopNode('div',undefined,'store-grid');
 const empty=shopNode('p','Belum ada item.','manage-note');
 if(openShop){
  empty.classList.add('empty-items');
  empty.prepend(gameImage('inventory-items/umum/kotak_hadiah.webp',''));
  root.append(grid,empty,shopButton('Cari efek gedung',openShop));
 }
 else root.append(balance,grid);
 let pending=false,signature='',updateDetail:(()=>void)|undefined;

 function showEffect(id:BuildingEffectId,trigger:HTMLElement,initialTarget?:string){
  const effect=BUILDING_EFFECTS[id],fever=id==='fever',instant=id==='truck'||id==='repair'||fever;
  const needsTarget=id!=='double'&&id!=='truck'&&id!=='sale'&&!fever;
  const detail=openStoreDetail(trigger,{name:effect.name,art:BUILDING_EFFECT_ICONS[id]});
  const count=shopNode('dd'),availability=shopNode('p'),estimate=shopNode('p');
  const target=shopNode('select');
  target.setAttribute('aria-label',`Sasaran ${effect.name}`);
  const targetField=shopNode('label','Sasaran');
  targetField.append(target);
  const facts=shopNode('dl');
  facts.append(shopNode('dt','Jumlah tersimpan'),count);
  if(fever)facts.append(shopNode('dt','Durasi'),shopNode('dd',`${FEVER_SECONDS} detik`));
  else if(!instant)facts.append(shopNode('dt','Durasi kampanye'),shopNode('dd',`${effectDuration(id)} hari virtual`));
  detail.body.append(shopNode('p',effect.description),facts,availability,estimate,targetField);

  async function run(op:Record<string,unknown>,success:string){
   if(pending)return;
   pending=true;detail.status.textContent='';refresh(true);
   try{detail.status.textContent=await submit(op)?success:'Perubahan belum tersimpan. Periksa status dan coba kembali.';}
   finally{pending=false;refresh(true);}
  }
  let shownPrice:number=effect.price;
  const buy=shopButton('',()=>void run({action:'buyBuildingEffect',id,expectedCost:shownPrice},`${effect.name} masuk inventaris.`));
  buy.dataset.effectBuy=id;
  const use=shopButton(fever?'Aktifkan Fever':id==='truck'?'Buka Katalog Pemasok':openShop?'Gunakan':id==='repair'?'Percepat perbaikan':'Jadwalkan',()=>{
   if(id==='truck'){detail.close(false);openSupplier();return;}
   void run({action:'activateBuildingEffect',id,target:needsTarget?target.value:undefined},
    fever?'Fever Mal dimulai.':id==='repair'?'Waktu perbaikan dipangkas.':`${effect.name} dijadwalkan.`);
  });
  use.dataset.effectUse=id;
  if(!openShop)detail.actions.append(buy);
  detail.actions.append(use);
  let previousOptions='';
  function update(){
   const latest=state(),quantity=effectStock(latest.effects,id);
   const campaign=instant?undefined:latest.effects?.campaigns[id as CampaignEffect];
   const duration=effectDuration(id),scheduled=campaign&&campaign.fromDay+duration>latest.day;
   const requiresTransit=id==='discount'||id==='double'||id==='floor';
   const options=latest.targets[id]??[];
   const signature=JSON.stringify(options.map(({id,label,floor,x})=>({id,label,floor,x})));
   if(signature!==previousOptions){
    const previous=target.value||initialTarget||'';
    target.replaceChildren(new Option('Pilih sasaran',''),...options.map(option=>new Option(targetLabel(option),option.id)));
    target.value=options.some(option=>option.id===previous)?previous:'';
    initialTarget=undefined;
    previousOptions=signature;
   }
   const current=options.find(option=>option.id===target.value);
   const selection=campaign&&options.find(option=>option.id===campaign.target);
   availability.textContent=fever
    ?(latest.fever.active?'Fever sedang aktif.':latest.fever.reason??'Mulai saat diaktifkan.')
    :scheduled
    ?`${campaign.fromDay>latest.day?'Terjadwal':'Aktif'} · Hari ${campaign.fromDay+1}–${campaign.fromDay+duration}${selection?' · '+targetLabel(selection):''}`
    :requiresTransit&&!latest.transit?'Perlu halte atau terminal aktif.'
    :id==='sale'&&!latest.targets.discount?.length?'Aktifkan setidaknya satu toko.'
    :id==='repair'&&current?.saving?`Pangkas sekitar ${Math.ceil(current.saving/1000)} detik.`
    :needsTarget&&!options.length?(id==='repair'?'Belum ada perbaikan yang bisa dipercepat.':'Belum ada sasaran aktif.')
    :instant?'': 'Kampanye mulai pada hari virtual berikutnya.';
   availability.hidden=!availability.textContent;
   estimate.hidden=id!=='discount'||!latest.estimate.known;
   if(!estimate.hidden)estimate.textContent=`Perkiraan +${Math.round(latest.estimate.arrivals*VISITOR_PROMO_RATE)} calon pengunjung · ${latest.estimate.spare} ruang pelayanan tersisa.`;
   count.textContent=format(quantity);
   shownPrice=latest.prices?.[id]??effect.price;
   setMoneyText(buy,`Beli · ${price(shownPrice)}`);
   buy.disabled=pending||!latest.enabled||unavailable(id,latest)||latest.balance<shownPrice;
   targetField.hidden=!needsTarget||!options.length||!!scheduled;
   target.disabled=pending;
   use.disabled=pending||!latest.enabled||unavailable(id,latest)||!quantity||!!scheduled
    ||fever&&!!(latest.fever.active||latest.fever.reason)
    ||(requiresTransit&&!latest.transit)||(needsTarget&&!current)||id==='sale'&&!latest.targets.discount?.length;
  }
  target.onchange=update;
  updateDetail=update;
  detail.modal.addEventListener('close',()=>{if(updateDetail===update)updateDetail=undefined;},{once:true});
  update();
 }

 const cards=(Object.keys(BUILDING_EFFECTS) as BuildingEffectId[]).map(id=>{
  const effect=BUILDING_EFFECTS[id];
  const tile=shopTile({id:'effect-'+id,name:effect.name,art:BUILDING_EFFECT_ICONS[id],price:openShop?undefined:price(effect.price)});
  tile.root.dataset.effect=id;
  tile.trigger.onclick=()=>showEffect(id,tile.trigger);
  grid.append(tile.root);
  return {id,effect,tile};
 });
 function refresh(force=false){
  const latest=state(),next=JSON.stringify(latest);
  if(!force&&signature===next)return;
  signature=next;
  if(!openShop)setMoneyText(balance,`Saldo ${price(latest.balance)}`);
  for(const {id,effect,tile} of cards){
   const quantity=effectStock(latest.effects,id);
   const campaign=latest.effects?.campaigns[id as CampaignEffect];
   const scheduled=campaign&&campaign.fromDay+effectDuration(id)>latest.day;
   const activeFever=id==='fever'&&latest.fever.active;
   const mark=activeFever?'Aktif':scheduled
    ?(campaign.fromDay>latest.day?'Terjadwal':'Aktif')
    :quantity?`×${format(quantity)}`:undefined;
   if(openShop){
    tile.root.hidden=!mark||unavailable(id,latest);
    tile.setPrice(scheduled||activeFever?`${format(quantity)} tersimpan`:undefined);
   }
   else{
    tile.root.hidden=unavailable(id,latest);
    tile.setPrice(price(latest.prices?.[id]??effect.price));
   }
   tile.setMark(mark);
  }
  empty.hidden=cards.some(({tile})=>!tile.root.hidden);
  updateDetail?.();
 }
 refresh();
 return {
  refresh,
  openService(target:string){
   const trigger=cards.find(({id})=>id==='service')!.tile.trigger;
   trigger.focus({preventScroll:true});
   showEffect('service',trigger,target);
  },
 };
}
