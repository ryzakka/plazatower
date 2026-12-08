import {BRAND_CONTRACT_DAYS,type BrandLicenseView} from './brand-licenses';
import {BRAND_LINES,LICENSED_STORES,type BrandLine} from './specialty-stores';
import './brand-license-ui.css';

interface LicenseMarketState {
 offers:readonly BrandLicenseView[]|undefined;
 district?:string;
 enabled:boolean;
 built:readonly string[];
}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(cls)element.className=cls;
 return element;
}
const deadline=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'});
const statusLabels={available:'Tersedia',yours:'Kontrak Anda',taken:'Terikat di distrik',lineTaken:'Lini Anda sudah terisi'} as const;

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
 heading.append(node('h3','Lisensi Jenama'),district,node('p',`Kontrak berlaku ${BRAND_CONTRACT_DAYS} hari nyata. Satu pemegang per jenama di tiap distrik dan satu kontrak per lini di tiap gedung. Setelah kontrak berakhir, gerai berhenti beroperasi sampai Anda mengambil kontrak lagi.`));
 const label=node('label','Lini usaha','brand-license-filter');
 const filter=node('select');
 for(const [id,line] of Object.entries(BRAND_LINES))filter.add(new Option(line.name,id));
 filter.value=initialLine;
 label.append(filter);
 const grid=node('div',undefined,'brand-license-grid');
 root.append(heading,label,feedback,grid);
 let pending=false,signature='';
 function render(force=false){
  const latest=state(),next=JSON.stringify(latest);
  if(!force&&signature===next)return;
  signature=next;
  district.textContent=latest.district??'Masuk online untuk mengambil kontrak di distrik Anda.';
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
   if(offer?.endsAt)info.append(node('small','Berakhir '+deadline.format(offer.endsAt)));
   const owns=offer?.status==='yours';
   const action=node('button',owns?(hasOutlet?'Gerai sudah ada atau dibangun':'Pilih untuk dibangun'):'Ambil kontrak');
   action.type='button';action.dataset.license=store.id;
   action.disabled=pending||!latest.enabled||!offer||(owns?hasOutlet:offer.status!=='available');
   action.onclick=async ()=>{
    if(pending||action.disabled)return;
    if(owns){build(store.id);return;}
    if(!confirm(`Ambil kontrak ${store.brand} untuk ${BRAND_CONTRACT_DAYS} hari? Lini ${BRAND_LINES[store.line].name} akan terisi selama kontrak aktif.`))return;
    pending=action.disabled=true;
    try{
     const claimed=await submit({action:'claimBrandLicense',id:store.id});
     feedback.textContent=claimed?`Kontrak ${store.brand} berhasil diambil.`:
      `Kontrak ${store.brand} belum berhasil diambil. Periksa status terbaru.`;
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
