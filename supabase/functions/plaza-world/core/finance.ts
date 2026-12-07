import {roomType} from './catalog.ts';
import type {Economy,Group,Report} from './economy.ts';
import type {Utility} from './management.ts';
import {roomProfile} from './room-profile.ts';

export type RevenueSource=Group|'rent'|'office'|'other';
export type FinanceBreakdown={
 income:number;
 expenses:number;
 revenue:Partial<Record<RevenueSource,number>>;
 external:number;
 fixed:number;
 variable:number;
 housing:number;
 support:number;
 directOther:number;
 utilities:number;
 utilityCosts?:Record<Utility,number>;
 relaxation:number;
};
export type DayLedger={day:number;net:number;tax:number;balance:number;finance?:FinanceBreakdown};

export function reportFinance(report:Report):FinanceBreakdown{
 const totals:FinanceBreakdown={
  income:report.income,expenses:report.expenses,revenue:{},external:0,
  fixed:0,variable:0,housing:0,support:0,directOther:0,utilities:report.utility,
  utilityCosts:report.utilityCosts,relaxation:report.relaxation,
 };
 for(const [key,room] of Object.entries(report.rooms)){
  const type=roomType(key.split(':')[2]);
  const profile=type?.kind==='business'?roomProfile(type):null;
  const source=type?.kind==='housing'?'rent':profile?.office?'office':profile?.group??'other';
  if(room.revenue)totals.revenue[source]=(totals.revenue[source]??0)+room.revenue;
  if(room.externalSales&&room.sold)totals.external+=Math.round(room.revenue*room.externalSales/room.sold);
  if(type?.kind==='housing')totals.housing+=room.expense;
  else if(type&&type.kind!=='business')totals.support+=room.expense;
  else if(room.fixedExpense!==undefined){
   totals.fixed+=room.fixedExpense;
   totals.variable+=room.expense-room.fixedExpense;
  }
 }
 totals.revenue.other=(totals.revenue.other??0)+totals.income-Object.values(totals.revenue).reduce((sum,amount)=>sum+amount,0);
 totals.directOther=totals.expenses-totals.utilities-totals.relaxation-totals.fixed-totals.variable-totals.housing-totals.support;
 return totals;
}

export function recordDailyFinance(economy:Economy,report:Report,balance:number){
 economy.history.push({day:report.day,net:report.net,tax:report.tax,balance,finance:reportFinance(report)});
 if(economy.history.length>30)economy.history.shift();
}
