export interface GlobeAtlas {width:number;height:number;data:Uint8ClampedArray}

let atlasPromise:Promise<GlobeAtlas|undefined>|undefined;
export function loadGlobeAtlas(){
 return atlasPromise??=(async()=>{
  const image=new Image();
  image.src=import.meta.env.BASE_URL+'assets/world/globe-atlas-clouds.webp';
  try{await image.decode();}catch{return undefined;}
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx||!image.naturalWidth||!image.naturalHeight||image.naturalHeight%2)return undefined;
  ctx.drawImage(image,0,0);
  return {width:canvas.width,height:canvas.height/2,data:ctx.getImageData(0,0,canvas.width,canvas.height).data};
 })();
}
