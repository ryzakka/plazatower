import {unitArt} from './unit-art';
import {RESEARCH_ACTIVITY_ICON} from './activity-icons';
import {BUILDING_PERMITS} from './building-permits';
import {gameImage,iconField,iconValue} from './building-ui';
import {RESEARCH_TIERS,type MarketPricing} from './market-pricing';
import {setMoneyText} from './currency-ui';
import {districtCurrency,formatCurrency,GLOBAL_CURRENCY} from './currency';
import {CATALOG,roomType} from './catalog';
import {facilityCatalogPath,facilityCatalogPlacement} from './facility-catalog-category';
import {BLUEPRINT_FIELDS,BLUEPRINT_DAYS,LEGENDARY_BLUEPRINT,LEGENDARY_BLUEPRINT_DAYS,canUseBlueprints,type BlueprintInventory,type BlueprintRecipe} from './blueprints';
import {RESEARCH,isUnitResearch,researchFitsPermit,researchQuote,unitResearchOffer,unlocked,type Member,type District,projectEffects} from './world';
import {unitMilestone,unitMilestoneProgress} from './unit-progression';
import {openStoreDetail,shopButton,shopTile} from './storefront-ui';
import {confirmMoneyAction} from './money-confirm-ui';
import {THEMED_HOMES} from './tower-operations';
import './blueprint-research.css';

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const node=document.createElement(tag);
 if(text!==undefined)setMoneyText(node,text);
 if(cls)node.className=cls;
 return node;
}
function recipeText(recipe:BlueprintRecipe){
 const field=recipe.field?`${recipe.ordinary} Cetak Biru ${BLUEPRINT_FIELDS[recipe.field].label}`:'';
 const legendary=recipe.legendary?`${recipe.legendary} Cetak Biru Legendaris`:'';
 return [field,legendary].filter(Boolean).join(' + ');
}
function blueprintInventory(inventory?:BlueprintInventory){
 const section=el('section',undefined,'blueprint-inventory');
 const grid=el('div',undefined,'blueprint-inventory-grid');
 const entries:{label:string;asset:string;source:string;count:number;progress:number;days:number}[]=Object.entries(BLUEPRINT_FIELDS).map(([key,item])=>{
  const field=key as keyof typeof BLUEPRINT_FIELDS;
  return {...item,count:inventory?.ordinary[field]??0,progress:inventory?.progress[field]??0,days:BLUEPRINT_DAYS};
 });
 entries.push({...LEGENDARY_BLUEPRINT,count:inventory?.legendary??0,progress:inventory?.legendaryProgress??0,days:LEGENDARY_BLUEPRINT_DAYS});
 const help=el('details',undefined,'blueprint-help');
 help.append(el('summary','Cara memperoleh cetak biru'));
 const sources=el('ul');
 for(const item of entries){
  const card=el('div',undefined,'blueprint-balance');
  const balance=el('div');
  const progress=el('small');
  progress.append(iconValue('calendar','Hari virtual menuju cetak biru',`${item.progress}/${item.days}`));
  balance.append(el('strong',item.label),progress);
  const count=el('strong',undefined,'blueprint-count');
  count.append(iconValue('blueprint',`Cetak Biru ${item.label}`,`×${item.count.toLocaleString('id-ID')}`));
  card.append(balance,count);
  grid.append(card);
  const line=el('li');
  line.append(el('strong',item.label+' · '),`${item.source} Dapatkan 1 lembar setiap ${item.days} hari yang memenuhi syarat.`);
  sources.append(line);
 }
 help.append(sources);section.append(grid,help);return section;
}

function researchTools(label:string,content:HTMLElement){
 const panel=el('details',undefined,'research-tools');
 panel.append(el('summary',label),content);
 return panel;
}

