import {isFrontTransport,key,type Cell,type Room} from './building';
import {roomType} from './catalog';
import {transitWingRoom} from './facilities';
import type {FacadeLayout,FacadeOpening} from './facade-layout';
import {DEFAULT_FACADE_FINISH,facadeFinishOptions,readFacadeFinish,type FacadeFinish} from './facade-finish';
import {ARUNIKA_INTERIOR_ASSET,paintIllustratedInterior} from './district-interiors';

export const ARUNIKA_FACADE_ASSET='exterior/district/arunika-facade.png';
export const ARUNIKA_MATERIALS_ASSET='exterior/district/arunika-walls.webp';
export const ARUNIKA_ROOF_MATERIALS_ASSET='exterior/district/arunika-roofs.webp';
export const ARUNIKA_ROOF_CLEARANCE=1.55;
export const ARUNIKA_SIDE_DEPTH=.255;
export const ARUNIKA_ROOF_OVERHANG=.18;
const tileSize=128;
const tiles={wall:0,roof:2,awning:3,planter:4,pendant:5,occupant:7};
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
export const loadArunikaMaterials=(asset:(path:string)=>string)=>loadArunikaImage(asset,ARUNIKA_MATERIALS_ASSET);
export const loadArunikaRoofMaterials=(asset:(path:string)=>string)=>loadArunikaImage(asset,ARUNIKA_ROOF_MATERIALS_ASSET);

type ColorShift=readonly [number,number,number];
const wallShifts:Record<FacadeFinish['wall'],ColorShift>={ivory:[0,0,0],sage:[-59,-18,-13],sand:[-10,-38,-64]};
const frames={
 teak:{shadow:'#483830',face:'#745442',light:'#ac7c5b'},
 espresso:{shadow:'#392e29',face:'#523d32',light:'#896346'},
 bottle:{shadow:'#27372d',face:'#496550',light:'#71866a'},
} satisfies Record<FacadeFinish['frame'],Timber>;
type RoofStyle={shift:ColorShift;tone:ColorShift;ridge:string;finial:string;eave:string};
const roofs={
 terracotta:{shift:[0,0,0],tone:[177,107,80],ridge:'#733d33',finial:'#cb8b6d',eave:'#514035'},
 charcoal:{shift:[-58,5,30],tone:[91,100,111],ridge:'#3d454e',finial:'#79858d',eave:'#313941'},
 moss:{shift:[-61,22,-11],tone:[107,125,76],ridge:'#3a5033',finial:'#85945a',eave:'#303c29'},
 straw:{shift:[3,36,34],tone:[185,150,94],ridge:'#806039',finial:'#d9af7a',eave:'#59422f'},
 navy:{shift:[-87,11,48],tone:[83,122,146],ridge:'#314d62',finial:'#9bb4c5',eave:'#344350'},
} satisfies Record<FacadeFinish['roof'],RoofStyle>;
const autoRoofMaterials={joglo:'tile',limasan:'tile',pelana:'wood',menara:'thatch',pesisir:'metal',gergaji:'metal',lengkung:'tile',teras:'tile'} as const;
const roofMaterialColumns={wood:0,thatch:1,metal:2} as const;

const recoloredAtlases=new Map<string,HTMLCanvasElement>();
const recoloredWalls=new Map<FacadeFinish['wall'],HTMLCanvasElement>();
const recoloredRoofs=new Map<FacadeFinish['roof'],HTMLCanvasElement>();
function roofMaterialAtlas(image:HTMLImageElement,color:FacadeFinish['roof']){
 const cached=recoloredRoofs.get(color);
 if(cached)return cached;
 const canvas=document.createElement('canvas');
 canvas.width=image.naturalWidth;
 canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d');
 if(!ctx)return image;
 ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=data.data,tone=roofs[color].tone;
 for(let i=0;i<pixels.length;i+=4){
  const light=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722-128)*.86;
  for(let c=0;c<3;c++)pixels[i+c]=tone[c]+light;
 }
 ctx.putImageData(data,0,0);
 recoloredRoofs.set(color,canvas);
 return canvas;
}
function wallAtlas(image:HTMLImageElement,wall:FacadeFinish['wall']){
 if(wall===DEFAULT_FACADE_FINISH.wall)return image;
 const cached=recoloredWalls.get(wall);
 if(cached)return cached;
 const canvas=document.createElement('canvas');
 canvas.width=image.naturalWidth;
 canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d');
 if(!ctx)return image;
 ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height);
 const shift=wallShifts[wall];
 for(let i=0;i<data.data.length;i+=4){
  const strength=i/4%canvas.width>=tileSize*2?.55:1;
  for(let c=0;c<3;c++)data.data[i+c]+=shift[c]*strength;
 }
 ctx.putImageData(data,0,0);
 recoloredWalls.set(wall,canvas);
 return canvas;
}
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
type DrawWall=(x:number,y:number,width:number,height:number)=>void;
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
 const cast=ctx.createLinearGradient(x+w,y,x+w+block*.09,y);
 cast.addColorStop(0,'#30221c55');
 cast.addColorStop(1,'#30221c00');
 ctx.fillStyle=cast;
 ctx.fillRect(Math.round(x+w),Math.round(y+cap),Math.round(block*.09),Math.round(h-2*cap));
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
 fill(ctx,'#fff4dc37',x+w*.29,y+cap*1.7,w*.07,h-cap*3.4);
 fill(ctx,'#493a2d45',x+w*.81,y+cap,w*.13,h-cap*2);
}

