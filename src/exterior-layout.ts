import type {Building} from './building';
import {roomType} from './catalog';
import {licensedStore} from './specialty-stores';
import {STREET_WING_OFFSET} from './building-shell';
import {LEFT_TRANSIT_EDGE,transitWingRoom} from './facilities';
import {billboardModel,brandBanner,DEFAULT_EXTERIOR,type BillboardModel,type ExteriorSettings} from './exterior-catalog';

export type SignRole='brand'|'access'|'promotion'|'directory';
export const STREET_SIGN_FACES={
 access:{icon:'paket_ui_apartemen_jilid5/ikon/pintu_masuk.png',background:0x164c4b,edge:0x6caf95},
 directory:{icon:'paket_ui_apartemen_jilid4/ikon/peta.png',background:0x263e61,edge:0x82a8ce},
 info:{icon:'paket_ui_apartemen_jilid2_HUD/ikon/informasi.png',background:0x3a3446,edge:0x948298},
 sale:{icon:'building-effects/voucher_diskon.webp',background:0x8b3830,edge:0xe7a564},
 concert:{icon:'inventory-items/teknologi/speaker.webp',background:0x53376b,edge:0xd295db},
 expo:{icon:'inventory-items/umum/kotak_hadiah.webp',background:0x21574d,edge:0xe9bb72},
 discount:{icon:'building-effects/paket_penawaran_cepat.webp',background:0x75482b,edge:0xecc278},
} as const;
type StreetSignFace=keyof typeof STREET_SIGN_FACES;
type Sign={role:SignRole;art:BillboardModel;x:number;y:number;width:number;height:number;scale:number;label?:string;face?:StreetSignFace};

// Public tower projections already supply these campaign labels to visitors.
const promotionFaces=new Map<string,StreetSignFace>([
 ['Obral Mal','sale'],['Konser Mini','concert'],['Pameran','expo'],['Promo Toko','discount'],
]);

export function exteriorLayout(b:Building,cell:number,owner:boolean,brands:readonly string[],settings?:ExteriorSettings,promotion?:string){
 const campaigns=brands.flatMap(id=>{
  const path=brandBanner(id);
  return path?[{path,upcoming:!b.rooms.some(room=>room.type===id)}]:[];
 });
 const banners=campaigns.map(campaign=>campaign.path);
 const art=billboardModel((settings??DEFAULT_EXTERIOR).model);
 const hasOutlet=b.rooms.some(room=>!!licensedStore(room.type));
 if(!art||!banners.length&&!settings&&!promotion&&!hasOutlet)return;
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
 const main:Sign={role:'brand',art,x,y:bottom-height,width,height,scale};
 const signs=[main];
 if(banners.length||promotion||hasOutlet){
  const model=billboardModel(DEFAULT_EXTERIOR.model)!;
  const small=cell*.55/512,w=model.width*small,h=model.height*small;
  const marker=(role:SignRole,x:number,bottom:number,label:string,face:StreetSignFace)=>{
   signs.push({role,art:model,x,y:bottom-h,width:w,height:h,scale:small,label,face});
  };
  marker('access',slot==='transit'?x-w-12:transitEdge-gap-w,18,'Akses','access');
  marker('promotion',slot==='right'?x+width+12:b.land*cell+16,18,promotion??'Info Promo',
   promotionFaces.get(promotion??'')??'info');
  if(slot!=='front')marker('directory',Math.max(0,Math.min(b.land*cell-w,front)),36,'Direktori','directory');
 }
 return {
  art,width,height,scale,facade,origin,main,banners,campaigns,signs,
  left:Math.min(...signs.map(sign=>sign.x)),right:Math.max(...signs.map(sign=>sign.x+sign.width)),
  top:Math.min(...signs.map(sign=>sign.y)),bottom:Math.max(...signs.map(sign=>sign.y+sign.height)),
 };
}

export function billboardFrame(count:number,elapsed:number,reduced:boolean){
 if(count<2||reduced)return {index:0,alpha:1};
 const time=Math.max(0,elapsed),phase=time%5000;
 return {index:Math.floor(time/5000)%count,alpha:.35+.65*Math.min(1,phase/430,(5000-phase)/430)};
}