type ResearchMember=Pick<Member,'research'|'researchJob'|'economy'|'game'|'district'|'blueprints'|'buildingPermit'|'unitUnlocks'>;
export type ResearchFilters={search:string;group:string;method:string;done:boolean};
export function researchName(id:string){
 return (id.startsWith('room:')?roomType(id.slice(5))?.name:RESEARCH.find(research=>research.id===id)?.name)??id;
}
export function renderResearch(root:HTMLElement,p:ResearchMember,now:number,remote:(op:Record<string,unknown>)=>Promise<boolean>,district?:Pick<District,'projects'>,blueprintsEnabled=true,selection?:ResearchFilters,latestPrices?:()=>MarketPricing|undefined){
 const pricing=latestPrices?.();
 const currency=districtCurrency(p.district);
 const priceText=(offer:{cost:number;global:number;blueprint?:BlueprintRecipe})=>offer.blueprint
  ?recipeText(offer.blueprint)
  :offer.global?formatCurrency(offer.global,GLOBAL_CURRENCY):formatCurrency(offer.cost,currency);
 const canPay=(offer:{cost:number;global:number;blueprint?:BlueprintRecipe})=>offer.blueprint
  ?blueprintsEnabled&&canUseBlueprints(p.blueprints,offer.blueprint)
  :offer.global?p.economy.global>=offer.global:p.game.local>=offer.cost;
 root.classList.add('research-hall');
 if(district&&projectEffects(district).researchFactor<1)
  root.append(el('p','Pustaka distrik aktif mengurangi durasi riset baru 10%.','manage-note'));
 if(!blueprintsEnabled)root.append(el('p','Pembayaran cetak biru menunggu pembaruan server.','manage-note'));
 const job=p.researchJob;
 if(job&&researchFitsPermit(p.buildingPermit,job.id)){
  const seconds=Math.max(0,Math.ceil((job.ends-now)/1000)),cost=Math.max(1,Math.ceil((job.ends-now)/60000)*2);
  const card=el('div',undefined,'research-active');
  const title=el('strong',undefined,'research-active-title');
  title.append(gameImage(RESEARCH_ACTIVITY_ICON,'research-active-icon'),researchName(job.id));
  const finish=el('button',`Selesaikan · ${cost} G`);
  finish.type='button';finish.disabled=p.economy.global<cost;
  finish.onclick=async()=>{if(await confirmMoneyAction('Selesaikan riset',`Biaya ${cost} G`,'Selesaikan'))await remote({action:'researchFinish',expectedGlobal:cost});};
  card.append(title,el('p',`${seconds} detik tersisa saat sinkronisasi terakhir`),finish);
  root.append(card);
 }else if(job)root.append(el('p','Riset dari izin sebelumnya masih berjalan. Tunggu hingga selesai untuk memulai riset baru.','manage-note'));
 const start=async(id:string,control:HTMLButtonElement)=>{
  const quote=researchQuote(p,id,district,pricing);
  if(!quote)return;
  const payment=priceText(quote);
  if(!await confirmMoneyAction('Mulai riset',`Biaya ${payment}`,'Mulai riset'))return;
  control.disabled=true;
  void remote({action:'research',id,expectedCost:quote.cost,expectedGlobal:quote.global,expectedBlueprint:quote.blueprint})
   .finally(()=>{control.disabled=false;});
 };
 const branches=el('div',undefined,'research-branches');
 for(const branch of RESEARCH){
  if(!researchFitsPermit(p.buildingPermit,branch.id))continue;
  const card=el('article',undefined,'research-branch');
  const steps=el('div',undefined,'research-steps');
  for(let i=1;i<=branch.max;i++)steps.append(el('span',String(i),i<=(p.research[branch.id]??0)?'done':''));
  const quote=researchQuote(p,branch.id,district,pricing);
  const control=el('button',quote?`${formatCurrency(quote.cost,currency)} · ${quote.seconds} dtk`:'Level maksimum');
  control.type='button';control.disabled=!quote||!!p.researchJob||p.game.local<quote.cost;
  control.onclick=()=>start(branch.id,control);
  card.append(el('strong',branch.name),el('p',branch.description,'manage-note'),steps,control);
  branches.append(card);
 }
 const upgrades=el('div');
 upgrades.append(el('p','Teknologi mempercepat konstruksi dan Ekonomi mengurangi biaya langsung. Satu riset dapat berjalan dalam satu waktu.','manage-note'),branches);
 root.append(researchTools('Koleksi cetak biru',blueprintInventory(p.blueprints)),researchTools('Peningkatan Gedung',upgrades));

 const available=CATALOG.filter(t=>isUnitResearch(t.id,p.buildingPermit)).map(t=>{
  const path=facilityCatalogPath(facilityCatalogPlacement(t));
  return {t,path,group:path.length>2?path[1]:path[0],offer:unitResearchOffer(t,pricing,p.buildingPermit)};
 });
 root.append(el('h4',p.buildingPermit?`Pasar Riset ${BUILDING_PERMITS[p.buildingPermit]}`:'Riset unit'));
 root.append(el('p',`${available.filter(({t})=>unlocked(p,t.id)).length}/${available.length} unit terbuka`,'research-progress'));
 const filters=el('div',undefined,'blueprint-research-filters');
 const search=el('input');search.type='search';search.placeholder='Cari unit atau bidang…';search.setAttribute('aria-label','Cari penelitian ruangan');
 const group=el('select');group.setAttribute('aria-label','Kelompok penelitian');
 group.add(new Option('Semua kelompok','all'));
 for(const name of [...new Set(available.map(item=>item.group))].sort((a,b)=>a.localeCompare(b,'id')))group.add(new Option(name,name));
 const method=el('select');method.setAttribute('aria-label','Tingkatan penelitian');
 for(const [id,name] of [['all','Semua tingkatan'],...Object.entries(RESEARCH_TIERS)])
  method.add(new Option(name,id));
 const done=el('input');done.type='checkbox';
 if(selection){
  search.value=selection.search;
  group.value=selection.group;
  if(!group.value)group.value='all';
  method.value=selection.method;
  done.checked=selection.done;
 }
 const showDone=el('label');showDone.append(done,' Tampilkan unit yang sudah terbuka');
 filters.append(iconField(search,'search'),iconField(group,'filter'),iconField(method,'filter'),showDone);
 const count=el('p',undefined,'blueprint-result-count');count.setAttribute('role','status');
 const grid=el('div',undefined,'store-grid store-grid-wide');
 root.append(filters,count,grid);

 function render(){
  const terms=search.value.trim().toLocaleLowerCase('id').split(/\s+/).filter(Boolean);
  const items=available.filter(({t,path,group:name,offer})=>{
   if(!done.checked&&unlocked(p,t.id)||group.value!=='all'&&group.value!==name)return false;
   if(method.value!=='all'&&method.value!==offer.tier)return false;
   const text=[t.name,...path,RESEARCH_TIERS[offer.tier],
    offer.blueprint?recipeText(offer.blueprint):offer.global?'Global':'Uang Lokal'].join(' ').toLocaleLowerCase('id');
   return terms.every(term=>text.includes(term));
  });
  count.textContent=`${items.length} hasil`;
  grid.replaceChildren();
  for(const {t,path,offer} of items){
   const {blueprint,requirement:req,tier}=offer;
   const id='room:'+t.id,complete=unlocked(p,t.id),quote=researchQuote(p,id,district,pricing);
   const affordable=!!quote&&canPay(quote);
   const label=complete?'Dibuka':!quote?'Prasyarat belum lengkap':blueprint&&!blueprintsEnabled?'Menunggu server':
    !affordable?(blueprint?'Cetak biru kurang':quote.global?'Saldo Global kurang':'Saldo kurang'):
    p.researchJob?'Riset sedang berjalan':`Mulai · ${quote.seconds} dtk`;
   const tile=shopTile({
    id,name:t.name,art:unitArt(t.asset),wide:true,tone:'research',
    price:complete?undefined:priceText(offer),
    mark:complete?'Dibuka':RESEARCH_TIERS[tier],
   });
   tile.root.dataset.researchRoom=t.id;
   tile.trigger.querySelector('.store-name')?.after(el('small',`${t.width} blok`,'store-price'));
   tile.trigger.onclick=()=>{
    const detail=openStoreDetail(tile.trigger,{name:t.name,art:unitArt(t.asset),wide:true,tone:'research'});
    detail.modal.classList.add('research-unit-detail');
    detail.body.append(el('p',path.join(' › ')));
    const facts=el('dl'),payment=el('dd',priceText(offer)),rank=el('dd',RESEARCH_TIERS[tier]);
    let shownQuote=quote;
    facts.append(el('dt','Ukuran'),el('dd',`${t.width} blok`));
    if(complete)facts.append(el('dt','Status'),el('dd','Sudah dibuka'));
    else{
     facts.append(el('dt','Tingkatan'),rank,el('dt','Biaya riset'),payment,el('dt','Teknologi'),el('dd',String(req.technology)),el('dt','Ekonomi'),el('dd',String(req.economy)));
     if(p.buildingPermit==='housing'&&THEMED_HOMES.some(home=>home===t.id))
      facts.append(el('dt','Hasil'),el('dd','Kelima hunian tema Jepang, Tiongkok, Indonesia, Thailand, dan Arab terbuka bersama.'));
     if(req.room)facts.append(el('dt','Riset sebelumnya'),el('dd',roomType(req.room)?.name??req.room));
     if(quote)facts.append(el('dt','Durasi'),el('dd',`${quote.seconds} dtk`));
     const milestone=unitMilestone(t.id,p.buildingPermit);
     if(milestone){
      const progress=Math.min(milestone.required,unitMilestoneProgress(t.id,p.economy.report));
      facts.append(el('dt','Jalur operasional'),el('dd',`${milestone.label} · ${progress} / ${milestone.required}`));
     }
    }
    detail.body.append(facts);
    const control=shopButton(label,async()=>{
     if(!shownQuote||control.disabled)return;
     control.disabled=true;
     try{
      const ok=await remote({action:'research',id,expectedCost:shownQuote.cost,
       expectedGlobal:shownQuote.global,expectedBlueprint:shownQuote.blueprint});
      if(ok){detail.close();return;}
      const current=latestPrices?.();
      const fresh=researchQuote(p,id,district,current);
      const changed=fresh&&priceText(fresh)!==priceText(shownQuote);
      shownQuote=fresh;
      if(changed){
       setMoneyText(payment,priceText(fresh));
       rank.textContent=RESEARCH_TIERS[unitResearchOffer(t,current,p.buildingPermit).tier];
       detail.status.textContent='Biaya berubah. Tinjau biaya terbaru sebelum memulai riset.';
      }else detail.status.textContent='Riset belum dimulai. Periksa saldo dan prasyarat.';
      control.disabled=!fresh||!canPay(fresh);
     }catch(error){control.disabled=false;throw error;}
    });
    control.disabled=complete||!quote||!affordable||!!p.researchJob;
    detail.actions.append(control);
   };
   grid.append(tile.root);
  }
  if(!items.length)grid.append(el('p','Tidak ada riset yang cocok.'));
 }
 search.oninput=group.onchange=method.onchange=done.onchange=()=>{
  if(selection)Object.assign(selection,{search:search.value,group:group.value,method:method.value,done:done.checked});
  render();
 };
 render();
}
