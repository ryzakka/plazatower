import {key,type Cell,type Room} from './building';
import {roomType} from './catalog';
import {transitWingRoom} from './facilities';
import {DEFAULT_FACADE_FINISH,readFacadeFinish,type FacadeFinish} from './facade-finish';

export const ARUNIKA_FACADE_ASSET='exterior/district/arunika-facade.png';
const tileSize=64;
const tiles={upper:0,shopfront:1,entry:2,wall:3,side:4,roof:5,upperLight:6,groundLight:7};
let atlasPromise:Promise<HTMLImageElement|null>|undefined;
export function loadArunikaFacade(asset:(path:string)=>string){
 return atlasPromise??=new Promise(resolve=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=()=>resolve(null);
  image.src=asset(ARUNIKA_FACADE_ASSET);
 });
}

type ColorShift=readonly [number,number,number];
const wallShifts:Record<FacadeFinish['wall'],ColorShift>={ivory:[0,0,0],sage:[-59,-18,-13],sand:[-10,-38,-64]};
const frameShifts:Record<FacadeFinish['frame'],ColorShift>={teak:[0,0,0],espresso:[-33,-22,-12],bottle:[-70,13,-8]};
const roofs={
 terracotta:{shift:[0,0,0],ridge:'#733d33',finial:'#b77756',eave:'#593e32'},
 charcoal:{shift:[-58,5,30],ridge:'#3d454e',finial:'#79858d',eave:'#313941'},
 moss:{shift:[-61,22,-11],ridge:'#3a5033',finial:'#778450',eave:'#303c29'},
} satisfies Record<FacadeFinish['roof'],{shift:ColorShift;ridge:string;finial:string;eave:string}>;

// The opaque swatches in the atlas identify plaster and joinery. Glass, awnings and light tiles keep their colors.
const wallColors=new Set([
 0xead3af,0xc6a785,0x8b6e56,0x5b4639,0xf7e3c2,0x9f7b5d,0xb59171,0xcfad8b,0xd7b994,
 0xb99575,0xd2b38e,0xdec09a,0xc2a382,0xd4b28a,0xe6c7a0,0xad8a67,0x8a6a51,
]);
const frameColors=new Set([0x805942,0xac7952,0x382e28,0x745d4a]);
const recoloredAtlases=new Map<string,HTMLCanvasElement>();
function facadeAtlas(image:HTMLImageElement,finish:Readonly<FacadeFinish>){
 const {wall,frame,roof}=finish,defaults=DEFAULT_FACADE_FINISH;
 if(wall===defaults.wall&&frame===defaults.frame&&roof===defaults.roof)return image;
 const id=wall+'/'+frame+'/'+roof,cached=recoloredAtlases.get(id);
 if(cached)return cached;
 const canvas=document.createElement('canvas');
 canvas.width=image.naturalWidth;
 canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d');
 if(!ctx)return image;
 ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=data.data;
 const wallShift=wallShifts[wall],frameShift=frameShifts[frame],roofShift=roofs[roof].shift;
 for(let y=0;y<canvas.height;y++){
  for(let x=0;x<canvas.width;x++){
   const i=(y*canvas.width+x)*4;
   if(pixels[i+3]!==255)continue;
   const color=pixels[i]*0x10000+pixels[i+1]*0x100+pixels[i+2];
   const roofTile=y>=tileSize&&x>=tileSize&&x<2*tileSize;
   const shift=roofTile?roofShift:wallColors.has(color)?wallShift:frameColors.has(color)?frameShift:undefined;
   if(!shift)continue;
   pixels[i]+=shift[0];
   pixels[i+1]+=shift[1];
   pixels[i+2]+=shift[2];
  }
 }
 ctx.putImageData(data,0,0);
 recoloredAtlases.set(id,canvas);
 return canvas;
}

export function districtRoofSpans(cells:readonly Cell[]){
 const present=new Set(cells.filter(c=>c.f>=0).map(c=>key(c.x,c.f)));
 const has=(x:number,f:number)=>present.has(key(x,f));
 const exposed=(x:number,f:number)=>has(x,f)&&!has(x,f+1);
 return cells.flatMap(({x,f})=>{
  if(!exposed(x,f)||exposed(x-1,f))return [];
  let end=x+1;
  while(exposed(end,f))end++;
  return [{x,end,f,leftEdge:!has(x-1,f),rightEdge:!has(end,f)}];
 });
}

