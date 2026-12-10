import {permitForUnit,type BuildingPermit} from './building-permits';
import {roomType} from './catalog';
import type {Economy,Report} from './economy';
import type {DayLedger} from './finance';
import {roomProfile} from './room-profile';
import type {MallAttendance} from './tower-attendance';
import {HOUSING_DEPARTURE_REASONS,type HousingDepartureReason} from './tower-operations';

export type RecapAction=
 |{kind:'visits'|'residents'|'maintenance'|'arrears'}
 |{kind:'stock';room:string}
 |{kind:'queue';room:string}
 |{kind:'rent';room?:string};
type Finding={title:string;details:string[];action:RecapAction};

const fmt=(value:number)=>value.toLocaleString('id-ID');
const percent=new Intl.NumberFormat('id-ID',{style:'percent',maximumFractionDigits:1});
const sum=(values:readonly number[])=>values.reduce((n,value)=>n+value,0);

function comparison(attendance:MallAttendance,previous:MallAttendance,start=0,end=24){
 const visits=sum(attendance.entries.slice(start,end)),buyers=sum(attendance.buyers.slice(start,end));
 const earlierVisits=sum(previous.entries.slice(start,end)),earlierBuyers=sum(previous.buyers.slice(start,end));
 if(!visits||!earlierVisits)return;
 return {visits,earlierVisits,rate:buyers/visits,earlierRate:earlierBuyers/earlierVisits};
}
const rateFell=(data:NonNullable<ReturnType<typeof comparison>>)=>
 data.rate<data.earlierRate&&percent.format(data.rate)!==percent.format(data.earlierRate);

function conversionFinding(report:Report,previous?:DayLedger):Finding|undefined{
 const current=report.mallAttendance,earlier=previous?.mallAttendance;
 if(!current||!earlier)return;
 const totals=comparison(current,earlier);
 if(!totals||totals.visits<=totals.earlierVisits||!rateFell(totals))return;
 const {visits,earlierVisits,rate,earlierRate}=totals;
 const details=[
  `${fmt(visits)} kunjungan dan ${percent.format(rate)} membeli pada H${report.day}. Pada H${report.day-1}, ${fmt(earlierVisits)} kunjungan dan ${percent.format(earlierRate)} membeli.`,
 ];
 const drop=Array.from({length:8},(_,i)=>{
  const start=i*3,data=comparison(current,earlier,start,start+3);
  return data&&rateFell(data)?{start,...data}:undefined;
 }).filter(item=>item!==undefined).sort((a,b)=>(b.earlierRate-b.rate)-(a.earlierRate-a.rate)||b.visits-a.visits)[0];
 if(drop){
  const padHour=(hour:number)=>String(hour).padStart(2,'0')+'.00';
  details.push(`Penurunan terbesar pada jam masuk ${padHour(drop.start)}–${padHour(drop.start+3)} virtual, dari ${percent.format(drop.earlierRate)} ke ${percent.format(drop.rate)}.`);
 }
 return {title:'Mall lebih ramai, konversi turun',details,action:{kind:'visits'}};
}

function mallFindings(report:Report,previous?:DayLedger){
 const conversion=conversionFinding(report,previous);
 const stockouts=Object.entries(report.supply?.stores??{}).filter(([key,store])=>
  permitForUnit(key.split(':')[2])==='mall'&&store.target>0&&store.outOfStock);
 const queues=Object.entries(report.rooms).flatMap(([key,room])=>{
  const type=roomType(key.split(':')[2]),queue=room.customerQueue;
  return type&&permitForUnit(type.id)==='mall'&&!roomProfile(type).office&&queue&&queue.peakOverflow>0
   ?[{key,name:type.name,peak:queue.peakOverflow}]:[];
 }).sort((a,b)=>b.peak-a.peak);
 const findings:Finding[]=conversion?[conversion]:[];
 if(stockouts.length){
  const shops=[...new Set(stockouts.map(([key])=>roomType(key.split(':')[2])?.name).filter(Boolean))];
  const details=[`${fmt(stockouts.length)} gerai kehabisan stok saat tutup${shops.length?` · ${shops.slice(0,2).join(', ')}`:''}.`];
  if(conversion&&queues.length)details.push(`${fmt(queues.length)} gerai juga mencatat antrean meluber pada hari yang sama.`);
  const [room]=stockouts.reduce((worst,entry)=>entry[1].sold>worst[1].sold?entry:worst);
  findings.push({title:'Stok habis saat tutup',details,action:{kind:'stock',room}});
 }
 if(queues.length&&findings.length<2){
  const first=queues[0];
  findings.push({title:'Antrean meluber',details:[
   `${fmt(queues.length)} gerai mencatat antrean yang meluber ke koridor. Puncaknya ${fmt(first.peak)} orang di koridor ${first.name}.`,
  ],action:{kind:'queue',room:first.key}});
 }
 return findings;
}

