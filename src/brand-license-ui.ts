import {unitArt,unitArtStyle} from './unit-art';
import {showBrandStory} from './brand-story';
import {BRAND_BUILD_HOURS,BRAND_CONTRACT_DAYS,BRAND_MISSED_BUILD_G,type BrandLicenseView} from './brand-licenses';
import {ownCurrency,setMoneyText} from './currency-ui';
import {BRAND_LINES,LICENSED_STORES,type BrandLine} from './specialty-stores';
import {openStoreDetail,shopButton,shopNode,shopTile} from './storefront-ui';
import './brand-license-ui.css';

interface LicenseMarketState {
 offers:readonly BrandLicenseView[]|undefined;
 district?:string;
 enabled:boolean;
 balance:number;
 transit:boolean;
 built:readonly string[];
 operating:readonly string[];
}
const deadline=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'});
const local=(value:number)=>`${ownCurrency().code} ${value.toLocaleString('id-ID')}`;
const statusLabels={available:'Tersedia',yours:'Kontrak Anda',taken:'Terikat di distrik',lineTaken:'Lini Anda sudah terisi'} as const;

export function mountBrandLicenses(
 root:HTMLElement,
 state:()=>LicenseMarketState,
 initialLine:BrandLine,
 selectLine:(line:BrandLine)=>void,
 submit:(op:Record<string,unknown>)=>Promise<boolean>,
 build:(id:string)=>void,
){
 const district=shopNode('p',undefined,'brand-license-balance');
 const label=shopNode('label','Lini usaha','brand-license-filter');
 const filter=shopNode('select');
 for(const [id,line] of Object.entries(BRAND_LINES))filter.add(new Option(line.name,id));
 filter.value=initialLine;
 label.append(filter);
 const grid=shopNode('div',undefined,'store-grid store-grid-wide');
 root.append(district,label,grid);
 let pending=false,signature='',updateDetail:(()=>void)|undefined;

 function showContract(store:typeof LICENSED_STORES[number],trigger:HTMLElement){
  const detail=openStoreDetail(trigger,{name:store.brand,art:unitArt(store.asset),wide:true,tone:'license'});
  const facts=shopNode('div',undefined,'brand-contract-facts');
  const help=shopNode('details',undefined,'store-detail-section');
  help.append(shopNode('summary','Cara kerja kemitraan'),
   shopNode('p',`Satu kontrak per lini di tiap gedung. Tenggat bangun dan kesiapan tercantum dalam penawaran. Masa operasi ${BRAND_CONTRACT_DAYS} hari nyata dimulai saat gerai siap melayani.`),
   shopNode('p','Papan iklan muncul saat Anda menandatangani kontrak. Setelah gerai beroperasi, gerai mendapat prioritas untuk hingga 25% kunjungan dari halte atau terminal aktif, dibagi antar gerai berlisensi, sesuai kapasitas dan daya beli pengunjung.'),
   shopNode('p','Jaminan dikembalikan saat kontrak berakhir jika gerai siap sebelum tenggat yang berlaku.'));
  const action=shopButton('',()=>void activate());
  action.dataset.license=store.id;
  detail.body.append(facts,help);detail.actions.append(action);

  async function activate(){
   const offer=state().offers?.find(offer=>offer.room===store.id);
   if(!offer||pending||action.disabled)return;
   if(offer.status==='yours'){detail.close();build(store.id);return;}
   if(!offer.terms)return;
   const terms=offer.terms;
   showBrandStory({room:store.id,stage:'signed',text:''},{label:'Tanda tangani',run:async()=>{
    pending=true;detail.status.textContent='';render(true);
    try{
     const claimed=await submit({action:'claimBrandLicense',id:store.id,expectedTerms:terms});
     detail.status.textContent=claimed?`Kontrak ${store.brand} berhasil ditandatangani.`:'Kontrak belum berhasil. Periksa penawaran terbaru.';
    }finally{pending=false;render(true);}
   }},terms);
  }

  function update(){
   const latest=state(),offer=latest.offers?.find(offer=>offer.room===store.id);
   const partnership=offer?.partnership,terms=partnership?.terms??offer?.terms;
   const owns=offer?.status==='yours',hasOutlet=latest.built.includes(store.id);
   facts.replaceChildren(shopNode('p',offer?statusLabels[offer.status]:'Pratinjau'));
   if(terms){
    const table=shopNode('dl');
    for(const [name,value] of [
     ['Jaminan',`G ${terms.deposit}`],['Bantuan bangun',local(terms.support)],
     [terms.targetOnly?'Bonus jika target tercapai':'Bonus maksimum',local(terms.bonus)],['Target',`${terms.target} transaksi`],
     ['Potongan jika tenggat bangun terlewat',`G ${terms.missedBuildG??BRAND_MISSED_BUILD_G}`],
    ]){const field=shopNode('dd');setMoneyText(field,value);table.append(shopNode('dt',name),field);}
    if(terms.schedule)for(const [name,days] of [['Peringatan jika belum mulai',terms.schedule.warning],['Tenggat bangun',terms.schedule.build],['Tambahan waktu kesiapan',terms.schedule.ready]] as const)
     table.append(shopNode('dt',name),shopNode('dd',`${days} hari virtual`));
    if(!terms.schedule)table.append(shopNode('dt','Tenggat bangun'),shopNode('dd',`${BRAND_BUILD_HOURS} jam nyata`));
    facts.append(table);
   }
   if(offer?.endsAt)facts.append(shopNode('p',(partnership&&partnership.openedAt===undefined?(partnership.builtAt===undefined?'Tenggat bangun ':'Tenggat siap melayani '):'Berakhir ')+deadline.format(offer.endsAt)));
   if(owns)facts.append(shopNode('p','Papan iklan tampil di luar gedung.'));
   if(partnership)facts.append(shopNode('p',
    partnership.openedAt===undefined?'Prioritas kunjungan dimulai setelah gerai beroperasi dan halte atau terminal aktif.'
    :!latest.operating.includes(store.id)?'Gerai harus beroperasi agar mendapat prioritas kunjungan.'
    :latest.transit?'Iklan didukung akses transportasi.':'Manfaat iklan perlu halte atau terminal aktif.'));
   if(partnership?.openedAt!==undefined){
    const progress=shopNode('progress');
    progress.max=partnership.terms.target;progress.value=Math.min(partnership.sold,progress.max);
    progress.setAttribute('aria-label',`Target transaksi ${store.brand}`);
    facts.append(progress,shopNode('p',`${partnership.sold} / ${progress.max} transaksi`));
    facts.append(shopNode('p',`Dari iklan · ${partnership.adDirected??0} diarahkan · ${partnership.adSales??0} transaksi`));
    if(partnership.bonusPaidAt!==undefined)facts.append(shopNode('p','Target tercapai. Bonus sudah diterima.'));
   }
   if(offer?.outcome&&!partnership){
    const result=offer.outcome;
    const outcome=shopNode('p');
    const caption=result.kind==='missedBuild'?'Tenggat bangun terlewat':`Hasil terakhir ${result.sold}/${result.target} transaksi`;
    setMoneyText(outcome,`${caption} · G kembali ${result.refund} · Bonus ${local(result.bonus)}`);
    facts.append(outcome);
    if(result.adDirected)facts.append(shopNode('p',`Dari iklan · ${result.adDirected} diarahkan · ${result.adSales??0} transaksi`));
   }
   if(offer?.status==='available'&&terms&&latest.enabled&&latest.balance<terms.deposit)facts.append(shopNode('p','Saldo G belum cukup untuk jaminan.'));
   if(offer?.status==='available'&&!terms)facts.append(shopNode('p','Penawaran kemitraan belum tersedia.'));
   action.textContent=owns?(partnership?.openedAt!==undefined?'Kontrak berjalan':hasOutlet?'Gerai sudah ada atau dibangun':'Pilih untuk dibangun'):'Tinjau dan tanda tangani';
   action.disabled=pending||!latest.enabled||!offer||(owns?hasOutlet||partnership?.openedAt!==undefined:offer.status!=='available'||!terms||latest.balance<terms.deposit);
  }
  updateDetail=update;
  detail.modal.addEventListener('close',()=>{if(updateDetail===update)updateDetail=undefined;},{once:true});
  update();
 }

 function render(force=false){
  const latest=state(),next=JSON.stringify([latest,filter.value,unitArtStyle()]);
  if(!force&&signature===next)return;
  signature=next;
  setMoneyText(district,latest.district?
   `${latest.district} · Saldo G ${latest.balance.toLocaleString('id-ID')}`:'Masuk online untuk mengambil kontrak di distrik Anda.');
  const focused=grid.querySelector<HTMLElement>(':focus')?.dataset.storeKey;
  grid.replaceChildren();
  for(const store of LICENSED_STORES.filter(store=>store.line===filter.value)){
   const offer=latest.offers?.find(offer=>offer.room===store.id);
   const tile=shopTile({id:'license-'+store.id,name:store.brand,art:unitArt(store.asset),wide:true,tone:'license',
    price:offer?.terms?`Jaminan G ${offer.terms.deposit}`:undefined,mark:offer?statusLabels[offer.status]:'Pratinjau'});
   tile.root.dataset.brandStore=store.id;
   tile.trigger.onclick=()=>showContract(store,tile.trigger);
   grid.append(tile.root);
  }
  if(focused)grid.querySelector<HTMLElement>(`[data-store-key="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
  updateDetail?.();
 }
 filter.onchange=()=>{selectLine(filter.value as BrandLine);render(true);};
 render();
 return render;
}
