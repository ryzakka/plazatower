export const facadeModes=['street','mixed','cutaway'] as const;
export type FacadeMode=typeof facadeModes[number];
export const wallModes=['interior','mixed','exterior'] as const;
export type WallMode=typeof wallModes[number];

export function readWallMode(value:string|null):WallMode{
 return wallModes.find(mode=>mode===value)??'interior';
}

export const wallFloorVisible=(mode:WallMode,openFloor:number,floor:number)=>floor<0||mode==='interior'||(mode==='mixed'&&floor===openFloor);

export function readFacadeMode(value:string|null,legacy:string|null):FacadeMode{
 return facadeModes.find(mode=>mode===value)??(legacy==='off'?'cutaway':'street');
}

export const basementAlpha=(mode:FacadeMode,floor:number)=>floor>=0?1:mode==='mixed'?.32:mode==='street'?0:1;
