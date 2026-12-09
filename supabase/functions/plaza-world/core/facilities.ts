import type {RoomType} from './catalog.ts';
export const CITY_STOP='util_halte_kota', BUS_TERMINAL='util_terminal_kecil', LARGE_TERMINAL='util_terminal_besar', TICKET_OFFICE='util_stasiun_kota';
export const LEFT_TRANSIT_EDGE=-4;
export const TRANSIT_PLOTS=[{type:BUS_TERMINAL,x:LEFT_TRANSIT_EDGE,f:0,cost:25_000},{type:CITY_STOP,x:-2,f:0,cost:15_000}] as const;
export const isBusTerminal=(type:string)=>type===BUS_TERMINAL||type===LARGE_TERMINAL;
export function transitWingSlot(type:string){
 if(type===CITY_STOP)return -2;
 if(isBusTerminal(type))return LEFT_TRANSIT_EDGE;
}
export const transitWingRoom=(r:{type:string;x:number;f:number})=>r.f===0&&r.x<0&&r.x===transitWingSlot(r.type);
export const transitWingSlotAt=(x:number,f:number)=>f===0&&x>=LEFT_TRANSIT_EDGE&&x<0?Math.floor(x/2)*2:undefined;
export const transitPlot=(type:unknown)=>TRANSIT_PLOTS.find(plot=>plot.type===type);
export function transitDescription(type:string){
 if(type===CITY_STOP)return 'Halte angkot dan tram di trotoar kiri. Membuka kunjungan pembeli dari luar gedung.';
 if(type===BUS_TERMINAL)return 'Terminal bus di sayap kiri. Tingkatkan hingga level 3 untuk membuka Terminal Besar.';
 if(type===LARGE_TERMINAL)return 'Terminal bus dengan dua tempat berhenti. Dibuka dari Terminal Kecil level 3.';
 if(type===TICKET_OFFICE)return 'Loket di L1 untuk perjalanan penghuni dan pekerja menuju Stasiun Induk distrik.';
}
export function externalCapacity(type:string,level:number){
 if(type===CITY_STOP)return 4+(level-1)*2;
 if(type===BUS_TERMINAL)return 6+(level-1)*3;
 if(type===LARGE_TERMINAL)return 18;
 return 0;
}
export function externalRate(type:string,level:number){
 if(type===CITY_STOP)return 15+(level-1)*5;
 if(type===BUS_TERMINAL)return 25+(level-1)*10;
 if(type===LARGE_TERMINAL)return 60;
 return 0;
}
export type FacilityProfile={kind:'storage'|'loading'|'transit';label:string;units:number;daily:number;power:number;water:number;groundOnly?:boolean};
export const FACILITIES:Readonly<Record<string,FacilityProfile>>={
 toko1_gudang:{kind:'storage',label:'Penyimpanan barang',units:4,daily:8,power:1,water:0},
 toko2_gudang:{kind:'storage',label:'Penyimpanan barang',units:10,daily:16,power:2,water:0},
 toko4_gudang_besar:{kind:'storage',label:'Penyimpanan barang',units:20,daily:30,power:3,water:0},
 util_loading_dock:{kind:'loading',label:'Distribusi barang',units:16,daily:18,power:3,water:0,groundOnly:true},
 [CITY_STOP]:{kind:'transit',label:'Angkot dan tram',units:2,daily:8,power:1,water:0,groundOnly:true},
 [TICKET_OFFICE]:{kind:'transit',label:'Akses Stasiun Induk',units:5,daily:24,power:4,water:1,groundOnly:true},
 [BUS_TERMINAL]:{kind:'transit',label:'Bus',units:3,daily:14,power:2,water:1,groundOnly:true},
 [LARGE_TERMINAL]:{kind:'transit',label:'Bus · dua tempat berhenti',units:6,daily:30,power:5,water:1,groundOnly:true},
};
export const facility=(t:RoomType)=>FACILITIES[t.id];
export const goodsFamily=(family:string)=>['bakery','drink','dining','fresh','grocery','pharmacy','electronics','fashion','luxury','retail','vending'].includes(family);
export const facilityUnits=(p:FacilityProfile,level:number)=>Math.round(p.units*(1+(level-1)*.5));
export const facilityEffects=(storage:number,loading:number,transit:number,goodsBlocks:number)=>({storage,loading,transit,goodsBlocks,discount:goodsBlocks?Math.min(.12,.08*Math.min(1,storage/goodsBlocks)+.04*Math.min(1,loading/goodsBlocks)):0,accessBonus:Math.min(8,transit)});
export const utilityScale=(id:string)=>({toko1_ruang_kelistrikan:.8,util_depo_sampah:1.15,util_incinerator:1.5,util_pusat_daur_ulang:1.35}[id as 'toko1_ruang_kelistrikan'|'util_depo_sampah'|'util_incinerator'|'util_pusat_daur_ulang']??1);
