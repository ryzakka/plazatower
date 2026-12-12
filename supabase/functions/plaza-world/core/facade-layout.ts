import {isFrontTransport,key,MAX_FLOOR,MAX_LAND,type Building,type Result} from './building.ts';
import {roomType} from './catalog.ts';

export const OPENING_ACCENTS={package:'Ikuti paket',plain:'Polos',balcony:'Balkon',planter:'Kotak tanaman',awning:'Kanopi'} as const;
export type FacadeOpening={x:number;width:number;accent:keyof typeof OPENING_ACCENTS;tall?:true};
export type FacadeFloor={f:number;openings:FacadeOpening[]};
export type FacadeLayout=FacadeFloor[];

export function readFacadeLayout(value:unknown):FacadeLayout|undefined{
 if(!Array.isArray(value)||value.length>MAX_FLOOR+1)return;
 const floors=new Set<number>(),occupied=new Set<string>(),layout:FacadeLayout=[];
 for(const row of value){
  if(!row||typeof row!=='object')return;
  const {f,openings}=row as Partial<FacadeFloor>;
  if(typeof f!=='number'||!Number.isInteger(f)||f<0||f>MAX_FLOOR||floors.has(f)
    ||!Array.isArray(openings)||openings.length>MAX_LAND)return;
  floors.add(f);
  const windows:FacadeOpening[]=[];
  for(const item of openings){
   if(!item||typeof item!=='object')return;
   const {x,width,accent,tall}=item as Partial<FacadeOpening>;
   if(typeof x!=='number'||typeof width!=='number'||!Number.isInteger(x)||!Number.isInteger(width)
    ||x<0||width<1||x+width>MAX_LAND||typeof accent!=='string'||!Object.hasOwn(OPENING_ACCENTS,accent)
    ||(tall!==undefined&&(tall!==true||f!==0)))return;
   for(let floor=f;floor<=f+(tall?1:0);floor++)for(let cell=x;cell<x+width;cell++){
    const id=key(cell,floor);
    if(occupied.has(id))return;
    occupied.add(id);
   }
   windows.push({x,width,accent,...tall&&{tall}});
  }
  layout.push({f,openings:windows.sort((a,b)=>a.x-b.x)});
 }
 return layout.sort((a,b)=>a.f-b.f);
}

function openingFits(opening:FacadeOpening,f:number,cells:ReadonlySet<string>,entries:readonly {x:number;end:number}[]){
 const end=opening.x+opening.width;
 for(let x=opening.x;x<end;x++){
  if(!cells.has(key(x,f))||(opening.tall&&!cells.has(key(x,1))))return false;
 }
 if(f>0)return true;
 if(opening.tall)return entries.some(entry=>opening.x<=entry.x&&end>=entry.end);
 return !entries.some(entry=>opening.x<entry.end&&end>entry.x);
}

export function facadeLayoutOnBuilding(building:Building,layout:FacadeLayout):FacadeLayout{
 const cells=new Set(building.cells.map(c=>key(c.x,c.f)));
 const floors=new Set(building.cells.map(c=>c.f));
 const entries=building.rooms.flatMap(room=>{
  const type=roomType(room.type);
  return room.f===0&&type?.kind==='entry'?[{x:room.x,end:room.x+type.width}]:[];
 });
 return layout.filter(row=>floors.has(row.f)).map(({f,openings})=>({
  f,openings:openings.filter(opening=>openingFits(opening,f,cells,entries)),
 }));
}

export function validateFacadeLayout(building:Building,value:unknown):Result{
 const layout=readFacadeLayout(value);
 if(!layout)return {ok:false,reason:'Bukaan bertumpuk atau susunan lantai tidak valid.'};
 const supported=facadeLayoutOnBuilding(building,layout);
 if(supported.length!==layout.length||supported.some((row,i)=>row.openings.length!==layout[i].openings.length))
  return {ok:false,reason:'Gunakan petak yang sudah dibangun. Lobi dua lantai harus mencakup pintu masuk dan struktur di atasnya.'};
 return {ok:true};
}

export function automaticFacadeOpenings(building:Building,f:number):FacadeOpening[]{
 const windows:FacadeOpening[]=building.rooms.flatMap(room=>{
  const type=roomType(room.type);
  if(!type||type.kind==='entry'||isFrontTransport(room.type)||room.x<0||room.f>f||room.f+(type.height??1)<=f)return [];
  return [{x:room.x,width:type.width,accent:'package'}];
 });
 return facadeLayoutOnBuilding(building,[{f,openings:windows}])[0]?.openings.sort((a,b)=>a.x-b.x)??[];
}
