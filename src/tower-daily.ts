import {permitForUnit,type BuildingPermit} from './building-permits';
import {roomType} from './catalog';
import type {Economy,Report} from './economy';
import {roomProfile} from './room-profile';

export type TowerDailyAction='housing'|'market'|'stock';

function dailyMetrics(report:Report){
 const homes=Object.entries(report.rooms).filter(([key])=>roomType(key.split(':')[2])?.kind==='housing').map(([,room])=>room);
 const shops=Object.entries(report.rooms).filter(([key])=>{
  const type=roomType(key.split(':')[2]);
  return type&&permitForUnit(type.id)==='mall'&&!roomProfile(type).office;
 }).map(([,room])=>room);
 const stores=Object.entries(report.supply?.stores??{}).filter(([key,store])=>permitForUnit(key.split(':')[2])==='mall'&&store.target>0).map(([,store])=>store);
 const queues=shops.flatMap(shop=>shop.customerQueue?[shop.customerQueue]:[]);
 return {
  residents:homes.reduce((total,home)=>total+home.occupants,0),
  housingCapacity:homes.reduce((total,home)=>total+home.capacity,0),
  rent:homes.reduce((total,home)=>total+home.revenue,0),
  satisfaction:report.satisfaction,
  sales:shops.reduce((total,shop)=>total+shop.sold,0),
  salesCapacity:shops.reduce((total,shop)=>total+shop.capacity,0),
  stores:stores.length,
  stockedSales:stores.reduce((total,store)=>total+store.sold,0),
  stockouts:stores.filter(store=>store.outOfStock).length,
  queue:queues.length?{
   arrived:queues.reduce((total,queue)=>total+queue.arrived,0),
   served:queues.reduce((total,queue)=>total+queue.served,0),
  }:undefined,
  districtSpending:report.districtConsumption?.spent.reduce((total,spent)=>total+spent,0),
 };
}

type DailyMetrics=ReturnType<typeof dailyMetrics>;
type Result={state:'met'|'missed'|'unavailable';detail:string};
type Task={title:string;goal:string;tip:string;action:TowerDailyAction;evaluate:(data:DailyMetrics)=>Result};
const percent=(value:number,total:number)=>Math.floor(100*value/total);
const result=(met:boolean,detail:string):Result=>({state:met?'met':'missed',detail});
const unavailable=(detail:string):Result=>({state:'unavailable',detail});

const tasks:Record<BuildingPermit,readonly [Task,Task]>={
 housing:[
  {
   title:'Isi hunian kosong',
   goal:'Capai tingkat hunian minimal 70%.',
   tip:'Tinjau tarif sewa dan pastikan akses serta utilitas apartemen berjalan agar lebih banyak penghuni tertarik.',
   action:'housing',
   evaluate:d=>d.housingCapacity>0
    ?result(d.residents*100>=d.housingCapacity*70,`${percent(d.residents,d.housingCapacity)}% terisi dari kapasitas ${d.housingCapacity} orang.`)
    :unavailable('Belum ada kapasitas hunian yang tercatat hari itu.'),
  },
  {
   title:'Buat penghuni betah',
   goal:'Capai kepuasan penghuni minimal 75%.',
   tip:'Perbaiki kenyamanan dan fasilitas relaksasi. Pekerjaan serta kebutuhan harian yang terpenuhi di distrik juga ikut memengaruhi kepuasan.',
   action:'housing',
   evaluate:d=>d.residents>0?result(d.satisfaction>=75,`Kepuasan penghuni ${d.satisfaction}%.`)
    :unavailable('Belum ada penghuni yang tercatat hari itu.'),
  },
 ],
 mall:[
  {
   title:'Jaga stok sampai tutup',
   goal:'Catat penjualan di gerai barang dan pastikan semua gerai yang dinilai masih punya stok saat tutup.',
   tip:'Periksa gerai yang sering habis dan siapkan stok melalui gudang sebelum jam ramai.',
   action:'stock',
   evaluate:d=>d.stores>0
    ?result(d.stockouts===0&&d.stockedSales>0,`${d.stockouts} dari ${d.stores} gerai kehabisan saat tutup. ${d.stockedSales} penjualan tercatat.`)
    :unavailable('Belum ada gerai barang berkapasitas layanan dengan catatan stok hari itu.'),
  },
  {
   title:'Manfaatkan kapasitas gerai',
   goal:'Jual minimal 70% dari kapasitas penjualan gerai Mall.',
   tip:'Cek permintaan distrik sebelum menambah gerai. Sesuaikan harga, stok, dan tenaga kerja agar kapasitas yang tersedia terpakai.',
   action:'market',
   evaluate:d=>d.salesCapacity>0
    ?result(d.sales*100>=d.salesCapacity*70,`${percent(d.sales,d.salesCapacity)}% kapasitas terpakai (${d.sales} dari ${d.salesCapacity}).`)
    :unavailable('Belum ada kapasitas penjualan gerai Mall hari itu.'),
  },
 ],
};

export function towerDaily(permit:BuildingPermit,economy:Pick<Economy,'day'|'report'>){
 const forDay=(day:number)=>tasks[permit][day%2===0?1:0];
 const day=economy.day+1;
 const current=forDay(day);
 const report=economy.report;
 const metrics=report?dailyMetrics(report):undefined;
 const previous=report&&metrics?{
  day:report.day,
  title:forDay(report.day).title,
  result:forDay(report.day).evaluate(metrics),
  metrics,
 }:undefined;
 return {day,current,previous};
}
