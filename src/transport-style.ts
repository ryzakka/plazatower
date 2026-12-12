import type {RoomType} from './catalog';
import type {TransportRole} from './transport-role';

const ROOT='paket_transportasi_vertikal/standar/';
export const TRANSPORT_TEXTURES:Record<string,string>={};
export const PUBLIC_LIFT_TEXTURES:Record<string,string>={};
for(const direction of ['kanan','kiri']){
 TRANSPORT_TEXTURES[`stairs-prioritas-${direction}`]=ROOT+`tangga/prioritas_${direction}.png`;
 TRANSPORT_TEXTURES[`escalator-prioritas-${direction}`]=ROOT+`eskalator/prioritas_${direction}.png`;
}
for(let i=0;i<6;i++){
 TRANSPORT_TEXTURES[`lift-prioritas-${i}`]=ROOT+`lift/prioritas/frame/pintu_0${i}.png`;
 if(i>0)PUBLIC_LIFT_TEXTURES[`lift05-${i}`]=ROOT+`lift/biasa/frame/pintu_0${i}.png`;
}

export function transportTexture(t:RoomType,role:TransportRole,frame=0){
 const direction=t.direction===-1?'kiri':'kanan';
 if(t.kind==='stairs'&&role==='service')return `stairs-prioritas-${direction}`;
 if(t.kind==='escalator'&&role==='priority')return `escalator-prioritas-${direction}`;
 if(t.kind==='lift')return role==='service'?`lift-prioritas-${frame}`:frame?`lift05-${frame}`:t.id;
 return t.id;
}
export function transportAsset(t:RoomType,role:TransportRole,frame=0){
 const key=transportTexture(t,role,frame);
 return TRANSPORT_TEXTURES[key]??PUBLIC_LIFT_TEXTURES[key]??t.asset;
}
