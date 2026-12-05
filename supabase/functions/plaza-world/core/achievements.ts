import type {Game} from './construction.ts';
import type {Economy} from './economy.ts';
import type {Management} from './management.ts';
import {setting} from './management.ts';
import type {Result} from './building.ts';
export type AchievementState=Record<string,{earned:boolean;claimed:boolean}>;
export type AchievementOwner={game:Game;economy:Economy;management:Management;research?:Record<string,number>;contribution?:number};
export const ACHIEVEMENTS=[
 {id:'foundation',name:'Fondasi Pertama',description:'Selesaikan 6 blok struktur.',target:6,local:300,global:0,value:(p:AchievementOwner)=>p.game.building.cells.length},
 {id:'tower5',name:'Menjangkau Langit',description:'Bangun hingga lantai 5.',target:5,local:600,global:1,value:(p:AchievementOwner)=>Math.max(0,...p.game.building.cells.map(c=>c.f+1))},
 {id:'rooms12',name:'Ruang Kehidupan',description:'Miliki 12 ruangan selesai.',target:12,local:800,global:0,value:(p:AchievementOwner)=>p.game.building.rooms.length},
 {id:'population50',name:'Komunitas Tumbuh',description:'Capai 50 penghuni.',target:50,local:500,global:2,value:(p:AchievementOwner)=>p.economy.report?.population??0},
 {id:'quality5',name:'Mutu Terjaga',description:'Miliki 5 ruangan bintang tiga.',target:5,local:800,global:2,value:(p:AchievementOwner)=>p.game.building.rooms.filter(r=>setting(p.management,r).level===3).length},
 {id:'tax10000',name:'Kontributor Ekonomi',description:'Bayarkan total 10.000 L pajak operasional.',target:10000,local:500,global:5,value:(p:AchievementOwner)=>p.economy.totalTax},
 {id:'research5',name:'Inovator',description:'Selesaikan total 5 tingkat atau pembukaan penelitian.',target:5,local:500,global:2,value:(p:AchievementOwner)=>Object.values(p.research??{}).reduce((a,b)=>a+b,0)},
 {id:'contribution500',name:'Pembangun Distrik',description:'Kontribusikan 500 G untuk proyek distrik.',target:500,local:1000,global:5,value:(p:AchievementOwner)=>p.contribution??0},
] as const;
export function observeAchievements(p:AchievementOwner,state:AchievementState){for(const a of ACHIEVEMENTS)if(a.value(p)>=a.target&&!state[a.id])state[a.id]={earned:true,claimed:false};return state;}
export function decodeAchievements(raw:unknown):AchievementState{const out:AchievementState={};if(!raw||typeof raw!=='object')return out;for(const a of ACHIEVEMENTS){const item=(raw as AchievementState)[a.id];if(item?.earned===true)out[a.id]={earned:true,claimed:item.claimed===true};}return out;}
export function claimAchievement(p:AchievementOwner,state:AchievementState,id:string):Result{const a=ACHIEVEMENTS.find(x=>x.id===id);if(p.economy.bankrupt)return {ok:false,reason:'Gedung tidak aktif.'};if(!a)return {ok:false,reason:'Pencapaian tidak dikenal.'};observeAchievements(p,state);if(!state[id]?.earned||state[id].claimed)return {ok:false,reason:'Pencapaian belum tersedia atau sudah diklaim.'};if(!Number.isSafeInteger(p.game.local+a.local)||!Number.isSafeInteger(p.economy.global+a.global))return {ok:false,reason:'Saldo melampaui batas.'};state[id].claimed=true;p.game.local+=a.local;p.economy.global+=a.global;return {ok:true};}
