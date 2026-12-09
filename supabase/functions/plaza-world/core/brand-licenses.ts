import {DEFAULT_BRAND_PRICE,type BrandPrice} from './market-pricing.ts';
import {licensedStore} from './specialty-stores.ts';
import type {Room} from './building.ts';
import type {Game} from './construction.ts';

export const BRAND_CONTRACT_DAYS=7;
export const BRAND_BUILD_HOURS=48;
export const BRAND_DEPOSIT_G=DEFAULT_BRAND_PRICE.deposit_g;
export const BRAND_MISSED_BUILD_G=DEFAULT_BRAND_PRICE.missed_build_g;
export const BRAND_AD_SHARE=.25;
export const BRAND_VIRTUAL_DEFAULTS={warning:3,build:12,ready:3};
const contractLength=BRAND_CONTRACT_DAYS*86_400_000;
export type PartnershipTerms={deposit:number;support:number;bonus:number;target:number;missedBuildG?:number;targetOnly?:true;schedule?:{dayMs:number;warning:number;build:number;ready:number}};
export type Partnership={terms:PartnershipTerms;buildBy:number;warnedAt?:number;builtAt?:number;readyBy?:number;adDirected?:number;adSales?:number;openedAt?:number;outlet?:string;sold:number;bonusPaidAt?:number};
export type BrandLicensePeriod={startsAt:number;endsAt:number;partnership?:Partnership};
export type BrandLicensePeriods=Partial<Record<string,BrandLicensePeriod>>;
export type BrandContract={startsAt:number;endsAt:number;room:string;district:number;owner:string;joinedAt?:number};
export type PartnershipOutcome={endedAt:number;kind:'missedBuild'|'partial'|'met';sold:number;target:number;refund:number;bonus:number;adDirected?:number;adSales?:number};
export type BrandStoryEvent={room:string;stage:'signed'|'warning'|'ready'|'opened'|'bonus'|'ended';text:string};
export type BrandLicenseView={
 room:string;status:'available'|'yours'|'taken'|'lineTaken';endsAt?:number;
 terms?:PartnershipTerms;partnership?:Partnership;outcome?:PartnershipOutcome;
};

interface LicenseOwner{id:string;district:number;joinedAt?:number}
export function isBrandHolder(contract:BrandContract,owner:LicenseOwner){
 return contract.owner===owner.id&&contract.joinedAt===owner.joinedAt;
}

export function licenseView(contracts:readonly BrandContract[],owner:LicenseOwner,room:string,now:number):BrandLicenseView{
 const active=contracts.filter(contract=>contract.district===owner.district&&contract.endsAt>now);
 const occupied=active.find(contract=>contract.room===room);
 if(occupied)return {room,status:isBrandHolder(occupied,owner)?'yours':'taken',endsAt:occupied.endsAt};
 const line=licensedStore(room)?.line;
 const sameLine=active.find(contract=>isBrandHolder(contract,owner)&&licensedStore(contract.room)?.line===line);
 if(sameLine)return {room,status:'lineTaken',endsAt:sameLine.endsAt};
 return {room,status:'available'};
}

export function partnershipTerms(material:number,capacity:number,demand:number,hasOutlet:boolean,price:BrandPrice=DEFAULT_BRAND_PRICE,dayMs?:number):PartnershipTerms{
 const build=price.build_virtual_days??BRAND_VIRTUAL_DEFAULTS.build;
 const schedule=dayMs?{dayMs,build,warning:Math.min(build-1,price.warn_virtual_days??BRAND_VIRTUAL_DEFAULTS.warning),ready:price.ready_virtual_days??BRAND_VIRTUAL_DEFAULTS.ready}:undefined;
 const target=Math.min(300,Math.max(60,Math.round(capacity*.9+8*Math.sqrt(demand))));
 return {
  deposit:price.deposit_g,missedBuildG:Math.min(price.missed_build_g,price.deposit_g),targetOnly:true,
  support:hasOutlet?0:Math.floor(material*price.support_percent/100),
  bonus:price.bonus_local??Math.floor(material*price.bonus_percent/100),target,...(schedule?{schedule}:undefined),
 };
}

