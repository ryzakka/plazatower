/** Shared visual clock. Never changes the simulation clock or room operating hours. */
export type Atmosphere={skyTop:number;skyBottom:number;far:number;near:number;sun:number;tint:number;night:number;warm:number;cloud:number;light:number;celestialX:number;celestialY:number};
type Palette=[number,number,number,number,number,number,number,number];
const points:{h:number;p:Palette}[]=[
 {h:0,p:[0x192d4b,0x465878,0x344b65,0x293c53,0xe5e9d8,0x8496bd,1,0]},
 {h:4,p:[0x243859,0x586480,0x40536d,0x344a60,0xe5e9d8,0x8496bd,1,0]},
 {h:6,p:[0x8099c8,0xf4c7a1,0xa9b2ba,0x859b92,0xffdfa0,0xffd6b5,.16,.75]},
 {h:9,p:[0x71b5e7,0xd3e9de,0xa2c7cd,0x82ab9b,0xfff0c4,0xffffff,0,0]},
 {h:15,p:[0x6eafe0,0xd6e8dc,0xa4c3cb,0x86a799,0xffefb9,0xffffff,0,0]},
 {h:18,p:[0x927ebc,0xffc18f,0xa694b1,0x8f9297,0xffd183,0xffc6a1,.12,1]},
 {h:20,p:[0x37466e,0x7c718d,0x4a5872,0x394b62,0xe5e9d8,0x9da4c6,.86,.25]},
 {h:22,p:[0x192d4b,0x465878,0x344b65,0x293c53,0xe5e9d8,0x8496bd,1,0]},
 {h:24,p:[0x192d4b,0x465878,0x344b65,0x293c53,0xe5e9d8,0x8496bd,1,0]},
];
export const colorMix=(a:number,b:number,t:number)=>{const c=(k:number)=>Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t);return (c(16)<<16)|(c(8)<<8)|c(0);};
export const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
export function atmosphere(hour:number):Atmosphere{const h=Number.isFinite(hour)?((hour%24)+24)%24:12;const j=points.findIndex(p=>p.h>h),a=points[j-1],b=points[j];const t=(h-a.h)/(b.h-a.h),s=t*t*(3-2*t);const p=a.p.map((v,i)=>i<6?colorMix(v,b.p[i],s):v+(b.p[i]-v)*s);const night=p[6],warm=p[7];const angle=(h-12)*Math.PI/12;return {skyTop:p[0],skyBottom:p[1],far:p[2],near:p[3],sun:p[4],tint:p[5],night,warm,cloud:1-night*.8,light:night*.8+warm*.12,celestialX:.5+.37*Math.sin(angle),celestialY:.38-.25*Math.abs(Math.cos(angle))};}
/** Apply visual state to DOM without rebuilding the district or globe. */
export function applyAtmosphere(root:HTMLElement,hour:number){const a=atmosphere(hour);for(const [key,value] of Object.entries({'sky-top':hex(a.skyTop),'sky-bottom':hex(a.skyBottom),'land-light':String(1-a.night*.25),'land-saturation':String(1-a.night*.20),'night':String(a.night),'warm':String(a.warm),'cloud-alpha':String(a.cloud),'lamp-alpha':String(a.light),'orb-x':`${a.celestialX*100}%`,'orb-y':`${a.celestialY*100}%`,'orb-color':hex(a.sun),'orb-fraction':String(a.celestialX),'caption':hex(colorMix(0x294753,0xf8e6be,a.night))}))root.style.setProperty('--atm-'+key,value);return a;}
