import type {BuildingEffectId} from './building-effect-shop.ts';
import type {PackSize} from './pack-catalog.ts';
import type {BrandLine} from './specialty-stores.ts';

export const RESEARCH_TIERS={
 basic:'Biasa',intermediate:'Menengah',renowned:'Terkenal',exclusive:'Eksklusif',
} as const;
export type ResearchTier=keyof typeof RESEARCH_TIERS;
export const MANAGER_RANKS={
 uncertified:'Belum Bersertifikat',junior:'Tersertifikat Junior',senior:'Tersertifikat Senior',expert:'Ahli',
} as const;
export type ManagerRank=keyof typeof MANAGER_RANKS;
export const MANAGER_BASE_G:Record<ManagerRank,number>={uncertified:10,junior:12,senior:14,expert:18};

export const PREMIUM_PACKAGES=[
 {id:'tier-1',coins:1000,rupiah:3000},
 {id:'tier-2',coins:2000,rupiah:5000},
 {id:'tier-3',coins:5000,rupiah:8000},
 {id:'tier-4',coins:10000,rupiah:12500},
 {id:'tier-5',coins:50000,rupiah:50000},
 {id:'tier-6',coins:500000,rupiah:250000},
] as const;
export type PremiumPackId=(typeof PREMIUM_PACKAGES)[number]['id'];
export type PremiumPrice={coins:number;rupiah:number;visible:boolean};

export type ResearchTierPrice={local_per_tile:number;upgrade_local_per_level:number;ordinary_count:number;ordinary_width3:number|null;ordinary_width4:number|null;legendary_count:number};
export type ResearchOverride={tier:ResearchTier|null;local_price:number|null;ordinary_count:number|null;legendary_count:number|null;global_price?:number|null};
export const DEFAULT_RESEARCH_PRICES:Record<ResearchTier,ResearchTierPrice>={
 basic:{local_per_tile:1500,upgrade_local_per_level:3000,ordinary_count:0,ordinary_width3:null,ordinary_width4:null,legendary_count:0},
 intermediate:{local_per_tile:0,upgrade_local_per_level:0,ordinary_count:5,ordinary_width3:8,ordinary_width4:null,legendary_count:0},
 renowned:{local_per_tile:0,upgrade_local_per_level:0,ordinary_count:5,ordinary_width3:null,ordinary_width4:10,legendary_count:1},
 exclusive:{local_per_tile:0,upgrade_local_per_level:0,ordinary_count:0,ordinary_width3:null,ordinary_width4:null,legendary_count:1},
};

export type BrandPrice={deposit_g:number;missed_build_g:number;support_percent:number;bonus_percent:number;bonus_local:number|null;warn_virtual_days?:number;build_virtual_days?:number;ready_virtual_days?:number};
export const DEFAULT_BRAND_PRICE:BrandPrice={deposit_g:2,missed_build_g:1,support_percent:25,bonus_percent:15,bonus_local:null};

export type MarketPricing={
 research?:Partial<Record<ResearchTier,ResearchTierPrice>>;
 researchUnits?:Record<string,ResearchOverride>;
 constructionUnits?:Record<string,number>;
 landPermitFees?:Record<string,number>;
 premium?:Partial<Record<PremiumPackId,PremiumPrice>>;
 effects?:Partial<Record<BuildingEffectId,number>>;
 managers?:Partial<Record<ManagerRank,number>>;
 packs?:Partial<Record<PackSize,number>>;
 brandCategories?:Partial<Record<BrandLine,BrandPrice>>;
 brands?:Record<string,Partial<BrandPrice>>;
};
