import {buildingFinanceDays,buildingResidents,buildingTransactions,buildingWorkforce,financeSources,residentWorkDestinations,unitFinanceGroups} from './building-statistics-data';
import {floorName,type Building} from './building';
import {gameIcon,utilityLabels,type GameIcon} from './building-ui';
import {roomType} from './catalog';
import {localMoney} from './currency-ui';
import {dayLength} from './day-clock';
import type {Economy} from './economy';
import {transitWingRoom} from './facilities';
import {UTILITIES,type simulate} from './management';
import type {PeopleView} from './people';
import {mallStockReview,type TowerDailyAction} from './tower-daily';
import type {Projection} from './world';
import './building-statistics-charts.css';

type ChartData={
 viewer:string;building:Building;economy:Economy;snapshot:ReturnType<typeof simulate>;
 people?:PeopleView;online:Projection|null;openPeople:(page:'shops'|'residents')=>void;
 openAction:(action:TowerDailyAction)=>void;openUnit:(key:string)=>(()=>void)|undefined;openVisits:()=>void;
};
type Series={label:string;count:number;note?:string};
type BuildingStatisticsSection='overview'|'finance'|'visits'|'workers'|'residents';
export type {BuildingStatisticsSection};
const palette=['#3e725e','#9b4e61','#8a632e','#6e5a97','#396380','#8a614b'];
const integer=new Intl.NumberFormat('id-ID');
const percent=new Intl.NumberFormat('id-ID',{style:'percent',maximumFractionDigits:1});
const dateTime=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'});
const time=new Intl.DateTimeFormat('id-ID',{hour:'2-digit',minute:'2-digit'});
const fmt=(n:number)=>integer.format(n);
const element=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,className?:string)=>{
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(className)node.className=className;
 return node;
};
function card(title:string,subtitle:string,icon:GameIcon){
 const section=element('section',undefined,'statistics-card statistics-chart-card');
 const heading=element('h2',undefined,'statistics-heading');
 heading.append(gameIcon(icon),element('span',title));
 section.append(heading,element('small',subtitle,'statistics-period'));
 return section;
}
function button(label:string,click:()=>void,icon?:GameIcon){
 const node=element('button',label,'secondary');
 if(icon){node.classList.add('labelled-action');node.prepend(gameIcon(icon));}
 node.type='button';
 node.onclick=click;
 return node;
}
function empty(section:HTMLElement,message:string){
 section.append(element('p',message,'statistics-chart-empty'));
}
function distribution(series:Series[],unit:string,onChoose?:(index:number|null)=>void,initial:number|null=null){
 const total=series.reduce((sum,item)=>sum+item.count,0);
 const layout=element('div',undefined,'statistics-distribution');
 layout.setAttribute('role','group');
 layout.setAttribute('aria-label',`${fmt(total)} ${unit}`);
 const diagram=element('div',undefined,'statistics-donut');
 diagram.setAttribute('aria-hidden','true');
 const center=element('span',undefined,'statistics-donut-center');
 center.append(element('strong',fmt(total)),element('small',unit));
 diagram.append(center);
 let offset=0;
 const slices=series.map((item,index)=>{
  const start=offset;
  offset+=total?100*item.count/total:0;
  return {start,end:offset,color:palette[index%palette.length]};
 });
 if(total)diagram.style.background=`conic-gradient(${slices.filter(slice=>slice.end>slice.start).map(slice=>`${slice.color} ${slice.start}% ${slice.end}%`).join(',')})`;
 const legend=element('ul',undefined,'statistics-legend');
 const controls:HTMLButtonElement[]=[];
 let selected=initial!==null&&series[initial]?.count?initial:null;
 function select(index:number){
  if(!onChoose||!series[index].count)return;
  selected=selected===index?null:index;
  controls.forEach((control,i)=>control.setAttribute('aria-pressed',String(i===selected)));
  onChoose(selected);
 }
 for(const [i,item] of series.entries()){
  const line=element('li');
  const row=onChoose?button('',()=>select(i)):element('div');
  row.classList.add('statistics-legend-row');
  const marker=element('span',undefined,'statistics-swatch');
  marker.style.background=slices[i].color;
  marker.setAttribute('aria-hidden','true');
  const label=element('span',undefined,'statistics-legend-label');
  label.append(element('strong',item.label));
  if(item.note)label.append(element('small',item.note));
  row.append(marker,label,element('strong',`${fmt(item.count)} · ${percent.format(total?item.count/total:0)}`,'statistics-chart-count'));
  if(row instanceof HTMLButtonElement){
   row.disabled=!item.count;
   row.dataset.statOrigin=String(i);
   row.setAttribute('aria-pressed',String(i===selected));
   controls.push(row);
  }
  line.append(row);
  legend.append(line);
 }
 if(onChoose&&total){
  diagram.classList.add('statistics-donut-interactive');
  diagram.onclick=event=>{
   const box=diagram.getBoundingClientRect();
   const x=(event.clientX-box.left)/box.width-.5;
   const y=(event.clientY-box.top)/box.height-.5;
   const distance=Math.hypot(x,y);
   if(distance<.29||distance>.5)return;
   const position=(Math.atan2(x,-y)/(2*Math.PI)+1)%1*100;
   const index=slices.findIndex(slice=>position>=slice.start&&position<slice.end);
   if(index>=0)select(index);
  };
 }
 onChoose?.(selected);
 layout.append(diagram,legend);
 return layout;
}
function bars(rows:Series[],unit:string){
 const list=element('ul',undefined,'statistics-bars');
 const maximum=Math.max(1,...rows.map(row=>row.count));
 for(const row of rows)list.append(barRow(row.label,row.count,maximum,`${fmt(row.count)} ${unit}`,row.note));
 return list;
}
function barRow(label:string,value:number,max:number,caption:string,note?:string,remaining?:string){
 const item=element('li',undefined,'statistics-bar-row');
 const head=element('div',undefined,'statistics-bar-head');
 head.append(element('strong',label),element('span',caption,'statistics-chart-count'));
 const track=element('div',undefined,'statistics-bar-track');
 const fill=element('span');
 fill.style.width=`${max?100*Math.min(max,value)/max:0}%`;
 track.setAttribute('aria-hidden','true');
 track.append(fill);
 item.append(head,track);
 if(note||remaining)item.append(element('small',[note,remaining].filter(Boolean).join(' · '),'statistics-period'));
 return item;
}
function columns(rows:Series[]){
 const plot=element('ol',undefined,'statistics-columns-plot');
 const max=Math.max(1,...rows.map(row=>row.count));
 for(const row of rows){
  const item=element('li');
  const column=element('span',undefined,'statistics-trend-column');
  const fill=element('span');
  fill.style.height=`${100*row.count/max}%`;
  column.append(fill);
  column.setAttribute('aria-hidden','true');
  const label=element('span',row.label,'statistics-column-label');
  if(row.note)label.title=row.note;
  item.append(element('strong',fmt(row.count)),column,label);
  plot.append(item);
 }
 return plot;
}

