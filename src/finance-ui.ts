import {type Economy,GROUPS,LABELS} from './economy';
import {reportFinance,reportUnits,UNIT_HISTORY_DAYS,type DayLedger,type FinanceBreakdown,type UnitLedger} from './finance';
import {floorName} from './building';
import {roomType} from './catalog';
import {gameIcon,utilityLabels} from './building-ui';
import {localMoney,moneyIcon,setMoneyText} from './currency-ui';
import {UTILITIES} from './management';
import './finance.css';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string,className?:string){
 const element=document.createElement(tag);
 if(label)setMoneyText(element,label);
 if(className)element.className=className;
 return element;
}
function icon(name:string){return moneyIcon('currency/finance/'+name+'.png');}
function ledgerRow(label:string,amount:number,art?:HTMLElement){
 const row=node('div',undefined,'finance-row');
 const caption=node('dt',label);
 if(art)caption.prepend(art);
 row.append(caption,node('dd',localMoney(amount)));
 return row;
}
function heading(label:string,art:HTMLElement){
 const title=node('h3',undefined,'currency-exchange-heading');title.append(art,label);return title;
}
function card(label:string,value:number,kind:string,art:HTMLElement){
 const section=node('section',undefined,`finance-card finance-${kind}`);
 const title=node('small');title.append(art,label);
 section.append(title,node('strong',localMoney(value)));
 return section;
}
function trend(history:DayLedger[]){
 const details=node('details',undefined,'finance-trend');
 const summary=node('summary');summary.append(icon('ledger'),'Laba-rugi 7 hari terakhir');
 const data=history.slice(-7).reverse();
 const maximum=Math.max(1,...data.map(d=>Math.abs(d.net)));
 for(const day of data){
  const row=node('div',undefined,'finance-chart-row');
  const graph=node('span',undefined,'finance-chart-track');
  graph.setAttribute('aria-hidden','true');
  const bar=node('span',undefined,day.net<0?'negative':'positive');
  bar.style.width=`${Math.abs(day.net)*100/maximum}%`;
  graph.append(bar);
  row.append(node('span',`H${day.day}`),graph,node('strong',localMoney(day.net)));
  details.append(row);
 }
 details.prepend(summary);
 return details;
}
function incomeLedger(amounts:FinanceBreakdown){
 const list=node('dl',undefined,'finance-ledger');
 for(const [key,label] of [['rent','Sewa hunian'],['office','Pendapatan kantor'],...GROUPS.map(key=>[key,LABELS[key]] as const),['other','Pendapatan lain']] as const){
  const amount=amounts.revenue[key];
  if(amount)list.append(ledgerRow(label,amount,key==='rent'?gameIcon('housing'):gameIcon('business')));
 }
 if(!list.childElementCount)list.append(ledgerRow('Pendapatan tercatat',0));
 const section=node('section',undefined,'finance-section');
 section.append(heading('Sumber pendapatan',icon('income')),list);
 if(amounts.external)section.append(node('p',`Termasuk penjualan ke pengunjung luar sebesar ${localMoney(amounts.external)}.`,'finance-note'));
 return section;
}
function expenseLedger(amounts:FinanceBreakdown,tax:number){
 const list=node('dl',undefined,'finance-ledger');
 for(const [label,amount,art] of [
  ['Biaya tetap usaha',amounts.fixed,icon('operating')],
  ['Biaya variabel penjualan',amounts.variable,icon('invoice')],
  ['Operasional hunian',amounts.housing,icon('maintenance')],
  ['Fasilitas pendukung',amounts.support,gameIcon('settings')],
  ['Angkut sampah otomatis',amounts.haulExpense,gameIcon('waste')],
  ['Biaya langsung lainnya',amounts.directOther,icon('expense')],
  ['Relaksasi',amounts.relaxation,gameIcon('relax')],
 ] as const)if(amount)list.append(ledgerRow(label,amount,art));
 if(amounts.utilityCosts){
  for(const kind of UTILITIES)if(amounts.utilityCosts[kind])list.append(ledgerRow(utilityLabels[kind],amounts.utilityCosts[kind],gameIcon(kind)));
 }else list.append(ledgerRow('Utilitas',amounts.utilities,gameIcon('power')));
 list.append(ledgerRow('Pajak',tax,gameIcon('tax')));
 const section=node('section',undefined,'finance-section');section.append(heading('Rincian pengeluaran',icon('expense')),list);
 return section;
}
function unitLedger(units:UnitLedger|undefined,totals:FinanceBreakdown,tax:number){
 const section=node('section',undefined,'finance-section finance-units');
 section.append(heading('Rincian per unit',icon('ledger')));
 if(!units){
  section.append(node('p',`Rincian unit tersimpan untuk ${UNIT_HISTORY_DAYS} hari virtual terakhir sejak pembaruan ini.`,'finance-note'));
  return section;
 }
 const entries=Object.entries(units).map(([key,[income,direct,utility,fixed]])=>{
  const [floor,block,...type]=key.split(':');
  const id=type.join(':');
  const label=roomType(id)?.name??id;
  return {label,income,direct,utility,fixed,cost:direct+(utility??0),floor:Number(floor),block:Number(block)};
 });
 const unitUtilities=entries.reduce((sum,entry)=>sum+(entry.utility??0),0);
 const shared=node('div',undefined,'finance-shared');
 const common=node('dl',undefined,'finance-ledger');
 const unallocated=totals.utilities-unitUtilities;
 if(unallocated)common.append(ledgerRow('Utilitas tanpa rincian per unit',unallocated,gameIcon('power')));
 if(totals.relaxation)common.append(ledgerRow('Relaksasi bersama',totals.relaxation,gameIcon('relax')));
 if(totals.haulExpense)common.append(ledgerRow('Angkut sampah otomatis',totals.haulExpense,gameIcon('waste')));
 common.append(ledgerRow('Pajak gedung',tax,gameIcon('tax')));
 shared.append(heading('Biaya bersama',icon('invoice')),common);
 const list=node('div',undefined,'finance-unit-list');
 const search=node('input');search.type='search';search.placeholder='Cari toko, hunian, atau lantai';
 search.setAttribute('aria-label','Cari unit');
 const sort=node('select');sort.setAttribute('aria-label','Urutkan laporan unit');
 for(const [value,label] of [['cost','Pengeluaran tertinggi'],['income','Pendapatan tertinggi'],['floor','Urut lantai']]){
  const option=node('option',label);option.value=value;sort.append(option);
 }
 const controls=node('div',undefined,'finance-unit-controls');
 controls.append(search,sort);
 const count=node('p',undefined,'finance-note');count.setAttribute('role','status');
 const unitCard=(entry:typeof entries[number])=>{
  const details=node('details',undefined,'finance-unit');
  const summary=node('summary');
  const name=node('span',undefined,'finance-unit-name');
  const location=`${floorName(entry.floor)} · Blok ${entry.block+1}`;
  name.append(node('strong',entry.label),node('small',location));
  const figures=node('span',undefined,'finance-unit-figures');
  const income=node('span',undefined,'finance-unit-in');
  income.append(node('small','Masuk'),node('strong',localMoney(entry.income)));
  const expense=node('span',undefined,'finance-unit-out');
  expense.append(node('small','Keluar'),node('strong',localMoney(entry.cost)));
  figures.append(income,expense);
  summary.append(name,figures);
  const amounts=node('dl',undefined,'finance-ledger');
  if(typeof entry.fixed==='number'){
   amounts.append(ledgerRow('Biaya tetap usaha',entry.fixed),ledgerRow('Biaya variabel',entry.direct-entry.fixed));
  }else amounts.append(ledgerRow('Biaya langsung',entry.direct));
  if(typeof entry.utility==='number')amounts.append(ledgerRow('Beban utilitas unit',entry.utility));
  amounts.append(ledgerRow('Hasil unit sebelum biaya bersama',entry.income-entry.cost));
  details.append(summary,amounts);
  return details;
 };
 const render=()=>{
  const query=search.value.trim().toLocaleLowerCase('id-ID');
  const visible=entries.filter(e=>`${e.label} ${floorName(e.floor)} blok ${e.block+1}`.toLocaleLowerCase('id-ID').includes(query));
  visible.sort((a,b)=>sort.value==='cost'?b.cost-a.cost:sort.value==='income'?b.income-a.income:b.floor-a.floor||a.block-b.block);
  list.replaceChildren(...visible.map(unitCard));
  count.textContent=visible.length?`${visible.length} unit`:query?'Unit tidak ditemukan.':'Belum ada transaksi atau biaya per unit.';
 };
 search.oninput=sort.onchange=render;
 render();
 section.append(controls,count,list,shared);
 return section;
}
export function renderFinance(root:HTMLElement,economy:Economy){
 const report=economy.report;
 const selectedDay=Number(root.querySelector<HTMLSelectElement>('.finance-day select')?.value);
 if(!report&&!economy.history.length){
  root.replaceChildren(node('p','Laporan laba-rugi tersedia setelah penutupan hari virtual pertama.','statistics-card'));
  return;
 }
 const page=node('section',undefined,'finance-page');
 const history=[...economy.history];
 if(report&&!history.some(day=>day.day===report.day))history.push({day:report.day,net:report.net,tax:report.tax,balance:0});
 const latest=history.at(-1)!;
 const toolbar=node('header',undefined,'finance-toolbar');
 const date=node('label',undefined,'finance-day');
 date.title='Hari virtual';
 const select=node('select');
 select.setAttribute('aria-label','Hari virtual');
 for(const day of [...history].reverse()){
  const option=node('option',`H${day.day}${day===latest?' · Terakhir':''}`);
  option.value=String(day.day);select.append(option);
 }
 const body=node('div',undefined,'finance-day-body');
 const renderDay=()=>{
  const day=history.find(d=>d.day===Number(select.value))??latest;
  const current=day.day===report?.day?report:undefined;
  const amounts=day.finance??(current?reportFinance(current):undefined);
  const cards=node('div',undefined,'finance-cards');
  const netIcon=moneyIcon(`currency/exchange/${day.net>=0?'surplus':'defisit'}.png`);
  if(amounts)cards.append(card('Pendapatan kotor',amounts.income,'income',icon('income')),card('Pengeluaran + pajak',amounts.expenses+day.tax,'expense',icon('expense')));
  cards.append(card(day.net<0?'Rugi bersih':'Laba bersih',day.net,'net',netIcon));
  body.replaceChildren(cards);
  if(!amounts){
   const legacy=node('dl',undefined,'finance-ledger');
   legacy.append(ledgerRow('Pajak',day.tax,gameIcon('tax')),ledgerRow('Saldo penutupan',day.balance,gameIcon('money')));
   body.append(legacy,node('p','Hari ini tersimpan sebagai ringkasan. Rincian kategori dicatat mulai pembaruan ini.','finance-note'));
   return;
  }
  const grids=node('div',undefined,'finance-ledgers');
  grids.append(incomeLedger(amounts),expenseLedger(amounts,day.tax));
  body.append(grids,node('p','Laporan menghitung hasil operasional. Proyek, pembelian stok gudang, transfer, dan konversi dicatat di luar laba-rugi ini.','finance-note'));
  if(economy.history.includes(day)){
   const closing=node('dl',undefined,'finance-ledger');
   closing.append(ledgerRow('Saldo setelah penutupan',day.balance,gameIcon('money')));
   body.append(closing);
  }
  body.append(unitLedger(day.units??(current?reportUnits(current):undefined),amounts,day.tax));
 };
 select.value=String(history.some(d=>d.day===selectedDay)?selectedDay:latest.day);
 select.onchange=renderDay;renderDay();
 date.append(gameIcon('calendar'),select);
 toolbar.append(heading('Laporan laba-rugi',icon('report')),date);
 page.append(toolbar,body,trend(history));
 root.replaceChildren(page);
}
