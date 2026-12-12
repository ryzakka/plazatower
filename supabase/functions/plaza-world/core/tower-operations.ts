import type {RetentionSample} from './building-reputation.ts';
import {roomType,type RoomType} from './catalog.ts';
import type {Building,Room} from './building.ts';
import {roomKey,type Management,type RoomStatus,type simulate} from './management.ts';
import {roomProfile} from './room-profile.ts';
import {routeFinder} from './tower-routes.ts';
import {publicTransport} from './transport-role.ts';
import {WASTE_ALERT_LOAD,crowdPressure} from './floor-services.ts';

export const RESIDENT_PROFILES={
 student:{label:'Mahasiswa',needs:'Sewa terjangkau, Wi-Fi, tempat belajar',demand:{food:1.12,daily:.9,health:.85,services:1,leisure:1.14,shopping:.9,luxury:.7},work:2},
 worker:{label:'Pekerja',needs:'Akses lift, Wi-Fi, layanan harian',demand:{food:1.08,daily:1,health:1,services:1.2,leisure:1,shopping:1,luxury:.9},work:3},
 family:{label:'Keluarga',needs:'Air bersih, kebersihan, keamanan',demand:{food:1,daily:1.28,health:1.2,services:1,leisure:1.15,shopping:1.06,luxury:.85},work:1},
 privacy:{label:'Pencari privasi',needs:'Suasana tenang, keamanan, ruang relaksasi',demand:{food:.9,daily:.9,health:1,services:1.12,leisure:1,shopping:1.08,luxury:1.35},work:1},
} as const;
export type ResidentProfile=keyof typeof RESIDENT_PROFILES;
export const RESIDENT_CLASSES=['Dasar','Menengah','Premium'] as const;
export type ResidentLife={profile:ResidentProfile;class:0|1|2;renewal:number;renewalAt?:number;tenancyStartedAt?:number;satisfaction:number;complaints:number;mainIssue?:HousingIssue;
 history?:{day:number;satisfaction:number;issue?:HousingIssue}[]};
export const LEASE_DAYS=4;
export const LEASE_TERM_MS=LEASE_DAYS*24*60*60*1000;
export function leaseRenewalDue(life:ResidentLife,today:number,now?:number){
 return now===undefined?today>=life.renewal:life.renewalAt!==undefined&&now>=life.renewalAt;
}
export function residentProfile(type:string,seed:number):ResidentProfile{
 const choices:readonly ResidentProfile[]=type==='home1'||/kos|kapsul/.test(type)
  ?['student','student','worker','family']
  :type==='home3'||/keluarga|home4_(jepang|tiongkok|indonesia|thailand|arab)/.test(type)
   ?['family','family','worker','privacy']
   :/mewah|privat|bangsawan|eksklusif/.test(type)
    ?['privacy','privacy','worker','family']
    :['worker','worker','student','family','privacy'];
 return choices[seed%choices.length];
}

export const HOUSING_SYSTEMS=[
 {id:'housingWifi',name:'Jaringan Wi-Fi hunian',max:2,description:'Menjawab kebutuhan internet penyewa. Level 2 memberi jangkauan yang lebih baik.'},
 {id:'housingCards',name:'Akses kartu penghuni',max:1,description:'Mengurangi keluhan saat lantai hunian terlalu ramai.'},
 {id:'housingSoundproof',name:'Peredam suara',max:1,description:'Melindungi unit hunian dari kebisingan fasilitas sekitar.'},
 {id:'housingMonitoring',name:'Pemantauan utilitas',max:1,description:'Menghemat 8% biaya listrik dan air hunian serta memberi waktu lebih untuk menyelesaikan keluhan.'},
] as const;

export const THEMED_HOMES=['home4_jepang','home4_tiongkok','home4_indonesia','home4_thailand','home4_arab'] as const;
export const HOUSING_FACILITY_RESEARCH:Readonly<Partial<Record<string,{blueprints:number;previous?:string}>>>={
 relax3_fasilitas_senam:{blueprints:0},
 relax2_kolam_hangat:{blueprints:0},
 relax3_pojok_studi:{blueprints:0},
 home3_privat:{blueprints:0},
 home3_mewah:{blueprints:0},
 relax3_informasi_saran:{blueprints:0},
 relax3_konter_penitipan:{blueprints:0},
 relax4_kompleks_gym:{blueprints:2,previous:'relax3_fasilitas_senam'},
 relax4_spa_dan_pijat:{blueprints:3,previous:'relax2_kolam_hangat'},
 relax4_perpustakaan_kompleks:{blueprints:2,previous:'relax3_pojok_studi'},
 relax4_ruang_kerja:{blueprints:2,previous:'relax3_pojok_studi'},
 home4_eksklusif:{blueprints:3,previous:'home3_mewah'},
 home4_bangsawan:{blueprints:3,previous:'home3_mewah'},
 home4_kos_privat:{blueprints:2,previous:'home3_privat'},
 relax4_ruang_view:{blueprints:2,previous:'home3_privat'},
 toko4_gudang_besar:{blueprints:2},
 ...Object.fromEntries(THEMED_HOMES.map(id=>[id,{blueprints:3}])),
};