function metrics(items:{label:string;value:string}[]){
 const grid=element('dl',undefined,'statistics-activity-metrics');
 for(const item of items){
  const cell=element('div');
  cell.append(element('dt',item.label),element('dd',item.value));
  grid.append(cell);
 }
 return grid;
}

function activityTable(firstColumn:string,labels:string[],rows:{label:string;counts:number[]}[]){
 const table=element('table',undefined,'statistics-activity-table');
 const headings=table.createTHead().insertRow();
 for(const label of [firstColumn,...labels]){
  const header=element('th',label);
  header.scope='col';
  headings.append(header);
 }
 const body=table.createTBody();
 const max=Math.max(1,...rows.flatMap(row=>row.counts));
 for(const row of rows){
  const line=body.insertRow();
  const label=element('th',row.label);
  label.scope='row';
  line.append(label);
  for(const [i,count] of row.counts.entries()){
   const cell=line.insertCell();
   const track=element('span',undefined,'statistics-bar-track');
   track.setAttribute('aria-hidden','true');
   const fill=element('span');
   fill.style.width=`${100*count/max}%`;
   fill.style.background=palette[i];
   track.append(fill);
   cell.append(element('strong',fmt(count)),track);
  }
 }
 return table;
}

const total=(values:number[])=>values.reduce((n,value)=>n+value,0);
function attendanceCharts(c:ChartData){
 const result=document.createDocumentFragment();
 const recorded=c.economy.history.flatMap(day=>day.mallAttendance?[{day:day.day,stats:day.mallAttendance}]:[]).slice(-7);
 const live=c.economy.liveDay?.report.mallAttendance;
 const latest=recorded.at(-1);
 const stats=live??latest?.stats;
 const headline=card('Kunjungan masuk & pembelian',live?`Hari berjalan · H${c.economy.day+1}`
  :latest?`Hari tercatat terakhir · H${latest.day}`:'Menunggu pencatatan kunjungan','access');
 headline.classList.add('statistics-chart-wide');
 result.append(headline);
 if(!stats){
  empty(headline,'Data masuk tersedia saat simulasi kunjungan mall berjalan pada hari virtual baru.');
  return result;
 }
 const entries=total(stats.entries),buyers=total(stats.buyers);
 headline.append(metrics([
  {label:'Kunjungan masuk',value:fmt(entries)},
  {label:'Kunjungan dengan pembelian',value:fmt(buyers)},
  {label:'Konversi kunjungan',value:entries?percent.format(buyers/entries):'—'},
 ]),element('p','Satu perjalanan dihitung sekali. Pembelian dikelompokkan menurut jam kunjungan masuk.','statistics-period'));
 const hours=card('Kunjungan per jam','Interval 3 jam virtual','clock');
 hours.append(activityTable('Jam',['Masuk','Membeli'],Array.from({length:8},(_,i)=>{
  const start=i*3;
  return {label:`${String(start).padStart(2,'0')}–${String(start+3).padStart(2,'0')}`,
   counts:[total(stats.entries.slice(start,start+3)),total(stats.buyers.slice(start,start+3))]};
 })));
 result.append(hours);
 if(recorded.length){
  const history=card('Tren kunjungan & pembelian','Hingga 7 hari virtual yang sudah ditutup','overview');
  history.append(activityTable('Hari',['Masuk','Membeli'],recorded.map(({day,stats})=>
   ({label:`H${day}`,counts:[total(stats.entries),total(stats.buyers)]}))));
  result.append(history);
 }
 return result;
}

