import type {Room} from './building';
import {roomType} from './catalog';
import {price,type Economy,type Report} from './economy';
import {reportFinance,type DayLedger} from './finance';
import {BALANCE,roomKey,UTILITIES,type Management,type Utility} from './management';
import {housingCapacity,utilityLoad} from './room-profile';
import type {ResourceSnapshot} from './resources';

export function housingBreakEven(report:Report,economy:Economy,management:Management,rooms:readonly Room[],
 snapshot:ResourceSnapshot,operatingCost=1,monitoring=false){
 const current=report.population;
 if(!report.housingCapacity)return;
 if(report.net>=0)return {current,target:current,met:true};
 const available=rooms.flatMap(room=>{
  const type=roomType(room.type),key=roomKey(room),state=snapshot.rooms.get(key),closed=report.rooms[key];
  if(type?.kind!=='housing'||!state?.active||closed?.utilityExpense===undefined)return [];
  const capacity=housingCapacity(type,state.level);
  if(closed.occupants>=capacity)return [];
  return [{type,state,capacity,occupants:closed.occupants,rent:price(economy,management,room)}];
 }).sort((a,b)=>b.rent-a.rent);
 const charged=(kind:Utility)=>kind==='power'||kind==='water'||
  rooms.some(room=>!!snapshot.rooms.get(roomKey(room))?.used[kind]);
 const kinds=UTILITIES.filter(charged);
 let rentAdded=0,utilitiesAdded=0,added=0;
 for(const {type,state,capacity,occupants,rent} of available){
  const load=(count:number)=>{
   const demand=utilityLoad(type,count/capacity,state.capacityFactor,state.level);
   return kinds.reduce((cost,kind)=>cost+demand[kind]*BALANCE.tariff[kind]*
    (monitoring&&(kind==='power'||kind==='water')?.92:1),0);
  };
  const base=load(occupants);
  for(let count=occupants+1;count<=capacity;count++){
   added++;
   rentAdded+=rent;
   if(report.income+rentAdded>=report.expenses+Math.round((utilitiesAdded+load(count)-base)*operatingCost)){
    return {current,target:current+added,met:false};
   }
  }
  utilitiesAdded+=load(capacity)-base;
 }
 return {current,target:null,met:false};
}

export function mallLoss(report:Report){
 if(report.net>=0)return;
 const finance=reportFinance(report);
 const agency=Object.values(report.rooms).reduce((total,room)=>total+(room.mall?.agencyCost??0),0);
 const costs=[
  {kind:'agency',label:'Pegawai agensi',amount:agency},
  {kind:'fixed',label:'Biaya tetap gerai di luar agensi',amount:Math.max(0,finance.fixed-agency)},
  {kind:'utility',label:'Utilitas',amount:finance.utilities},
  {kind:'support',label:'Fasilitas pendukung',amount:finance.support},
  {kind:'variable',label:'Biaya variabel penjualan',amount:finance.variable},
  {kind:'other',label:'Biaya operasional lain',amount:finance.directOther+finance.relaxation+(finance.haulExpense??0)},
 ] as const;
 return costs.reduce((highest,cost)=>cost.amount>highest.amount?cost:highest);
}

export function closedCashMovement(history:readonly DayLedger[],firstDay:number,lastDay:number){
 const previous=history.find(day=>day.day===firstDay-1);
 const close=history.find(day=>day.day===lastDay);
 return previous&&close?close.balance-previous.balance:undefined;
}
