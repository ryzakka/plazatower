import {LOCAL_CURRENCY,type Currency} from './currency';
import {REPAIR_WARNING} from './resources';
import {type Building,type Room,key,isFrontTransport,landings} from './building';
import {roomType} from './catalog';
import {BALANCE,roomKey,usesPublicAccess,type RoomStatus,type Utility, type simulate} from './management';
import {profile,type Economy} from './economy';
import {crowdPressure,WASTE_ALERT_LOAD} from './floor-services';
export const INSPECTIONS=['none','attention','power','water','clean','security','access','productivity','profit','occupancy','relax','synergy'] as const;
export type Inspection=typeof INSPECTIONS[number];
export type Tone='good'|'warn'|'bad'|'neutral'|'provider';
export interface Mark{tone:Tone;label:string;detail:string}
export const INSPECTION_LABELS:Record<Inspection,string>={none:'Normal',attention:'Perlu perhatian',power:'Listrik',water:'Air',clean:'Kebersihan',security:'Keamanan',access:'Akses',productivity:'Produktivitas',profit:'Laba ruangan',occupancy:'Keterisian',relax:'Relaksasi',synergy:'Sinergi lantai'};
const mark=(tone:Tone,label:string,detail=label):Mark=>({tone,label,detail});
export function zoneAt(distance:number,radius:number):0|.5|.75|1{return distance>radius?0:distance<=radius/3?1:distance<=2*radius/3?.75:.5;}
export function relaxationCells(b:Building,r:Room,level:number){const t=roomType(r.type);if(t?.kind!=='relaxation')return [];const radius=BALANCE.radius[Math.max(0,Math.min(2,level-1))],center=r.x+(t.width-1)/2;return b.cells.map(c=>({...c,strength:zoneAt(Math.hypot(c.x-center,c.f-r.f),radius)})).filter(c=>c.strength>0);}
export function roomMark(mode:Inspection,r:Room,snapshot:ReturnType<typeof simulate>,economy:Economy,currency:Currency=LOCAL_CURRENCY):Mark|undefined{
 const t=roomType(r.type)!,s=snapshot.rooms.get(roomKey(r));if(!s||mode==='none')return;
 const access=usesPublicAccess(r)?snapshot.publicAccess:snapshot.access;
 const d=economy.report?.rooms[roomKey(r)],accessible=isFrontTransport(r.type)?landings(r).some(c=>access.has(key(c.x,c.f))):access.has(key(r.x,r.f));
 const operating=['business','housing'].includes(t.kind);
 if(economy.bankrupt)return mode==='attention'?mark('bad','!','Gedung bangkrut'):mark('neutral','—','Operasional dihentikan');
 if(mode==='access')return accessible?mark('good','OK','Terhubung ke pintu masuk'):mark('bad','!',usesPublicAccess(r)?'Tidak terhubung ke akses umum':'Tidak terhubung ke jaringan akses');
 if(mode==='relax'){if(t.kind==='relaxation')return mark(s.active?'provider':'neutral',s.active?'R'+BALANCE.radius[s.level-1]:'—',s.reason);if(!operating)return;return s.active?mark(s.relax>0?'good':'neutral',`+${Math.round(s.relax*10)/10}%`,'Bonus relaksasi aktual'):mark('neutral','—',s.reason);}
 if(mode==='synergy'){if(!operating)return;return s.active?mark(s.synergy?'good':'neutral',`+${s.synergy}%`,'Bonus sinergi aktual'):mark('neutral','—',s.reason);}
 if(mode==='profit'){if(!operating)return;if(!d)return mark('neutral','?','Belum ada laporan harian');const v=d.revenue-d.expense;return mark(v>0?'good':v<0?'bad':'neutral',`${v>0?'+':''}${v.toLocaleString('id-ID')} ${currency.code}`,`Pendapatan dikurangi biaya langsung ruangan, sebelum biaya bersama dan pajak · hari ${economy.report?.day}`);}
 if(mode==='occupancy'){if(!operating)return;if(!d||d.capacity<=0)return mark('neutral','?','Belum ada laporan kapasitas');const n=t.kind==='housing'?d.occupants:d.sold,p=Math.round(n/d.capacity*100);return mark(p>=75?'good':p>=35?'warn':'bad',`${p}%`,`${n}/${d.capacity} · ${t.kind==='housing'?'penghuni':profile(t).office?'pekerja / tempat kerja':'transaksi / kapasitas harian'} · laporan hari terakhir`);}
 if(mode==='productivity'){if(!operating)return;if(!s.active)return mark('neutral','—',s.reason);if(!d)return mark('neutral','?','Belum ada laporan harian');const p=d.productivity;return mark(p>=80?'good':p>=50?'warn':'bad',`${p}%`,'Produktivitas laporan hari terakhir');}
 if(mode==='attention'){if(s.repairing)return mark('neutral','↻','Sedang diperbaiki');if(s.condition!==undefined&&s.condition>0&&s.condition<=REPAIR_WARNING)return mark('warn','!',`Perlu perbaikan · kondisi ${s.condition}%`);if(!s.active)return mark('bad','!',s.reason);if(operating&&s.comfort<75)return mark('warn','!',`Kenyamanan ${s.comfort}%`);if(operating&&d&&d.productivity<50)return mark('warn','!',`Produktivitas ${d.productivity}% pada laporan terakhir`);return;}
 const k=mode as Utility;if(s.provider===k)return mark(s.active?'provider':'neutral',s.active?'SUMBER':'—',s.reason);
 if(k==='clean'||k==='security'){
  if(!s.active)return mark('neutral','—',s.reason);
  const floor=snapshot.floorServices.get(r.f),bonus=s.serviceBonus?.[k]??0;
  if(k==='clean'&&(floor?.waste??0)>=WASTE_ALERT_LOAD)return mark('warn','!','Sampah menumpuk di lantai ini');
  if(k==='security'&&crowdPressure(floor))return mark('warn','!','Lantai ramai dan patroli terbatas');
  return bonus?mark('good',`+${bonus}`,'Bonus kenyamanan dari layanan lantai'):mark('neutral','Dasar','Layanan dasar');
 }
 if(!s.active&&s.need[k]===0)return mark('neutral','—',s.reason+' · kebutuhan belum dihitung');
 if(s.need[k]===0)return mark('neutral','—','Tidak membutuhkan utilitas ini');
 const ratio=s.used[k]/s.need[k];return mark(ratio>=1?'good':ratio>0?'warn':'bad',`${s.used[k]}/${s.need[k]}`,!s.active?'Alokasi tidak diberikan · '+s.reason:'Pemakaian / kebutuhan');
}