function housingTurnover(c:ChartData){
 const section=card('Pergerakan penghuni','Hingga 7 hari virtual yang sudah ditutup','housing');
 section.classList.add('statistics-chart-wide');
 const recorded=c.economy.history.flatMap(day=>day.housingTurnover?[{day:day.day,stats:day.housingTurnover}]:[]).slice(-7);
 const latest=recorded.at(-1);
 if(!latest){
  empty(section,'Riwayat masuk, keluar, dan perpanjangan sewa mulai terisi setelah penutupan hari virtual.');
  return section;
 }
 const {arrivals,departures,renewed,due}=latest.stats;
 section.append(element('p',`Hari tercatat terakhir · H${latest.day}`,'statistics-period'),metrics([
  {label:'Penghuni masuk',value:fmt(arrivals)},
  {label:'Penghuni keluar',value:fmt(departures)},
  {label:'Memperpanjang sewa',value:`${fmt(renewed)} / ${fmt(due)}`},
 ]),element('p',due?'Perpanjangan dihitung dari sewa yang jatuh tempo hari itu.':'Tidak ada sewa yang jatuh tempo hari itu.','statistics-period'),
 activityTable('Hari',['Masuk','Keluar','Perpanjang'],recorded.map(({day,stats})=>
  ({label:`H${day}`,counts:[stats.arrivals,stats.departures,stats.renewed]}))));
 return section;
}

