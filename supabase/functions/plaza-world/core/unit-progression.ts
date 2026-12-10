import type {BuildingPermit} from './building-permits.ts';
import {roomType} from './catalog.ts';
import type {Report} from './economy.ts';
import {roomProfile} from './room-profile.ts';

export const MALL_STARTER_BUSINESSES:ReadonlySet<string>=new Set([
 'drink','pharmacy','toko1_kios_roti','toko1_kios_buah','toko1_kios_buku',
 'toko1_kios_alat_tulis','toko1_kios_aksesori','toko1_kios_kosmetik','toko1_kedai_es_krim','restaurant',
]);
export const HOUSING_STARTER_BUSINESSES:ReadonlySet<string>=new Set(['grocery','toko1_kios_umum']);
export const MALL_FOOD_COURT='toko3_food_court';
export const HOUSING_MINIMARKET='toko2_minimarket';
export const UNIT_MILESTONES={mall:MALL_FOOD_COURT,housing:HOUSING_MINIMARKET} as const;

const milestones={
 [MALL_FOOD_COURT]:{required:2,label:'Dua jenis gerai kuliner bertransaksi pada hari virtual yang sama',research:true},
 [HOUSING_MINIMARKET]:{required:10,label:'Pernah mencapai 10 penghuni',research:false},
} as const;

export function unitMilestone(id:string,permit?:BuildingPermit){
 if(permit==='mall'&&id===MALL_FOOD_COURT)return milestones[MALL_FOOD_COURT];
 if(permit==='housing'&&id===HOUSING_MINIMARKET)return milestones[HOUSING_MINIMARKET];
}

export function unitMilestoneProgress(id:string,report:Report|null|undefined){
 if(!report)return 0;
 if(id===HOUSING_MINIMARKET)return report.population;
 if(id!==MALL_FOOD_COURT)return 0;
 const categories=new Set<string>();
 for(const [key,unit] of Object.entries(report.rooms)){
  if(!(unit.sold>0))continue;
  const type=roomType(key.split(':')[2]);
  if(type?.kind!=='business')continue;
  const profile=roomProfile(type);
  if(profile.group==='food')categories.add(profile.key);
 }
 return categories.size;
}
