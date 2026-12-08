import {gameImage} from './building-ui';
import {floorName} from './building';
import {BUILDING_EFFECTS,EFFECT_DAYS,VISITOR_PROMO_RATE,effectStock,type BuildingEffectId,type BuildingEffectState,type CampaignEffect} from './building-effect-shop';
import {ownCurrency,setMoneyText} from './currency-ui';
import './building-effect-ui.css';

type Target={id:string;label:string;floor?:number;x?:number;saving?:number};
type View={
 balance:number;day:number;effects?:BuildingEffectState;enabled:boolean;transit:boolean;
 estimate:{known:boolean;arrivals:number;spare:number};
 targets:Partial<Record<BuildingEffectId,Target[]>>;
};

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function control(label:string,click:()=>void){
 const button=el('button',label);
 button.type='button';button.onclick=click;
 return button;
}
const format=(value:number)=>value.toLocaleString('id-ID');

export function mountBuildingEffectShop(root:HTMLElement,state:()=>View,submit:(op:Record<string,unknown>)=>Promise<boolean>,openSupplier:()=>void){
 const balance=el('p',undefined,'effects-shop-balance'),estimate=el('p',undefined,'effects-shop-estimate');
 const heading=el('header');
 heading.append(balance,el('p',`Kampanye aktif mulai hari berikutnya selama ${EFFECT_DAYS} hari virtual.`),estimate);
 const feedback=el('p',undefined,'effects-shop-feedback');feedback.setAttribute('role','status');
 const grid=el('div',undefined,'effects-shop-grid');
 root.append(heading,feedback,grid);
 let pending=false,signature='';

 async function run(op:Record<string,unknown>,success:string){
  if(pending)return;
  pending=true;feedback.textContent='';refresh(true);
  try{feedback.textContent=await submit(op)?success:'Perubahan belum tersimpan. Periksa status dan coba kembali.';}
  finally{pending=false;refresh(true);}
 }

 const cards=(Object.keys(BUILDING_EFFECTS) as BuildingEffectId[]).map(id=>{
  const effect=BUILDING_EFFECTS[id];
  const instant=id==='truck'||id==='repair',needsTarget=id!=='double'&&id!=='truck';
  const card=el('article',undefined,'effects-shop-card');card.dataset.effect=id;
  const header=el('div',undefined,'effects-shop-product');
  header.append(gameImage(effect.icon,'effects-shop-icon'),el('h4',effect.name));
  const owned=el('p',undefined,'effects-shop-owned'),status=el('p',undefined,'effects-shop-status');
  const buy=control('',()=>void run({action:'buyBuildingEffect',id,expectedCost:effect.price},`${effect.name} masuk inventaris.`));
  buy.dataset.effectBuy=id;
  const target=el('select');target.setAttribute('aria-label',`Sasaran ${effect.name}`);
  const use=control(id==='truck'?'Buka Pemesanan':id==='repair'?'Percepat perbaikan':'Jadwalkan',()=>{
   if(id==='truck'){openSupplier();return;}
   void run({action:'activateBuildingEffect',id,target:needsTarget?target.value:undefined},
    id==='repair'?'Waktu perbaikan dipangkas.':`${effect.name} dijadwalkan.`);
  });
  use.dataset.effectUse=id;
  const actions=el('div',undefined,'effects-shop-actions');actions.append(buy,use);
  card.append(header,el('p',effect.description),owned,status,target,actions);
  grid.append(card);
  return {id,effect,instant,needsTarget,owned,status,buy,target,use,options:''};
 });

 function refresh(force=false){
  const latest=state(),next=JSON.stringify(latest);
  if(!force&&signature===next)return;
  signature=next;
  setMoneyText(balance,`Saldo ${ownCurrency().code} ${format(latest.balance)}`);
  estimate.textContent=latest.estimate.known
   ?`Perkiraan Voucher Diskon pada kondisi terakhir · +${Math.round(latest.estimate.arrivals*VISITOR_PROMO_RATE)} calon pengunjung · ${latest.estimate.spare} ruang pelayanan tersisa.`
   :'Perkiraan kunjungan muncul setelah laporan harian pertama.';
  for(const card of cards){
   const {id,effect,instant,needsTarget,owned,status,buy,target,use}=card,count=effectStock(latest.effects,id);
   const campaign=instant?undefined:latest.effects?.campaigns[id as CampaignEffect];
   const scheduled=campaign&&campaign.fromDay+EFFECT_DAYS>latest.day;
   const requiresTransit=id==='discount'||id==='double'||id==='floor';
   const options=latest.targets[id]??[];
   const nextOptions=JSON.stringify(options.map(option=>[option.id,option.label,option.floor,option.x]));
   if(card.options!==nextOptions){
    const last=target.value;
    const label=(option:Target)=>option.floor===undefined?option.label:option.x===undefined?floorName(option.floor):`${option.label} · ${floorName(option.floor)} · blok ${option.x+1}`;
    target.replaceChildren(new Option('Pilih sasaran',''),...options.map(option=>new Option(label(option),option.id)));
    target.value=options.some(option=>option.id===last)?last:'';
    card.options=nextOptions;
   }
   const current=options.find(option=>option.id===target.value);
   const selectedName=campaign&&[...target.options].find(option=>option.value===campaign.target)?.text;
   const window=scheduled?`${campaign.fromDay>latest.day?'Terjadwal':'Aktif'} · Hari ${campaign.fromDay+1}–${campaign.fromDay+EFFECT_DAYS}`:'';
   status.textContent=window?`${window}${selectedName?' · '+selectedName:''}`
    :requiresTransit&&!latest.transit?'Perlu halte atau terminal aktif.'
    :id==='repair'&&current?.saving? `Pangkas sekitar ${Math.ceil(current.saving/1000)} detik.`
    :needsTarget&&!options.length?(id==='repair'?'Belum ada perbaikan yang bisa dipercepat.':'Belum ada sasaran aktif.'):'';
   owned.textContent=`${format(count)} tersimpan`;
   setMoneyText(buy,`Beli · ${ownCurrency().code} ${format(effect.price)}`);
   buy.disabled=pending||!latest.enabled||latest.balance<effect.price;
   target.hidden=!needsTarget||!options.length||!!scheduled;
   target.disabled=pending;
   target.onchange=()=>refresh(true);
   use.disabled=pending||!latest.enabled||!count||!!scheduled
    ||(requiresTransit&&!latest.transit)||(needsTarget&&!current);
  }
 }
 refresh();
 return refresh;
}