function visits(c:ChartData,origin:number|null){
 const result=document.createDocumentFragment();
 if(c.online?.me?.buildingPermit==='mall'||c.economy.liveDay?.report.mallAttendance||c.economy.history.some(day=>day.mallAttendance))
  result.append(attendanceCharts(c));
 const cardVisit=card('Transaksi menurut asal','Hari virtual terakhir dalam data arus distrik','business');
 result.append(cardVisit);
 if(!c.online||c.online.me?.status!=='active'||!c.online.mobilityPolicy?.enabled){
  empty(cardVisit,c.online?'Data arus distrik tidak tersedia saat ini.':'Asal transaksi tersedia di dunia online.');
  return result;
 }
 const days=buildingTransactions(c.online.mobility??[],c.viewer);
 const latest=days.at(-1);
 if(!latest){
  empty(cardVisit,'Laporan arus muncul setelah penutupan hari virtual.');
  return result;
 }
 const report=c.economy.report;
 const virtualDay=(at:number)=>{
  const elapsed=report?(report.at-at)/dayLength(c.economy.dayLengthMs):NaN;
  if(report&&Number.isInteger(elapsed)&&elapsed>=0&&report.day>elapsed)return `H${report.day-elapsed}`;
 };
 cardVisit.querySelector('.statistics-period')!.textContent=[virtualDay(latest.at),dateTime.format(latest.at),'Data arus distrik'].filter(Boolean).join(' · ');
 const details=card('Asal per gedung','Ketuk bagian donat atau pilih asal untuk menyaring daftar','district');
 if(!latest.total)empty(cardVisit,'Belum ada transaksi masuk dalam data arus hari ini.');
 else{
  const names=new Map(c.online.people?.district.map(building=>[building.id,building.name]));
  const rows=element('div');
  const filter=element('p','Semua asal','statistics-period');
  filter.setAttribute('role','status');
  const draw=(selected:number|null)=>{
   const visible=latest.origins.filter(item=>selected===null||(item.id===c.viewer)===(selected===0));
   filter.textContent=selected===null?'Semua asal':selected===0?'Gedung sendiri':'Gedung lain di distrik';
   rows.replaceChildren(bars(visible.map(item=>({
    label:item.id===c.viewer?'Gedung sendiri':names.get(item.id)??'Gedung distrik',
    count:item.count,note:`${fmt(item.recorded)} tercatat · ${fmt(item.count-item.recorded)} diperkirakan`,
   })),'transaksi'));
  };
  cardVisit.append(distribution([
   {label:'Gedung sendiri',count:latest.own},
   {label:'Gedung lain di distrik',count:latest.total-latest.own},
  ],'transaksi',draw,origin),element('p',`${fmt(latest.recorded)} asal tercatat · ${fmt(latest.total-latest.recorded)} asal diperkirakan`,'statistics-period'));
  details.append(filter,rows);
  result.append(details);
  const category=card('Kategori usaha','Transaksi dalam laporan yang sama','market');
  category.append(bars(latest.categories,'transaksi'));
  result.append(category);
 }
 const trend=card('Tren transaksi masuk',`${days.length} hari virtual tercatat`,'overview');
 trend.append(columns(days.map(day=>({label:virtualDay(day.at)??time.format(day.at),count:day.total,note:dateTime.format(day.at)}))));
 result.append(trend);
 if(latest.hours.some(Boolean)){
  const hourly=Array.from({length:8},(_,index)=>{
   const start=3*index;
   return {label:`${String(start).padStart(2,'0')}–${String(start+3).padStart(2,'0')}`,count:latest.hours.slice(start,start+3).reduce((a,b)=>a+b,0)};
  });
  const hours=card('Jam ramai','Transaksi tercatat per 3 jam virtual','clock');
  hours.classList.add('statistics-chart-wide');
  hours.append(columns(hourly));
  result.append(hours);
 }
 return result;
}