function paintSideWall(ctx:CanvasRenderingContext2D,wall:DrawWall,x:number,y:number,w:number,h:number,block:number,stone:Stone){
 const rise=Math.round(block*.065);
 facet(ctx,stone.side,[[x,y],[x+w,y-rise],[x+w,y+h-rise],[x,y+h]]);
 ctx.save();
 ctx.clip();
 wall(x,y-rise,w,h+rise);
 const shade=ctx.createLinearGradient(x,y,x+w,y);
 shade.addColorStop(0,'#553b352c');
 shade.addColorStop(1,'#3d302c82');
 ctx.fillStyle=shade;
 ctx.fillRect(Math.round(x),Math.round(y-rise),Math.round(w),Math.round(h+rise));
 fill(ctx,stone.deep,x+w-block*.025,y-rise,block*.025,h);
 for(let row=y+block*.25;row<y+h-block*.09;row+=block*.24){
  facet(ctx,'#41302851',[[x,row],[x+w,row-rise],[x+w,row-rise+1],[x,row+1]]);
 }
 ctx.restore();
}

function paintRoomInterior(ctx:CanvasRenderingContext2D,room:FacadeRoom,innerX:number,innerY:number,innerW:number,innerH:number,
 illustrations:HTMLImageElement|undefined){
 const type=roomType(room.type)!;
 fill(ctx,room.f===0?'#73604e':'#9a8777',innerX,innerY,innerW,innerH);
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
 return illustrated;
}

function paintFacadeBay(ctx:CanvasRenderingContext2D,tile:DrawTile,room:FacadeRoom,
 x:number,y:number,w:number,h:number,block:number,timber:Timber,illustrations:HTMLImageElement|undefined,detail:NonNullable<FacadeFinish['detail']>){
 const type=roomType(room.type)!;
 const entry=type.kind==='entry';
 const frame=block*.045;
 const left=x+block*.12,top=y+block*.13,width=w-block*.24,height=h-block*.25;
 fill(ctx,timber.shadow,left,top,width,height);
 const innerX=left+frame,innerY=top+frame,innerW=width-2*frame,innerH=height-2*frame;
 const illustrated=paintRoomInterior(ctx,room,innerX,innerY,innerW,innerH,illustrations);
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
  if(room.f>0&&(type.kind==='housing'||type.kind==='business'||type.kind==='relaxation')){
   if(detail==='awning'){
    fill(ctx,'#3425204a',left-block*.02,top+block*.10,width+block*.04,block*.22);
    tile(tiles.awning,left-block*.04,top-block*.04,width+block*.08,block*.22);
   }
   if(detail==='balcony'){
    const railY=y+h-block*.27;
    fill(ctx,timber.shadow,left,railY,width,block*.036);
    fill(ctx,timber.light,left,railY-block*.015,width,block*.023);
    for(let post=left+block*.055;post<left+width;post+=block*.145)
     fill(ctx,timber.shadow,post,railY,block*.024,block*.175);
    fill(ctx,timber.face,left-block*.035,railY+block*.155,width+block*.07,block*.065);
    const planter=Math.min(width*.42,block*.37);
    tile(tiles.planter,left+block*.07,railY-block*.15,planter,block*.27);
    if(w>=block*1.9)tile(tiles.planter,left+width-planter-block*.07,railY-block*.15,planter,block*.27);
   }
  }
  return;
 }
 const awningWidth=w-block*.15;
 tile(tiles.awning,x+(w-awningWidth)/2,y+block*.075,awningWidth,block*.27);
 if(w>=block*1.9){
  tile(tiles.planter,left+block*.09,y+h-block*.39,block*.38,block*.32);
  tile(tiles.planter,left+width-block*.43,y+h-block*.39,block*.38,block*.32);
 }
}

