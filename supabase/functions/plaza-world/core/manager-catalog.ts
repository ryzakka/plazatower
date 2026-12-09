import {MANAGER_BASE_G,type ManagerRank,type MarketPricing} from './market-pricing.ts';
import type {RoomType} from './catalog.ts';
import {FACILITY_CATALOG_GROUPS,facilityCatalogPlacement} from './facility-catalog-category.ts';
import {FACILITY_CATEGORIES} from './facility-category.ts';
import type {PlayerIdentity} from './player-identity.ts';

export const MANAGER_FIELDS={
 automation:'Otomatisasi',
 units:'Performa unit',
 services:'Tim & fasilitas',
} as const;

export type ManagerField=keyof typeof MANAGER_FIELDS;
type RoomCategory=keyof typeof FACILITY_CATALOG_GROUPS;
type ManagerTarget=
 |{category:RoomCategory;group?:string;section?:string}
 |{system:'warehouse'|'maintenance'};
type ManagerAutomation='restock'|'repair';
type ManagerStat='arrivals'|'sales'|'relaxation'|'clean'|'security'|'recycling';
type ManagerEffect=
 |{kind:'automation';action:ManagerAutomation;label:string;trigger:string}
 |{kind:'boost';stat:ManagerStat;percent:number;metric:string};

export interface ManagerRoster{hired:string[];active?:string}

export interface ManagerCandidate{
 id:string;
 name:string;
 specialty:string;
 field:ManagerField;
 portrait:PlayerIdentity;
 rank:ManagerRank;
 costG:number;
 target:ManagerTarget;
 effect:ManagerEffect;
 condition:string;
}

// Recruitment prices and modifiers are read by both the server and the catalog.
export const MANAGER_CATALOG:readonly ManagerCandidate[]=[
 {
  id:'sari-purnama',name:'Sari Purnama',specialty:'Koordinator Persediaan',field:'automation',
  portrait:{avatarId:'arsitek-pr',avatarBackgroundId:'05'},rank:'expert',costG:18,target:{system:'warehouse'},
  effect:{kind:'automation',action:'restock',label:'Pemesanan ulang otomatis',trigger:'Stok komoditas di gudang mencapai nol.'},
  condition:'Memesan ke pemasok virtual lewat loading dock. Pesanan memakai saldo Lokal dan mengikuti kapasitas gudang, ketersediaan pemasok, serta jadwal pengiriman.',
 },
 {
  id:'ardi-pratama',name:'Ardi Pratama',specialty:'Koordinator Perawatan',field:'automation',
  portrait:{avatarId:'arsitek-lk',avatarBackgroundId:'08'},rank:'senior',costG:16,target:{system:'maintenance'},
  effect:{kind:'automation',action:'repair',label:'Perbaikan otomatis',trigger:'Kondisi unit mencapai 30% atau lebih rendah.'},
  condition:'Mendahulukan unit dengan kondisi terendah. Perbaikan memakai saldo Lokal dan teknisi yang tersedia.',
 },
 {
  id:'maya-larasati',name:'Maya Larasati',specialty:'Manajer Hunian',field:'units',
  portrait:{avatarId:'dokter-pr',avatarBackgroundId:'06'},rank:'senior',costG:14,target:{category:'housing'},
  effect:{kind:'boost',stat:'arrivals',percent:8,metric:'laju masuk penghuni'},
  condition:'Berlaku untuk unit hunian aktif yang masih punya tempat kosong. Kedatangan mengikuti permintaan dan daya tarik gedung.',
 },
 {
  id:'dimas-mahendra',name:'Dimas Mahendra',specialty:'Manajer Restoran Cepat Saji',field:'units',
  portrait:{avatarId:'koki-lk',avatarBackgroundId:'01'},rank:'senior',costG:15,target:{category:'business',group:'food',section:'fast-food'},
  effect:{kind:'boost',stat:'sales',percent:12,metric:'kapasitas transaksi harian'},
  condition:'Berlaku untuk restoran cepat saji yang beroperasi. Penjualan mengikuti permintaan, persediaan, dan kesiapan petugas.',
 },
 {
  id:'nadia-kusuma',name:'Nadia Kusuma',specialty:'Manajer Arkade',field:'units',
  portrait:{avatarId:'koki-pr',avatarBackgroundId:'10'},rank:'junior',costG:13,target:{category:'business',group:'leisure',section:'arcade'},
  effect:{kind:'boost',stat:'sales',percent:10,metric:'kapasitas transaksi harian'},
  condition:'Berlaku untuk arena arkade dan permainan berbayar dalam subkategori ini saat fasilitas aktif.',
 },
 {
  id:'bagus-pranata',name:'Bagus Pranata',specialty:'Manajer Elektronik',field:'units',
  portrait:{avatarId:'profesor-lk',avatarBackgroundId:'09'},rank:'junior',costG:12,target:{category:'business',group:'tech',section:'electronics'},
  effect:{kind:'boost',stat:'sales',percent:8,metric:'kapasitas transaksi harian'},
  condition:'Berlaku untuk toko komputer dan elektronik aktif yang siap melayani pelanggan.',
 },
 {
  id:'rina-anggraini',name:'Rina Anggraini',specialty:'Manajer Relaksasi Alam',field:'units',
  portrait:{avatarId:'profesor-pr',avatarBackgroundId:'03'},rank:'junior',costG:12,target:{category:'relaxation',group:'nature'},
  effect:{kind:'boost',stat:'relaxation',percent:10,metric:'bonus kenyamanan'},
  condition:'Berlaku untuk taman, tanaman, dan fitur air aktif. Dampak mengikuti jangkauan setiap fasilitas.',
 },
 {
  id:'anton-rahayu',name:'Anton Rahayu',specialty:'Koordinator Kebersihan',field:'services',
  portrait:{avatarId:'dokter-lk',avatarBackgroundId:'02'},rank:'uncertified',costG:10,target:{category:'operations',group:'building-services',section:'cleaning'},
  effect:{kind:'boost',stat:'clean',percent:15,metric:'kapasitas layanan kebersihan'},
  condition:'Tim yang sedang bertugas menangani lebih banyak kebutuhan kebersihan dalam waktu yang sama.',
 },
 {
  id:'niko-santoso',name:'Niko Santoso',specialty:'Koordinator Keamanan',field:'services',
  portrait:{avatarId:'polisi-lk',avatarBackgroundId:'04'},rank:'uncertified',costG:11,target:{category:'operations',group:'building-services',section:'security'},
  effect:{kind:'boost',stat:'security',percent:12,metric:'kapasitas layanan keamanan'},
  condition:'Berlaku untuk tim keamanan aktif di gedung. Cakupan mengikuti penempatan petugas.',
 },
 {
  id:'intan-wibowo',name:'Intan Wibowo',specialty:'Koordinator Daur Ulang',field:'services',
  portrait:{avatarId:'polisi-pr',avatarBackgroundId:'07'},rank:'senior',costG:14,target:{category:'operations',group:'waste',section:'recycling'},
  effect:{kind:'boost',stat:'recycling',percent:20,metric:'kapasitas pemrosesan sampah harian'},
  condition:'Pusat daur ulang yang beroperasi dapat memproses lebih banyak sampah yang tersedia.',
 },
];

