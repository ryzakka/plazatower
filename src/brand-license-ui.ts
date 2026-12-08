import {BRAND_BUILD_HOURS,BRAND_CONTRACT_DAYS,BRAND_MISSED_BUILD_G,type BrandLicenseView,type PartnershipTerms} from './brand-licenses';
import {ownCurrency,setMoneyText} from './currency-ui';
import {BRAND_LINES,LICENSED_STORES,type BrandLine} from './specialty-stores';
import './brand-license-ui.css';

interface LicenseMarketState {
 offers:readonly BrandLicenseView[]|undefined;
 district?:string;
 enabled:boolean;
 balance:number;
 transit:boolean;
 built:readonly string[];
}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(cls)element.className=cls;
 return element;
}
const deadline=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'});
const local=(value:number)=>`${ownCurrency().code} ${value.toLocaleString('id-ID')}`;
const statusLabels={available:'Tersedia',yours:'Kontrak Anda',taken:'Terikat di distrik',lineTaken:'Lini Anda sudah terisi'} as const;

function confirmContract(brand:string,terms:PartnershipTerms){
 return confirm(`Tanda tangani kontrak ${brand}?\nJaminan G ${terms.deposit}. Bantuan bangun ${local(terms.support)}.\nTarget ${terms.target} transaksi dalam ${BRAND_CONTRACT_DAYS} hari setelah gerai siap. Bonus hingga ${local(terms.bonus)}.\nJika gerai belum selesai dalam ${BRAND_BUILD_HOURS} jam, jaminan dipotong G ${BRAND_MISSED_BUILD_G}.`);
}

