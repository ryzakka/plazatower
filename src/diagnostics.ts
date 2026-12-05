import type {RoomDay,MarketLine,Report} from './economy';
import type {RoomStatus} from './management';
export type Diagnostic={tone:'good'|'warn'|'bad'|'neutral';text:string};
export function diagnoseRoom(status:RoomStatus|undefined,day:RoomDay|undefined,kind:string,market?:MarketLine):Diagnostic[]{
 if(!status?.active)return [{tone:'bad',text:status?.reason||'Ruangan belum aktif.'}];
 if(!day)return [{tone:'neutral',text:'Belum ada laporan ekonomi. Evaluasi setelah penutupan hari virtual.'}];
 const result:Diagnostic[]=[];
 if(day.jobs>0&&day.staff<day.jobs)result.push({tone:'warn',text:`Tenaga kerja belum penuh (${day.staff}/${day.jobs}).`});
 if(status.comfort<80)result.push({tone:'warn',text:'Kenyamanan rendah; periksa kebersihan, keamanan dan fasilitas relaksasi.'});
 if(kind==='housing'){if(day.occupants<day.capacity)result.push({tone:'neutral',text:'Hunian belum penuh. Pertumbuhan berlangsung bertahap.'});}
 else if(kind==='business'){
  if(day.capacity>0&&day.sold>=day.capacity)result.push({tone:'good',text:'Kapasitas efektif terpakai penuh pada laporan terakhir.'});
  else if(day.sold===0)result.push({tone:'warn',text:'Tidak ada transaksi pada laporan terakhir. Periksa permintaan, harga dan tenaga kerja.'});
  else if(day.sold<day.capacity*.5)result.push({tone:'warn',text:'Kurang dari separuh kapasitas efektif digunakan.'});
  if(market&&market.capacity>market.demand)result.push({tone:'neutral',text:'Kapasitas pasar kategori ini melebihi permintaan; persaingan dapat meningkat.'});
 }
 if(day.expense>day.revenue)result.push({tone:'bad',text:'Biaya langsung lebih besar dari pendapatan hari terakhir (belum termasuk pembagian utilitas dan pajak).'});
 return result.length?result:[{tone:'good',text:'Tidak ada peringatan utama pada laporan terakhir.'}];
}
export function marketGap(m:MarketLine){return {unmet:Math.max(0,m.demand-m.sold),excess:Math.max(0,m.capacity-m.demand),use:m.capacity>0?Math.min(100,Math.max(0,m.sold/m.capacity*100)):0};}
export function trendBounds(values:number[]){return {min:Math.min(0,...values),max:Math.max(0,...values)};}
export function dailySummary(r:Report){return {margin:r.income>0?Math.round(r.net/r.income*100):null,employment:r.jobs?Math.round(r.employed/r.jobs*100):null};}
