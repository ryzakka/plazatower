import type {BuildingPermit} from './building-permits';
import {gameIcon} from './building-ui';
import {localMoney,setMoneyText} from './currency-ui';
import {dailyRecapFindings,type RecapAction} from './daily-recap-findings';
import type {Economy} from './economy';
import type {housingBreakEven} from './recap-finances';
import {towerDaily,type TowerDailyAction} from './tower-daily';
import './tower-daily.css';

const fmt=(value:number)=>value.toLocaleString('id-ID');
const actionLabels={
 housing:'Kelola hunian',rent:'Tinjau tarif sewa',maintenance:'Buka perawatan',market:'Lihat pasar distrik',
 stock:'Cek stok gerai',staff:'Cek pelayanan',campaign:'Lihat promosi mal',buyers:'Lihat akses pengunjung',agency:'Buka aturan agensi',finance:'Lihat laba-rugi',applications:'Buka kontrak masuk',
} satisfies Record<TowerDailyAction,string>;

function text<K extends keyof HTMLElementTagNameMap>(tag:K,value:string,cls=''){
 const node=document.createElement(tag);
 node.textContent=value;
 if(cls)node.className=cls;
 return node;
}

const recapActions={
 visits:{label:'Lihat statistik kunjungan',icon:'overview'},
 stock:{label:'Cek stok',icon:'shelfStock'},
 queue:{label:'Cek pelayanan',icon:'business'},
 residents:{label:'Lihat statistik penghuni',icon:'housing'},
 rent:{label:'Tinjau sewa',icon:'setRent'},
 maintenance:{label:'Perawatan',icon:'repairQueue'},
 arrears:{label:'Aturan tunggakan',icon:'rentArrears'},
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
 const additional=text('details','','recap-additional');
 if(findings.length>1)additional.append(text('summary','Temuan lain'));
 for(const [index,finding] of findings.entries()){
  let target=finding.action;
  if(target.kind==='queue'&&!rooms.has(target.room))target={kind:'visits'};
  if(economy.bankrupt&&(target.kind==='maintenance'||target.kind==='arrears'||target.kind==='rent'))target={kind:'residents'};
  const control=recapActions[target.kind];
  const card=text('article','','recap-finding');
  card.append(text('h4',finding.title));
  for(const detail of finding.details)card.append(text('p',detail));
  const open=text('button',control.label,'secondary');
  open.type='button';
  open.dataset.action=target.kind;
  open.prepend(gameIcon(control.icon));
  open.onclick=()=>openAction(target);
  card.append(open);
  (index?additional:section).append(card);
 }
 if(findings.length>1)section.append(additional);
 return section;
}

export function renderTowerDaily(permit:BuildingPermit,economy:Economy,openAction:(action:TowerDailyAction)=>void,
 context?:{breakEven?:ReturnType<typeof housingBreakEven>;contracts?:number;hideStockAction?:boolean}){
 const {day,current,metrics:data,loss}=towerDaily(permit,economy,!!context?.contracts);
 const card=document.createElement('section');
 card.className='statistics-card tower-daily';
 card.dataset.permit=permit;
 const heading=text('h3','Peluang saat ini','statistics-heading');
 heading.prepend(gameIcon(permit==='housing'?'housing':'business'));
 card.append(heading);
 const breakEven=context?.breakEven;
 if(breakEven){
  const {current:occupants,target,met}=breakEven;
  const title=met?'Hunian sudah impas':target===null?'Belum impas pada kapasitas yang tercatat'
   :`Perkiraan impas · ${fmt(target)} penghuni`;
  const estimate=text('div','','recap-diagnosis');
  const metric=text('strong',title,'panel-icon-text');
  metric.prepend(gameIcon('breakEven'));
  estimate.append(metric,text('small',
   `${fmt(occupants)} penghuni · Tarif dan biaya H${day}`));
  card.append(estimate);
 }
 if(loss?.amount){
  const diagnosis=text('div','','recap-diagnosis');
  const cost=text('strong','');
  setMoneyText(cost,`Biaya terbesar · ${loss.label} ${localMoney(loss.amount)}`);
  cost.classList.add('panel-icon-text');
  cost.prepend(gameIcon('operatingLoss'));
  const detail=text('small','');
  setMoneyText(detail,`H${day} · Pendapatan ${localMoney(economy.report!.income)} dari ${fmt(data?.sales??0)} penjualan.`);
  diagnosis.append(cost,detail);
  card.append(diagnosis);
 }

 const task=text('div','','tower-daily-task');
 task.append(text('strong',current.title),text('p',current.detail,'manage-note'));
 const action=text('button',current.action==='applications'&&context?.contracts?
  `Kontrak masuk · ${fmt(context.contracts)}`:actionLabels[current.action],'secondary');
 action.dataset.action=current.action;
 const icons={housing:'housing',rent:'setRent',maintenance:'repairQueue',market:'market',stock:'shelfStock',staff:'assignStaff',campaign:'items',buyers:'access',agency:'policy',finance:'ledger',applications:'lease'} as const;
 action.classList.add('labelled-action');
 action.prepend(gameIcon(icons[current.action]));
 action.type='button';
 action.onclick=()=>openAction(current.action);
 if(current.action!=='stock'||!context?.hideStockAction)task.append(action);
 card.append(task);

 if(!data)return card;
 const report=text('details','','tower-daily-report');
 report.append(text('summary',`Angka H${day}`));
 const metrics=document.createElement('dl');
 metrics.className='tower-daily-metrics';
 const add=(label:string,value:string)=>{
  const amount=document.createElement('dd');
  setMoneyText(amount,value);
  metrics.append(text('dt',label),amount);
 };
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
 report.append(metrics);
 card.append(report);
 return card;
}