export function samePartnershipTerms(value:unknown,terms:PartnershipTerms){
 if(!value||typeof value!=='object')return false;
 const quote=value as Partial<PartnershipTerms>;
 return quote.deposit===terms.deposit&&quote.support===terms.support&&quote.bonus===terms.bonus&&quote.target===terms.target
  &&quote.missedBuildG===terms.missedBuildG&&quote.targetOnly===terms.targetOnly
  &&quote.schedule?.dayMs===terms.schedule?.dayMs&&quote.schedule?.warning===terms.schedule?.warning
  &&quote.schedule?.build===terms.schedule?.build&&quote.schedule?.ready===terms.schedule?.ready;
}

export function createBrandPartnership(owner:LicenseOwner,room:string,now:number,terms:PartnershipTerms){
 const buildBy=now+(terms.schedule?terms.schedule.build*terms.schedule.dayMs:BRAND_BUILD_HOURS*3_600_000);
 const period:BrandLicensePeriod={startsAt:now,endsAt:buildBy,partnership:{terms,buildBy,sold:0}};
 const contract:BrandContract={room,district:owner.district,owner:owner.id,joinedAt:owner.joinedAt,startsAt:now,endsAt:buildBy};
 return {contract,period};
}

const outletKey=(room:Room)=>`${room.f}:${room.x}:${room.type}`;
export function openBrandOutlet(contract:BrandContract,period:BrandLicensePeriod,room:Room,at:number){
 const partnership=period.partnership;
 if(!partnership||partnership.openedAt!==undefined||at<period.startsAt||at>(partnership.readyBy??partnership.buildBy))return false;
 partnership.openedAt=at;
 partnership.outlet=outletKey(room);
 period.endsAt=contract.endsAt=at+contractLength;
 return true;
}

export function partnershipOutcome(period:BrandLicensePeriod,endedAt=period.endsAt):PartnershipOutcome|undefined{
 const p=period.partnership;
 if(!p)return;
 const {target,deposit,bonus,missedBuildG=BRAND_MISSED_BUILD_G,targetOnly}=p.terms;
 if(p.openedAt===undefined)return {endedAt,kind:'missedBuild',sold:0,target,refund:Math.max(0,deposit-missedBuildG),bonus:0};
 const met=p.sold>=target;
 return {endedAt,kind:met?'met':'partial',sold:p.sold,target,refund:deposit,bonus:met?bonus:targetOnly?0:Math.floor(bonus*p.sold/target),adDirected:p.adDirected,adSales:p.adSales};
}

export function hasBrandLicense(periods:BrandLicensePeriods|undefined,room:string,at:number){
 const period=periods?.[room];
 return !!period&&period.startsAt<=at&&at<period.endsAt;
}

export function operatingPartnership(periods:BrandLicensePeriods|undefined,room:Room,at:number){
 const partnership=periods?.[room.type]?.partnership;
 if(partnership&&partnership.openedAt!==undefined&&partnership.openedAt<=at
  &&partnership.outlet===outletKey(room)&&hasBrandLicense(periods,room.type,at))return partnership;
}

export function brandCanOperate(periods:BrandLicensePeriods|undefined,room:Room,at:number){
 return periods?.[room.type]?.partnership?!!operatingPartnership(periods,room,at):hasBrandLicense(periods,room.type,at);
}

export function brandAds(periods:BrandLicensePeriods|undefined,at:number){
 return Object.keys(periods??{}).filter(room=>licensedStore(room)&&hasBrandLicense(periods,room,at));
}

export function recordBrandSales(periods:BrandLicensePeriods|undefined,room:Room,at:number,sales:number,directed=0,adSales=0){
 const partnership=operatingPartnership(periods,room,at);
 if(partnership){
  partnership.sold+=sales;
  if(directed)partnership.adDirected=(partnership.adDirected??0)+directed;
  if(adSales)partnership.adSales=(partnership.adSales??0)+adSales;
 }
}

export function brandMaterialSupport(periods:BrandLicensePeriods|undefined,room:string,material:number,at:number){
 const partnership=periods?.[room]?.partnership;
 return partnership&&partnership.openedAt===undefined&&hasBrandLicense(periods,room,at)
  ?Math.min(material,partnership.terms.support):0;
}

export function brandBuildProblem(game:Game,periods:BrandLicensePeriods|undefined,room:string,at:number){
 if(!licensedStore(room))return;
 if(!hasBrandLicense(periods,room,at))return 'Kontrak jenama aktif diperlukan.';
 if(periods?.[room]?.partnership?.openedAt!==undefined||game.building.rooms.some(r=>r.type===room)
  ||game.jobs.some(job=>job.target.kind==='room'&&job.target.type===room))
  return 'Satu kontrak mencakup satu gerai, termasuk yang sedang dibangun.';
}
