import {inLand,key,MAX_FLOOR,MAX_LAND,type Building,type Cell,type Result} from './building.ts';
import {FACADE_MODULES,facadeModule,type FacadeId,type FacadeModule} from './facade-catalog.ts';
import type {Game} from './construction.ts';

export type FacadePlacement=Cell&{id:FacadeId};
export type FacadeState={owned:Partial<Record<FacadeId,number>>;placements:FacadePlacement[]};
export const emptyFacade=():FacadeState=>({owned:{},placements:[]});
export const FACADE_ACTIONS=['buyFacade','placeFacade','moveFacade','removeFacade'];
const MAX_PIECES=MAX_LAND*(MAX_FLOOR+1);
const yes:Result={ok:true};
const no=(reason:string):Result=>({ok:false,reason});
export const sameFacadePlacement=(a:FacadePlacement,b:FacadePlacement)=>a.id===b.id&&a.x===b.x&&a.f===b.f;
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
  const installed=facadeModule(other.id)!;
  return layer(installed)===layer(module)&&overlaps(p,module,other,installed);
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
export function readFacade(value:unknown):FacadeState|undefined{
 if(!value||typeof value!=='object')return;
 const source=value as Partial<FacadeState>,state=emptyFacade();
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