function workers(c:ChartData){
 if(c.online?.me?.buildingPermit==='housing')return residentJobs(c);
 const result=document.createDocumentFragment();
 const composition=card('Asal pekerja','Penempatan di unit usaha aktif','operator');
 result.append(composition);
 if(!c.people){
  empty(composition,'Data penempatan pekerja belum tersedia.');
  return result;
 }
 const work=buildingWorkforce(c.people,c.viewer,c.economy);
 const agencyUntracked=c.online?.me?.buildingPermit==='mall'&&!c.economy.liveDay;
 if(!(work.own+work.neighbors+work.agency))empty(composition,'Belum ada posisi yang terisi di unit usaha aktif.');
 else composition.append(distribution([
  {label:'Dari gedung sendiri',count:work.own},
  {label:'Dari gedung lain di distrik',count:work.neighbors},
  ...(!agencyUntracked&&(work.agency||c.online?.me?.buildingPermit==='mall')?[{label:'Agensi',count:work.agency}]:[]),
 ],'pekerja'));
 composition.append(element('p',agencyUntracked?`${fmt(work.vacant)} posisi belum diisi warga`:`${fmt(work.vacant)} posisi kosong`,'statistics-chart-callout'));
 if(agencyUntracked)composition.append(element('small','Data penempatan agensi hari berjalan belum tersedia.','statistics-period'));
 composition.append(button('Lihat pegawai',()=>c.openPeople('shops')));
 if(work.origins.length){
  const names=new Map(c.people.district.map(building=>[building.id,building.name]));
  const origins=card('Gedung asal pekerja','Berdasarkan penempatan warga saat ini','district');
  origins.append(bars(work.origins.map(([id,count])=>({label:id===c.viewer?'Gedung sendiri':names.get(id)??'Gedung distrik',count})),'orang'));
  result.append(origins);
 }
 const positions=card('Posisi per unit',agencyUntracked?'Posisi diisi warga / kebutuhan unit aktif':'Posisi terisi / kebutuhan unit aktif','business');
 if(!work.units.length)empty(positions,'Belum ada unit aktif yang membutuhkan pekerja.');
 else{
  const units=element('ul',undefined,'statistics-bars');
  for(const {room,filled,positions:need,agency} of work.units)units.append(barRow(roomType(room.type)?.name??room.type,filled,need,
   `${fmt(filled)} / ${fmt(need)}`,`${floorName(room.f)} · Blok ${room.x+1}`,
   [agencyUntracked?`${fmt(need-filled)} belum diisi warga`:`${fmt(need-filled)} kosong`,agency?`${fmt(agency)} agensi`:''].filter(Boolean).join(' · ')));
  positions.append(units);
 }
 result.append(positions);
 return result;
}

function residentJobs(c:ChartData){
 const result=document.createDocumentFragment();
 const destinations=card('Tujuan kerja penghuni','Penempatan dan sumber penghasilan kerja saat ini','operator');
 result.append(destinations);
 if(!c.people?.residents.length){
  empty(destinations,'Grafik tersedia setelah penghuni masuk.');
  return result;
 }
 const work=residentWorkDestinations(c.people,c.viewer);
 destinations.append(distribution([
  {label:'Bekerja di gedung sendiri',count:work.own},
  {label:'Bekerja di gedung lain di distrik',count:work.neighbors},
  {label:'Pemasukan luar distrik',count:work.outside},
  {label:'Belum tercatat bekerja',count:work.unrecorded},
 ],'penghuni'),button('Lihat penghuni',()=>c.openPeople('residents')));
 if(work.destinations.length){
  const names=new Map(c.people.district.map(building=>[building.id,building.name]));
  const buildings=card('Gedung tempat bekerja','Berdasarkan penempatan penghuni di distrik','district');
  buildings.append(bars(work.destinations.map(([id,count])=>({label:id===c.viewer?'Gedung sendiri':names.get(id)??'Gedung distrik',count})),'orang'));
  result.append(buildings);
 }
 return result;
}

function residents(c:ChartData){
 const result=document.createDocumentFragment();
 const housing=buildingResidents(c.building,c.economy,c.snapshot,c.people);
 if(c.online?.me?.buildingPermit==='housing'||c.economy.history.some(day=>day.housingTurnover))
  result.append(housingTurnover(c));
 const occupancy=card('Keterisian hunian','Penghuni / kapasitas aktif per jenis unit','housing');
 result.append(occupancy);
 if(!housing.units.length){
  empty(occupancy,'Belum ada unit hunian di gedung ini.');
  return result;
 }
 occupancy.append(element('strong',`${fmt(housing.count)} / ${fmt(housing.capacity)} slot aktif`,'statistics-chart-callout'));
 if(housing.inactive)occupancy.append(element('p',`${fmt(housing.inactive)} penghuni berada di unit nonaktif.`,'statistics-period'));
 const units=element('ul',undefined,'statistics-bars');
 for(const row of housing.units)units.append(barRow(row.label,row.count,row.capacity,
  row.capacity?`${fmt(row.count)} / ${fmt(row.capacity)}`:'Nonaktif',row.inactive?`${fmt(row.inactive)} penghuni di unit nonaktif`:undefined));
 occupancy.append(units,button('Lihat penghuni',()=>c.openPeople('residents')));
 const classes=card('Kelas penghuni','Penghuni saat ini','operator');
 if(housing.count+housing.inactive)classes.append(distribution(housing.classes,'penghuni'));
 else empty(classes,'Belum ada penghuni.');
 result.append(classes);
 if(housing.profiles.length){
  const profiles=card('Profil penghuni','Profil yang tercatat untuk penghuni saat ini','neighbors');
  profiles.append(bars(housing.profiles,'orang'));
  result.append(profiles);
 }
 return result;
}

