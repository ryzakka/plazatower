import type {RoomStatus} from './management';
import {REPAIR_WARNING} from './resources';

type Alert={text:string;tone:'bad'|'warn'|'progress'};
export function facadeAlerts(status:RoomStatus|undefined,stockout:boolean,legacyStock=false):Alert[]{
 const result:Alert[]=[];
 const shortage=status?.shortage;
 if(shortage?.power)result.push({text:shortage.power==='none'?'Listrik mati':'Listrik kurang',tone:'bad'});
 if(shortage?.water)result.push({text:shortage.water==='none'?'Air mati':'Air kurang',tone:'bad'});
 if(status?.repairing)result.push({text:'Sedang diperbaiki',tone:'progress'});
 else if(status?.condition===0)result.push({text:'Rusak',tone:'bad'});
 else if(status?.reason==='Butuh operator')result.push({text:'Butuh operator',tone:'warn'});
 else if(status?.reason==='Belum mendapat akses'||status?.reason==='Tidak ada akses pemeliharaan')result.push({text:'Akses putus',tone:'warn'});
 else if(status?.condition!==undefined&&status.condition<=REPAIR_WARNING)result.push({text:'Perlu servis',tone:'warn'});
 if(stockout)result.push({text:legacyStock?'Stok habis H-1':'Stok habis',tone:'bad'});
 return result;
}