export function mountBrandLicenses(
 root:HTMLElement,
 state:()=>LicenseMarketState,
 initialLine:BrandLine,
 selectLine:(line:BrandLine)=>void,
 submit:(op:Record<string,unknown>)=>Promise<boolean>,
 build:(id:string)=>void,
){
 const heading=node('div',undefined,'brand-license-heading');
 const feedback=node('p',undefined,'brand-license-feedback');
 feedback.setAttribute('role','status');
 const district=node('p');
 heading.append(node('h3','Lisensi Jenama'),district,node('p',`Satu pemegang per jenama di tiap distrik dan satu kontrak per lini di tiap gedung. Selesaikan gerai dalam ${BRAND_BUILD_HOURS} jam nyata, lalu jalankan kontrak selama ${BRAND_CONTRACT_DAYS} hari nyata.`));
 const label=node('label','Lini usaha','brand-license-filter');
 const filter=node('select');
 for(const [id,line] of Object.entries(BRAND_LINES))filter.add(new Option(line.name,id));
 filter.value=initialLine;
 label.append(filter);
 const grid=node('div',undefined,'brand-license-grid');
 const help=node('details',undefined,'brand-contract-help');
 help.append(node('summary','Bantuan bangun, iklan, dan jaminan'),
  node('p','Bantuan Lokal langsung mengurangi biaya material gerai. Gerai yang beriklan mendapat prioritas untuk hingga 25% kunjungan dari halte atau terminal, sesuai kapasitas dan daya beli pengunjung.'),
  node('p',`Jika gerai melewati tenggat bangun, G ${BRAND_MISSED_BUILD_G} dipotong dari jaminan. Setelah gerai selesai, jaminan kembali di akhir kontrak dan bonus Lokal dibayar sesuai pencapaian target.`));
 root.append(heading,help,label,feedback,grid);
 let pending=false,signature='';
 function render(force=false){
  const latest=state(),next=JSON.stringify(latest);
  if(!force&&signature===next)return;
  signature=next;
  setMoneyText(district,latest.district?
   `${latest.district} · Saldo G ${latest.balance.toLocaleString('id-ID')}`:'Masuk online untuk mengambil kontrak di distrik Anda.');
  const focus=grid.querySelector<HTMLElement>(':focus')?.dataset.license;
  grid.replaceChildren();
  for(const store of LICENSED_STORES.filter(store=>store.line===filter.value)){
   const offer=latest.offers?.find(offer=>offer.room===store.id);
   const hasOutlet=latest.built.includes(store.id);
   const card=node('article',undefined,'brand-license-card');
   card.dataset.brandStore=store.id;
   const artwork=node('img');
   artwork.src=import.meta.env.BASE_URL+'assets/'+store.asset;artwork.alt='';artwork.loading='lazy';
   const info=node('div',undefined,'brand-license-card-body');
   const status=node('p',offer?statusLabels[offer.status]:'Pratinjau');
   status.dataset.status=offer?.status??'preview';
   info.append(node('h4',store.brand),status);
   const partnership=offer?.partnership;
   const terms=partnership?.terms??offer?.terms;
   if(terms){
    const summary=node('span',undefined,'brand-contract-terms');
    setMoneyText(summary,`Jaminan G ${terms.deposit} · Bantuan ${local(terms.support)} · Bonus hingga ${local(terms.bonus)}`);
    info.append(summary,node('small',`Target ${terms.target} transaksi`));
   }
   if(offer?.endsAt)info.append(node('small',(partnership&&partnership.openedAt===undefined?'Tenggat bangun ':'Berakhir ')+deadline.format(offer.endsAt)));
   if(partnership?.openedAt!==undefined){
    const progress=node('progress');
    progress.max=partnership.terms.target;progress.value=Math.min(partnership.sold,progress.max);
    progress.setAttribute('aria-label',`Target transaksi ${store.brand}`);
    info.append(progress,node('small',`${partnership.sold} / ${progress.max} transaksi · ${latest.transit?'Iklan didukung akses transportasi':'Manfaat iklan perlu halte atau terminal aktif'}`));
   }
   if(offer?.outcome&&!partnership){
    const result=offer.outcome;
    const outcome=node('small',undefined,'brand-contract-outcome');
    const caption=result.kind==='missedBuild'?'Tenggat bangun terlewat':`Hasil terakhir ${result.sold}/${result.target} transaksi`;
    setMoneyText(outcome,`${caption} · G kembali ${result.refund} · Bonus ${local(result.bonus)}`);
    info.append(outcome);
   }
   const owns=offer?.status==='yours';
   const action=node('button',owns?(partnership?.openedAt!==undefined?'Kontrak berjalan':hasOutlet?'Gerai sudah ada atau dibangun':'Pilih untuk dibangun'):'Tanda tangani kontrak');
   action.type='button';action.dataset.license=store.id;
   action.disabled=pending||!latest.enabled||!offer||(owns?hasOutlet||partnership?.openedAt!==undefined:offer.status!=='available'||!terms||latest.balance<terms.deposit);
   if(offer?.status==='available'&&terms&&latest.enabled&&latest.balance<terms.deposit)info.append(node('small','Saldo G belum cukup untuk jaminan.'));
   if(offer?.status==='available'&&!terms)info.append(node('small','Penawaran kemitraan belum tersedia.'));
   action.onclick=async ()=>{
    if(pending||action.disabled)return;
    if(owns){build(store.id);return;}
    if(!terms||!confirmContract(store.brand,terms))return;
    pending=action.disabled=true;
    try{
     const claimed=await submit({action:'claimBrandLicense',id:store.id,expectedTerms:terms});
     feedback.textContent=claimed?`Kontrak ${store.brand} berhasil ditandatangani.`:
      `Kontrak ${store.brand} belum berhasil ditandatangani. Periksa status terbaru.`;
    }
    finally{pending=false;render(true);}
   };
   info.append(action);card.append(artwork,info);grid.append(card);
  }
  if(focus)grid.querySelector<HTMLButtonElement>(`[data-license="${focus}"]:not([disabled])`)?.focus({preventScroll:true});
 }
 filter.onchange=()=>{selectLine(filter.value as BrandLine);render(true);};
 render();
 return ()=>render();
}
