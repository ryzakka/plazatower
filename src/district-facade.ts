import {isFrontTransport,key,type Cell,type Room} from './building';
import {roomType} from './catalog';
import {transitWingRoom} from './facilities';
import {DEFAULT_FACADE_FINISH,readFacadeFinish,type FacadeFinish} from './facade-finish';
import {ARUNIKA_INTERIOR_ASSET,paintIllustratedInterior} from './district-interiors';

export const ARUNIKA_FACADE_ASSET='exterior/district/arunika-facade.png';
export const ARUNIKA_ROOF_CLEARANCE=1.23;
const tileSize=128;
const tiles={wall:0,side:1,roof:2,awning:3,planter:4,pendant:5,door:6,occupant:7};
const arunikaImages=new Map<string,Promise<HTMLImageElement|null>>();
function loadArunikaImage(asset:(path:string)=>string,path:string){
 const url=asset(path);
 let loaded=arunikaImages.get(url);
 if(!loaded){
  loaded=new Promise(resolve=>{
   const image=new Image();
   image.onload=()=>resolve(image);
   image.onerror=()=>resolve(null);
   image.src=url;
  });
  arunikaImages.set(url,loaded);
 }
 return loaded;
}
export const loadArunikaFacade=(asset:(path:string)=>string)=>loadArunikaImage(asset,ARUNIKA_FACADE_ASSET);
export const loadArunikaInteriors=(asset:(path:string)=>string)=>loadArunikaImage(asset,ARUNIKA_INTERIOR_ASSET);

type ColorShift=readonly [number,number,number];
const wallShifts:Record<FacadeFinish['wall'],ColorShift>={ivory:[0,0,0],sage:[-59,-18,-13],sand:[-10,-38,-64]};
const frames={
 teak:{shadow:'#483830',face:'#745442',light:'#ac7c5b'},
 espresso:{shadow:'#392e29',face:'#523d32',light:'#896346'},
 bottle:{shadow:'#27372d',face:'#496550',light:'#71866a'},
} satisfies Record<FacadeFinish['frame'],Timber>;
type RoofStyle={shift:ColorShift;ridge:string;finial:string;eave:string};
const roofs={
 terracotta:{shift:[0,0,0],ridge:'#733d33',finial:'#cb8b6d',eave:'#514035'},
 charcoal:{shift:[-58,5,30],ridge:'#3d454e',finial:'#79858d',eave:'#313941'},
 moss:{shift:[-61,22,-11],ridge:'#3a5033',finial:'#85945a',eave:'#303c29'},
} satisfies Record<FacadeFinish['roof'],RoofStyle>;

const recoloredAtlases=new Map<string,HTMLCanvasElement>();
function facadeAtlas(image:HTMLImageElement,finish:Readonly<FacadeFinish>){
 const {wall,roof}=finish,defaults=DEFAULT_FACADE_FINISH;
 if(wall===defaults.wall&&roof===defaults.roof)return image;
 const id=wall+'/'+roof,cached=recoloredAtlases.get(id);
 if(cached)return cached;
 const canvas=document.createElement('canvas');
 canvas.width=image.naturalWidth;
 canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d');
 if(!ctx)return image;
 ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=data.data;
 const wallShift=wallShifts[wall],roofShift=roofs[roof].shift;
 for(let y=0;y<canvas.height;y++){
  for(let x=0;x<canvas.width;x++){
   const i=(y*canvas.width+x)*4;
   if(pixels[i+3]!==255)continue;
   if(y>=tileSize||x>=3*tileSize)continue;
   const shift=x<2*tileSize?wallShift:roofShift;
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

export type FacadeRoom=Room&{active:boolean;interior?:HTMLImageElement|null;occupants?:number;staff?:number};
const masonry=[0xeee0c6,0xf5ead6,0xe3cfaf,0xd1b695,0xbea080,0x9b7d61,0x886d58,0x695449];
type DrawTile=(id:number,x:number,y:number,width:number,height:number)=>void;
type Stone={light:string;face:string;edge:string;side:string;shade:string;deep:string};
type Timber={shadow:string;face:string;light:string};

function facadeRooms(rooms:readonly FacadeRoom[]){
 const byCell=new Map<string,FacadeRoom>();
 for(const room of rooms){
  const type=roomType(room.type);
  if(!type||room.f<0||transitWingRoom(room))continue;
  for(let f=room.f;f<room.f+(type.height??1);f++){
   for(let x=room.x;x<room.x+type.width;x++){
    const cell=key(x,f),previous=byCell.get(cell);
    if(!previous||isFrontTransport(previous.type))byCell.set(cell,room);
   }
  }
 }
 return byCell;
}

function fill(ctx:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number){
 if(w<=0||h<=0)return;
 ctx.fillStyle=color;
 ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(x+w)-Math.round(x)),Math.max(1,Math.round(y+h)-Math.round(y)));
}

function facet(ctx:CanvasRenderingContext2D,color:string,points:readonly (readonly [number,number])[]){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));
 ctx.closePath();
 ctx.fillStyle=color;
 ctx.fill();
}

