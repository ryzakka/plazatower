import {atmosphere,colorMix,hex} from '../src/atmosphere';
import {globeComposition} from '../src/immersion-globe';
function ok(v:boolean,s:string){if(!v)throw Error(s);console.log('OK '+s);}
const midnight=atmosphere(0),day=atmosphere(12),dusk=atmosphere(18);
ok(midnight.night===1&&day.night===0&&dusk.warm===1,'atmosphere day night dusk');
ok(JSON.stringify(atmosphere(24))===JSON.stringify(midnight),'midnight wraps');
ok(JSON.stringify(atmosphere(-1))===JSON.stringify(atmosphere(23)),'negative clock wraps');
ok(JSON.stringify(atmosphere(NaN))===JSON.stringify(day),'invalid clock fallback');
ok(colorMix(0,0xffffff,.5)===0x808080&&hex(0x00ff00)==='#00ff00','color interpolation');
let continuous=true;for(let h=0;h<24;h+=.01){const a=atmosphere(h),b=atmosphere(h+.01);if(a.night<0||a.night>1||a.cloud<0||a.cloud>1||Math.abs(a.night-b.night)>.02)continuous=false;for(const k of ['skyTop','skyBottom','tint'] as const){for(const shift of [0,8,16])if(Math.abs(((a[k]>>shift)&255)-((b[k]>>shift)&255))>4)continuous=false;}}
ok(continuous,'24h continuous bounded atmosphere');
for(const portrait of [true,false]){const {w,h,positions,extent}=globeComposition(portrait);ok(positions.every(([x,y])=>x-extent/2>=0&&x+extent/2<=w&&y-extent*120/144*.49>=0&&y+extent*120/144*.51<=h),'island bounds '+portrait);ok(positions.every(([x,y],i)=>positions.every(([xx,yy],j)=>i===j||Math.abs(x-xx)>=extent||Math.abs(y-yy)>=extent*.65)),'island spacing '+portrait);}
import {miniatureLayout} from '../src/immersion-globe';
ok(miniatureLayout([],55).length===0,'empty district has no miniature towers');const m=miniatureLayout([{height:4,land:8},{height:50,land:20},{height:0,land:8}],55);ok(m.length===2&&m[0].x+m[0].w<m[1].x&&m[0].h<m[1].h&&m[1].h<=25,'miniature skyline respects actual active towers and gap');