export const HOUSING_ISSUES={
 access:'Akses lift atau tangga',power:'Listrik',water:'Air bersih',clean:'Kebersihan koridor',
 waste:'Sampah menumpuk',security:'Keamanan',internet:'Wi-Fi',noise:'Kebisingan',rent:'Sewa terlalu tinggi',
} as const;
export type HousingIssue=keyof typeof HOUSING_ISSUES;
type Issues=Partial<Record<HousingIssue,number>>;
export const HOUSING_DEPARTURE_REASONS={
 rentIncrease:'Kenaikan total sewa dan iuran',arrears:'Tunggakan melewati tenggang',conditions:'Keluhan beruntun',
} as const;
export type HousingDepartureReason=keyof typeof HOUSING_DEPARTURE_REASONS;
export type HousingDay={issues:HousingIssue[];satisfaction:number;complaints:number;departures:number;interest:number;
 departuresByReason?:Partial<Record<HousingDepartureReason,number>>;retention?:RetentionSample;
 billing?:{power:number;water:number;wifi:number;rentPaid:number;feesPaid:number;arrears:number;arrearsPaid:number}};
export type MallDay={zoning:number;passing:number;staffAgency:number;agencyCost:number;owner?:true;standby?:boolean;crowd:number;eventVisits:number;deliveryQueue:number};
type Snapshot=ReturnType<typeof simulate>;
const within=(n:number,low:number,high:number)=>Math.max(low,Math.min(high,n));

export function housingServices(b:Building,m:Management,s:Snapshot,research:Readonly<Record<string,number>>){
 const noisy=b.rooms.filter(r=>s.rooms.get(roomKey(r))?.active&&/bioskop|musik|senam|gym|ruang_event/.test(r.type));
 const quiet=research.housingSoundproof?0:12;
 const wifi=research.housingWifi??0;
 return (r:Room,st:RoomStatus,rentRatio:number):Issues=>{
  const issues:Issues={};
  if(!st.active) {
   if(st.shortages?.includes('water'))issues.water=32;
   if(st.shortages?.includes('power'))issues.power=32;
   if(!issues.water&&!issues.power)issues.access=34;
  }else{
   if(st.transportPenalty&&st.transportPenalty>=5)issues.access=Math.min(16,st.transportPenalty);
   const crowd=crowdPressure(s.floorServices.get(r.f));
   const concern=research.housingCards?Math.max(0,crowd-4):crowd;
   if(concern)issues.security=concern;
  }
  if((m.resources?.floorWaste[r.f]??0)>=WASTE_ALERT_LOAD)issues.waste=12;
  if(wifi<2)issues.internet=wifi?3:9;
  if(quiet&&noisy.some(n=>n.f===r.f&&Math.max(r.x-n.x-roomType(n.type)!.width,n.x-r.x-roomType(r.type)!.width)<=1))issues.noise=quiet;
  if(rentRatio>1.12)issues.rent=Math.min(35,Math.round((rentRatio-1.12)*42));
  return issues;
 };
}

