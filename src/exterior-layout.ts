import type {Building} from './building';
import {roomType} from './catalog';
import {licensedStore} from './specialty-stores';
import {STREET_WING_OFFSET} from './building-shell';
import {LEFT_TRANSIT_EDGE,transitWingRoom} from './facilities';
import {billboardModel,brandBanner,DEFAULT_EXTERIOR,type BillboardModel,type ExteriorSettings} from './exterior-catalog';

export type SignRole='brand'|'access'|'promotion'|'directory';
export const STREET_SIGN_POSTERS={
 access:'exterior/street-signs/akses.webp',
 directory:'exterior/street-signs/direktori.webp',
 sale:'exterior/street-signs/obral-mal.webp',
 concert:'exterior/street-signs/konser-mini.webp',
 expo:'exterior/street-signs/pameran.webp',
 discount:'exterior/street-signs/promo-toko.webp',
} as const;

// Visitors already receive these campaign titles in the public tower projection.
const promotionPosters=new Map<string,string>([
 ['Obral Mal',STREET_SIGN_POSTERS.sale],['Konser Mini',STREET_SIGN_POSTERS.concert],
 ['Pameran',STREET_SIGN_POSTERS.expo],['Promo Toko',STREET_SIGN_POSTERS.discount],
]);
type Slide={path?:string;upcoming?:boolean};
type Sign={role:SignRole;art:BillboardModel;x:number;y:number;width:number;height:number;scale:number;label?:string;slides:readonly Slide[]};

export function exteriorLayout(b:Building,cell:number,owner:boolean,brands:readonly string[],settings?:ExteriorSettings,promotion?:string){
 const campaigns=brands.flatMap(id=>{
  const path=brandBanner(id);
  return path?[{path,upcoming:!b.rooms.some(room=>room.type===id)}]:[];
 });
 const art=billboardModel((settings??DEFAULT_EXTERIOR).model);
 const hasOutlet=b.rooms.some(room=>!!licensedStore(room.type));
 if(!art||!campaigns.length&&!settings&&!promotion&&!hasOutlet)return;
 const slot=(settings??DEFAULT_EXTERIOR).slot;
 const ground=b.cells.filter(c=>c.f===0).map(c=>c.x);
 const facade=art.mounted&&ground.length>0;
 const onLeft=slot==='transit'||slot==='facadeLeft';
 const wings=b.rooms.filter(transitWingRoom).map(r=>r.x);
 const side=owner?LEFT_TRANSIT_EDGE:Math.min(0,...wings);
 const transitEdge=side*cell-(side<0?STREET_WING_OFFSET:0);
 const gap=owner&&!wings.includes(LEFT_TRANSIT_EDGE)?106:10;
 const facadeEdge=(onLeft?Math.min(...ground):Math.max(...ground)+1)*cell;
 const origin=facade?facadeEdge+(onLeft?-4:4):onLeft?transitEdge-gap:b.land*cell+16;
 const lobby=b.rooms.find(room=>room.f===0&&roomType(room.type)?.kind==='entry');
 const front=(lobby?lobby.x+roomType(lobby.type)!.width:b.land/2)*cell+12;
 const scale=cell*(slot==='front'?.8:1.25)/512;
 const width=art.width*scale,height=art.height*scale;
 const bottom=facade?-cell*.89:slot==='front'?36:12;
 const x=slot==='front'?Math.min(b.land*cell-width,front):onLeft?origin-width:origin;
 const main:Sign={role:'brand',art,x,y:bottom-height,width,height,scale,slides:campaigns};
 const signs=[main];
 if(campaigns.length||promotion||hasOutlet){
  const model=billboardModel(DEFAULT_EXTERIOR.model)!;
  const small=cell*.72/512,w=model.width*small,h=model.height*small;
  const marker=(role:SignRole,x:number,bottom:number,label:string,poster:Slide,offset:number)=>{
   const slides=[poster,...campaigns.slice(offset),...campaigns.slice(0,offset)];
   signs.push({role,art:model,x,y:bottom-h,width:w,height:h,scale:small,label,slides});
  };
  const plotRight=b.land*cell,mainRight=x+width;
  const accessEdge=onLeft?Math.min(transitEdge-gap,x-12):transitEdge-gap;
  let directoryX=Math.max(0,Math.min(plotRight-w,front));
  if(slot==='front'){
   const after=mainRight+12,before=x-w-12;
   directoryX=after+w>plotRight&&before>=0?before:after;
  }
  const promoX=Math.max(plotRight+16,mainRight+12,directoryX+w+12);
  marker('access',accessEdge-w,18,'Akses',{path:STREET_SIGN_POSTERS.access},1);
  marker('promotion',promoX,18,promotion??'Info Promo',{path:promotion&&promotionPosters.get(promotion)},0);
  marker('directory',directoryX,36,'Direktori',{path:STREET_SIGN_POSTERS.directory},2);
 }
 return {
  art,width,height,scale,facade,origin,main,signs,
  left:Math.min(...signs.map(sign=>sign.x)),right:Math.max(...signs.map(sign=>sign.x+sign.width)),
  top:Math.min(...signs.map(sign=>sign.y)),bottom:Math.max(...signs.map(sign=>sign.y+sign.height)),
 };
}

export function billboardFrame(count:number,elapsed:number,reduced:boolean){
 if(count<2)return {index:0,alpha:1};
 const time=Math.max(0,elapsed),phase=time%5000;
 return {index:Math.floor(time/5000)%count,alpha:reduced?1:.35+.65*Math.min(1,phase/430,(5000-phase)/430)};
}