export function managerTargetPath(target:ManagerTarget):string[]{
 if('system' in target)return [target.system==='warehouse'?'Gudang & loading dock':'Unit yang dapat diperbaiki'];
 const path:string[]=[FACILITY_CATEGORIES[target.category]];
 if(!target.group)return path;
 const group=FACILITY_CATALOG_GROUPS[target.category].find(g=>g.id===target.group);
 if(!group)throw Error('Kelompok sasaran manajer tidak ditemukan.');
 path.push(group.name);
 if(!target.section)return path;
 const section=group.sections.find(s=>s.id===target.section);
 if(!section)throw Error('Subkategori sasaran manajer tidak ditemukan.');
 path.push(section.name);
 return path;
}

export function managerEffectLabel(effect:ManagerEffect){
 return effect.kind==='automation'?effect.label:`+${effect.percent}% ${effect.metric}`;
}

const candidatesById=new Map(MANAGER_CATALOG.map(candidate=>[candidate.id,candidate]));
export const managerCandidate=(id:string)=>candidatesById.get(id);

export function recruitmentPrice(candidate:ManagerCandidate,prices?:MarketPricing['managers']){
 const base=MANAGER_BASE_G[candidate.rank];
 return (prices?.[candidate.rank]??base)+(candidate.costG-base);
}

function assignedManager(roster:ManagerRoster|undefined){
 return roster?.active&&roster.hired.includes(roster.active)?managerCandidate(roster.active):undefined;
}

export function managerAutomation(roster:ManagerRoster|undefined,action:ManagerAutomation){
 const effect=assignedManager(roster)?.effect;
 return effect?.kind==='automation'&&effect.action===action;
}

export function managerMultiplier(roster:ManagerRoster|undefined,stat:ManagerStat,room:RoomType){
 const manager=assignedManager(roster);
 if(!manager||manager.effect.kind!=='boost'||manager.effect.stat!==stat||'system' in manager.target)return 1;
 const {category,group,section}=facilityCatalogPlacement(room);
 const target=manager.target;
 if(target.category!==category||target.group&&target.group!==group?.id||target.section&&target.section!==section?.id)return 1;
 return 1+manager.effect.percent/100;
}
