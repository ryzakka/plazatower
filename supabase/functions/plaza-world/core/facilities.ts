import type {RoomType} from './catalog.ts';
// Initial balance: support facilities do not create population, revenue or district visitors.
export type FacilityProfile={kind:'storage'|'loading'|'transit';label:string;units:number;daily:number;power:number;water:number;groundOnly?:boolean};
export const FACILITIES:Readonly<Record<string,FacilityProfile>>={
 toko1_gudang:{kind:'storage',label:'Penyimpanan barang',units:4,daily:8,power:1,water:0},
 toko2_gudang:{kind:'storage',label:'Penyimpanan barang',units:10,daily:16,power:2,water:0},
 util_loading_dock:{kind:'loading',label:'Distribusi barang',units:16,daily:18,power:3,water:0,groundOnly:true},
 util_halte_kota:{kind:'transit',label:'Akses pejalan kaki',units:2,daily:8,power:1,water:0,groundOnly:true},
 util_stasiun_kota:{kind:'transit',label:'Akses angkutan',units:5,daily:24,power:4,water:1,groundOnly:true},
 util_terminal_kecil:{kind:'transit',label:'Akses angkutan',units:3,daily:14,power:2,water:1,groundOnly:true},
 util_terminal_besar:{kind:'transit',label:'Akses angkutan',units:6,daily:30,power:5,water:1,groundOnly:true},
};
export const facility=(t:RoomType)=>FACILITIES[t.id];
export const goodsFamily=(family:string)=>['bakery','drink','dining','fresh','grocery','pharmacy','electronics','fashion','luxury','retail','vending'].includes(family);
export const facilityUnits=(p:FacilityProfile,level:number)=>Math.round(p.units*(1+(level-1)*.5));
export const facilityEffects=(storage:number,loading:number,transit:number,goodsBlocks:number)=>({storage,loading,transit,goodsBlocks,discount:goodsBlocks?Math.min(.12,.08*Math.min(1,storage/goodsBlocks)+.04*Math.min(1,loading/goodsBlocks)):0,accessBonus:Math.min(8,transit)});
export const utilityScale=(id:string)=>({toko1_ruang_kelistrikan:.8,util_depo_sampah:1.15,util_incinerator:1.5,util_pusat_daur_ulang:1.35}[id as 'toko1_ruang_kelistrikan'|'util_depo_sampah'|'util_incinerator'|'util_pusat_daur_ulang']??1);
