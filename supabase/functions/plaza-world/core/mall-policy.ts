import type {Building} from './building.ts';
import {roomType} from './catalog.ts';
import {roomProfile,type MarketGroup} from './room-profile.ts';

export const MALL_GROUPS={
 food:'Makanan & minuman',daily:'Kebutuhan harian',health:'Kesehatan',services:'Layanan',
 leisure:'Hiburan',shopping:'Pertokoan',luxury:'Gaya hidup premium',
} satisfies Record<MarketGroup,string>;
export const STOCKOUT_MODES={open:'Tetap buka',immediate:'Siaga langsung',hour:'Siaga setelah 1 jam virtual'} as const;
export type StockoutMode=keyof typeof STOCKOUT_MODES;
export const MALL_RESTOCK_LEVELS=[0,5,10,20] as const;
export const MALL_SHIFTS={
 standard:'Jam bawaan toko',
 peak:'11.00–19.00',
 daytime:'08.00–20.00',
 late:'12.00–00.00',
 allDay:'Buka 24 jam',
} as const;
export type MallShift=keyof typeof MALL_SHIFTS;
type MallOverride={stockout?:StockoutMode;agency?:boolean;shift?:MallShift;restock?:boolean;owner?:true};
export type MallRestock={threshold:number;budget:number|null};
export type MallPolicy={
 stockout:StockoutMode;
 restock:MallRestock|null;
 agency:'all'|'none'|MarketGroup;
 shifts:Partial<Record<MarketGroup,MallShift>>;
 units:Partial<Record<string,MallOverride>>;
};
export type MallPolicySchedule={current:MallPolicy;pending?:{day:number;policy:MallPolicy}};
export type StockoutShift={mode:Exclude<StockoutMode,'open'>;emptySince?:number;standby?:boolean;openSeconds:number;cursor:number};

const defaultPolicy:Readonly<MallPolicy>={stockout:'immediate',restock:null,agency:'all',shifts:{},units:{}};
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
export const mallGroup=(value:unknown):value is MarketGroup=>typeof value==='string'&&Object.hasOwn(MALL_GROUPS,value);
export const stockoutMode=(value:unknown):value is StockoutMode=>typeof value==='string'&&Object.hasOwn(STOCKOUT_MODES,value);
export const mallShift=(value:unknown):value is MallShift=>typeof value==='string'&&Object.hasOwn(MALL_SHIFTS,value);
export const mallAgency=(value:unknown):value is MallPolicy['agency']=>value==='all'||value==='none'||mallGroup(value);
export function readMallRestock(value:unknown):MallRestock|undefined{
 const {threshold,budget}=record(value);
 if(typeof threshold!=='number'||!MALL_RESTOCK_LEVELS.some(level=>level===threshold))return;
 if(budget!==null&&(typeof budget!=='number'||!Number.isSafeInteger(budget)||budget<0||budget>1_000_000))return;
 return {threshold,budget};
}
export function readMallOverride(value:unknown):MallOverride|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const {stockout,agency,shift,restock,owner}=record(value);
 if(stockout!==undefined&&!stockoutMode(stockout)||agency!==undefined&&typeof agency!=='boolean'
  ||shift!==undefined&&!mallShift(shift)||restock!==undefined&&typeof restock!=='boolean'||owner!==undefined&&owner!==true)return;
 return {...(stockout!==undefined?{stockout}:undefined),...(agency!==undefined?{agency}:undefined),
  ...(shift!==undefined?{shift}:undefined),...(restock!==undefined?{restock}:undefined),...(owner===true?{owner}:undefined)};
}
function readMallPolicy(value:unknown):MallPolicy{
 const x=record(value),shifts:MallPolicy['shifts']={},units:MallPolicy['units']={};
 for(const [group,shift] of Object.entries(record(x.shifts)))if(mallGroup(group)&&mallShift(shift))shifts[group]=shift;
 for(const [key,raw] of Object.entries(record(x.units))){
  const unit=readMallOverride(raw);
  if(/^-?\d+:-?\d+:[\w-]+$/.test(key)&&unit&&Object.keys(unit).length)units[key]=unit;
 }
 return {stockout:stockoutMode(x.stockout)?x.stockout:'immediate',restock:readMallRestock(x.restock)??null,
  agency:mallAgency(x.agency)?x.agency:'all',shifts,units};
}
export function readMallPolicySchedule(value:unknown):MallPolicySchedule|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const {current,pending}=record(value),edit=record(pending),day=edit.day;
 return {current:readMallPolicy(current),...(typeof day==='number'&&Number.isSafeInteger(day)&&day>0?
  {pending:{day,policy:readMallPolicy(edit.policy)}}:undefined)};
}
export function mallPolicyAt(schedule:MallPolicySchedule|undefined,day:number,agencyOptOut=false):Readonly<MallPolicy>{
 return schedule?.pending&&day>=schedule.pending.day?schedule.pending.policy:
  schedule?.current??(agencyOptOut?{...defaultPolicy,agency:'none'}:defaultPolicy);
}
export function queueMallPolicy(schedule:MallPolicySchedule|undefined,day:number,agencyOptOut:boolean,change:Partial<MallPolicy>):MallPolicySchedule{
 const current=mallPolicyAt(schedule,day,agencyOptOut),effective=day+1;
 const draft=mallPolicyAt(schedule,effective,agencyOptOut);
 return {current,pending:{day:effective,policy:{...draft,...change}}};
}
export function mallUnitPolicy(policy:Readonly<MallPolicy>,key:string,group:MarketGroup){
 const unit=policy.units[key];
 return {stockout:'immediate' as const,agency:unit?.agency??(policy.agency==='all'||policy.agency===group),
  shift:unit?.shift??policy.shifts[group]??'standard',restock:unit?.restock??true,owner:unit?.owner===true};
}
export function starterMallCounter(building:Building){
 const shops=building.rooms.filter(room=>{
  const type=roomType(room.type);
  return type?.kind==='business'&&!roomProfile(type).office;
 });
 return shops.length===1&&shops[0].type==='drink'?shops[0]:undefined;
}
// A second outlet does not end an existing shift. The owner can still serve only one counter.
export function ownerCounter(building:Building,policy:Readonly<MallPolicy>){
 return building.rooms.find(room=>room.type==='drink'&&policy.units[room.f+':'+room.x+':drink']?.owner);
}
export function mallOwnerOperates(building:Building,key:string,policy:Readonly<MallPolicy>){
 const counter=ownerCounter(building,policy);
 return !!counter&&key===`${counter.f}:${counter.x}:${counter.type}`;
}
export function mallOpening(shift:MallShift,base:{start:number;hours:number}){
 switch(shift){
  case 'peak':return {start:11,hours:8};
  case 'daytime':return {start:8,hours:12};
  case 'late':return {start:12,hours:12};
  case 'allDay':return {start:0,hours:24};
  default:return {start:base.start,hours:base.hours};
 }
}

export function trackStockout(shift:StockoutShift,second:number,daySeconds:number,stock:number,scheduled:boolean){
 if(second<=shift.cursor)return shift.standby===true;
 shift.cursor=second;
 if(stock>0)delete shift.emptySince;
 else if(scheduled)shift.emptySince??=second;
 shift.standby=shift.emptySince!==undefined&&second-shift.emptySince>=(shift.mode==='hour'?Math.ceil(daySeconds/24):0);
 if(scheduled&&!shift.standby)shift.openSeconds++;
 return shift.standby;
}
