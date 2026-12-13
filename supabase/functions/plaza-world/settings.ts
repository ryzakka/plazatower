import type {MarketPricing} from './core/market-pricing.ts';
import type {SupabaseClient} from 'npm:@supabase/supabase-js@2.49.0';
import {BASE_EXCHANGE_RATE} from './core/currency.ts';
import {readMobilityPolicy} from './core/district-mobility.ts';
import {readEconomicPolicy, type EconomicPolicy} from './core/economic-policy.ts';
import {DISTRICTS, PENDAR_DISTRICT, parseOpenDistricts, type World} from './core/world.ts';

function legacyGameSettings(get:(key:string)=>string|undefined){
 const mobility=readMobilityPolicy(get);
 return {
  chat_enabled:get('PLAZA_CHAT_ENABLED')==='true',
  chat_mode:get('PLAZA_CHAT_MODE')==='direct'?'direct' as const:'review' as const,
  mobility_enabled:mobility.enabled,
  npc_density:mobility.density,
  mobility_history_days:mobility.historyDays,
  supply_enabled:get('PLAZA_SUPPLY_ENABLED')!=='false',
  live_sales_enabled:get('PLAZA_LIVE_SALES')!=='false',
  customer_experience_enabled:get('PLAZA_CUSTOMER_EXPERIENCE')!=='false',
 };
}

interface EconomyRow {
 purchasing_power:number;
 construction_cost:number;
 operating_cost:number;
 service_capacity:number;
 population_growth:number;
 tax_rate:number;
 base_exchange_rate?:number;
 updated_at:string;
}

interface Snapshot {
 pricing?:MarketPricing;
 world:{revision:number;state:World}|null;
 game:ReturnType<typeof legacyGameSettings>|null;
 economy:EconomyRow|null;
 districts:{district_id:number;registration_open:boolean}[];
}

async function settingsSnapshot(admin:SupabaseClient){
 const {data,error}=await admin.rpc('plaza_read_world_settings_v1');
 if(error)throw error;
 return data as Snapshot;
}

export async function readWorldSettings(admin:SupabaseClient){
 let snapshot=await settingsSnapshot(admin);
 const previousDistricts=snapshot.districts;
 if(snapshot.game&&snapshot.economy&&previousDistricts.length===PENDAR_DISTRICT
   &&previousDistricts.every((district,id)=>district.district_id===id)){
  // Seed the new row on the new server so applying the schema alone can leave the old server running.
  const {error}=await admin.from('district_settings').upsert({
   district_id:PENDAR_DISTRICT,district_name:DISTRICTS[PENDAR_DISTRICT].name,registration_open:true,
  },{onConflict:'district_id',ignoreDuplicates:true});
  if(error)throw error;
  snapshot=await settingsSnapshot(admin);
 }
 const {world,game,economy,districts,pricing}=snapshot;
 if(!game&&!economy&&!districts.length)return;
 if(!game||!economy||districts.length!==DISTRICTS.length||districts.some((district,id)=>district.district_id!==id))
  throw Error('Pengaturan Plaza Tower tidak lengkap.');
 const updatedAt=Date.parse(economy.updated_at);
 if(!Number.isFinite(updatedAt))throw Error('Waktu perubahan pengaturan ekonomi tidak valid.');
 const policy:EconomicPolicy={
  purchasingPower:economy.purchasing_power,
  constructionCost:economy.construction_cost,
  operatingCost:economy.operating_cost,
  serviceCapacity:economy.service_capacity,
  populationGrowth:economy.population_growth,
  taxRate:economy.tax_rate,
 };
 return {
  world,game,pricing,economy:{policy,updatedAt,baseExchangeRate:economy.base_exchange_rate??BASE_EXCHANGE_RATE},
  openDistricts:districts.filter(district=>district.registration_open).map(district=>district.district_id),
 };
}

export async function seedWorldSettings(admin:SupabaseClient,get:(key:string)=>string|undefined){
 const economy=readEconomicPolicy(get);
 const openDistricts=parseOpenDistricts(get('PLAZA_OPEN_DISTRICTS'));
 const {error}=await admin.rpc('plaza_seed_settings_v1',{
  initial_game:legacyGameSettings(get),
  initial_economy:{
   purchasing_power:economy.purchasingPower,
   construction_cost:economy.constructionCost,
   operating_cost:economy.operatingCost,
   service_capacity:economy.serviceCapacity,
   population_growth:economy.populationGrowth,
   tax_rate:economy.taxRate,
   base_exchange_rate:BASE_EXCHANGE_RATE,
  },
  initial_districts:DISTRICTS.map(({name},id)=>({
   district_id:id,district_name:name,registration_open:openDistricts.includes(id),
  })),
 });
 if(error)throw error;
}