function stoneColor(color:number,shift:ColorShift){
 const channels=[color>>16,color>>8&255,color&255];
 return '#'+channels.map((value,i)=>Math.max(0,Math.min(255,value+shift[i])).toString(16).padStart(2,'0')).join('');
}

function paintPier(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,block:number,stone:Stone){
 const cap=block*.10;
 fill(ctx,stone.deep,x,y,w,h);
 fill(ctx,stone.edge,x,y,w*.70,h);
 fill(ctx,stone.face,x+w*.13,y+cap,w*.51,h-2*cap);
 fill(ctx,stone.light,x+w*.16,y+cap,w*.16,h-2*cap);
 fill(ctx,stone.shade,x+w*.63,y+cap,w*.19,h-2*cap);
 const shade=ctx.createLinearGradient(x,y,x+w,y);
 shade.addColorStop(0,'#fff1d41a');
 shade.addColorStop(.57,'#fff1d400');
 shade.addColorStop(1,'#4f382b28');
 ctx.fillStyle=shade;
 ctx.fillRect(Math.round(x),Math.round(y+cap),Math.round(w),Math.max(1,Math.round(h-2*cap)));
 for(const top of [y,y+h-cap]){
  fill(ctx,stone.shade,x-w*.10,top,w*1.19,cap);
  fill(ctx,stone.light,x-w*.14,top,w*1.26,cap*.30);
  fill(ctx,stone.side,x-w*.04,top+cap*.42,w*1.12,cap*.23);
 }
}

