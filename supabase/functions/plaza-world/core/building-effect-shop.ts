import {facilityCatalogPlacement} from './facility-catalog-category.ts';
import type {RoomType} from './catalog.ts';

export const EFFECT_DAYS=3;
export const VISITOR_PROMO_RATE=.20;
export const VISITOR_DISCOUNT=.10;
export const FAST_SERVICE_RATE=.20;
export const FLOOR_VISIT_SHARE=.20;
export const EXTRA_TRUCK_UNITS=5;
export const FAST_REPAIR_RATE=.25;

export const BUILDING_EFFECTS={
 discount:{name:'Voucher Diskon',price:60,icon:'building-effects/voucher_diskon.webp',description:'+20% pengunjung dari halte atau terminal aktif. Pengunjung luar mendapat diskon 10% di satu toko pilihan.'},
 double:{name:'Multiplier Ganda',price:120,icon:'building-effects/multiplier_ganda.webp',description:'Pengunjung dari luar bisa berbelanja di dua toko berbeda dengan anggaran belanja yang sama.'},
 service:{name:'Kupon Layanan Kilat',price:100,icon:'building-effects/kupon_layanan_kilat.webp',description:'+20% kecepatan layanan untuk satu kelompok usaha.'},
 floor:{name:'Kupon Jelajah Lantai',price:70,icon:'building-effects/kupon_jelajah_lantai.webp',description:'Hingga 20% kunjungan dari luar diarahkan ke toko yang bisa dijangkau di lantai pilihan.'},
 truck:{name:'Pasokan Ekstra',price:80,icon:'building-effects/pasokan_ekstra.webp',description:'+5 unit kapasitas pada truk pertama dalam satu pesanan manual.'},
 repair:{name:'Paket Perawatan Cepat',price:140,icon:'inventory-items/umum/kotak_perkakas.webp',description:'Pangkas 25% dari sisa waktu satu perbaikan yang sedang berjalan.'},
} as const;
export type BuildingEffectId=keyof typeof BUILDING_EFFECTS;
export const isBuildingEffect=(value:unknown):value is BuildingEffectId=>typeof value==='string'&&Object.hasOwn(BUILDING_EFFECTS,value);
export type CampaignEffect='discount'|'double'|'service'|'floor';
export type EffectCampaign={fromDay:number;target?:string};
export type BuildingEffectState={items:Partial<Record<BuildingEffectId,number>>;campaigns:Partial<Record<CampaignEffect,EffectCampaign>>};
export function effectStock(state:BuildingEffectState|undefined,id:BuildingEffectId){return state?.items[id]??0;}
export function campaignOn(state:BuildingEffectState|undefined,id:CampaignEffect,day:number){
 const campaign=state?.campaigns[id];
 return campaign&&day>=campaign.fromDay&&day<campaign.fromDay+EFFECT_DAYS?campaign:undefined;
}
export function serviceGroup(room:RoomType){return facilityCatalogPlacement(room).group;}
export function readBuildingEffects(raw:unknown):BuildingEffectState|undefined{
 if(!raw||typeof raw!=='object')return;
 const source=raw as Partial<BuildingEffectState>;
 const state:BuildingEffectState={items:{},campaigns:{}};
 for(const id of Object.keys(BUILDING_EFFECTS) as BuildingEffectId[]){
  const count=source.items?.[id];
  if(typeof count==='number'&&Number.isSafeInteger(count)&&count>0)state.items[id]=count;
 }
 for(const id of ['discount','double','service','floor'] as const){
  const campaign=source.campaigns?.[id];
  if(campaign&&Number.isSafeInteger(campaign.fromDay)&&campaign.fromDay>=0&&
   (campaign.target===undefined||typeof campaign.target==='string'))state.campaigns[id]={fromDay:campaign.fromDay,target:campaign.target};
 }
 return state;
}