function paintRoofTier(ctx:CanvasRenderingContext2D,surface:DrawWall,
 left:number,right:number,base:number,rise:number,slopeLeft:number,slopeRight:number,block:number,style:RoofStyle,curved=true){
 const top=base-rise;
 const shoulderLeft=left+slopeLeft,shoulderRight=right-slopeRight;
 const curl=curved?Math.max(1,Math.round(block*.115)):0;
 const profile=curved?[
  [left,base-curl],[left+slopeLeft*.18,base-curl*.48],[left+slopeLeft*.48,base-rise*.30],
  [left+slopeLeft*.75,base-rise*.64],[shoulderLeft,top],
  [shoulderRight,top],[right-slopeRight*.75,base-rise*.64],[right-slopeRight*.48,base-rise*.30],
  [right-slopeRight*.18,base-curl*.48],[right,base-curl],[right,base],[left,base],
 ] as const:[[left,base],[shoulderLeft,top],[shoulderRight,top],[right,base]] as const;
 facet(ctx,style.ridge,profile);
 ctx.save();
 ctx.clip();
 const repeat=block*.91;
 for(let x=left;x<right;x+=repeat)surface(x,top,repeat,rise);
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
 if(curved&&slopeLeft)facet(ctx,style.ridge,[[left,base-curl-1],[left+curl*.70,base-curl*.46],[left+curl*1.6,base-1],[left,base-1]]);
 if(curved&&slopeRight)facet(ctx,style.ridge,[[right,base-curl-1],[right-curl*.70,base-curl*.46],[right-curl*1.6,base-1],[right,base-1]]);
}

function paintTimberGable(ctx:CanvasRenderingContext2D,mid:number,base:number,half:number,rise:number,block:number,style:RoofStyle,timber:Timber){
 const top=base-rise;
 const triangle=[[mid-half,base],[mid,top],[mid+half,base]] as const;
 facet(ctx,style.ridge,triangle);
 ctx.save();
 ctx.clip();
 fill(ctx,timber.shadow,mid-half,top,half*2,base-top);
 for(let slat=mid-half;slat<mid+half;slat+=block*.10)
  fill(ctx,timber.face,slat,top,block*.058,base-top);
 for(let beam=top+block*.29;beam<base;beam+=block*.155)
  fill(ctx,timber.light,mid-half,beam,half*2,block*.027);
 ctx.restore();
 ctx.beginPath();
 ctx.moveTo(mid-half,base);
 ctx.lineTo(mid,top);
 ctx.lineTo(mid+half,base);
 ctx.strokeStyle=style.ridge;
 ctx.lineWidth=Math.max(2,block*.10);
 ctx.stroke();
 ctx.strokeStyle=style.finial;
 ctx.lineWidth=Math.max(1,block*.032);
 ctx.stroke();
 fill(ctx,style.eave,mid-half,base-block*.03,half*2,block*.075);
}