function paintFacadeBay(ctx:CanvasRenderingContext2D,tile:DrawTile,room:FacadeRoom,
 x:number,y:number,w:number,h:number,block:number,timber:Timber,illustrations:HTMLImageElement|undefined){
 const type=roomType(room.type)!;
 const entry=type.kind==='entry';
 const ground=room.f===0;
 const frame=block*.045;
 const left=x+block*.12,top=y+block*.13,width=w-block*.24,height=h-block*.25;
 fill(ctx,timber.shadow,left,top,width,height);
 const innerX=left+frame,innerY=top+frame,innerW=width-2*frame,innerH=height-2*frame;
 fill(ctx,ground?'#73604e':'#9a8777',innerX,innerY,innerW,innerH);
 fill(ctx,'#59493d',innerX,innerY+innerH*.75,innerW,innerH*.25);
 const image=room.interior;
 ctx.filter=room.active?'none':'saturate(83%) brightness(81%)';
 const illustrated=paintIllustratedInterior(ctx,illustrations,type,image,innerX,innerY,innerW,innerH);
 if(!illustrated&&image){
  // Reuse the actual room interior. Crop its sign band and original outer jambs.
  const iw=image.naturalWidth,ih=image.naturalHeight;
  const crop=ih*.12;
  ctx.filter=room.active?'saturate(62%) brightness(89%)':'saturate(48%) brightness(73%)';
  ctx.drawImage(image,crop,ih*.28,iw-2*crop,ih*.65,Math.round(innerX),Math.round(innerY),Math.round(innerW),Math.round(innerH));
 }
 ctx.filter='none';
 const shadow=ctx.createLinearGradient(innerX,innerY,innerX,innerY+block*.26);
 shadow.addColorStop(0,'#34252088');
 shadow.addColorStop(1,'#34252000');
 ctx.fillStyle=shadow;
 ctx.fillRect(innerX,innerY,innerW,block*.26);
 facet(ctx,'#382c2340',[[innerX,innerY],[innerX+block*.13,innerY+block*.12],[innerX+block*.09,innerY+innerH],[innerX,innerY+innerH]]);
 fill(ctx,timber.face,left,top,width,frame);
 fill(ctx,timber.light,left+frame,top+frame,frame*.62,height-2*frame);
 fill(ctx,timber.face,left,top+height-frame,width,frame);
 if(w>=block*1.9){
  const x1=left+width*.23,x2=left+width*.77;
  fill(ctx,timber.face,x1,top,frame,height);
  fill(ctx,timber.face,x2,top,frame,height);
 }
 if(!entry){
  const lampW=block*.31;
  if(!illustrated)tile(tiles.pendant,left+(width-lampW)/2,innerY,lampW,block*.24);
  if(room.active&&((room.occupants??0)>0||(room.staff??0)>0)){
   tile(tiles.occupant,left+width*.60,innerY+innerH*.46,block*.21,innerH*.51);
  }
  if(w>=block*1.9&&room.f%2===0){
   facet(ctx,'#dae1d02a',[[left+width*.24,innerY],[left+width*.58,innerY],[left+width*.41,innerY+innerH],[left+width*.24,innerY+innerH]]);
  }
  return;
 }
 const doorWidth=Math.min(innerW*.55,block*.97),doorX=left+(width-doorWidth)/2;
 if(illustrated){
  const doorTop=innerY+height*.22,doorH=innerY+innerH-doorTop,bar=Math.max(1,block*.035);
  fill(ctx,'#d9ae7334',doorX,doorTop,doorWidth,doorH);
  fill(ctx,timber.shadow,doorX,doorTop,doorWidth,bar);
  fill(ctx,timber.shadow,doorX,doorTop,bar,doorH);
  fill(ctx,timber.shadow,doorX+doorWidth-bar,doorTop,bar,doorH);
  fill(ctx,timber.shadow,doorX+doorWidth/2-bar/2,doorTop,bar,doorH);
  fill(ctx,'#cda976',doorX+doorWidth*.42,doorTop+doorH*.57,bar*.65,doorH*.19);
  fill(ctx,'#cda976',doorX+doorWidth*.56,doorTop+doorH*.57,bar*.65,doorH*.19);
 }else tile(tiles.door,doorX,innerY+height*.12,doorWidth,height*.88);
 const awningWidth=w-block*.15;
 tile(tiles.awning,x+(w-awningWidth)/2,y+block*.075,awningWidth,block*.27);
 if(w>=block*1.9){
  tile(tiles.planter,left+block*.09,y+h-block*.39,block*.38,block*.32);
  tile(tiles.planter,left+width-block*.43,y+h-block*.39,block*.38,block*.32);
 }
}

