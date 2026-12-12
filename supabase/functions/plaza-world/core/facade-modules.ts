import {inLand,key,MAX_FLOOR,MAX_LAND,type Building,type Cell,type Result} from './building.ts';
import {FACADE_MODULES,facadeModule,type FacadeId,type FacadeModule} from './facade-catalog.ts';
import type {Game} from './construction.ts';
import {DEFAULT_FACADE_FINISH,readFacadeFinish,type FacadeFinish} from './facade-finish.ts';

export type FacadePlacement=Cell&{id:FacadeId};
export type FacadeState={owned:Partial<Record<FacadeId,number>>;placements:FacadePlacement[];finish?:FacadeFinish};
export type FacadeEdit={remove:readonly FacadePlacement[];place:readonly FacadePlacement[]};
export const emptyFacade=():FacadeState=>({owned:{},placements:[]});
export const FACADE_ACTIONS=['buyFacade','placeFacade','moveFacade','removeFacade','editFacade','setFacadeFinish'];
const MAX_PIECES=MAX_LAND*(MAX_FLOOR+1);
const yes:Result={ok:true};
const no=(reason:string):Result=>({ok:false,reason});
export const sameFacadePlacement=(a:FacadePlacement,b:FacadePlacement)=>a.id===b.id&&a.x===b.x&&a.f===b.f;
export const facadePlacementKey=(p:FacadePlacement)=>`${p.id}:${key(p.x,p.f)}`;
const layer=(module:FacadeModule)=>module.category==='glass'?'material':module.category;
export const facadeOrder=(module:FacadeModule)=>['material','trim','canopy','light','planter'].indexOf(layer(module));
export const facadeOwned=(state:FacadeState|undefined,module:FacadeModule)=>state?.owned[module.id]??0;
export function facadeAvailable(state:FacadeState|undefined,module:FacadeModule){
 const owned=facadeOwned(state,module);
 return module.category==='material'?owned:Math.max(0,owned-(state?.placements.filter(p=>p.id===module.id).length??0));
}
export function facadeContains(p:FacadePlacement,module:FacadeModule,c:Cell){
 return c.x>=p.x&&c.x<p.x+module.width&&c.f>=p.f&&c.f<p.f+module.height;
}
function overlaps(a:FacadePlacement,am:FacadeModule,b:FacadePlacement,bm:FacadeModule){
 return a.x<b.x+bm.width&&b.x<a.x+am.width&&a.f<b.f+bm.height&&b.f<a.f+am.height;
}
function sameLayerOverlap(p:FacadePlacement,module:FacadeModule,other:FacadePlacement){
 const installed=facadeModule(other.id)!;
 return layer(installed)===layer(module)&&overlaps(p,module,other,installed);
}
function footprint(p:FacadePlacement,module:FacadeModule){
 const keys:string[]=[];
 for(let f=p.f;f<p.f+module.height;f++)for(let x=p.x;x<p.x+module.width;x++)keys.push(key(x,f));
 return keys;
}
function validSurface(b:Building,p:FacadePlacement,module:FacadeModule,cells:Set<string>){
 if(p.f<0||!inLand(b,p.x,p.f)||!inLand(b,p.x+module.width-1,p.f+module.height-1))return false;
 for(let f=p.f;f<p.f+module.height;f++)for(let x=p.x;x<p.x+module.width;x++)if(!cells.has(key(x,f)))return false;
 return true;
}
export function checkFacadePlacement(b:Building,state:FacadeState|undefined,p:FacadePlacement,from?:FacadePlacement):Result{
 const module=facadeModule(p.id);
 if(!module)return no('Modul fasad tidak tersedia.');
 if(from){
  if(from.id!==p.id||!state?.placements.some(other=>sameFacadePlacement(other,from)))return no('Modul asal sudah berubah. Pilih ulang.');
  if(sameFacadePlacement(p,from))return no('Pilih petak lain untuk memindah modul.');
 }else if(!facadeAvailable(state,module))return no('Modul ini belum tersedia di koleksi.');
 if(!validSurface(b,p,module,new Set(b.cells.map(c=>key(c.x,c.f)))))return no('Seluruh modul membutuhkan struktur yang sudah selesai di atas tanah.');
 const occupied=state?.placements.some(other=>{
  if(from&&sameFacadePlacement(other,from))return false;
  return sameLayerOverlap(p,module,other);
 });
 return occupied?no('Lapisan ini sudah terisi. Pindahkan atau lepas modul yang menempatinya.'):yes;
}
export function facadeOnBuilding(b:Building,state?:FacadeState):readonly FacadePlacement[]{
 if(!state?.placements.length)return [];
 const cells=new Set(b.cells.map(c=>key(c.x,c.f)));
 return state.placements.filter(p=>{const module=facadeModule(p.id);return module&&validSurface(b,p,module,cells);});
}
export function pruneFacade(b:Building,state:FacadeState){
 const valid=facadeOnBuilding(b,state);
 if(valid.length!==state.placements.length)state.placements=[...valid];
}