function paintCurvedGable(ctx:CanvasRenderingContext2D,tile:DrawTile,wall:DrawWall,left:number,right:number,base:number,
 block:number,stone:Stone,timber:Timber,planted:boolean){
 const width=right-left,top=base-block*.96;
 const outline=[
  [0,0],[0,.47],[.10,.47],[.10,.55],[.21,.55],[.21,.63],[.31,.63],[.31,.73],
  [.36,.73],[.38,.84],[.42,.94],[.46,.99],[.50,1],[.54,.99],[.58,.94],[.62,.84],
  [.64,.73],[.69,.73],[.69,.63],[.79,.63],[.79,.55],[.90,.55],[.90,.47],[1,.47],[1,0],
 ] as const;
 facet(ctx,stone.face,outline.map(([x,y])=>[left+x*width,base-y*(base-top)] as const));
 ctx.save();
 ctx.clip();
 wall(left,top,width,base-top);
 ctx.strokeStyle=stone.shade;
 ctx.lineWidth=Math.max(2,block*.10);
 ctx.stroke();
 ctx.strokeStyle=stone.light;
 ctx.lineWidth=Math.max(1,block*.046);
 ctx.stroke();
 const centers=width>=block*1.8?[.24,.5,.76]:[.5];
 for(const center of centers){
  const x=left+width*center,w=Math.min(width*.29,block*.43),bottom=base-block*.08;
  const h=block*(center===.5?.53:.37),spring=bottom-h+w/2;
  ctx.beginPath();
  ctx.moveTo(x-w/2,bottom);
  ctx.lineTo(x-w/2,spring);
  ctx.arc(x,spring,w/2,Math.PI,0);
  ctx.lineTo(x+w/2,bottom);
  ctx.closePath();
  ctx.fillStyle='#a47950';
  ctx.fill();
  ctx.lineWidth=Math.max(1,block*.078);
  ctx.strokeStyle=stone.edge;
  ctx.stroke();
  ctx.lineWidth=Math.max(1,block*.032);
  ctx.strokeStyle=timber.shadow;
  ctx.stroke();
  fill(ctx,timber.shadow,x-block*.014,spring-w*.44,block*.028,bottom-spring+w*.44);
  fill(ctx,timber.face,x-w/2,spring+block*.036,w,block*.029);
  fill(ctx,stone.light,x-w*.61,bottom,w*1.22,block*.055);
  if(planted)tile(tiles.planter,x-w*.62,bottom-block*.05,w*1.24,block*.16);
 }
 ctx.restore();
 fill(ctx,stone.shade,left,base-block*.05,width,block*.15);
 fill(ctx,stone.light,left-block*.02,base-block*.042,width+block*.04,block*.054);
 fill(ctx,stone.edge,left,base+block*.027,width,block*.04);
}

