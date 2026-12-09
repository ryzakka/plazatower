import {facadeModule} from './facade-catalog';
import {facadeOrder,type FacadePlacement} from './facade-modules';

export const facadeModes=['street','mixed','cutaway'] as const;
export type FacadeMode=typeof facadeModes[number];

export function readFacadeMode(value:string|null,legacy:string|null):FacadeMode{
 return facadeModes.find(mode=>mode===value)??(legacy==='off'?'cutaway':'street');
}

export const basementAlpha=(mode:FacadeMode,floor:number)=>floor>=0?1:mode==='mixed'?.32:mode==='street'?0:1;

export function facadeLayers(placements:readonly FacadePlacement[]){
 return placements.flatMap(placement=>{
  const module=facadeModule(placement.id);
  return module?[{placement,module}]:[];
 }).sort((a,b)=>facadeOrder(a.module)-facadeOrder(b.module));
}
