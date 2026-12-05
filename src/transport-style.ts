import type {RoomType} from './catalog';
export const TRANSPORT_STYLES=['klasik','batu','prioritas'] as const;
export type TransportStyle=typeof TRANSPORT_STYLES[number];
const ROOT='paket_transportasi_vertikal/standar/';
export const TRANSPORT_TEXTURES:Record<string,string>={};
for(const direction of ['kanan','kiri']){for(const style of ['batu','prioritas'])TRANSPORT_TEXTURES[`stairs-${style}-${direction}`]=ROOT+`tangga/${style}_${direction}.png`;TRANSPORT_TEXTURES[`escalator-prioritas-${direction}`]=ROOT+`eskalator/prioritas_${direction}.png`;}
for(let i=0;i<6;i++)TRANSPORT_TEXTURES[`lift-prioritas-${i}`]=ROOT+`lift/prioritas/frame/pintu_0${i}.png`;
export function transportTexture(t:RoomType,style:TransportStyle,frame=0){const direction=t.direction===-1?'kiri':'kanan';if(t.kind==='stairs'&&style!=='klasik')return `stairs-${style}-${direction}`;if(t.kind==='escalator'&&style==='prioritas')return `escalator-prioritas-${direction}`;if(t.kind==='lift')return style==='prioritas'?`lift-prioritas-${frame}`:frame?`lift05-${frame}`:t.id;return t.id;}
export function decodeTransportStyle(value:unknown):TransportStyle{return TRANSPORT_STYLES.includes(value as TransportStyle)?value as TransportStyle:'klasik';}