function housingFindings(report:Report,previous?:DayLedger){
 const homes=Object.entries(report.rooms).flatMap(([key,{housing}])=>housing?[{key,housing}]:[]);
 const departures=report.housingTurnover?.departures??sum(homes.map(({housing})=>housing.departures));
 const due=report.housingTurnover?.due??sum(homes.map(({housing})=>housing.retention?.due??0));
 const renewed=report.housingTurnover?.renewed??sum(homes.map(({housing})=>housing.retention?.renewed??0));
 if(!departures&&due<=renewed)return [];
 const reasons=(Object.keys(HOUSING_DEPARTURE_REASONS) as HousingDepartureReason[]).flatMap(reason=>{
  const matches=homes.flatMap(({key,housing})=>{
   const count=housing.departuresByReason?.[reason]??0;
   return count?[{key,count}]:[];
  }).sort((a,b)=>b.count-a.count);
  return matches.length?[{reason,count:sum(matches.map(item=>item.count)),room:matches[0].key}]:[];
 }).sort((a,b)=>b.count-a.count);
 const reasonAction=(reason:HousingDepartureReason,room:string):RecapAction=>{
  if(reason==='rentIncrease')return {kind:'rent',room};
  if(reason==='arrears')return {kind:'arrears'};
  return {kind:'maintenance'};
 };
 const details=[];
 if(departures&&previous?.housingTurnover)
  details.push(`Pada H${previous.day}, ${fmt(previous.housingTurnover.departures)} penghuni keluar.`);
 if(due){
  const prior=previous?.housingTurnover;
  details.push(`${fmt(renewed)} dari ${fmt(due)} sewa yang jatuh tempo diperpanjang${previous&&prior?.due?` (H${previous.day}: ${fmt(prior.renewed)} dari ${fmt(prior.due)})`:''}.`);
 }
 const [first,second,...others]=reasons;
 if(first)details.push(`Alasan tercatat terbanyak · ${HOUSING_DEPARTURE_REASONS[first.reason].toLocaleLowerCase('id-ID')} (${fmt(first.count)} orang).`);
 if(departures&&!first)details.push('Rincian alasan keluar belum tersedia di laporan.');
 const findings:Finding[]=[{title:departures?`${fmt(departures)} penghuni keluar`:'Ada sewa yang tidak diperpanjang',
  details,action:first?reasonAction(first.reason,first.room):{kind:'residents'}}];
 if(second){
  const details=[`${fmt(second.count)} penghuni keluar dengan alasan ini.`];
  for(const cause of others)details.push(`${fmt(cause.count)} penghuni juga keluar karena ${HOUSING_DEPARTURE_REASONS[cause.reason].toLocaleLowerCase('id-ID')}.`);
  findings.push({title:HOUSING_DEPARTURE_REASONS[second.reason],details,action:reasonAction(second.reason,second.room)});
 }
 return findings;
}

export function dailyRecapFindings(permit:BuildingPermit,economy:Pick<Economy,'report'|'history'>):Finding[]{
 const report=economy.report;
 if(!report)return [];
 const previous=economy.history.find(day=>day.day===report.day-1);
 return permit==='mall'?mallFindings(report,previous):housingFindings(report,previous);
}