type FinanceDay=ReturnType<typeof buildingFinanceDays>[number];
const financeLines=[
 {label:'Pemasukan',color:'#39654c',value:(day:FinanceDay)=>day.finance?.income},
 {label:'Biaya + pajak',color:'#a15d30',value:(day:FinanceDay)=>day.finance&&day.finance.expenses+day.tax},
 {label:'Laba bersih',color:'#624b85',value:(day:FinanceDay)=>day.net},
];

function drawFinanceLines(canvas:HTMLCanvasElement,days:ReturnType<typeof buildingFinanceDays>,selected:number){
 const context=canvas.getContext('2d');
 if(!context)return;
 const {width,height}=canvas;
 const values=financeLines.flatMap(line=>days.map(line.value).filter(value=>value!==undefined));
 const min=Math.min(0,...values),max=Math.max(1,...values);
 const x=(i:number)=>(i+.5)*width/days.length;
 const y=(value:number)=>height-12-(height-24)*(value-min)/(max-min);
 context.clearRect(0,0,width,height);
 context.fillStyle='#ead8b7';
 context.fillRect(x(selected)-width/days.length/2,0,width/days.length,height);
 context.lineWidth=1;
 for(let i=0;i<=4;i++){
  const guide=y(min+(max-min)*i/4);
  context.strokeStyle='#d3bd97';
  context.beginPath();context.moveTo(0,guide);context.lineTo(width,guide);context.stroke();
 }
 context.strokeStyle='#8b705a';
 context.beginPath();context.moveTo(0,y(0));context.lineTo(width,y(0));context.stroke();
 for(const line of financeLines){
  context.strokeStyle=context.fillStyle=line.color;
  context.lineWidth=3.5;
  context.beginPath();
  let connected=false;
  days.forEach((day,i)=>{
   const value=line.value(day);
   if(value===undefined){connected=false;return;}
   if(connected)context.lineTo(x(i),y(value));
   else context.moveTo(x(i),y(value));
   connected=true;
  });
  context.stroke();
  days.forEach((day,i)=>{
   const value=line.value(day);
   if(value===undefined)return;
   context.beginPath();context.arc(x(i),y(value),i===selected?6:4,0,Math.PI*2);context.fill();
  });
 }
}

function moneyBars(rows:{label:string;amount:number}[]){
 const list=element('ul',undefined,'statistics-bars');
 const max=Math.max(1,...rows.map(row=>Math.abs(row.amount)));
 for(const row of rows)list.append(barRow(row.label,Math.abs(row.amount),max,localMoney(row.amount)));
 return list;
}