function readPlacement(value:unknown){
 if(!value||typeof value!=='object')return;
 const p=value as Partial<FacadePlacement>,module=facadeModule(p.id);
 if(!module||typeof p.x!=='number'||!Number.isInteger(p.x)||typeof p.f!=='number'||!Number.isInteger(p.f)
   ||p.x<0||p.x+module.width>MAX_LAND||p.f<0||p.f+module.height-1>MAX_FLOOR)return;
 return {id:module.id,x:p.x,f:p.f};
}

// Group positions by module and encode each cell as an index in the fixed grid.
export function encodeFacadeEdit(edit:FacadeEdit){
 const encode=(list:readonly FacadePlacement[])=>{
  const groups=new Map<FacadeId,number[]>();
  for(const p of list){
   const indices=groups.get(p.id)??[];
   indices.push(p.f*MAX_LAND+p.x);
   groups.set(p.id,indices);
  }
  return [...groups];
 };
 return {action:'editFacade',remove:encode(edit.remove),place:encode(edit.place)};
}
function decodePlacements(raw:unknown){
 if(!Array.isArray(raw)||raw.length>FACADE_MODULES.length)return;
 const placements:FacadePlacement[]=[],seen=new Set<FacadeId>();
 for(const group of raw){
  if(!Array.isArray(group)||group.length!==2) return;
  const module=facadeModule(group[0]),indices=group[1];
  if(!module||seen.has(module.id)||!Array.isArray(indices)||!indices.length||indices.length+placements.length>MAX_PIECES*5)return;
  seen.add(module.id);
  for(const index of indices){
   if(typeof index!=='number'||!Number.isInteger(index)||index<0||index>=MAX_PIECES)return;
   const placement=readPlacement({id:module.id,x:index%MAX_LAND,f:Math.floor(index/MAX_LAND)});
   if(!placement)return;
   placements.push(placement);
  }
 }
 return placements;
}

export function planFacadeEdit(b:Building,state:FacadeState|undefined,edit:FacadeEdit):{ok:true;placements:FacadePlacement[]}|{ok:false;reason:string}{
 const removed=new Set(edit.remove.map(facadePlacementKey));
 const existing=state?.placements??[];
 const keep=existing.filter(p=>!removed.has(facadePlacementKey(p)));
 if(removed.size!==edit.remove.length||existing.length-keep.length!==removed.size)return {ok:false,reason:'Modul asal sudah berubah. Pilih ulang.'};
 if(!edit.place.length&&!removed.size)return {ok:false,reason:'Belum ada perubahan fasad.'};
 const cells=new Set(b.cells.map(c=>key(c.x,c.f)));
 const occupied=new Set<string>(),used=new Map<FacadeId,number>();
 for(const p of keep){
  const module=facadeModule(p.id)!;
  used.set(p.id,(used.get(p.id)??0)+1);
  for(const cell of footprint(p,module))occupied.add(layer(module)+':'+cell);
 }
 for(const p of edit.place){
  const module=facadeModule(p.id);
  if(!module||!validSurface(b,p,module,cells))return {ok:false,reason:'Seluruh modul membutuhkan struktur yang sudah selesai di atas tanah.'};
  const owned=facadeOwned(state,module),count=(used.get(p.id)??0)+1;
  if(!owned||module.category!=='material'&&count>owned)return {ok:false,reason:'Jumlah modul di koleksi tidak cukup.'};
  const keys=footprint(p,module).map(cell=>layer(module)+':'+cell);
  if(keys.some(cell=>occupied.has(cell)))return {ok:false,reason:'Lapisan tujuan sudah terisi.'};
  for(const cell of keys)occupied.add(cell);
  used.set(p.id,count);
 }
 return {ok:true,placements:[...keep,...edit.place]};
}

function extendingModules(remove:readonly FacadePlacement[],place:readonly FacadePlacement[]){
 if(!remove.length)return [];
 const target=new Set(place.flatMap(p=>footprint(p,facadeModule(p.id)!)));
 return remove.filter(p=>footprint(p,facadeModule(p.id)!).some(cell=>!target.has(cell)));
}

export function planFacadeReplacement(state:FacadeState|undefined,placement:FacadePlacement){
 const module=facadeModule(placement.id)!;
 const remove=(state?.placements??[]).filter(p=>sameLayerOverlap(placement,module,p));
 if(remove.some(p=>sameFacadePlacement(p,placement)))return {edit:{remove:[],place:[]},unchanged:true,extending:[]};
 const place=[placement];
 return {edit:{remove,place},unchanged:false,extending:extendingModules(remove,place)};
}