const priorities:Record<ResidentProfile,Issues>={
 student:{internet:1.65,rent:1.45},
 worker:{access:1.35,internet:1.4},
 family:{water:1.25,security:1.5,clean:1.5,waste:1.4},
 privacy:{noise:2,security:1.6,rent:.65},
};
export const RESIDENT_PRIORITIES:Record<ResidentProfile,{values:readonly [string,string];sensitive:string}>={
 student:{values:['Sewa terjangkau','Wi-Fi stabil'],sensitive:'Internet sering terganggu'},
 worker:{values:['Akses antarlantai','Wi-Fi stabil'],sensitive:'Akses lift atau tangga buruk'},
 family:{values:['Koridor bersih','Lingkungan aman'],sensitive:'Sampah menumpuk'},
 privacy:{values:['Hunian tenang','Keamanan'],sensitive:'Kebisingan'},
};
export function residentAmenityComfort(b:Building,snapshot:Snapshot){
 const rooms=b.rooms.filter(room=>snapshot.rooms.get(roomKey(room))?.active).map(room=>room.type);
 const matches=(pattern:RegExp)=>rooms.some(type=>pattern.test(type))?8:0;
 return {
  student:matches(/studi|perpustakaan|ruang_baca|sudut_baca|pojok_baca/),worker:matches(/ruang_kerja|ruang_rapat/),
  family:matches(/taman|keluarga|ibu_dan_anak/),privacy:matches(/meditasi|merenung|ruang_view|jepang/),
 };
}
export function assessResident(life:ResidentLife,issues:Issues,comfort:number,interest:number,today:number,monitoring:boolean,now?:number){
 let cost=0,largest=0,mainIssue:HousingIssue|undefined;
 for(const [issue,value] of Object.entries(issues) as [HousingIssue,number][]){
  const impact=value*(priorities[life.profile][issue]??1);
  cost+=impact;
  if(impact>largest){mainIssue=issue;largest=impact;}
 }
 const satisfaction=Math.round(within(78+(comfort-85)*.34+interest*.33-cost,0,100));
 const complaints=satisfaction<58?life.complaints+1:0;
 const renewal=leaseRenewalDue(life,today,now);
 const leaving=renewal&&complaints>=(monitoring?3:2);
 const history=life.history??[];
 const last=history.at(-1);
 const timeline=!last||last.issue!==mainIssue||Math.abs(last.satisfaction-satisfaction)>=8?
  [...history.filter(entry=>entry.day!==today),{day:today,satisfaction,issue:mainIssue}].slice(-5):history;
 const renewalAt=now!==undefined&&(renewal||life.renewalAt===undefined)?now+LEASE_TERM_MS:life.renewalAt;
 return {life:{...life,satisfaction,complaints,mainIssue,history:timeline,renewal:renewal?today+LEASE_DAYS:life.renewal,
  ...(renewalAt===undefined?{}:{renewalAt})},leaving};
}

export function mallLayout(b:Building,m:Management,s:Snapshot,at:number){
 const active=b.rooms.filter(r=>s.rooms.get(roomKey(r))?.active);
 const publicRooms=active.filter(r=>s.publicAccess.has(`${r.x}:${r.f}`));
 const entry=publicRooms.find(r=>roomType(r.type)?.kind==='entry');
 const destinations=publicRooms.filter(r=>r.f>0&&/bioskop|arkade/.test(r.type));
 const paths=new Set<string>();
 if(entry&&destinations.length){
  const find=routeFinder(b,r=>publicTransport(r)&&s.rooms.get(roomKey(r))?.active===true);
  for(const dest of destinations)for(const cell of find(entry,dest))if(cell.f<dest.f)paths.add(`${cell.x}:${cell.f}`);
 }
 const foodFloors=new Map<number,number>();
 for(const r of publicRooms){
  const t=roomType(r.type)!;
  if(t.kind==='business'&&roomProfile(t).group==='food')foodFloors.set(r.f,(foodFloors.get(r.f)??0)+1);
 }
 const serviceSize=(test:(r:Room)=>boolean)=>publicRooms.filter(test).reduce((a,r)=>a+roomType(r.type)!.width*s.rooms.get(roomKey(r))!.level,0);
 const toilets=serviceSize(r=>/toilet/.test(r.type)),seats=serviceSize(r=>/lounge|santai|tempat_duduk|kursi_santai/.test(r.type));
 const deliveryQueue=m.resources?.orders.reduce((n,o)=>n+Number(o.arrives<=at),0)??0;
 return {
  toilets,seats,deliveryQueue,
  foodCourt:(r:Room,t:RoomType)=>roomProfile(t).group==='food'&&(foodFloors.get(r.f)??0)>=2,
  passBy:(r:Room,t:RoomType)=>Array.from({length:t.width},(_,i)=>paths.has(`${r.x+i}:${r.f}`)).some(Boolean),
 };
}

export function commercialCoverage(capacity:Readonly<Record<string,number>>,employment:number,population:number){
 if(population<=0&&!employment)return 0;
 const scale=Math.max(10,population);
 const services=['daily','food','leisure','health'];
 const coverage=services.reduce((total,g)=>total+Math.min(1,2*(capacity[g]??0)/scale),0)/services.length;
 const jobs=Math.min(1,employment/scale);
 return Math.round(14*coverage+6*jobs);
}
