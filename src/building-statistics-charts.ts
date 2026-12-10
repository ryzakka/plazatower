import {buildingResidents,buildingTransactions,buildingWorkforce} from './building-statistics-data';
import {floorName,type Building} from './building';
import {gameIcon,type GameIcon} from './building-ui';
import {roomType} from './catalog';
import {dayLength} from './day-clock';
import type {Economy} from './economy';
import type {simulate} from './management';
import type {PeopleView} from './people';
import type {Projection} from './world';
import './building-statistics-charts.css';

type ChartData={
 viewer:string;building:Building;economy:Economy;snapshot:ReturnType<typeof simulate>;
 people?:PeopleView;online:Projection|null;openPeople:(page:'shops'|'residents')=>void;
};
type Series={label:string;count:number;note?:string};
type BuildingStatisticsSection='overview'|'visits'|'workers'|'residents';
export type {BuildingStatisticsSection};
const palette=['#3e725e','#9b4e61','#8a632e'];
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
function button(label:string,click:()=>void){
 const node=element('button',label,'secondary');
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

const renderers={visits,workers,residents};
export function renderBuildingStatisticsCharts(root:HTMLElement,page:Exclude<BuildingStatisticsSection,'overview'>,data:ChartData){
 const previous=root.querySelector<HTMLButtonElement>('[data-stat-origin][aria-pressed=true]');
 const active=document.activeElement instanceof HTMLButtonElement&&root.contains(document.activeElement)?document.activeElement.dataset.statOrigin:undefined;
 const columns=element('div',undefined,'statistics-chart-grid');
 columns.append(renderers[page](data,previous?Number(previous.dataset.statOrigin):null));
 root.replaceChildren(columns);
 if(page==='visits'&&active!==undefined)root.querySelector<HTMLButtonElement>(`[data-stat-origin="${active}"]`)?.focus({preventScroll:true});
}
