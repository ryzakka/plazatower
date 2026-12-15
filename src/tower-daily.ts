import {permitForUnit,type BuildingPermit} from './building-permits';
import {roomType} from './catalog';
import type {Economy,Report} from './economy';
import {roomProfile} from './room-profile';
import {mallLoss,type housingBreakEven} from './recap-finances';

export type TowerDailyAction='housing'|'rent'|'maintenance'|'market'|'stock'|'staff'|'campaign'|'buyers'|'agency'|'finance'|'applications';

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
  departures:report.housingTurnover?.departures??0,
  conditionDepartures:homes.reduce((n,home)=>n+(home.housing?.departuresByReason?.conditions??0),0),
  rentDepartures:homes.reduce((n,home)=>n+(home.housing?.departuresByReason?.rentIncrease??0),0),
  sales:shops.reduce((total,shop)=>total+shop.sold,0),
  unattended:shops.filter(shop=>shop.jobs>0&&!shop.staff&&shop.mall&&!shop.mall.staffAgency&&!shop.mall.owner).length,
  salesCapacity:shops.reduce((total,shop)=>total+shop.capacity,0),
  stores:stores.length,
  stockedSales:stores.reduce((total,store)=>total+store.sold,0),
  stockouts:stores.filter(store=>store.outOfStock).length,
  overflow:queues.some(queue=>queue.peakOverflow>0),
  arrivals:report.mallAttendance?.entries.reduce((sum,n)=>sum+n,0),
  queue:queues.length?{
   arrived:queues.reduce((total,queue)=>total+queue.arrived,0),
   served:queues.reduce((total,queue)=>total+queue.served,0),
  }:undefined,
  districtSpending:report.districtConsumption?.spent.reduce((total,spent)=>total+spent,0),
 };
}

type DailyMetrics=ReturnType<typeof dailyMetrics>;
type Opportunity={title:string;detail:string;action:TowerDailyAction};

export function mallStockReview(report:Report|null|undefined){
 if(!report||report.day<1)return;
 const {sales,arrivals:visits,stockouts}=dailyMetrics(report);
 const loss=mallLoss(report);
 const response:Opportunity&{action:'buyers'|'agency'|'finance'|'market'|'stock'}=!sales&&visits===0
  ?{title:'Datangkan pembeli dulu',detail:'Belum ada kunjungan yang tercatat. Periksa akses sebelum menambah stok.',action:'buyers'}
  :loss
   ?{title:'Kurangi biaya sebelum belanja stok',detail:'Pendapatan belum menutup biaya. Tinjau pengeluaran terbesar.',action:loss.kind==='agency'?'agency':'finance'}
   :!sales
    ?{title:'Periksa permintaan dulu',detail:'Belum ada penjualan yang tercatat. Lihat kunjungan dan konversi pembeli.',action:'market'}
    :stockouts
     ?{title:'Periksa kebutuhan isi ulang',detail:'Ada penjualan dan biaya tertutup pada hari ini. Cek sisa stok dan kiriman yang sudah dipesan.',action:'stock'}
     :{title:'Pantau permintaan',detail:'Gunakan hasil penjualan dan sisa persediaan untuk merencanakan pesanan berikutnya.',action:'market'};
 return {day:report.day,income:report.income,costs:report.expenses+report.tax,sales,visits,stockouts,loss,response};
}

export function housingStarterGoal(estimate:ReturnType<typeof housingBreakEven>,occupants:number,offers:number,accepted:boolean){
 const target=estimate?.target;
 if(target!=null&&occupants>=target)return estimate?.met
  ?{title:'Hunian sudah impas',detail:`${occupants} penghuni · Pertahankan keterisian dan pantau sewa yang jatuh tempo.`,action:'residents'} as const
  :{title:'Target keterisian tercapai',detail:`${occupants} penghuni · Cek laporan setelah penutupan untuk memastikan hasilnya impas.`,action:'finance'} as const;
 const progress=target!=null?`${occupants}/${target} penghuni menuju perkiraan impas.`
  :estimate?`Sewa saat ini belum cukup untuk impas pada kapasitas yang tercatat.`
  :`${occupants} penghuni · Target impas dihitung setelah hari ditutup.`;
 const action=offers||accepted||estimate?.target!==null?'applications':'rent';
 const next=offers?`${offers} tawaran bisa ditinjau.`:accepted?'Kontrak diterima. Penghuni masuk pada pergantian hari.'
  :action==='rent'?'Periksa tarif dan biaya per unit.':'Pantau tawaran kontrak berikutnya.';
 return {title:'Capai impas hunian',detail:`${progress} ${next}`,action};
}

