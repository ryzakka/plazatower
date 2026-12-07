import {roomType} from './catalog.ts';
import {validTransportRole,type TransportRole} from './transport-role.ts';
import {LARGE_TERMINAL,transitWingRoom,transitWingSlot} from './facilities.ts';
export const MIN_FLOOR=-5, MAX_FLOOR=49, INITIAL_LAND=6, MAX_LAND=20;
export interface Cell {x:number; f:number;}
export interface Room extends Cell {type:string;role?:TransportRole;}
export interface Building {version:1; land:number; cells:Cell[]; rooms:Room[];}
export type Result={ok:true}|{ok:false;reason:string};
const yes:Result={ok:true};
const no=(reason:string):Result=>({ok:false,reason});
export const key=(x:number,f:number)=>`${x}:${f}`;
export const floorName=(f:number)=>f<0?`B${-f}`:`L${f+1}`;
export const emptyBuilding=():Building=>({version:1,land:INITIAL_LAND,cells:[],rooms:[]});
export function hasCell(b:Building,x:number,f:number):boolean {return b.cells.some(c=>c.x===x&&c.f===f);}
// Keep the original rooms array for save compatibility; occupancy is layer-specific.
export const isFrontTransport=(type:string)=>['stairs','escalator'].includes(roomType(type)?.kind??'');
export const isTransportLayer=(type:string)=>isFrontTransport(type)||roomType(type)?.kind==='lift';
export const containsRoom=(r:Room,x:number,f:number)=>f>=r.f&&f<r.f+(roomType(r.type)?.height??1)&&x>=r.x&&x<r.x+(roomType(r.type)?.width??0);
export function roomAt(b:Building,x:number,f:number):Room|undefined {return b.rooms.find(r=>!isFrontTransport(r.type)&&containsRoom(r,x,f));}
export function transportAt(b:Building,x:number,f:number):Room[]{return b.rooms.filter(r=>isFrontTransport(r.type)&&containsRoom(r,x,f));}
export function exactRoom(b:Building,x:number,f:number,type:string):Room|undefined{return b.rooms.find(r=>r.x===x&&r.f===f&&r.type===type);}
// Front segments share a landing floor, but may not intersect in the same inter-floor span.
export function transportConflict(a:Room,c:Room):boolean{return a.f===c.f&&a.x<c.x+(roomType(c.type)?.width??0)&&c.x<a.x+(roomType(a.type)?.width??0);}
export function landings(r:Room):[Cell,Cell]{const t=roomType(r.type)!;return [{x:r.x+(t.direction===-1?t.width-1:0),f:r.f},{x:r.x+(t.direction===-1?0:t.width-1),f:r.f+1}];}
export function inLand(b:Building,x:number,f:number):boolean {return Number.isInteger(x)&&Number.isInteger(f)&&x>=0&&x<b.land&&f>=MIN_FLOOR&&f<=MAX_FLOOR;}
export function checkStructure(b:Building,x:number,f:number):Result {
 if(!inLand(b,x,f))return no('Di luar batas lahan atau lantai.');
 if(hasCell(b,x,f))return no('Struktur sudah tersedia.');
 if(f>0&&!hasCell(b,x,f-1))return no('Bangun struktur penopang di bawah dahulu.');
 if(f<0&&!hasCell(b,x,f+1))return no('Bangun struktur di atas basement dahulu.');
 return yes;
}
export function addStructure(b:Building,x:number,f:number):Result {const r=checkStructure(b,x,f);if(r.ok)b.cells.push({x,f});return r;}
export function checkRoom(b:Building,type:string,x:number,f:number,legacyPlacement=false):Result {
 const t=roomType(type);if(!t)return no('Jenis ruangan tidak tersedia.');
 const slot=transitWingSlot(type);
 if(slot!==undefined&&(!legacyPlacement||x<0)){
  if(!legacyPlacement&&type===LARGE_TERMINAL)return no('Tingkatkan Terminal Kecil level 3 menjadi Terminal Besar.');
  if(!transitWingRoom({x,f,type}))return no('Pilih petak fasilitas di sayap kiri lantai 1.');
  if(roomAt(b,x,f))return no('Petak fasilitas di sayap kiri sudah terisi.');
  return yes;
 }
 if(!inLand(b,x,f))return no('Ruangan melebihi batas lahan.');
 if(t.kind==='entry'&&f!==0)return no('Pintu masuk hanya di lantai 1.');
 if(f<0&&(t.kind==='business'||t.kind==='housing'||t.kind==='relaxation'))return no('Basement hanya untuk utilitas dan fasilitas pendukung.');
 for(let level=f;level<f+(t.height??1);level++)for(let i=0;i<t.width;i++){
  if(!inLand(b,x+i,level))return no('Ruangan melebihi batas lahan.');
  if(!hasCell(b,x+i,level))return no('Seluruh blok ruangan memerlukan struktur.');
  if(!isFrontTransport(type)&&roomAt(b,x+i,level))return no('Slot ruangan sudah terisi.');
 }
 if(isFrontTransport(type)&&b.rooms.some(r=>isFrontTransport(r.type)&&transportConflict(r,{type,x,f})))return no('Jalur transportasi bertabrakan pada bentang lantai yang sama.');
 return yes;
}
export function addRoom(b:Building,type:string,x:number,f:number,legacyPlacement=false,role?:TransportRole):Result {
 if(role!==undefined&&!validTransportRole(type,role))return no('Fungsi transportasi tidak tersedia.');
 const r=checkRoom(b,type,x,f,legacyPlacement);
 if(r.ok)b.rooms.push(role&&role!=='public'?{type,x,f,role}:{type,x,f});
 return r;
}
export function removeRoom(b:Building,x:number,f:number,type?:string):Result {const r=type===undefined?roomAt(b,x,f):exactRoom(b,x,f,type);if(!r)return no('Tidak ada objek untuk dibongkar di petak ini.');b.rooms.splice(b.rooms.indexOf(r),1);return yes;}
export function checkRemoveStructure(b:Building,x:number,f:number):Result{
 if(!hasCell(b,x,f))return no('Belum ada struktur di petak ini.');
 if(b.rooms.some(r=>containsRoom(r,x,f)))return no('Bongkar ruang atau lapis yang memakai petak ini dahulu.');
 if((f>=0&&hasCell(b,x,f+1))||(f<=0&&hasCell(b,x,f-1)))return no('Petak ini masih menopang struktur lain. Bongkar dari ujung kolom dahulu.');
 return yes;
}
export function expand(b:Building):Result {if(b.land>=MAX_LAND)return no('Lebar maksimum 20 blok.');b.land++;return yes;}
// Incremental reachability for the monotonic power-allocation pass. Activating a
// segment only explores newly reachable cells; existing reachability never shrinks.
export function accessNetwork(b:Building,enabled:(r:Room)=>boolean=()=>true){
 const cells=new Set(b.cells.map(c=>key(c.x,c.f))),lifts=new Set<string>(),seen=new Set<string>(),links=new Map<string,Cell[]>();const q:Cell[]=[];let cursor=0;
 const visit=(x:number,f:number)=>{const k=key(x,f);if(cells.has(k)&&!seen.has(k)){seen.add(k);q.push({x,f});}};
 const connect=(a:Cell,c:Cell)=>{const k=key(a.x,a.f);const l=links.get(k)??[];l.push(c);links.set(k,l);};
 const drain=()=>{while(cursor<q.length){const {x,f}=q[cursor++];visit(x-1,f);visit(x+1,f);for(const dest of links.get(key(x,f))??[])visit(dest.x,dest.f);if(lifts.has(key(x,f)))for(const next of [f-1,f+1])if(lifts.has(key(x,next)))visit(x,next);}};
 const activate=(r:Room)=>{const t=roomType(r.type);if(!t)return;
  if(t.kind==='entry'){for(let i=0;i<t.width;i++)visit(r.x+i,r.f);}
  else if(t.kind==='lift'){const k=key(r.x,r.f);lifts.add(k);for(const f of [r.f-1,r.f+1])if(lifts.has(key(r.x,f))){if(seen.has(k))visit(r.x,f);if(seen.has(key(r.x,f)))visit(r.x,r.f);}}
  else if(t.height===2){const [a,c]=landings(r);connect(a,c);connect(c,a);if(seen.has(key(a.x,a.f)))visit(c.x,c.f);if(seen.has(key(c.x,c.f)))visit(a.x,a.f);}
  drain();
 };
 for(const r of b.rooms)if(enabled(r))activate(r);
 return {access:seen,activate};
}
export function accessCells(b:Building,enabled:(r:Room)=>boolean=()=>true):Set<string>{return accessNetwork(b,enabled).access;}
// Rebuild saved state through the same placement rules; reject malformed data.
export function decodeBuilding(raw:string):Building {
 const v=JSON.parse(raw);if(!v||v.version!==1||!Number.isInteger(v.land)||v.land<6||v.land>20||!Array.isArray(v.cells)||!Array.isArray(v.rooms)||v.cells.length>1100||v.rooms.length>2200)throw new Error('Format simpanan tidak valid');
 const b=emptyBuilding();b.land=v.land;
 const cells=v.cells.slice().sort((a:Cell,c:Cell)=>Math.abs(a.f)-Math.abs(c.f));
 for(const c of cells)if(!c||!addStructure(b,c.x,c.f).ok)throw new Error('Struktur tidak valid');
 for(const r of v.rooms)if(!r||!addRoom(b,r.type,r.x,r.f,true,r.role).ok)throw new Error('Ruangan tidak valid');
 return b;
}