function paintFacadeRoof(ctx:CanvasRenderingContext2D,tile:DrawTile,surface:DrawWall,roof:ReturnType<typeof districtRoofSpans>[number],
 block:number,offsetX:number,ground:number,style:RoofStyle,side:number,wall:DrawWall,stone:Stone,timber:Timber,
 options:ReturnType<typeof facadeFinishOptions>){
 const model=options.roofModel,planted=options.detail==='balcony';
 const exposed=roof.leftEdge&&roof.rightEdge;
 const overhang={compact:-.071,standard:0,wide:ARUNIKA_ROOF_OVERHANG}[options.roofEaves]*block;
 const left=offsetX+roof.x*block-(roof.leftEdge?block*.11+overhang:0);
 const right=offsetX+roof.end*block+(roof.rightEdge?side+overhang:0);
 const width=right-left,base=ground-(roof.f+1)*block+block*.025;
 if(model==='teras'){
  fill(ctx,style.eave,left,base-block*.22,width,block*.32);
  wall(left,base-block*.20,width,block*.25);
  if(options.roofMaterial!=='auto')for(let x=left;x<right;x+=block*.8)
   surface(x,base-block*.16,Math.min(block*.8,right-x),block*.10);
  fill(ctx,style.ridge,left,base-block*.23,width,block*.065);
  fill(ctx,style.finial,left,base-block*.235,width,block*.027);
  for(let post=left+block*.12;post<right-block*.14;post+=block*.27)
   fill(ctx,stone.shade,post,base-block*.16,block*.035,block*.15);
  fill(ctx,stone.light,left,base-block*.015,width,block*.044);
  if(planted)for(let x=left+block*.32;x+block*.25<right;x+=block*.83)
   tile(tiles.planter,x,base-block*.34,block*.25,block*.16);
  return;
 }
 if(exposed&&model==='lengkung'){
  paintRoofTier(ctx,surface,left,right,base,block*.52,Math.min(block*.72,width*.33),Math.min(block*.72,width*.33),block,style,false);
  paintCurvedGable(ctx,tile,wall,left+block*.095,right-block*.095,base,block,stone,timber,planted);
  return;
 }
 if(model==='limasan'||model==='pelana'){
  const slope=Math.min(block*(model==='limasan'?1.20:.77),width*.43);
  paintRoofTier(ctx,surface,left,right,base,block*(exposed?.53:.36),roof.leftEdge?slope:0,roof.rightEdge?slope:0,block,style,false);
  if(exposed&&model==='pelana')paintTimberGable(ctx,(left+right)/2,base-block*.18,Math.min(width*.42,block*1.02),block*1.03,block,style,timber);
  return;
 }
 if(model==='menara'){
  const slope=Math.min(block*.88,width*.35);
  paintRoofTier(ctx,surface,left,right,base,block*(exposed?.39:.31),roof.leftEdge?slope:0,roof.rightEdge?slope:0,block,style,false);
  if(exposed){
   const half=Math.min(block*.74,width*.31),center=(left+right)/2;
   paintRoofTier(ctx,surface,center-half,center+half,base-block*.33,block*1.07,half*.94,half*.94,block,style,false);
  }
  return;
 }
 if(model==='pesisir'){
  const middle=(left+right)/2,fold=width*.227;
  paintRoofTier(ctx,surface,left,middle,base,block*.46,roof.leftEdge?fold:0,fold,block,style,false);
  paintRoofTier(ctx,surface,middle,right,base,block*.38,fold,roof.rightEdge?fold:0,block,style,false);
  return;
 }
 if(model==='gergaji'){
  const cells=roof.end-roof.x,teeth=cells===1?1:Math.max(2,Math.ceil(cells/2.5));
  const tooth=width/teeth,rise=block*.66,top=base-rise;
  for(let i=0;i<teeth;i++){
   const x=left+i*tooth,peak=x+tooth*.79,end=x+tooth;
   ctx.save();
   ctx.beginPath();
   ctx.moveTo(x,base);
   ctx.lineTo(peak,top);
   ctx.lineTo(end,top+block*.13);
   ctx.lineTo(end,base);
   ctx.closePath();
   ctx.clip();
   fill(ctx,style.eave,x,top,tooth,rise);
   surface(x,top,tooth*.80,rise);
   fill(ctx,timber.shadow,peak,top,tooth*.21,rise);
   fill(ctx,'#caa373',peak+tooth*.039,top+block*.21,tooth*.132,block*.31);
   fill(ctx,timber.face,peak+tooth*.097,top+block*.21,Math.max(1,block*.035),block*.31);
   ctx.strokeStyle=style.ridge;
   ctx.lineWidth=Math.max(1,block*.09);
   ctx.stroke();
   ctx.restore();
  }
  fill(ctx,style.eave,left,base-block*.08,width,block*.12);
  fill(ctx,style.finial,left,base-block*.08,width,block*.028);
  return;
 }
 const tiered=exposed&&roof.end-roof.x>=2;
 const rise=block*(tiered ? .60 : exposed ? .59 : .37);
 const slope=Math.min(block*1.03,width*.36);
 paintRoofTier(ctx,surface,left,right,base,rise,roof.leftEdge?slope:0,roof.rightEdge?slope:0,block,style);
 if(tiered){
  const inset=Math.min(width*.19,block*.83),upperRise=block*.53,upperBase=base-rise+block*.165;
  const upperWidth=width-inset*2,upperSlope=Math.min(block*.83,upperWidth*.41);
  paintRoofTier(ctx,surface,left+inset,right-inset,upperBase,upperRise,upperSlope,upperSlope,block,style);
  const center=(left+right)/2,tip=upperBase-upperRise;
  fill(ctx,style.ridge,center-block*.030,tip-block*.16,block*.060,block*.16);
  fill(ctx,style.ridge,center-block*.069,tip-block*.063,block*.138,block*.07);
  fill(ctx,style.finial,center-block*.044,tip-block*.12,block*.088,block*.045);
 }
}

