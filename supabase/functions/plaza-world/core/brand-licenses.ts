import {licensedStore} from './specialty-stores.ts';
import type {Game} from './construction.ts';

export const BRAND_CONTRACT_DAYS=7;
const contractLength=BRAND_CONTRACT_DAYS*86_400_000;
export type BrandLicensePeriod={startsAt:number;endsAt:number};
export type BrandLicensePeriods=Partial<Record<string,BrandLicensePeriod>>;
export type BrandContract=BrandLicensePeriod&{room:string;district:number;owner:string;joinedAt?:number};
export type BrandLicenseView={room:string;status:'available'|'yours'|'taken'|'lineTaken';endsAt?:number};

interface LicenseOwner{id:string;district:number;joinedAt?:number}
function isHolder(contract:BrandContract,owner:LicenseOwner){
 return contract.owner===owner.id&&contract.joinedAt===owner.joinedAt;
}

export function licenseView(contracts:readonly BrandContract[],owner:LicenseOwner,room:string,now:number):BrandLicenseView{
 const active=contracts.filter(contract=>contract.district===owner.district&&contract.endsAt>now);
 const occupied=active.find(contract=>contract.room===room);
 if(occupied)return {room,status:isHolder(occupied,owner)?'yours':'taken',endsAt:occupied.endsAt};
 const line=licensedStore(room)?.line;
 const sameLine=active.find(contract=>isHolder(contract,owner)&&licensedStore(contract.room)?.line===line);
 if(sameLine)return {room,status:'lineTaken',endsAt:sameLine.endsAt};
 return {room,status:'available'};
}

export function createBrandContract(owner:LicenseOwner,room:string,now:number):BrandContract{
 return {room,district:owner.district,owner:owner.id,joinedAt:owner.joinedAt,startsAt:now,endsAt:now+contractLength};
}

export function hasBrandLicense(periods:BrandLicensePeriods|undefined,room:string,at:number){
 const period=periods?.[room];
 return !!period&&period.startsAt<=at&&at<period.endsAt;
}

export function brandBuildProblem(game:Game,periods:BrandLicensePeriods|undefined,room:string,at:number){
 if(!licensedStore(room))return;
 if(!hasBrandLicense(periods,room,at))return 'Kontrak jenama aktif diperlukan.';
 if(game.building.rooms.some(r=>r.type===room)||game.jobs.some(job=>job.target.kind==='room'&&job.target.type===room))
  return 'Satu kontrak mencakup satu gerai, termasuk yang sedang dibangun.';
}
