import {currencyIcon,globalMoney} from './currency-ui';
import {GLOBAL_CURRENCY} from './currency';
import {avatar} from './player-identity-ui';
import {MANAGER_CATALOG,MANAGER_FIELDS,managerEffectLabel,managerTargetPath,type ManagerCandidate} from './manager-catalog';
import './manager-catalog.css';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const element=document.createElement(tag);
 if(text!==undefined)element.textContent=text;
 if(cls)element.className=cls;
 return element;
}

function managerCard(candidate:ManagerCandidate,showField:boolean){
 const card=node('article',undefined,'manager-card');
 card.dataset.manager=candidate.id;
 const profile=node('header',undefined,'manager-person');
 const name=node('div',undefined,'manager-person-name');
 const label=node('strong',candidate.name);
 label.id='manager-name-'+candidate.id;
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
 card.append(effect,target,details);
 return card;
}

export function mountManagerCatalog(root:HTMLElement){
 const fields=Object.entries(MANAGER_FIELDS);
 const intro=node('header',undefined,'manager-intro');
 const title=node('div',undefined,'manager-title');
 title.append(node('h3','Katalog manajer'),node('small','Perekrutan belum dibuka','manager-preview'));
 intro.append(title,node('p','Biaya dalam G dan efek yang ditampilkan adalah rancangan awal.'));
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
 function render(){
  const term=search.value.trim().toLocaleLowerCase('id').split(/\s+/).filter(Boolean);
  const candidates=data.filter(({candidate,searchable})=>
   (field.value==='all'||candidate.field===field.value)&&term.every(word=>searchable.includes(word)))
   .map(({candidate})=>candidate);
  count.textContent=`${candidates.length} kandidat`;
  results.replaceChildren();
  if(!candidates.length){
   results.append(node('p','Tidak ada kandidat yang cocok dengan pencarian.','manager-empty'));
   return;
  }
  if(sort.value==='cost'){
   const grid=node('div',undefined,'manager-grid');
   candidates.sort((a,b)=>a.costG-b.costG||a.name.localeCompare(b.name,'id'));
   grid.append(...candidates.map(candidate=>managerCard(candidate,field.value==='all')));
   results.append(grid);
   return;
  }
  for(const [id,label] of fields){
   const group=candidates.filter(candidate=>candidate.field===id);
   if(!group.length)continue;
   const section=node('section',undefined,'manager-section');
   const grid=node('div',undefined,'manager-grid');
   grid.append(...group.map(candidate=>managerCard(candidate,false)));
   section.append(node('h4',label),grid);
   results.append(section);
  }
 }
 search.addEventListener('input',render);
 field.addEventListener('change',render);
 sort.addEventListener('change',render);
 root.append(intro,filters,count,results);
 render();
}