function paintCustomOpening(ctx:CanvasRenderingContext2D,lights:CanvasRenderingContext2D|null,tile:DrawTile,
 opening:FacadeOpening,f:number,block:number,offsetX:number,floorTop:(f:number)=>number,
 roomsAt:ReadonlyMap<string,FacadeRoom>,timber:Timber,stone:Stone,options:ReturnType<typeof facadeFinishOptions>,
 illustrations:HTMLImageElement|undefined){
 const topFloor=opening.tall?1:f;
 const left=offsetX+opening.x*block+block*.12,top=floorTop(topFloor)+block*.15;
 const width=(opening.width-.24)*block,height=floorTop(f)+block*.89-top;
 const bottom=top+height,right=left+width,trim=Math.max(1,block*.042);
 const rooms=new Set<FacadeRoom>();
 for(let floor=f;floor<=topFloor;floor++)for(let x=opening.x;x<opening.x+opening.width;x++){
  const room=roomsAt.get(key(x,floor));
  if(room)rooms.add(room);
 }

 const rounded=options.roofModel==='lengkung'?Math.min(block*.22,width*.17):0;
 ctx.beginPath();
 ctx.roundRect(left,top,width,height,[rounded,rounded,0,0]);
 ctx.fillStyle=timber.shadow;
 ctx.fill();
 ctx.save();
 ctx.clip();
 fill(ctx,'#524438',left,top,width,height);
 let lit=false;
 for(const room of rooms){
  const type=roomType(room.type)!;
  const roomTop=floorTop(room.f+(type.height??1)-1);
  paintRoomInterior(ctx,room,offsetX+room.x*block,roomTop,type.width*block,floorTop(room.f)+block-roomTop,illustrations);
  lit||=room.active;
 }
 const shadow=ctx.createLinearGradient(left,top,left,top+block*.25);
 shadow.addColorStop(0,'#2d211dcc');
 shadow.addColorStop(1,'#2d211d00');
 ctx.fillStyle=shadow;
 ctx.fillRect(left,top,width,block*.25);
 facet(ctx,'#fff1cd26',[[left+width*.12,top],[left+width*.42,top],[left+width*.26,bottom],[left,bottom]]);
 for(let post=left+block*.58;post<right-block*.26;post+=block*.69)
  fill(ctx,timber.face,post,top,trim*.72,height);
 if(opening.tall){
  const cross=floorTop(0);
  fill(ctx,timber.shadow,left,cross-block*.055,width,trim);
 }
 ctx.restore();
 ctx.beginPath();
 ctx.roundRect(left,top,width,height,[rounded,rounded,0,0]);
 ctx.lineWidth=trim;
 ctx.strokeStyle=timber.face;
 ctx.stroke();
 fill(ctx,stone.shade,left-trim,bottom,width+2*trim,block*.057);
 fill(ctx,stone.light,left-trim*1.35,bottom,width+trim*2.7,block*.029);

 const accent=opening.accent==='package'?options.detail:opening.accent;
 const accessoryY=opening.tall?floorTop(0):bottom;
 if(accent==='awning')tile(tiles.awning,left-trim,top-block*.025,width+2*trim,block*.205);
 if(accent==='balcony'){
  const rail=accessoryY-block*.16;
  fill(ctx,timber.shadow,left,rail,width,trim);
  for(let x=left+trim;x<right;x+=block*.135)fill(ctx,timber.face,x,rail,trim*.57,block*.14);
  fill(ctx,stone.edge,left-trim,accessoryY-block*.02,width+2*trim,block*.065);
 }
 if(accent==='planter'||accent==='balcony'){
  const plant=Math.min(width*.37,block*.45);
  tile(tiles.planter,left+trim,accessoryY-block*.20,plant,block*.22);
  if(opening.width>=2)tile(tiles.planter,right-plant-trim,accessoryY-block*.20,plant,block*.22);
 }
 if(lit&&lights){
  const warm=lights.createLinearGradient(left,top,left,bottom);
  warm.addColorStop(0,'#ffd39438');
  warm.addColorStop(1,'#e59a3c10');
  lights.fillStyle=warm;
  lights.fillRect(left+trim,top+trim,width-2*trim,height-2*trim);
 }
}

export const districtDoorWidth=(entryWidth:number,block:number)=>Math.min(entryWidth*.58,1.18)*block;