function housingOpportunity(d:DailyMetrics,showContracts:boolean):Opportunity{
 if(!d.housingCapacity)return {title:'Siapkan hunian aktif',detail:'Mulai dengan satu unit yang siap menerima kontrak.',action:'housing'};
 if(d.conditionDepartures>d.rentDepartures){
  return {title:'Benahi layanan hunian',detail:'Kondisi hunian tercatat sebagai alasan penghuni pindah. Periksa perawatan, lalu lihat keluhan di profil penghuni.',action:'maintenance'};
 }
 if(showContracts)return {title:'Isi hunian yang masih kosong',detail:'Ada tawaran kontrak untuk menambah pendapatan sewa.',action:'applications'};
 if(d.departures||d.residents&&d.satisfaction<75){
  return {title:'Pertahankan penghuni',detail:'Tinjau total sewa dan keluhan sebelum menaikkan tarif. Riwayat penghuni membantu menentukan fasilitas yang perlu dibenahi.',action:'rent'};
 }
 if(d.residents*100<d.housingCapacity*70){
  return {title:'Isi unit yang masih kosong',detail:`${d.residents} dari ${d.housingCapacity} tempat terisi. Periksa calon penghuni sebelum menambah unit.`,action:'housing'};
 }
 return {title:'Sesuaikan hunian dengan penghuninya',detail:'Lihat siapa yang tinggal dan apa yang mereka hargai sebelum memilih fasilitas kenyamanan berikutnya.',action:'housing'};
}

function mallOpportunity(d:DailyMetrics,loss:ReturnType<typeof mallLoss>):Opportunity{
 if(d.unattended)return {title:'Cari petugas gerai',detail:d.unattended+' gerai tanpa petugas. Rekrut pekerja distrik atau izinkan agensi untuk gerai tersebut.',action:'staff'};
 if((d.salesCapacity||d.stockouts)&&!d.sales&&(d.arrivals??d.queue?.arrived)===0){
  return {title:'Datangkan pembeli',detail:'Belum ada pembeli yang tercatat. Periksa Halte Kota atau akses pengunjung sebelum menjadwalkan promosi.',action:'buyers'};
 }
 if(loss?.kind==='agency'){
  return {title:'Tinjau biaya agensi',detail:'Bandingkan penjualan dan biaya pegawai. Cek tenaga kerja yang tersedia di distrik.',action:'agency'};
 }
 if(loss?.amount&&(d.sales>0||d.stockouts)){
  return {title:'Periksa biaya operasional',detail:'Buka rincian laba-rugi untuk melihat biaya dan hasil penjualan tiap unit.',action:'finance'};
 }
 if(d.stockouts)return {title:'Periksa kebutuhan isi ulang',detail:`${d.stockouts} gerai kehabisan barang pada hari terakhir. Periksa cadangan dan kiriman sebelum membuat pesanan.`,action:'stock'};
 if(d.overflow)return {title:'Urai antrean gerai',detail:'Koridor sempat penuh. Tambah petugas atau perbaiki ruang tunggu sebelum membuat acara.',action:'staff'};
 if(!d.salesCapacity)return {title:'Periksa pasar distrik',detail:'Lihat kebutuhan pembeli sebelum membuka gerai berikutnya.',action:'market'};
 if(d.sales*100<d.salesCapacity*70){
  return {title:'Tarik pembeli saat gerai siap',detail:'Masih ada kapasitas penjualan. Cek stok dan pilih promosi yang sesuai sebelum menambah gerai.',action:'campaign'};
 }
 return {title:'Tentukan gerai berikutnya',detail:'Bandingkan kebutuhan distrik dengan penjualan gerai yang sudah berjalan.',action:'market'};
}

export function towerDaily(permit:BuildingPermit,economy:Pick<Economy,'report'>,availableContracts=false){
 const report=economy.report;
 const metrics=report?dailyMetrics(report):undefined;
 const loss=permit==='mall'&&report?mallLoss(report):undefined;
 const current:Opportunity=metrics?(permit==='housing'?housingOpportunity(metrics,availableContracts&&report!.net<0):mallOpportunity(metrics,loss))
  :permit==='housing'
   ?{title:'Sambut penghuni pertama',detail:'Periksa kesiapan unit dan lihat tawaran kontrak yang masuk.',action:'housing'}
   :{title:'Siapkan gerai pertama',detail:'Cek barang siap jual sebelum menambah gerai atau membuka promosi.',action:'stock'};
 return {current,metrics,loss,day:report?.day};
}