function paintRoofTier(ctx:CanvasRenderingContext2D,tile:DrawTile,
 left:number,right:number,base:number,rise:number,slopeLeft:number,slopeRight:number,block:number,style:RoofStyle){
 const top=base-rise;
 const shoulderLeft=left+slopeLeft,shoulderRight=right-slopeRight;
 const curl=Math.max(1,Math.round(block*.115));
 const profile=[
  [left,base-curl],[left+slopeLeft*.18,base-curl*.48],[left+slopeLeft*.48,base-rise*.30],
  [left+slopeLeft*.75,base-rise*.64],[shoulderLeft,top],
  [shoulderRight,top],[right-slopeRight*.75,base-rise*.64],[right-slopeRight*.48,base-rise*.30],
  [right-slopeRight*.18,base-curl*.48],[right,base-curl],[right,base],[left,base],
 ] as const;
 facet(ctx,style.ridge,profile);
 ctx.save();
 ctx.clip();
 const repeat=block*.91;
 for(let x=left;x<right;x+=repeat)tile(tiles.roof,x,top,repeat,rise);
 if(slopeRight){
  facet(ctx,'#39232250',[[shoulderRight,top],[right,base-curl],[right,base],[right-slopeRight*.80,base]]);
 }
 fill(ctx,'#361f2638',left,base-block*.13,right-left,block*.13);
 ctx.restore();
 fill(ctx,style.ridge,shoulderLeft,top,shoulderRight-shoulderLeft,block*.05);
 fill(ctx,style.finial,shoulderLeft+1,top-1,shoulderRight-shoulderLeft-2,1);
 fill(ctx,style.eave,left,base,right-left,block*.12);
 fill(ctx,style.ridge,left,base,right-left,block*.06);
 fill(ctx,style.finial,left+1,base-1,right-left-2,1);
 if(slopeLeft)facet(ctx,style.ridge,[[left,base-curl-1],[left+curl*.70,base-curl*.46],[left+curl*1.6,base-1],[left,base-1]]);
 if(slopeRight)facet(ctx,style.ridge,[[right,base-curl-1],[right-curl*.70,base-curl*.46],[right-curl*1.6,base-1],[right,base-1]]);
}

function paintFacadeRoof(ctx:CanvasRenderingContext2D,tile:DrawTile,roof:ReturnType<typeof districtRoofSpans>[number],
 block:number,offsetX:number,ground:number,style:RoofStyle,side:number){
 const exposed=roof.leftEdge&&roof.rightEdge;
 const left=offsetX+roof.x*block-(roof.leftEdge?block*.11:0);
 const right=offsetX+roof.end*block+(roof.rightEdge?side:0);
 const width=right-left,base=ground-(roof.f+1)*block+block*.025;
 const tiered=exposed&&roof.end-roof.x>=2;
 const rise=block*(tiered ? .60 : exposed ? .59 : .37);
 const slope=Math.min(block*1.03,width*.36);
 paintRoofTier(ctx,tile,left,right,base,rise,roof.leftEdge?slope:0,roof.rightEdge?slope:0,block,style);
 if(tiered){
  const inset=Math.min(width*.19,block*.83),upperRise=block*.53,upperBase=base-rise+block*.165;
  const upperWidth=width-inset*2,upperSlope=Math.min(block*.83,upperWidth*.41);
  paintRoofTier(ctx,tile,left+inset,right-inset,upperBase,upperRise,upperSlope,upperSlope,block,style);
  const center=(left+right)/2,tip=upperBase-upperRise;
  fill(ctx,style.ridge,center-block*.030,tip-block*.16,block*.060,block*.16);
  fill(ctx,style.ridge,center-block*.069,tip-block*.063,block*.138,block*.07);
  fill(ctx,style.finial,center-block*.044,tip-block*.12,block*.088,block*.045);
 }
}

