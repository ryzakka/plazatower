import {type Economy,GROUPS,LABELS} from './economy';
import {reportFinance,type DayLedger,type FinanceBreakdown} from './finance';
import {floorName} from './building';
import {roomType} from './catalog';
import {gameIcon,utilityLabels} from './building-ui';
import {localMoney,moneyIcon} from './currency-ui';
import {UTILITIES} from './management';
import './finance.css';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string,className?:string){
 const element=document.createElement(tag);
 if(label)element.textContent=label;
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
function unitLedger(report:NonNullable<Economy['report']>){
 const details=node('details',undefined,'finance-section finance-units');
 details.append(node('summary','Pendapatan dan biaya langsung per unit'));
 const table=node('table');
 const head=node('thead');
 const labels=node('tr');
 for(const label of ['Unit','Pendapatan','Biaya','Selisih'])labels.append(node('th',label));
 head.append(labels);
 const body=node('tbody');
 const entries=Object.entries(report.rooms).filter(([,r])=>r.revenue||r.expense).sort(([,a],[,b])=>b.revenue+b.expense-a.revenue-a.expense);
 for(const [key,room] of entries){
  const [floor,x,type]=key.split(':');
  const row=node('tr');
  const name=node('th',roomType(type)?.name??type);name.scope='row';name.append(node('small',`${floorName(Number(floor))} · Blok ${Number(x)+1}`));
  row.append(name,node('td',localMoney(room.revenue)),node('td',localMoney(room.expense)),node('td',localMoney(room.revenue-room.expense)));
  body.append(row);
 }
 if(!entries.length){
  details.append(node('p','Belum ada aktivitas keuangan per unit.','finance-note'));
  return details;
 }
 table.append(head,body);
 const scroll=node('div',undefined,'finance-unit-scroll');
 scroll.tabIndex=0;scroll.setAttribute('aria-label','Tabel keuangan per unit');scroll.append(table);details.append(scroll);
 return details;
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
 const date=node('label','Hari virtual','finance-day');
 const select=node('select');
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
  if(current)body.append(unitLedger(current));
 };
 select.value=String(history.some(d=>d.day===selectedDay)?selectedDay:latest.day);
 select.onchange=renderDay;renderDay();
 date.append(select);
 toolbar.append(heading('Laporan laba-rugi',icon('report')),date);
 page.append(toolbar,body,trend(history));
 root.replaceChildren(page);
}
