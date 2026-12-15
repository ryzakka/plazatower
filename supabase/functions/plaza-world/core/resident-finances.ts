import type {CustomerClass} from './customer-queue.ts';
import type {PeopleMember,Resident} from './people.ts';
import type {RoomType} from './catalog.ts';
import {roomProfile} from './room-profile.ts';
import type {HousingLease} from './housing-policy.ts';

export type ResidentFinance={
 bank:number;cash:number;salary:number;rentPaid:number;
 period:number;bankHeld:number;cashHeld:number;
 familyGiven?:number;familyReceived?:number;
 rentDue?:number;feesDue?:number;feesPaid?:number;arrears?:number;arrearsDays?:number;arrearsPaid?:number;
};
type HousingInvoice={fees:number;lease:HousingLease;renewalArrearsPaid?:number};
export type ResidentPurchase={resident:string;origin?:string;redirectVisitHour?:number;period:number;cls:CustomerClass;cash:number;bank:number;state?:'paid'|'released'};
export type ResidentAccounts=Map<string,ResidentFinance>;

export function residentWage(room:RoomType){
 const profile=roomProfile(room);
 if(profile.office)return 128;
 return {food:96,daily:96,health:142,services:114,leisure:108,shopping:110,luxury:145}[profile.group];
}
export function residentAccounts(members:PeopleMember[]):ResidentAccounts{
 return new Map(members.flatMap(member=>(member.economy.people?.residents??[]).flatMap(person=>person.finance?[[person.id,person.finance] as const]:[])));
}
export function readResidentFinance(value:unknown):value is ResidentFinance{
 if(!value||typeof value!=='object')return false;
 const f=value as ResidentFinance;
 return [f.bank,f.cash,f.salary,f.rentPaid,f.period,f.bankHeld,f.cashHeld,f.familyGiven??0,f.familyReceived??0,f.rentDue??0,f.feesDue??0,f.feesPaid??0,f.arrears??0,f.arrearsDays??0,f.arrearsPaid??0]
  .every(n=>Number.isSafeInteger(n)&&n>=0)&&f.bankHeld<=f.bank&&f.cashHeld<=f.cash;
}

function collect(f:ResidentFinance,amount:number){
 const bank=Math.min(f.bank-f.bankHeld,amount),cash=Math.min(f.cash-f.cashHeld,amount-bank);
 f.bank-=bank;f.cash-=cash;
 return bank+cash;
}
function collectOverdueRent(f:ResidentFinance,lease:HousingLease){
 const debt=f.arrears??0;
 if(!debt||(f.arrearsDays??0)<=lease.grace)return 0;
 const installment=Math.max(1,Math.ceil(lease.rent*.25));
 const paid=collect(f,lease.installments?Math.min(debt,installment):debt);
 f.arrears=debt-paid;
 if(!f.arrears)f.arrearsDays=0;
 return paid;
}

export function settleRenewalArrears(person:Resident,period:number,lease:HousingLease){
 const f=person.finance;
 if(!f||f.period>=period)return {paid:0,blocksRenewal:false};
 const paid=collectOverdueRent(f,lease);
 const overdue=(f.arrearsDays??0)>lease.grace;
 return {paid,blocksRenewal:overdue&&(!lease.installments||!paid)};
}

export function openResidentPeriod(person:Resident,period:number,salary:number,rent:number,startingBudget:number,invoice?:HousingInvoice){
 const starter=Math.max(1,Math.round(startingBudget));
 const f=person.finance??={bank:starter*3+rent*3,cash:starter,salary:0,rentPaid:0,period:0,bankHeld:0,cashHeld:0};
 if(f.period>=period)return f;
 f.period=period;
 delete f.familyGiven;delete f.familyReceived;
 f.bankHeld=f.cashHeld=0;
 f.salary=salary;
 f.bank+=salary;
 f.rentDue=rent;
 f.feesDue=invoice?.fees;
 f.rentPaid=collect(f,rent);
 if(invoice){
  f.feesPaid=collect(f,invoice.fees);
  const missed=rent-f.rentPaid+invoice.fees-f.feesPaid;
  f.arrearsPaid=invoice.renewalArrearsPaid??collectOverdueRent(f,invoice.lease);
  f.arrears=(f.arrears??0)+missed;
  f.arrearsDays=f.arrears?(f.arrearsDays??0)+1:0;
 }
 // Residents bring a basic amount of cash from their own account before the first outing.
 const pocket=Math.min(f.bank,Math.max(0,Math.round(starter*.32)-f.cash));
 f.bank-=pocket;
 f.cash+=pocket;
 return f;
}
export const residentAvailable=(f:ResidentFinance)=>f.cash+f.bank-f.cashHeld-f.bankHeld;
// Both invoices have been charged. Cover only today's unpaid rent and fees, keeping
// the giver's next housing bill and any reserved shopping funds intact.
export function supportHousehold(giver:ResidentFinance,receiver:ResidentFinance){
 if(giver===receiver||giver.period!==receiver.period||giver.arrears||giver.familyGiven||receiver.familyReceived)return;
 const reserve=(giver.rentDue??0)+(giver.feesDue??0);
 const rent=Math.max(0,(receiver.rentDue??0)-receiver.rentPaid);
 const fees=Math.max(0,(receiver.feesDue??0)-(receiver.feesPaid??0));
 const due=Math.min(rent+fees,receiver.arrears??0,residentAvailable(giver)-reserve);
 if(due<=0)return;
 const paid=collect(giver,due);
 giver.familyGiven=receiver.familyReceived=paid;
 receiver.rentPaid+=Math.min(paid,rent);
 receiver.feesPaid=(receiver.feesPaid??0)+Math.max(0,paid-rent);
 receiver.arrears=(receiver.arrears??0)-paid;
 if(!receiver.arrears)receiver.arrearsDays=0;
}
export function reserveResidentPurchase(person:Resident,cls:CustomerClass,price:number):ResidentPurchase|undefined{
 const f=person.finance;
 if(!f||residentAvailable(f)<price)return;
 const cash=Math.min(price,f.cash-f.cashHeld),bank=price-cash;
 f.cashHeld+=cash;
 f.bankHeld+=bank;
 return {resident:person.id,period:f.period,cls,cash,bank};
}
function funded(accounts:ResidentAccounts,purchase:ResidentPurchase){
 const f=accounts.get(purchase.resident);
 return !purchase.state&&f?.period===purchase.period&&f.cashHeld>=purchase.cash&&f.bankHeld>=purchase.bank?f:undefined;
}
export function releaseResidentPurchase(accounts:ResidentAccounts,purchase:ResidentPurchase){
 const f=funded(accounts,purchase);
 if(!f)return;
 f.cashHeld-=purchase.cash;
 f.bankHeld-=purchase.bank;
 purchase.state='released';
}
export function withdrawResidentPurchase(accounts:ResidentAccounts,purchase:ResidentPurchase){
 const f=funded(accounts,purchase);
 if(!f)return false;
 f.bank-=purchase.bank;
 f.bankHeld-=purchase.bank;
 f.cash+=purchase.bank;
 f.cashHeld+=purchase.bank;
 purchase.cash+=purchase.bank;
 purchase.bank=0;
 return true;
}
export function payResidentPurchase(accounts:ResidentAccounts,purchase:ResidentPurchase,price:number){
 const f=funded(accounts,purchase);
 if(!f||purchase.bank!==0||purchase.cash!==price)return false;
 f.cash-=purchase.cash;
 f.cashHeld-=purchase.cash;
 purchase.state='paid';
 return true;
}
