/** Presentation-only district keys. Index order must match world.DISTRICTS. */
export const IMMERSION_REGIONS=['arunika','embun','nirmala','savana','cakrawala','pendar'] as const;
export function regionKey(index:number){return IMMERSION_REGIONS[index]??IMMERSION_REGIONS[0];}
export const districtPanoramaPath=(index:number)=>`exterior/district/${regionKey(index)}-skyline.webp`;
export const immersionPath=(kind:string,index:number)=>`immersion/${kind}-${regionKey(index)}.${kind==='icon'||kind==='logo'?'webp':'png'}`;
export const IMMERSION_TEXTURES=[...IMMERSION_REGIONS.flatMap((_,i)=>['far','grove','grass'].map(kind=>({key:`im-${kind}-${i}`,path:immersionPath(kind,i)}))),...['soil','paving','road','clouds','lamp','car-0','car-1'].map(kind=>({key:`im-${kind}`,path:`immersion/${kind}.png`}))];
/** Aligned, repeating tiles in world space. Shift is a cosmetic parallax offset. */
export function repeatPositions(left:number,right:number,width:number,shift=0){if(!Number.isFinite(left+right+width+shift)||width<=0||right<=left)return [];const start=Math.floor((left-shift)/width),end=Math.ceil((right-shift)/width);return Array.from({length:Math.min(128,Math.max(0,end-start))},(_,i)=>(start+i)*width+shift);}