function financeDayCards(day:FinanceDay,c:ChartData){
 const result=document.createDocumentFragment();
 const amounts=day.finance,period=`H${day.day} · Hari ditutup`;
 const sources=card('Sumber pemasukan',period,'money');
 const costs=card('Pengeluaran',period,'ledger');
 costs.classList.add('statistics-expense-card');
 const units=card('Hasil per fasilitas',period,'business');
 units.classList.add('statistics-chart-wide');
 if(amounts){
  const revenue=financeSources(amounts);
  if(revenue.length)sources.append(moneyBars(revenue));
  else empty(sources,'Belum ada pemasukan hari ini.');
  if(amounts.external)sources.append(element('small',`Termasuk ${localMoney(amounts.external)} dari pembeli luar.`, 'statistics-period'));
  const expenses=[['Biaya tetap usaha',amounts.fixed],['Biaya variabel penjualan',amounts.variable],
   ['Operasional hunian',amounts.housing],['Fasilitas pendukung',amounts.support],['Relaksasi',amounts.relaxation],
   ['Angkut sampah otomatis',amounts.haulExpense??0],['Biaya lain',amounts.directOther],['Pajak',day.tax],
   ...(amounts.utilityCosts?UTILITIES.map(kind=>[utilityLabels[kind],amounts.utilityCosts![kind]] as const):[['Utilitas',amounts.utilities]] as const),
  ] as const;
  const expenseBars=expenses.filter(([,amount])=>amount!==0).map(([label,amount])=>({label,amount})).sort((a,b)=>b.amount-a.amount);
  if(expenseBars.length)costs.append(moneyBars(expenseBars));
  else empty(costs,'Belum ada biaya tercatat hari ini.');
 }else{
  empty(sources,'Rincian pemasukan hari ini belum tersimpan.');
  empty(costs,'Rincian biaya hari ini belum tersimpan.');
 }
 const groups=day.units&&unitFinanceGroups(day.units);
 if(!groups?.length)empty(units,day.units?'Belum ada pemasukan atau biaya per unit.':'Rincian unit hari ini belum tersimpan.');
 else{
  const max=Math.max(1,...groups.flatMap(group=>[Math.abs(group.income),Math.abs(group.cost)]));
  units.append(element('small','Hasil unit sebelum biaya bersama dan pajak. Ketuk jenis fasilitas untuk melihat tiap unit.','statistics-period'));
  for(const group of groups){
   const detail=element('details',undefined,'statistics-unit-group');
   detail.append(element('summary',`${group.label} · ${group.units.length} unit`));
   const totals=element('ul',undefined,'statistics-bars statistics-unit-bars');
   totals.append(barRow('Masuk',Math.abs(group.income),max,localMoney(group.income)),
    barRow('Biaya',Math.abs(group.cost),max,localMoney(group.cost)));
   const list=element('ul',undefined,'statistics-unit-list');
   for(const unit of group.units){
    const row=element('li');
    const label=transitWingRoom(unit)?'Sayap kiri · L1':`${floorName(unit.f)} · Blok ${unit.x+1}`;
    const open=c.openUnit(unit.key);
    row.append(open?button(label,open):element('strong',label),element('span',
     `${localMoney(unit.income)} masuk · ${localMoney(unit.cost)} biaya · ${localMoney(unit.income-unit.cost)} hasil`));
    list.append(row);
   }
   detail.append(list);
   const block=element('div',undefined,'statistics-unit-category');
   block.append(detail,totals);
   units.append(block);
  }
 }
 result.append(sources,costs,units);
 return result;
}

function mallFinanceReview(c:ChartData){
 const review=mallStockReview(c.economy.report);
 const section=card('Sebelum tambah stok',review?`H${review.day}`:'Menunggu penutupan hari','shelfStock');
 section.classList.add('statistics-chart-wide');
 const salesToday=Object.values(c.economy.liveDay?.sales??{}).reduce((n,sale)=>n+sale.sold,0);
 if(review){
  const labels=[['Penjualan',fmt(review.sales)],['Pemasukan',localMoney(review.income)],
   ['Biaya + pajak',localMoney(review.costs)]] as const;
  const metrics=element('dl',undefined,'statistics-activity-metrics');
  for(const [label,value] of labels){
   const item=element('div');item.append(element('dt',label),element('dd',value));metrics.append(item);
  }
  section.append(metrics,element('small',[
   review.visits===undefined?'Kunjungan belum tercatat':`${fmt(review.visits)} kunjungan`,
   review.stockouts?`${fmt(review.stockouts)} gerai kehabisan stok saat tutup`:'',
   review.loss?.amount?`Biaya terbesar: ${review.loss.label.toLocaleLowerCase('id-ID')} ${localMoney(review.loss.amount)}`:'',
  ].filter(Boolean).join(' · '),'statistics-period'));
 }
 if(!review||salesToday&&!review.sales){
  empty(section,`${salesToday?`${fmt(salesToday)} penjualan hari ini. `:''}Tunggu laporan hari ini untuk membandingkan permintaan dan biaya.`);
  return section;
 }
 const {action,title,detail}=review.response;
 const labels={buyers:'Lihat akses pengunjung',agency:'Buka aturan agensi',finance:'Lihat rincian laba-rugi',stock:'Cek stok dan kiriman'} as const;
 const icons={buyers:'access',agency:'policy',finance:'ledger',stock:'shelfStock'} as const;
 section.append(element('strong',title),element('p',detail,'manage-note'),action==='market'
  ?button('Statistik kunjungan',c.openVisits,'overview')
  :button(labels[action],()=>c.openAction(action),icons[action]));
 return section;
}

