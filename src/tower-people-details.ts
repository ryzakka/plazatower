import type {Cell} from './building';
import type {GameIcon} from './ui-icon-catalog';
import type {RoomActivity} from './tower-life';
import type {VisitorMovement} from './visitor-needs';

export const PERSON_ROLES={
 buyer:{label:'Pembeli',icon:'business'},
 staff:{label:'Pegawai',icon:'operator'},
 resident:{label:'Penghuni',icon:'housing'},
} as const satisfies Record<string,{label:string;icon:GameIcon}>;
export type PersonRole=keyof typeof PERSON_ROLES;
export type PersonCard={
 id:string;role:PersonRole;name:string;character:number;activity:string;place?:string;headingTo?:boolean;
 purchase?:{shop:string;energy?:'rest';toilet?:'toilet';knownNeeds:boolean;patience?:number;cash?:number;reserve?:number};
};
export type PersonSpot={card:PersonCard;x:number;y:number};
export type PeopleOnTower={scope:string;cards:PersonCard[]};

export const ROOM_ACTIVITY_LABELS:Record<RoomActivity,string>={
 shop:'Bekerja di area gerai',counter:'Melayani pembeli',desk:'Bekerja di meja',
 home:'Beraktivitas di rumah',waiting:'Menunggu di unit yang tidak aktif',resting:'Beristirahat di rumah',
};

const visitorEvent:Record<NonNullable<VisitorMovement['event']>,string>={
 lelah:'Mencari tempat istirahat','uang-tunai-habis':'Kehabisan uang tunai','perlu-toilet':'Membutuhkan toilet',
 'segar-kembali':'Selesai beristirahat','jalur-buntu':'Jalur terputus',senang:'Selesai berbelanja',kecewa:'Meninggalkan layanan',
};

export function visitorActivity(move:VisitorMovement,shop:string,location:(site?:string,cell?:Cell)=>string|undefined){
 const fallback={cash:'ATM atau bank',rest:'Tempat istirahat',toilet:'Toilet',shop};
 const place=(move.event?location(undefined,move.path.at(-1)):location(move.inspection?.site,move.path.at(-1)))
  ??(move.event?undefined:move.waitingRoom?'Ruang tunggu':fallback[move.goal]);
 if(move.event)return {activity:visitorEvent[move.event],place};
 if(move.phase==='walk')return {activity:'Sedang berjalan',place,headingTo:true};
 if(move.waitingRoom)return {activity:'Duduk di ruang tunggu',place};
 if(move.phase==='wait')return {activity:'Sedang mengantre',place};
 return {activity:move.goal==='rest'?'Sedang beristirahat':'Sedang menggunakan layanan',place};
}

export function personAt(spots:readonly PersonSpot[],x:number,y:number,zoom:number){
 // Use screen-space distance so a finger can still select a small sprite.
 let closest:PersonCard|undefined;
 let best=14**2;
 for(const spot of spots){
  const distance=((spot.x-x)*zoom)**2+((spot.y-y)*zoom)**2;
  if(distance<best){closest=spot.card;best=distance;}
 }
 return closest;
}