export type FacadePresentation={illustrations?:HTMLImageElement;signBand?:number};
export function paintDistrictFacade(ctx:CanvasRenderingContext2D,lights:CanvasRenderingContext2D|null,image:HTMLImageElement,
 cells:readonly Cell[],rooms:readonly FacadeRoom[],block:number,offsetX:number,ground:number,finish?:Readonly<FacadeFinish>,
 {illustrations,signBand=0}:FacadePresentation={}){
 const materials=readFacadeFinish(finish)??DEFAULT_FACADE_FINISH;
 const atlas=facadeAtlas(image,materials),roofStyle=roofs[materials.roof],timber=frames[materials.frame];
 const wall=wallShifts[materials.wall];
 const [face,light,edge,side,shade,deep]=[0,1,2,3,5,7].map(i=>stoneColor(masonry[i],wall));
 const stone={face,light,edge,side,shade,deep};
 const roomsAt=facadeRooms(rooms),above=cells.filter(c=>c.f>=0);
 const present=new Set(above.map(c=>key(c.x,c.f)));
 const floorTop=(f:number)=>ground-(f+1)*block-(f>0?signBand:0);
 const sideWidth=Math.max(1,Math.round(block*.15));
 const tile:DrawTile=(id,x,y,width,height)=>{
  const dx=Math.round(x),dy=Math.round(y);
  ctx.drawImage(atlas,id%4*tileSize,Math.floor(id/4)*tileSize,tileSize,tileSize,dx,dy,
   Math.max(1,Math.round(x+width)-dx),Math.max(1,Math.round(y+height)-dy));
 };
 const openings=new Map<FacadeRoom,Cell[]>();
 for(const cell of above){
  const {x,f}=cell,left=offsetX+x*block,top=floorTop(f);
  if(!present.has(key(x+1,f)))tile(tiles.side,left+block,top,sideWidth,block);
  tile(tiles.wall,left,top,block,block);
  if(f===0&&signBand){
   tile(tiles.wall,left,top-signBand,block,signBand);
   if(!present.has(key(x+1,f)))tile(tiles.side,left+block,top-signBand,sideWidth,signBand);
   fill(ctx,stone.light,left,top-signBand,block,block*.055);
   fill(ctx,stone.shade,left,top-block*.045,block,block*.045);
  }
  const room=roomsAt.get(key(x,f));
  if(!room)continue;
  const opening=openings.get(room);
  if(opening)opening.push(cell);
  else openings.set(room,[cell]);
 }
 for(const [room,surface] of openings){
  const type=roomType(room.type)!;
  const w=type.width*block,y=floorTop(room.f+(type.height??1)-1);
  const x=offsetX+room.x*block,h=floorTop(room.f)+block-y;
  ctx.save();
  ctx.beginPath();
  for(const cell of surface)ctx.rect(offsetX+cell.x*block,floorTop(cell.f),block,block);
  ctx.clip();
  paintFacadeBay(ctx,tile,room,x,y,w,h,block,timber,illustrations);
  ctx.restore();
  if(room.active&&lights){
   for(const cell of surface){
    const left=offsetX+cell.x*block,top=floorTop(cell.f);
    const warm=lights.createLinearGradient(left,top+block*.16,left,top+block*.86);
    warm.addColorStop(0,'#ffd39455');
    warm.addColorStop(.54,'#f6b26c33');
    warm.addColorStop(1,'#e59a3c08');
    lights.fillStyle=warm;
    lights.fillRect(left+block*.15,top+block*.16,block*.70,block*.70);
   }
  }
 }
 for(const {x,f} of above){
  const left=offsetX+x*block,top=floorTop(f),bottom=top+block;
  const leftEdge=!present.has(key(x-1,f)),rightEdge=!present.has(key(x+1,f));
  const room=roomsAt.get(key(x,f));
  const band=f===0?signBand:0;
  if(leftEdge)paintPier(ctx,left-block*.026,top-band,block*.17,block+band,block,stone);
  if(rightEdge)paintPier(ctx,left+block*.86,top-band,block*.17,block+band,block,stone);
  if(room&&f>0&&leftEdge&&f%3===1)tile(tiles.planter,left+block*.11,bottom-block*.37,block*.35,block*.29);
  if(room&&room===roomsAt.get(key(x,f-1)))continue;
  const start=left-(leftEdge?block*.075:0);
  const end=left+block+(rightEdge?sideWidth:0);
  fill(ctx,stone.deep,start,bottom-block*.103,end-start,block*.14);
  fill(ctx,stone.shade,start,bottom-block*.12,end-start,block*.11);
  fill(ctx,stone.light,start,bottom-block*.115,end-start,block*.045);
  fill(ctx,stone.edge,start,bottom-block*.061,end-start,block*.055);
 }
 for(const roof of districtRoofSpans(above))paintFacadeRoof(ctx,tile,roof,block,offsetX,ground-signBand,roofStyle,sideWidth);
}
