import {roomType} from './catalog';
import {PAINTED_OTHER_UNITS,PAINTED_STOREFRONTS} from './district-interiors';
import {PUBLIC_LIFT_TEXTURES,TRANSPORT_TEXTURES} from './transport-style';

const storageKey='plaza-unit-art';
export type UnitArtStyle='modern'|'classic';
const readStyle=(value:unknown):UnitArtStyle=>value==='classic'?'classic':'modern';
let style:UnitArtStyle='modern';
try{style=readStyle(localStorage.getItem(storageKey));}catch{}

const classicAssets=new Map<string,string>();
for(const id of [...PAINTED_STOREFRONTS,...PAINTED_OTHER_UNITS]){
 const room=roomType(id);
 const original=id==='paket_kedai_tengah_malam'?roomType('toko2_kedai_kopi'):room;
 if(room&&original)classicAssets.set(room.asset,'classic-stores/'+original.asset);
}
for(const path of [...Object.values(TRANSPORT_TEXTURES),...Object.values(PUBLIC_LIFT_TEXTURES)])
 classicAssets.set(path,'classic-stores/'+path);

export const unitArtStyle=()=>style;
export const classicUnitArt=(path:string)=>classicAssets.get(path);
export const unitArt=(path:string)=>style==='classic'?classicUnitArt(path)??path:path;

export function setUnitArtStyle(value:string){
 const next=readStyle(value);
 if(next===style)return false;
 style=next;
 try{localStorage.setItem(storageKey,style);}catch{}
 return true;
}