function renderFinanceCharts(root:HTMLElement,c:ChartData){
 const grid=element('div',undefined,'statistics-chart-grid');
 const days=buildingFinanceDays(c.economy);
 const trend=card('Tren keuangan','Hingga 7 hari virtual yang sudah ditutup','ledger');
 trend.classList.add('statistics-chart-wide');
 grid.append(trend);
 if(c.online?.me?.buildingPermit==='mall')grid.prepend(mallFinanceReview(c));
 if(!days.length){
  empty(trend,'Grafik muncul setelah penutupan hari pertama.');
  root.replaceChildren(grid);
  return;
 }
 const focused=root.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.financePoint:undefined;
 const controls=element('div',undefined,'statistics-finance-days');
 controls.setAttribute('role','group');controls.setAttribute('aria-label','Pilih hari laporan');
 const canvas=element('canvas',undefined,'statistics-finance-plot');
 canvas.width=720;canvas.height=176;canvas.setAttribute('aria-hidden','true');
 const legend=element('dl',undefined,'statistics-activity-metrics statistics-finance-legend');
 legend.setAttribute('aria-live','polite');
 const breakdown=element('div',undefined,'statistics-chart-grid statistics-finance-breakdown');
 const dayButtons=days.map((day,index)=>{
  const control=button(`H${day.day}`,()=>{root.dataset.financeDay=String(day.day);showDay(index);});
  control.dataset.financePoint=String(day.day);
  return control;
 });
 function showDay(index:number){
  const day=days[index];
  drawFinanceLines(canvas,days,index);
  dayButtons.forEach((control,i)=>control.setAttribute('aria-pressed',String(i===index)));
  legend.replaceChildren(...financeLines.map(line=>{
   const tile=element('div'),caption=element('dt',line.label),marker=element('span',undefined,'statistics-swatch');
   marker.style.background=line.color;marker.setAttribute('aria-hidden','true');caption.prepend(marker);
   const value=line.value(day);
   tile.append(caption,element('dd',value===undefined?'—':localMoney(value)));return tile;
  }));
  breakdown.replaceChildren(financeDayCards(day,c));
 }
 controls.append(...dayButtons);
 trend.append(canvas,controls,legend);
 grid.append(breakdown);
 const saved=days.findIndex(day=>String(day.day)===root.dataset.financeDay);
 showDay(saved>=0?saved:days.length-1);
 root.replaceChildren(grid);
 if(focused)dayButtons.find(control=>control.dataset.financePoint===focused)?.focus({preventScroll:true});
}

const renderers={visits,workers,residents};
export function renderBuildingStatisticsCharts(root:HTMLElement,page:Exclude<BuildingStatisticsSection,'overview'>,data:ChartData){
 if(page==='finance'){
  renderFinanceCharts(root,data);
  return;
 }
 const previous=root.querySelector<HTMLButtonElement>('[data-stat-origin][aria-pressed=true]');
 const active=document.activeElement instanceof HTMLButtonElement&&root.contains(document.activeElement)?document.activeElement.dataset.statOrigin:undefined;
 const columns=element('div',undefined,'statistics-chart-grid');
 columns.append(renderers[page](data,previous?Number(previous.dataset.statOrigin):null));
 root.replaceChildren(columns);
 if(page==='visits'&&active!==undefined)root.querySelector<HTMLButtonElement>(`[data-stat-origin="${active}"]`)?.focus({preventScroll:true});
}