function paintStreetEntrance(ctx:CanvasRenderingContext2D,lights:CanvasRenderingContext2D|null,entry:FacadeRoom,
 center:number,ground:number,block:number,timber:Timber,stone:Stone,arched:boolean){
 const width=districtDoorWidth(roomType(entry.type)!.width,block);
 const left=center-width/2,top=ground-block*.72;
 const trim=Math.max(1,block*.052),bottom=ground-block*.06,height=bottom-top;
 const radius=arched?Math.min(width*.17,block*.17):0;
 ctx.beginPath();
 ctx.roundRect(left-trim,top-trim,width+trim*2,height+trim,[radius,radius,0,0]);
 ctx.fillStyle=stone.shade;
 ctx.fill();
 ctx.beginPath();
 ctx.roundRect(left,top,width,height,[radius,radius,0,0]);
 const glass=ctx.createLinearGradient(left,top,left+width*.49,bottom);
 glass.addColorStop(0,entry.active?'#b78f67f4':'#746d63f0');
 glass.addColorStop(.52,entry.active?'#d6ab70b0':'#8b827a93');
 glass.addColorStop(1,'#4d4239d4');
 ctx.fillStyle=glass;
 ctx.fill();
 ctx.save();
 ctx.clip();
 facet(ctx,'#f6e4c53f',[[left+trim,top],[left+width*.44,top],[left+width*.22,bottom],[left,bottom]]);
 for(const y of [top+block*.15,bottom-block*.18])fill(ctx,timber.face,left,y,width,trim*.70);
 ctx.restore();
 ctx.beginPath();
 ctx.roundRect(left,top,width,height,[radius,radius,0,0]);
 ctx.strokeStyle=timber.shadow;
 ctx.lineWidth=trim;
 ctx.stroke();
 fill(ctx,timber.shadow,center-trim*.45,top,trim,height);
 for(const x of [center-trim*1.8,center+trim*1.15])fill(ctx,'#f0c68c',x,bottom-block*.30,trim*.64,block*.14);
 fill(ctx,stone.deep,left-trim*2,bottom,width+4*trim,block*.115);
 fill(ctx,stone.light,left-trim*2.3,bottom+block*.025,width+4.6*trim,block*.04);
 fill(ctx,stone.edge,left-trim*2.5,ground+block*.008,width+5*trim,block*.045);

 for(const x of [left-block*.15,left+width+block*.15]){
  const y=top+block*.19,lamp=block*.10;
  fill(ctx,timber.shadow,x-lamp*.63,y,lamp*1.26,block*.15);
  fill(ctx,entry.active?'#f8d095':'#a48b75',x-lamp*.31,y+block*.028,lamp*.62,block*.091);
  fill(ctx,stone.shade,x-lamp*.73,y-block*.013,lamp*1.46,block*.032);
  if(entry.active&&lights){
   const halo=lights.createRadialGradient(x,y+lamp/2,0,x,y+lamp/2,block*.26);
   halo.addColorStop(0,'#ffd398a0');
   halo.addColorStop(1,'#ffd39800');
   lights.fillStyle=halo;
   lights.fillRect(x-block*.26,y-block*.26,block*.52,block*.52);
  }
 }
}

