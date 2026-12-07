import {atmosphere,colorMix,hex} from '../src/atmosphere';
function ok(v:boolean,s:string){if(!v)throw Error(s);console.log('OK '+s);}
const midnight=atmosphere(0),day=atmosphere(12),dusk=atmosphere(18);
ok(midnight.night===1&&day.night===0&&dusk.warm===1,'atmosphere day night dusk');
ok(JSON.stringify(atmosphere(24))===JSON.stringify(midnight),'midnight wraps');
ok(JSON.stringify(atmosphere(-1))===JSON.stringify(atmosphere(23)),'negative clock wraps');
ok(JSON.stringify(atmosphere(NaN))===JSON.stringify(day),'invalid clock fallback');
ok(colorMix(0,0xffffff,.5)===0x808080&&hex(0x00ff00)==='#00ff00','color interpolation');
let continuous=true;for(let h=0;h<24;h+=.01){const a=atmosphere(h),b=atmosphere(h+.01);if(a.night<0||a.night>1||a.cloud<0||a.cloud>1||Math.abs(a.night-b.night)>.02)continuous=false;for(const k of ['skyTop','skyBottom','tint'] as const){for(const shift of [0,8,16])if(Math.abs(((a[k]>>shift)&255)-((b[k]>>shift)&255))>4)continuous=false;}}
ok(continuous,'24h continuous bounded atmosphere');
