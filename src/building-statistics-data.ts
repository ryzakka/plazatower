import type {Building} from './building';
import {roomType} from './catalog';
import type {MobilityDay} from './district-mobility';
import {GROUPS,LABELS,type Economy,type Group} from './economy';
import {reportFinance,reportUnits,UNIT_HISTORY_DAYS,type DayLedger,type FinanceBreakdown,type UnitLedger} from './finance';
import {roomKey,type simulate} from './management';
import type {PeopleView} from './people';
import {housingCapacity} from './room-profile';
import {RESIDENT_CLASSES,RESIDENT_PROFILES,type ResidentProfile} from './tower-operations';

export function buildingTransactions(history:readonly MobilityDay[],viewer:string){
 return [...history].sort((a,b)=>a.at-b.at).map(day=>{
  const origins=new Map<string,{id:string;count:number;recorded:number}>();
  const categories=new Map<Group,number>();
  const hours=Array<number>(24).fill(0);
  for(const route of day.routes){
   const {from,to,count,group,observed}=route;
   if(to!==viewer||group==='work'||count<=0)continue;
   const origin=origins.get(from)??{id:from,count:0,recorded:0};
   origin.count+=count;
   origin.recorded+=Math.min(count,observed?.count??0);
   origins.set(from,origin);
   categories.set(group,(categories.get(group)??0)+count);
   for(let hour=0;hour<24;hour++)hours[hour]+=observed?.hours?.[hour]??0;
  }
  const rows=[...origins.values()].sort((a,b)=>b.count-a.count);
  return {at:day.at,origins:rows,own:origins.get(viewer)?.count??0,
   total:rows.reduce((total,row)=>total+row.count,0),recorded:rows.reduce((total,row)=>total+row.recorded,0),hours,
   categories:[...categories].map(([group,count])=>({label:LABELS[group],count})).sort((a,b)=>b.count-a.count)};
 });
}

export function buildingWorkforce(people:PeopleView,viewer:string,economy:Economy){
 const origins=new Map<string,number>();
 let own=0,neighbors=0,agency=0,vacant=0;
 const units=people.shops.filter(shop=>shop.active&&shop.need>0).map(shop=>{
  for(const worker of shop.staff){
   origins.set(worker.building,(origins.get(worker.building)??0)+1);
   if(worker.building===viewer)own++;
   else neighbors++;
  }
  const available=Math.max(0,shop.need-shop.staff.length);
  // Agency placements are part of the current day's plan. The previous day's plan can have different openings.
  const hired=Math.min(available,economy.liveDay?.report.rooms[shop.key]?.mall?.staffAgency??0);
  agency+=hired;
  vacant+=available-hired;
  return {room:shop.room,filled:shop.staff.length+hired,positions:shop.need,agency:hired};
 });
 return {own,neighbors,agency,vacant,units,origins:[...origins].sort((a,b)=>b[1]-a[1])};
}

export function residentWorkDestinations(people:PeopleView,viewer:string){
 const destinations=new Map<string,number>();
 let own=0,neighbors=0,outside=0,unrecorded=0;
 for(const person of people.residents){
  if(person.job){
   const {building}=person.job;
   destinations.set(building,(destinations.get(building)??0)+1);
   if(building===viewer)own++;
   else neighbors++;
  }else if(person.career?.outside)outside++;
  else unrecorded++;
 }
 return {own,neighbors,outside,unrecorded,destinations:[...destinations].sort((a,b)=>b[1]-a[1])};
}

export function buildingFinanceDays(economy:Pick<Economy,'history'|'report'>){
 const report=economy.report;
 const days=new Map<number,Pick<DayLedger,'day'|'net'|'tax'|'finance'|'units'>>(economy.history.map(day=>[day.day,day]));
 if(report&&report.day>0){
  const current=days.get(report.day);
  days.set(report.day,{day:report.day,net:report.net,tax:report.tax,finance:current?.finance??reportFinance(report),
   units:current?.units??reportUnits(report)});
 }
 return [...days.values()].sort((a,b)=>a.day-b.day).slice(-UNIT_HISTORY_DAYS);
}

export function financeSources(finance:FinanceBreakdown){
 const sources=[['rent','Tagihan hunian'],['office','Pendapatan kantor'],...GROUPS.map(key=>[key,LABELS[key]] as const),
  ['other','Pendapatan lain']] as const;
 return sources.flatMap(([key,label])=>{
  const amount=finance.revenue[key];
  return amount?[{label,amount}]:[];
 }).sort((a,b)=>b.amount-a.amount);
}

export function unitFinanceGroups(units:UnitLedger){
 type Unit={key:string;f:number;x:number;type:string;income:number;cost:number};
 const groups=new Map<string,{label:string;income:number;cost:number;units:Unit[]}>();
 for(const [key,[income,direct,utility]] of Object.entries(units)){
  const [f,x,type]=key.split(':');
  const cost=direct+(utility??0);
  const row=groups.get(type)??{label:roomType(type)?.name??type,income:0,cost:0,units:[]};
  row.income+=income;
  row.cost+=cost;
  row.units.push({key,f:Number(f),x:Number(x),type,income,cost});
  groups.set(type,row);
 }
 return [...groups.values()].sort((a,b)=>Math.max(b.income,b.cost)-Math.max(a.income,a.cost));
}

export function buildingResidents(building:Building,economy:Economy,snapshot:ReturnType<typeof simulate>,people?:PeopleView){
 const byType=new Map<string,{label:string;count:number;capacity:number;inactive:number}>();
 const classes=RESIDENT_CLASSES.map(label=>({label,count:0}));
 const profiles=new Map<ResidentProfile,number>();
 for(const room of building.rooms){
  const type=roomType(room.type);
  if(type?.kind!=='housing')continue;
  const key=roomKey(room);
  const occupancy=economy.residents[key]??[0,0,0];
  const count=occupancy.reduce((sum,n,i)=>{classes[i].count+=n;return sum+n;},0);
  const status=snapshot.rooms.get(key);
  const row=byType.get(type.id)??{label:type.name,count:0,capacity:0,inactive:0};
  if(status?.active&&!economy.bankrupt){
   row.count+=count;
   row.capacity+=housingCapacity(type,status.level);
  }else row.inactive+=count;
  byType.set(type.id,row);
 }
 for(const resident of people?.residents??[]){
  if(resident.life){
   const profile=resident.life.profile;
   profiles.set(profile,(profiles.get(profile)??0)+1);
  }
 }
 const units=[...byType.values()].sort((a,b)=>b.capacity-a.capacity||a.label.localeCompare(b.label,'id'));
 return {classes,units,profiles:[...profiles].map(([profile,count])=>({label:RESIDENT_PROFILES[profile].label,count})).sort((a,b)=>b.count-a.count),
  count:units.reduce((n,unit)=>n+unit.count,0),capacity:units.reduce((n,unit)=>n+unit.capacity,0),inactive:units.reduce((n,unit)=>n+unit.inactive,0)};
}