export type FacadePresentation={illustrations?:HTMLImageElement;materials?:HTMLImageElement;roofMaterials?:HTMLImageElement;layout?:FacadeLayout};
export function paintDistrictFacade(ctx:CanvasRenderingContext2D,lights:CanvasRenderingContext2D|null,image:HTMLImageElement,
 cells:readonly Cell[],rooms:readonly FacadeRoom[],block:number,offsetX:number,ground:number,finish?:Readonly<FacadeFinish>,
 {illustrations,materials,roofMaterials,layout=[]}:FacadePresentation={}){
 const options=facadeFinishOptions(readFacadeFinish(finish));
 const atlas=facadeAtlas(image,options),roofStyle=roofs[options.roof],timber=frames[options.frame];
 const wallSource=materials&&wallAtlas(materials,options.wall);
 const wallIndex={plaster:0,stone:1,brick:2}[options.wallMaterial];
 const [face,light,edge,side,shade,deep]=[0,1,2,3,5,7].map(i=>stoneColor(masonry[i],wallShifts[options.wall]));
 const stone={face,light,edge,side,shade,deep};
 const roomsAt=facadeRooms(rooms),above=cells.filter(c=>c.f>=0);
 const present=new Set(above.map(c=>key(c.x,c.f)));
 const floorTop=(f:number)=>ground-(f+1)*block;
 const sideWidth=Math.max(1,Math.floor(block*ARUNIKA_SIDE_DEPTH));
 const tile:DrawTile=(id,x,y,width,height)=>{
  const dx=Math.round(x),dy=Math.round(y);
  ctx.drawImage(atlas,id%4*tileSize,Math.floor(id/4)*tileSize,tileSize,tileSize,dx,dy,
   Math.max(1,Math.round(x+width)-dx),Math.max(1,Math.round(y+height)-dy));
 };
 const roofMaterial=options.roofMaterial==='auto'?autoRoofMaterials[options.roofModel]:options.roofMaterial;
 const roofColumn=roofMaterial!=='tile'?roofMaterialColumns[roofMaterial]:0;
 const roofSource=roofMaterials&&roofMaterial!=='tile'?roofMaterialAtlas(roofMaterials,options.roof):null;
 const roofSurface:DrawWall=(x,y,width,height)=>{
  if(!roofSource){tile(tiles.roof,x,y,width,height);return;}
  const dx=Math.round(x),dy=Math.round(y);
  ctx.drawImage(roofSource,roofColumn*tileSize,0,tileSize,tileSize,dx,dy,
   Math.max(1,Math.round(x+width)-dx),Math.max(1,Math.round(y+height)-dy));
 };
 const wall:DrawWall=(x,y,w,h)=>{
  if(!wallSource){tile(tiles.wall,x,y,w,h);return;}
  const dx=Math.round(x),dy=Math.round(y);
  ctx.drawImage(wallSource,wallIndex*tileSize,0,tileSize,tileSize,dx,dy,
   Math.max(1,Math.round(x+w)-dx),Math.max(1,Math.round(y+h)-dy));
 };
 const overridden=new Set(layout.map(row=>row.f));
 const lobbies=new Set(layout.flatMap(row=>row.openings.filter(opening=>opening.tall)
  .flatMap(opening=>Array.from({length:opening.width},(_,i)=>opening.x+i))));
 const openings=new Map<FacadeRoom,Cell[]>();
 for(const cell of above){
  const {x,f}=cell,left=offsetX+x*block,top=floorTop(f);
  const rightEdge=!present.has(key(x+1,f));
  if(rightEdge)paintSideWall(ctx,wall,left+block,top,sideWidth,block,block,stone);
  wall(left,top,block,block);
  const room=roomsAt.get(key(x,f));
  if(!room||(f<=1&&lobbies.has(x))||(overridden.has(f)&&roomType(room.type)?.kind!=='entry'))continue;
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
  paintFacadeBay(ctx,tile,room,x,y,w,h,block,timber,illustrations,options.detail);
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
 for(const row of layout)for(const opening of row.openings)
  paintCustomOpening(ctx,lights,tile,opening,row.f,block,offsetX,floorTop,roomsAt,timber,stone,options,illustrations);
 for(const {x,f} of above){
  const left=offsetX+x*block,top=floorTop(f),bottom=top+block;
  const leftEdge=!present.has(key(x-1,f)),rightEdge=!present.has(key(x+1,f));
  const room=roomsAt.get(key(x,f));
  if(leftEdge||rightEdge){
   const pilaster=block*(options.detail==='pilasters'?.19:.155);
   if(leftEdge)paintPier(ctx,left-block*.025,top,pilaster,block,block,stone);
   if(rightEdge)paintPier(ctx,left+block-pilaster+block*.037,top,pilaster,block,block,stone);
  }
  if(room&&f>0&&leftEdge&&f%3===1&&options.detail==='pilasters'&&!overridden.has(f)&&!(f===1&&lobbies.has(x)))tile(tiles.planter,left+block*.15,bottom-block*.37,block*.35,block*.29);
  if((f===1&&lobbies.has(x))||(room&&room===roomsAt.get(key(x,f-1))))continue;
  const start=left-(leftEdge?block*.075:0);
  const end=left+block+(rightEdge?sideWidth:0);
  fill(ctx,stone.deep,start,bottom-block*.103,end-start,block*.14);
  fill(ctx,stone.shade,start,bottom-block*.12,end-start,block*.11);
  fill(ctx,stone.light,start,bottom-block*.115,end-start,block*.045);
  fill(ctx,stone.edge,start,bottom-block*.061,end-start,block*.055);
  fill(ctx,stone.side,start,bottom-block*.037,end-start,block*.025);
  if(rightEdge)facet(ctx,stone.shade,[[left+block,bottom-block*.12],[end,bottom-block*.16],[end,bottom-block*.025],[left+block,bottom+block*.015]]);
 }
 // The plinth and repeated door treatment meet the street at the traffic entrance.
 for(const {x,f} of above)if(f===0)
  fill(ctx,'#49382a6e',offsetX+x*block,ground,block,block*.055);
 for(const room of rooms){
  const type=roomType(room.type);
  if(room.f===0&&type?.kind==='entry'&&present.has(key(room.x,0))){
   const center=offsetX+(room.x+type.width/2)*block;
   paintStreetEntrance(ctx,lights,room,center,ground,block,timber,stone,options.roofModel==='lengkung');
  }
 }
 for(const roof of districtRoofSpans(above))
  paintFacadeRoof(ctx,tile,roofSurface,roof,block,offsetX,ground,roofStyle,sideWidth,wall,stone,timber,options);
}
