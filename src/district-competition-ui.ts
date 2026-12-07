import {districtCurrency,formatCurrency} from './currency';
import type {PublicCompetition} from './competition';
import {competitiveHistoryPanel,districtChartColors,movementLabel} from './competitive-history-ui';
import {districtImage} from './immersion-ui';
import {rankedDistricts} from './rivalry-ui-model';
import {DISTRICTS} from './world';
import './district-competition.css';

const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const e=document.createElement(tag);
 if(text!==undefined)e.textContent=text;
 if(cls)e.className=cls;
 return e;
};
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
let period:'seasonal'|'overall'='seasonal',comparing=false;

export function districtCompetition(comp:PublicCompetition,home:number,now:number,onSelect:(district:number)=>void,onDetails:()=>void){
 const root=make('section',undefined,'district-competition');
 root.setAttribute('aria-label','Persaingan antardistrik');
 const leaderboard=make('section',undefined,'district-leaderboard'),heading=make('h2','Peringkat distrik');
 const top=make('div',undefined,'district-leaderboard-top');
 const jump=make('button','Lihat grafik ↓');
 jump.dataset.globeControl='jump-chart';
 top.append(heading,jump);
 const filters=make('div',undefined,'district-rank-filters'),list=make('ol');
 const position=make('p',undefined,'district-position');
 const controls=make('div',undefined,'district-rank-actions');
 const compare=make('button','Bandingkan dengan distrik saya');
 compare.dataset.globeControl='compare';
 const details=make('button','Statistik distrik terpilih');
 details.dataset.globeControl='details';details.onclick=onDetails;
 const rivals=make('select');rivals.setAttribute('aria-label','Pilih distrik pembanding');rivals.dataset.globeControl='rival';
 for(const [id,d] of DISTRICTS.entries())if(id!==home)rivals.add(new Option(d.name,String(id)));
 rivals.onchange=()=>onSelect(Number(rivals.value));
 controls.append(compare,rivals,details);
 leaderboard.append(top,filters,list,position,controls);
 const history=competitiveHistoryPanel(comp.history??[],comp.season,now,onSelect);
 jump.onclick=()=>{
  history.section.scrollIntoView({block:'start'});
  history.section.querySelector<HTMLElement>('.history-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
 };
 const comparison=make('div',undefined,'district-comparison-table');
 const analytics=make('div',undefined,'district-analytics');
 analytics.append(history.section,comparison);root.append(leaderboard,analytics);
 let selected=home;
 const filterButtons=(['seasonal','overall'] as const).map(key=>{
  const b=make('button',key==='seasonal'?'Musim':'Keseluruhan');
  b.dataset.globeControl='ranking-'+key;
  b.onclick=()=>{period=key;render();};
  filters.append(b);
  return {key,b};
 });
 compare.onclick=()=>{
  comparing=!comparing;
  if(comparing&&selected===home){
   const own=comp.districts.find(r=>r.district===home)?.[period]??0;
   const nearest=rankedDistricts(comp.districts,period).filter(x=>x.row.district!==home)
    .sort((a,b)=>Math.abs(a.row[period]-own)-Math.abs(b.row[period]-own));
   if(nearest.length){onSelect(nearest[0].row.district);return;}
  }
  render();
 };
 function render(){
  for(const {key,b} of filterButtons)b.setAttribute('aria-pressed',String(period===key));
  const activeComparison=comparing&&selected!==home;
  compare.setAttribute('aria-pressed',String(activeComparison));
  rivals.hidden=!activeComparison;
  rivals.value=String(selected);
  const focus=list.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.globeControl:undefined;
  list.replaceChildren();
  const ranking=rankedDistricts(comp.districts,period);
  for(const {rank,row} of ranking){
   const id=row.district,d=DISTRICTS[id];
   const button=make('button');
   button.dataset.globeControl='rank-'+id;
   button.setAttribute('aria-pressed',String(selected===id));
   button.onclick=()=>onSelect(id);
   const name=make('span',d.name,'district-rank-name');
   if(id===home)name.append(make('small','Anda'));
   const score=make('strong',fmt(row[period]),'district-rank-score');
   const records=comp.history??[];
   const move=movementLabel(period==='seasonal'?records.filter(s=>s.season===comp.season):records,id,period);
   button.append(make('span',`#${rank}`,'district-rank-position'),districtImage('icon',id),name,score);
   if(move)button.append(move);
   const item=make('li');item.append(button);list.append(item);
  }
  if(focus)list.querySelector<HTMLElement>(`[data-globe-control="${focus}"]`)?.focus({preventScroll:true});
  const own=ranking.find(x=>x.row.district===home);
  const ahead=own&&ranking.filter(x=>x.rank<own.rank).at(-1);
  position.textContent=ahead&&own?`${DISTRICTS[home].name} berjarak ${fmt(ahead.row[period]-own.row[period])} poin dari ${DISTRICTS[ahead.row.district].name}.`
   :own?.rank===1&&ranking.filter(x=>x.rank===1).length>1?'Distrik Anda berbagi posisi pertama.':'Distrik Anda memimpin.';
  history.select(selected,activeComparison?home:undefined);
  comparison.replaceChildren();
  if(!activeComparison)return;
  const left=comp.districts.find(r=>r.district===home),right=comp.districts.find(r=>r.district===selected);
  if(!left||!right)return;
  const table=make('table');
  const caption=table.createCaption();caption.textContent='Perbandingan distrik';
  const head=table.createTHead().insertRow();
  head.append(make('th','Statistik'));
  for(const id of [home,selected]){
   const th=make('th',DISTRICTS[id].name);th.scope='col';
   th.style.borderBottomColor=districtChartColors[id];head.append(th);
  }
  const getRate=(id:number)=>{const rate=comp.skyline.find(x=>x.district===id)?.rate;return rate?`1 G = ${formatCurrency(rate,districtCurrency(id))}`:'—';};
  const rows=[
   ['Skor musim',fmt(left.seasonal),fmt(right.seasonal)],
   ['Skor keseluruhan',fmt(left.overall),fmt(right.overall)],
   ['Penghuni',fmt(left.values.population),fmt(right.values.population)],
   ['Transaksi harian',fmt(left.values.economy),fmt(right.values.economy)],
   ['Kurs Lokal',getRate(home),getRate(selected)],
  ];
  const body=table.createTBody();
  for(const [name,a,b] of rows){
   const tr=body.insertRow(),th=make('th',name);th.scope='row';tr.append(th);
   tr.insertCell().textContent=a;tr.insertCell().textContent=b;
  }
  comparison.append(table,make('small','Semakin sedikit unit mata uang distrik per G, semakin kuat kursnya.'));
 }
 return {root,select(district:number){selected=district;if(district===home)comparing=false;render();}};
}
