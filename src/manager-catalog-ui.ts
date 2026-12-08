import {currencyIcon,globalMoney} from './currency-ui';
import {GLOBAL_CURRENCY} from './currency';
import {avatar} from './player-identity-ui';
import {MANAGER_CATALOG,MANAGER_FIELDS,managerEffectLabel,managerTargetPath,type ManagerCandidate,type ManagerRoster} from './manager-catalog';
import './manager-catalog.css';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(cls)element.className=cls;
 return element;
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
 const price=node('span',undefined,'manager-price');
 price.append(currencyIcon(GLOBAL_CURRENCY),node('strong',globalMoney(candidate.costG)));
 profile.append(price);
 const effect=node('p',managerEffectLabel(candidate.effect),'manager-effect');
 const target=node('p',managerTargetPath(candidate.target).join(' › '),'manager-target');
 const details=node('details',undefined,'manager-details');
 const summary=node('summary','Cara kerja');
 const text=node('div');
 if(candidate.effect.kind==='automation')text.append(node('p',candidate.effect.trigger));
 text.append(node('p',candidate.condition));
 details.append(summary,text);
 card.append(profile);
 if(showField)card.append(node('p',MANAGER_FIELDS[candidate.field],'manager-field'));
 card.append(effect,target,details,control);
 return card;
}

type CatalogState={roster?:ManagerRoster;global:number;enabled:boolean;unavailable:string};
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
 title.append(node('h3',market?'Bursa Manajer':'Manajer gedung'),status);
 intro.append(title,node('p',market?'Rekrut kandidat dengan G. Atur penugasan di Kelola → Manajer.':'Tetapkan satu manajer untuk bertugas di gedung ini.'));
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
 const sort=node('select');
 sort.id='managerSort';
 sort.append(new Option('Menurut bidang','field'),new Option('Biaya G terendah','cost'));
 for(const [control,label] of [[search,'Cari kandidat'],[field,'Bidang'],[sort,'Urutkan']] as const){
  const wrapper=node('label');
  wrapper.append(node('span',label),control);
  filters.append(wrapper);
 }
 const count=node('p',undefined,'manager-count');
 count.setAttribute('role','status');
 const results=node('div',undefined,'manager-results');
 const data=MANAGER_CATALOG.map(candidate=>({
  candidate,
  searchable:[candidate.name,candidate.specialty,MANAGER_FIELDS[candidate.field],...managerTargetPath(candidate.target),
   managerEffectLabel(candidate.effect),candidate.condition].join(' ').toLocaleLowerCase('id'),
 }));
 let busy=false;
 let lastSignature='';
 function render(){
  const {roster,global,enabled,unavailable}=options.state();
  const activeManager=MANAGER_CATALOG.find(candidate=>candidate.id===roster?.active);
  status.textContent=market?(enabled?'Saldo '+globalMoney(global):unavailable)
   :activeManager?'Bertugas · '+activeManager.name:'Belum ada manajer bertugas';
  filters.hidden=!market&&!roster?.hired.length;
  const term=search.value.trim().toLocaleLowerCase('id').split(/\s+/).filter(Boolean);
  const candidates=data.filter(({candidate,searchable})=>
   (market||roster?.hired.includes(candidate.id))&&(field.value==='all'||candidate.field===field.value)&&term.every(word=>searchable.includes(word)))
   .map(({candidate})=>candidate);
  count.textContent=`${candidates.length} kandidat`;
  results.replaceChildren();
  if(!candidates.length){
   results.append(node('p',!market&&!roster?.hired.length?'Manajer yang direkrut akan muncul di sini.':'Tidak ada kandidat yang cocok dengan pencarian.','manager-empty'));
   return;
  }
  if(sort.value==='cost'){
   const grid=node('div',undefined,'manager-grid');
   candidates.sort((a,b)=>a.costG-b.costG||a.name.localeCompare(b.name,'id'));
   grid.append(...candidates.map(candidate=>managerCard(candidate,field.value==='all',controlFor(candidate),options.mode)));
   results.append(grid);
   return;
  }
  for(const [id,label] of fields){
   const group=candidates.filter(candidate=>candidate.field===id);
   if(!group.length)continue;
   const section=node('section',undefined,'manager-section');
   const grid=node('div',undefined,'manager-grid');
   grid.append(...group.map(candidate=>managerCard(candidate,false,controlFor(candidate),options.mode)));
   section.append(node('h4',label),grid);
   results.append(section);
  }
  function controlFor(candidate:ManagerCandidate){
   const hired=!!roster?.hired.includes(candidate.id),active=roster?.active===candidate.id;
   const label=market?(hired?'Sudah direkrut':global<candidate.costG&&enabled?'Saldo G kurang':'Rekrut')
    :active?'Akhiri penugasan':'Tugaskan';
   const button=node('button',label,'manager-action');
   button.type='button';
   button.disabled=busy||!enabled||market&&(hired||global<candidate.costG);
   button.onclick=async ()=>{
    if(busy||button.disabled)return;
    const message=market?`Rekrut ${candidate.name} dengan ${globalMoney(candidate.costG)}?`
     :active?`Akhiri penugasan ${candidate.name}?`
     :candidate.effect.kind==='automation'?`Tugaskan ${candidate.name}? Tindakan otomatis bisa memakai saldo Lokal.`:`Tugaskan ${candidate.name}?`;
    if(!confirm(message))return;
    busy=button.disabled=true;
    try{
     await options.submit(market?{action:'hireManager',id:candidate.id,expectedGlobal:candidate.costG}
      :{action:'assignManager',id:active?null:candidate.id});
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
  render();
 }
 search.addEventListener('input',render);
 field.addEventListener('change',render);
 sort.addEventListener('change',render);
 root.append(intro,filters,count,results);
 update();
 return update;
}