export function planBaseWalls(state:FacadeState|undefined,material:FacadeModule,cells:readonly Cell[],replace:boolean,includeGlass=false){
 const surface=new Map<string,FacadePlacement>();
 for(const p of state?.placements??[]){
  const module=facadeModule(p.id)!;
  if(layer(module)==='material')for(const cell of footprint(p,module))surface.set(cell,p);
 }
 const removed=new Map<string,FacadePlacement>(),place:FacadePlacement[]=[],glass=new Set<string>();
 let skipped=0;
 for(const c of cells){
  if(c.f<0)continue;
  const old=surface.get(key(c.x,c.f));
  if(old){
   const id=facadePlacementKey(old);
   if(facadeModule(old.id)?.category==='glass'){
    if(!includeGlass){glass.add(id);continue;}
   }else if(!replace||old.id===material.id){skipped++;continue;}
   removed.set(id,old);
  }
  place.push({id:material.id,x:c.x,f:c.f});
 }
 const remove=[...removed.values()];
 return {edit:{remove,place},protectedGlass:glass.size,skipped,extending:extendingModules(remove,place)};
}
export function readFacade(value:unknown):FacadeState|undefined{
 if(!value||typeof value!=='object')return;
 const source=value as Partial<FacadeState>,state=emptyFacade();
 const finish=readFacadeFinish(source.finish);
 if(finish)state.finish=finish;
 for(const module of FACADE_MODULES){
  const n=source.owned?.[module.id];
  if(typeof n==='number'&&Number.isInteger(n)&&n>0&&n<=MAX_PIECES)state.owned[module.id]=module.category==='material'?1:n;
 }
 if(!Array.isArray(source.placements))return state;
 const occupied=new Set<string>(),used:Partial<Record<FacadeId,number>>={};
 for(const raw of source.placements.slice(0,MAX_PIECES*5)){
  const p=readPlacement(raw);
  if(!p)continue;
  const module=facadeModule(p.id)!;
  const owned=facadeOwned(state,module);
  if(!owned||module.category!=='material'&&(used[p.id]??0)>=owned)continue;
  const keys=[];
  for(let f=p.f;f<p.f+module.height;f++)for(let x=p.x;x<p.x+module.width;x++)keys.push(`${layer(module)}:${key(x,f)}`);
  if(keys.some(k=>occupied.has(k)))continue;
  for(const k of keys)occupied.add(k);
  state.placements.push(p);
  used[p.id]=(used[p.id]??0)+1;
 }
 return state;
}

export function facadeCommand(game:Game,management:{facade?:FacadeState},op:Record<string,unknown>):Result{
 if(op.action==='setFacadeFinish'){
  const finish=readFacadeFinish(op.finish);
  if(!finish)return no('Pilihan fasad tidak valid.');
  const state=management.facade??emptyFacade();
  const defaults=DEFAULT_FACADE_FINISH;
  if(finish.wall===defaults.wall&&finish.frame===defaults.frame&&finish.roof===defaults.roof
   &&!finish.roofModel&&!finish.wallMaterial&&!finish.detail)delete state.finish;
  else state.finish=finish;
  management.facade=state;
  return yes;
 }
 if(op.action==='editFacade'){
  const remove=decodePlacements(op.remove),place=decodePlacements(op.place);
  if(!remove||!place)return no('Daftar perubahan fasad tidak valid.');
  const result=planFacadeEdit(game.building,management.facade,{remove,place});
  if(!result.ok)return result;
  management.facade={...(management.facade??emptyFacade()),placements:result.placements};
  return yes;
 }
 const module=facadeModule(op.id);
 if(!module)return no('Modul fasad tidak tersedia.');
 const state=management.facade??emptyFacade();
 if(op.action==='buyFacade'){
  const owned=facadeOwned(state,module);
  if(op.expectedCost!==module.price)return no('Harga modul berubah. Periksa kembali.');
  if(module.category==='material'&&owned)return no('Bahan dinding ini sudah dibuka.');
  if(owned>=MAX_PIECES)return no('Koleksi modul ini sudah penuh.');
  if(game.local<module.price)return no('Saldo Lokal belum cukup.');
  game.local-=module.price;
  state.owned[module.id]=owned+1;
  management.facade=state;
  return yes;
 }
 const from=readPlacement({id:module.id,x:op.fromX,f:op.fromF});
 const source=from?state.placements.findIndex(p=>sameFacadePlacement(p,from)):-1;
 if(op.action==='removeFacade'){
  if(source<0)return no('Modul asal sudah berubah. Pilih ulang.');
  state.placements.splice(source,1);
  return yes;
 }
 if(op.action!=='placeFacade'&&op.action!=='moveFacade')return no('Tindakan fasad tidak tersedia.');
 const p=readPlacement({id:module.id,x:op.x,f:op.f});
 if(!p)return no('Petak fasad tidak valid.');
 if(op.action==='moveFacade'&&source<0)return no('Modul asal sudah berubah. Pilih ulang.');
 const check=checkFacadePlacement(game.building,state,p,op.action==='moveFacade'?from:undefined);
 if(!check.ok)return check;
 if(op.action==='moveFacade')state.placements[source]=p;
 else state.placements.push(p);
 management.facade=state;
 return yes;
}
