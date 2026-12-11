import {MANAGER_RANKS,type MarketPricing} from './market-pricing';
import {openStoreDetail,shopButton,shopTile} from './storefront-ui';
import {setMoneyText,globalMoney} from './currency-ui';
import {avatar} from './player-identity-ui';
import {MANAGER_CATALOG,MANAGER_FIELDS,managerEffectLabel,managerTargetPath,recruitmentPrice,type ManagerCandidate,type ManagerRoster} from './manager-catalog';
import {iconField} from './building-ui';
import './manager-catalog.css';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(cls)element.className=cls;
 return element;
}

function automationTrigger(effect:Extract<ManagerCandidate['effect'],{kind:'automation'}>){
 return effect.action==='restock'?'Bawaannya memesan saat barang yang cocok di gudang aktif habis. Di Menara Mall, atur ambang dan anggaran di Kelola → Kebijakan → Stok & pasokan.':effect.trigger;
}

function managerCard(candidate:ManagerCandidate,showField:boolean,control:HTMLButtonElement,scope:'manage'|'market'){
 const card=node('article',undefined,'manager-card');
 card.dataset.manager=candidate.id;
 const profile=node('header',undefined,'manager-person');
 const name=node('div',undefined,'manager-person-name');
 const label=node('strong',candidate.name);
 label.id=scope+'-manager-name-'+candidate.id;
 card.setAttribute('aria-labelledby',label.id);
 name.append(label,node('p',candidate.specialty));
 profile.append(avatar(candidate.portrait,'large'),name);
 profile.append(node('small',MANAGER_RANKS[candidate.rank],'manager-price'));
 const effect=node('p',managerEffectLabel(candidate.effect),'manager-effect');
 const target=node('p',managerTargetPath(candidate.target).join(' › '),'manager-target');
 const details=node('details',undefined,'manager-details');
 const summary=node('summary','Cara kerja');
 const text=node('div');
 if(candidate.effect.kind==='automation')text.append(node('p',automationTrigger(candidate.effect)));
 text.append(node('p',candidate.condition));
 details.append(summary,text);
 card.append(profile);
 if(showField)card.append(node('p',MANAGER_FIELDS[candidate.field],'manager-field'));
 card.append(effect,target,details,control);
 return card;
}

type CatalogState={prices?:MarketPricing['managers'];roster?:ManagerRoster;global:number;enabled:boolean;unavailable:string};
type CatalogOptions={
 mode:'market'|'manage';
 state:()=>CatalogState;
 openMarket?:()=>void;
 submit:(op:Record<string,unknown>)=>Promise<boolean>;
};

