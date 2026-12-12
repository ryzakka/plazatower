import {key,type Cell,type Room} from './building';
import {roomType} from './catalog';
import {transitWingRoom} from './facilities';

export const ARUNIKA_FACADE_ASSET='exterior/district/arunika-facade.png';
const tileSize=64;
const tiles={upper:0,shopfront:1,entry:2,wall:3,side:4,roof:5,upperLight:6,groundLight:7};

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

export function paintDistrictFacade(ctx:CanvasRenderingContext2D,lights:CanvasRenderingContext2D|null,atlas:CanvasImageSource,
 cells:readonly Cell[],rooms:readonly FacadeRoom[],block:number,offsetX:number,ground:number){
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
  ctx.strokeStyle='#733d33';
  ctx.lineWidth=Math.max(1,Math.round(block*.05));
  ctx.beginPath();
  ctx.moveTo(capLeft,top-rise);
  if(crown)ctx.lineTo(ridge,top-rise-crown);
  ctx.lineTo(capRight,top-rise);
  ctx.stroke();
  if(crown){
   ctx.fillStyle='#b77756';
   ctx.fillRect(ridge-1,top-rise-crown-eave,2,eave);
  }
  ctx.fillStyle='#593e32';
  ctx.fillRect(left,top-eave,right-left,eave);
  ctx.fillStyle='#d6ad85';
  ctx.fillRect(left,top-eave,right-left,1);
 }
}