type FacadeRoom=Room&{active:boolean};
function facadeRooms(rooms:readonly FacadeRoom[]){
 const byCell=new Map<string,FacadeRoom>();
 for(const room of rooms){
  const type=roomType(room.type);
  if(!type||room.f<0||transitWingRoom(room))continue;
  for(let f=room.f;f<room.f+(type.height??1);f++){
   for(let x=room.x;x<room.x+type.width;x++){
    const cell=key(x,f),previous=byCell.get(cell);
    if(!previous||roomType(previous.type)?.kind!=='entry')byCell.set(cell,room);
   }
  }
 }
 return byCell;
}

export function paintDistrictFacade(ctx:CanvasRenderingContext2D,lights:CanvasRenderingContext2D|null,image:HTMLImageElement,
 cells:readonly Cell[],rooms:readonly FacadeRoom[],block:number,offsetX:number,ground:number,finish?:Readonly<FacadeFinish>){
 const materials=readFacadeFinish(finish)??DEFAULT_FACADE_FINISH;
 const atlas=facadeAtlas(image,materials),roofStyle=roofs[materials.roof];
 const roomsAt=facadeRooms(rooms);
 const present=new Set(cells.map(c=>key(c.x,c.f)));
 const sideWidth=Math.max(1,Math.round(block*.15));
 const tile=(target:CanvasRenderingContext2D,id:number,x:number,y:number,width=block,height=block)=>{
  target.drawImage(atlas,id%4*tileSize,Math.floor(id/4)*tileSize,tileSize,tileSize,x,y,width,height);
 };
 for(const cell of cells){
  if(cell.f<0)continue;
  const {x,f}=cell,room=roomsAt.get(key(x,f));
  const left=offsetX+x*block,top=ground-(f+1)*block;
  if(!present.has(key(x+1,f)))tile(ctx,tiles.side,left+block,top,sideWidth);
  const entry=room&&roomType(room.type)?.kind==='entry';
  const openBay=f===0||(x+f*2)%6<2;
  tile(ctx,!room?tiles.wall:entry?tiles.entry:openBay?tiles.shopfront:tiles.upper,left,top);
  if(room?.active&&lights&&(f===0||(x*5+f*3)%4!==1)){
   tile(lights,openBay?tiles.groundLight:tiles.upperLight,left,top);
   if(entry)lights.clearRect(left,top,block,Math.round(block*.36));
  }
  if(room&&!entry&&!present.has(key(x-1,f))&&f%3===1){
   const unit=Math.max(1,Math.round(block/26)),bottom=top+block-3*unit;
   ctx.fillStyle='#694c37';
   ctx.fillRect(left+3*unit,bottom-2*unit,8*unit,2*unit);
   ctx.fillStyle='#586a3a';
   ctx.fillRect(left+3*unit,bottom-5*unit,8*unit,3*unit);
   ctx.fillStyle='#8a9a52';
   ctx.fillRect(left+4*unit,bottom-6*unit,3*unit,3*unit);
   ctx.fillRect(left+8*unit,bottom-7*unit,2*unit,3*unit);
  }
 }
 const rise=Math.max(3,Math.round(block*.53)),eave=Math.max(1,Math.round(block*.09));
 for(const roof of districtRoofSpans(cells)){
  const top=ground-(roof.f+1)*block;
  const left=offsetX+roof.x*block-(roof.leftEdge?eave:0);
  const right=offsetX+roof.end*block+(roof.rightEdge?sideWidth:0);
  const slope=Math.min(Math.round(block*1.2),Math.floor((right-left)/3));
  const capLeft=left+(roof.leftEdge?slope:0),capRight=right-(roof.rightEdge?slope:0);
  const ridge=Math.round((left+right)/2);
  const crown=roof.leftEdge&&roof.rightEdge&&roof.end-roof.x>=3?Math.round(block*.22):0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left,top);
  ctx.lineTo(capLeft,top-rise);
  if(crown)ctx.lineTo(ridge,top-rise-crown);
  ctx.lineTo(capRight,top-rise);
  ctx.lineTo(right,top);
  ctx.closePath();
  ctx.clip();
  for(let x=left;x<right;x+=block)tile(ctx,tiles.roof,x,top-rise-crown,block,rise+crown);
  ctx.restore();
  ctx.strokeStyle=roofStyle.ridge;
  ctx.lineWidth=Math.max(1,Math.round(block*.05));
  ctx.beginPath();
  ctx.moveTo(capLeft,top-rise);
  if(crown)ctx.lineTo(ridge,top-rise-crown);
  ctx.lineTo(capRight,top-rise);
  ctx.stroke();
  if(crown){
   ctx.fillStyle=roofStyle.finial;
   ctx.fillRect(ridge-1,top-rise-crown-eave,2,eave);
  }
  ctx.fillStyle=roofStyle.eave;
  ctx.fillRect(left,top-eave,right-left,eave);
  ctx.fillStyle='#d6ad85';
  ctx.fillRect(left,top-eave,right-left,1);
 }
}
