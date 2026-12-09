import {DEFAULT_RESEARCH_PRICES,type MarketPricing,type ResearchTier} from './market-pricing.ts';
import {nationalRestaurant} from './specialty-stores.ts';
import {facilityCatalogPlacement} from './facility-catalog-category.ts';
import {roomType,type RoomType} from './catalog.ts';
import type {Report} from './economy.ts';

export const BLUEPRINT_FIELDS={
 culinary:{label:'Kuliner',asset:'blueprints/kuliner.webp',source:'Layani pelanggan usaha kuliner atau pangan.'},
 technology:{label:'Teknologi',asset:'blueprints/teknologi.webp',source:'Layani pelanggan usaha teknologi.'},
 entertainment:{label:'Hiburan',asset:'blueprints/hiburan.webp',source:'Layani pelanggan hiburan, gim, buku, atau hobi.'},
 housing:{label:'Hunian',asset:'blueprints/hunian.webp',source:'Miliki unit aktif dengan penghuni.'},
 operations:{label:'Operasional',asset:'blueprints/operasional.webp',source:'Layani pelanggan jasa atau belanja, atau hasilkan pendapatan dengan utilitas beroperasi.'},
} as const;
export type BlueprintField=keyof typeof BLUEPRINT_FIELDS;
export const LEGENDARY_BLUEPRINT={label:'Legendaris',asset:'blueprints/legendaris.webp',source:'Tutup hari dengan laba bersih positif dan kegiatan di sedikitnya tiga bidang.'} as const;
export const BLUEPRINT_DAYS=3, LEGENDARY_BLUEPRINT_DAYS=30;
export type BlueprintRecipe={field?:BlueprintField;ordinary:number;legendary:number};
export interface BlueprintInventory{
 ordinary:Partial<Record<BlueprintField,number>>;
 progress:Partial<Record<BlueprintField,number>>;
 legendary:number;
 legendaryProgress:number;
 lastDay:number;
}
export const emptyBlueprints=():BlueprintInventory=>({ordinary:{},progress:{},legendary:0,legendaryProgress:0,lastDay:0});

function roomField(t:RoomType):BlueprintField|undefined{
 if(t.kind==='housing')return 'housing';
 if(t.kind!=='business')return;
 const {group,section}=facilityCatalogPlacement(t);
 if(group?.id==='food'||group?.id==='groceries')return 'culinary';
 if(group?.id==='tech')return 'technology';
 if(group?.id==='leisure'||['books','hobby-retail','music-retail'].includes(section?.id??''))return 'entertainment';
 return 'operations';
}

export function unitBlueprintRecipe(t:RoomType):(BlueprintRecipe&{field:BlueprintField})|undefined{
 if(nationalRestaurant(t.id))return {field:'culinary',ordinary:t.width===2?5:10,legendary:1};
 const field=roomField(t);
 if(!field||t.width===1)return;
 // Keep small entry points in each field available through ordinary Local research.
 if(t.width===2&&t.id!=='toko2_toko_teh'&&
    ((field!=='technology'&&field!=='entertainment')||['toko2_toko_ponsel','toko2_arena_arkade'].includes(t.id)))return;
 return {field,ordinary:t.width===4?10:t.width===3?8:5,legendary:t.width===4?1:0};
}

export function unitResearchPayment(t:RoomType,complexity:number,pricing?:MarketPricing){
 const standard=unitBlueprintRecipe(t);
 const override=pricing?.researchUnits?.[t.id];
 const tier=override?.tier??(standard?.legendary?'renowned':standard?'intermediate':'basic');
 const price=pricing?.research?.[tier]??DEFAULT_RESEARCH_PRICES[tier];
 let blueprint:BlueprintRecipe|undefined;
 let cost=0;
 if(tier==='basic')cost=override?.local_price??Math.round(price.local_per_tile*t.width*complexity);
 else{
  const byWidth=t.width===4?price.ordinary_width4:t.width===3?price.ordinary_width3:null;
  const ordinary=tier==='exclusive'?0:override?.ordinary_count??byWidth??price.ordinary_count;
  const legendary=tier==='intermediate'?0:override?.legendary_count??price.legendary_count;
  blueprint={field:ordinary?(standard?.field??roomField(t)??'operations'):undefined,ordinary,legendary};
 }
 return {tier,cost,blueprint};
}

export function canUseBlueprints(inventory:BlueprintInventory|undefined,recipe:BlueprintRecipe){
 return (!recipe.ordinary||!!recipe.field&&(inventory?.ordinary[recipe.field]??0)>=recipe.ordinary)
  &&(inventory?.legendary??0)>=recipe.legendary;
}

export function earnBlueprints(inventory:BlueprintInventory,report:Report){
 if(report.day<=inventory.lastDay)return;
 inventory.lastDay=report.day;
 const fields=new Set<BlueprintField>();
 if(report.income>0&&report.utility>0)fields.add('operations');
 for(const [key,activity] of Object.entries(report.rooms)){
  if(activity.sold<=0&&!(activity.occupants>0&&activity.revenue>0))continue;
  const type=roomType(key.split(':')[2]),field=type&&roomField(type);
  if(field)fields.add(field);
 }
 for(const field of fields){
  const days=(inventory.progress[field]??0)+1;
  inventory.progress[field]=days%BLUEPRINT_DAYS;
  if(days===BLUEPRINT_DAYS)inventory.ordinary[field]=(inventory.ordinary[field]??0)+1;
 }
 if(report.net>0&&fields.size>=3){
  inventory.legendaryProgress++;
  if(inventory.legendaryProgress===LEGENDARY_BLUEPRINT_DAYS){
   inventory.legendaryProgress=0;
   inventory.legendary++;
  }
 }
}