export function mountManagerCatalog(root:HTMLElement,options:CatalogOptions){
 const fields=Object.entries(MANAGER_FIELDS);
 const intro=node('header',undefined,'manager-intro');
 const title=node('div',undefined,'manager-title');
 const market=options.mode==='market';
 const status=node('small',undefined,'manager-preview');
 title.append(status);
 intro.append(title);
 if(!market)intro.append(node('p','Tetapkan satu manajer untuk bertugas di gedung ini.'));
 if(options.openMarket){
  const marketLink=node('button','Buka Bursa Manajer');
  marketLink.type='button';marketLink.onclick=options.openMarket;
  intro.append(marketLink);
 }
 const filters=node('div',undefined,'manager-filters');
 const search=node('input');
 search.type='search';
 search.id='managerSearch';
 search.placeholder='Nama atau keahlian';
 search.autocomplete='off';
 const field=node('select');
 field.id='managerField';
 field.append(new Option('Semua bidang','all'),...fields.map(([id,label])=>new Option(label,id)));
 const rank=node('select');
 rank.append(new Option('Semua tingkat','all'),...Object.entries(MANAGER_RANKS).map(([id,label])=>new Option(label,id)));
 const sort=node('select');
 sort.id='managerSort';
 sort.append(new Option(market?'Menurut tingkat':'Menurut bidang','group'));
 if(market)sort.add(new Option('Biaya G terendah','cost'));
 for(const [control,label] of [[search,'Cari kandidat'],[field,'Bidang'],[rank,'Tingkat'],[sort,'Urutkan']] as const){
  const wrapper=node('label');
  control.setAttribute('aria-label',label);
  wrapper.append(node('span',label),iconField(control,control===search?'search':'filter'));
  filters.append(wrapper);
 }
 const count=node('p',undefined,'manager-count');
 count.setAttribute('role','status');
 const results=node('div',undefined,'manager-results');
 const data=MANAGER_CATALOG.map(candidate=>({
  candidate,
  searchable:[candidate.name,candidate.specialty,MANAGER_FIELDS[candidate.field],MANAGER_RANKS[candidate.rank],...managerTargetPath(candidate.target),
   managerEffectLabel(candidate.effect),candidate.condition].join(' ').toLocaleLowerCase('id'),
 }));
 let busy=false,updateDetail:(()=>void)|undefined;
 let lastSignature='';
 function marketCard(candidate:ManagerCandidate){
  const artwork=()=>avatar(candidate.portrait,'large');
  const current=options.state();
  const hired=current.roster?.hired.includes(candidate.id);
  const tile=shopTile({id:'manager-'+candidate.id,name:candidate.name,art:artwork,price:globalMoney(recruitmentPrice(candidate,current.prices)),
   mark:hired?'Direkrut':MANAGER_RANKS[candidate.rank],tone:'manager'});
  tile.root.dataset.manager=candidate.id;
  tile.trigger.onclick=()=>{
   const detail=openStoreDetail(tile.trigger,{name:candidate.name,art:artwork,tone:'manager'});
   detail.body.append(node('strong',candidate.specialty),node('p',MANAGER_RANKS[candidate.rank]),node('p',managerEffectLabel(candidate.effect)),
    node('p',managerTargetPath(candidate.target).join(' › ')));
   if(candidate.effect.kind==='automation')detail.body.append(node('p',automationTrigger(candidate.effect)));
   detail.body.append(node('p',candidate.condition));
   let failure='';
   let shownPrice=recruitmentPrice(candidate,current.prices);
   const recruit=shopButton('',()=>void hire(),'manager-action');
   detail.actions.append(recruit);
   async function hire(){
    if(busy||recruit.disabled)return;
    const expectedGlobal=shownPrice;
    busy=true;failure='';update();
    try{
     if(!await options.submit({action:'hireManager',id:candidate.id,expectedGlobal}))
      failure='Rekrutmen belum selesai. Periksa saldo dan coba kembali.';
    }finally{busy=false;refresh();update(true);}
   }
   function refresh(){
    const {roster,global,enabled,unavailable,prices}=options.state();
    const already=roster?.hired.includes(candidate.id)??false;
    shownPrice=recruitmentPrice(candidate,prices);
    recruit.disabled=busy||!enabled||already||global<shownPrice;
    setMoneyText(recruit,already?'Sudah direkrut':`Rekrut · ${globalMoney(shownPrice)}`);
    detail.status.textContent=failure||(already?'Atur penugasan di Kelola → Manajer.'
     :!enabled?unavailable:global<shownPrice?'Saldo G kurang.':'');
   }
   updateDetail=refresh;
   detail.modal.addEventListener('close',()=>{if(updateDetail===refresh)updateDetail=undefined;},{once:true});
   refresh();
  };
  return tile.root;
 }
 function setCards(grid:HTMLElement,candidates:ManagerCandidate[],showField:boolean,controlFor:(c:ManagerCandidate)=>HTMLButtonElement){
  if(market){
   grid.className='store-grid';
   grid.append(...candidates.map(marketCard));
  }else grid.append(...candidates.map(candidate=>managerCard(candidate,showField,controlFor(candidate),options.mode)));
 }
 function render(){
  const {roster,global,enabled,unavailable,prices}=options.state();
  const activeManager=MANAGER_CATALOG.find(candidate=>candidate.id===roster?.active);
  setMoneyText(status,market?(enabled?'Saldo '+globalMoney(global):unavailable)
   :activeManager?'Bertugas · '+activeManager.name:'Belum ada manajer bertugas');
  filters.hidden=!market&&!roster?.hired.length;
  const term=search.value.trim().toLocaleLowerCase('id').split(/\s+/).filter(Boolean);
  const candidates=data.filter(({candidate,searchable})=>
   (market||roster?.hired.includes(candidate.id))&&(field.value==='all'||candidate.field===field.value)
   &&(rank.value==='all'||candidate.rank===rank.value)&&term.every(word=>searchable.includes(word)))
   .map(({candidate})=>candidate);
  count.textContent=`${candidates.length} kandidat`;
  const focus=results.querySelector<HTMLElement>(':focus')?.dataset.storeKey;
  results.replaceChildren();
  if(focus)queueMicrotask(()=>results.querySelector<HTMLElement>(`[data-store-key="${CSS.escape(focus)}"]`)?.focus({preventScroll:true}));
  if(!candidates.length){
   results.append(node('p',!market&&!roster?.hired.length?'Manajer yang direkrut akan muncul di sini.':'Tidak ada kandidat yang cocok dengan pencarian.','manager-empty'));
   return;
  }
  if(sort.value==='cost'){
   const grid=node('div',undefined,'manager-grid');
   candidates.sort((a,b)=>recruitmentPrice(a,prices)-recruitmentPrice(b,prices)||a.name.localeCompare(b.name,'id'));
   setCards(grid,candidates,field.value==='all',controlFor);
   results.append(grid);
   return;
  }
  const groups=market?Object.entries(MANAGER_RANKS):fields;
  for(const [id,label] of groups){
   const group=candidates.filter(candidate=>(market?candidate.rank:candidate.field)===id);
   if(!group.length)continue;
   const section=node('section',undefined,'manager-section');
   const grid=node('div',undefined,'manager-grid');
   setCards(grid,group,false,controlFor);
   section.append(node('h4',label),grid);
   results.append(section);
  }
  function controlFor(candidate:ManagerCandidate){
   const active=roster?.active===candidate.id;
   const label=active?'Akhiri penugasan':'Tugaskan';
   const button=node('button',label,'manager-action');
   button.type='button';
   button.disabled=busy||!enabled;
   button.onclick=async ()=>{
    if(busy||button.disabled)return;
    const message=active?`Akhiri penugasan ${candidate.name}?`
     :candidate.effect.kind==='automation'?`Tugaskan ${candidate.name}? Tindakan otomatis bisa memakai saldo Lokal.`:`Tugaskan ${candidate.name}?`;
    if(!confirm(message))return;
    busy=button.disabled=true;
    try{
     await options.submit({action:'assignManager',id:active?null:candidate.id});
    }finally{
     busy=false;
     update(true);
     results.querySelector<HTMLElement>(`[data-manager="${candidate.id}"] .manager-action:not([disabled])`)?.focus({preventScroll:true});
    }
   };
   return button;
  }
 }
 function update(force=false){
  const current=JSON.stringify(options.state());
  if(!force&&current===lastSignature)return;
  lastSignature=current;
  render();updateDetail?.();
 }
 search.addEventListener('input',render);
 field.addEventListener('change',render);
 rank.addEventListener('change',render);
 sort.addEventListener('change',render);
 root.append(intro,filters,count,results);
 update();
 return update;
}
