import {BUILDING_PERMITS,type BuildingPermit} from './building-permits';
import {gameIcon} from './building-ui';
import {localMoney,setMoneyText} from './currency-ui';
import {dailyRecapFindings,type RecapAction} from './daily-recap-findings';
import type {Economy} from './economy';
import {towerDaily,type TowerDailyAction} from './tower-daily';
import './tower-daily.css';

const fmt=(value:number)=>value.toLocaleString('id-ID');
const actionLabels={housing:'Kelola penghuni',market:'Lihat persaingan distrik',stock:'Kelola stok'} satisfies Record<TowerDailyAction,string>;
const stateLabels={met:'Tercapai',missed:'Belum tercapai',unavailable:'Belum dapat dinilai'};

function text<K extends keyof HTMLElementTagNameMap>(tag:K,value:string,cls=''){
 const node=document.createElement(tag);
 node.textContent=value;
 if(cls)node.className=cls;
 return node;
}

const recapActions={
 visits:{label:'Lihat statistik kunjungan',icon:'overview'},
 stock:{label:'Cek stok toko',icon:'stock'},
 queue:{label:'Cek pelayanan gerai',icon:'business'},
 residents:{label:'Lihat statistik penghuni',icon:'housing'},
 rent:{label:'Tinjau tarif sewa',icon:'housingRents'},
 maintenance:{label:'Buka perawatan',icon:'technician'},
 arrears:{label:'Cek aturan tunggakan',icon:'ledger'},
} as const;

export function renderDailyRecapFindings(permit:BuildingPermit,economy:Economy,rooms:ReadonlySet<string>,openAction:(action:RecapAction)=>void){
 const findings=dailyRecapFindings(permit,economy);
 if(!findings.length)return;
 const section=text('section','','recap-findings');
 section.setAttribute('aria-labelledby','recapFindingsTitle');
 const heading=text('h3',`Temuan H${economy.report!.day}`,'statistics-heading');
 heading.id='recapFindingsTitle';
 heading.prepend(gameIcon('overview'));
 section.append(heading);
 for(const finding of findings){
  let target=finding.action;
  if(target.kind==='queue'&&!rooms.has(target.room))target={kind:'visits'};
  if(economy.bankrupt&&(target.kind==='maintenance'||target.kind==='arrears'||target.kind==='rent'))target={kind:'residents'};
  const control=recapActions[target.kind];
  const card=text('article','','recap-finding');
  card.append(text('h4',finding.title));
  for(const detail of finding.details)card.append(text('p',detail));
  const open=text('button',control.label,'secondary');
  open.type='button';
  open.prepend(gameIcon(control.icon));
  open.onclick=()=>openAction(target);
  card.append(open);
  section.append(card);
 }
 return section;
}

export function renderTowerDaily(permit:BuildingPermit,economy:Economy,openAction:(action:TowerDailyAction)=>void){
 const {day,current,previous}=towerDaily(permit,economy);
 const card=document.createElement('section');
 card.className='statistics-card tower-daily';
 card.dataset.permit=permit;
 const heading=text('h3',`Harian ${BUILDING_PERMITS[permit]}`,'statistics-heading');
 heading.prepend(gameIcon(permit==='housing'?'housing':'business'));
 card.append(heading);

 const task=document.createElement('div');
 task.className='tower-daily-task';
 task.append(text('small',`Tantangan H${day}`,'statistics-period'),text('strong',current.title),text('p',current.goal),
  text('p',current.tip,'manage-note'));
 const action=text('button',actionLabels[current.action],'secondary');
 action.type='button';
 action.onclick=()=>openAction(current.action);
 task.append(action);
 card.append(task);

 if(!previous){
  card.append(text('p','Hasil dan angka operasional tersedia setelah hari virtual pertama selesai.','manage-note'));
  return card;
 }

 const previousDay=text('div',`Hasil H${previous.day} · ${previous.title}`,'tower-daily-result');
 const state=text('strong',stateLabels[previous.result.state],'tower-daily-state');
 state.dataset.state=previous.result.state;
 previousDay.append(state);
 card.append(previousDay,text('p',previous.result.detail,'manage-note'));
 const metrics=document.createElement('dl');
 metrics.className='tower-daily-metrics';
 const add=(label:string,value:string)=>{
  const amount=document.createElement('dd');
  setMoneyText(amount,value);
  metrics.append(text('dt',label),amount);
 };
 const data=previous.metrics;
 if(permit==='housing'){
  add('Penghuni / kapasitas hunian',`${fmt(data.residents)} / ${fmt(data.housingCapacity)} orang`);
  add('Kepuasan penghuni',data.residents?`${data.satisfaction}%`:'—');
  add('Pendapatan sewa',localMoney(data.rent));
 }else{
  add('Penjualan / kapasitas gerai',`${fmt(data.sales)} / ${fmt(data.salesCapacity)}`);
  if(data.queue)add('Pelanggan terlayani / tiba',`${fmt(data.queue.served)} / ${fmt(data.queue.arrived)}`);
  if(data.stores)add('Gerai kehabisan stok saat tutup',`${fmt(data.stockouts)} / ${fmt(data.stores)}`);
 }
 if(data.districtSpending!==undefined)add('Belanja seluruh distrik',localMoney(data.districtSpending));
 card.append(metrics);
 return card;
}
