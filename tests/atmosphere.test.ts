import {atmosphere,colorMix,districtWeather,feverLighting,hex,streetLampPower,WEATHER_PERIOD} from '../src/atmosphere';
function ok(v:boolean,s:string){if(!v)throw Error(s);console.log('OK '+s);}
const midnight=atmosphere(0),day=atmosphere(12),dusk=atmosphere(18);
ok(midnight.night===1&&day.night===0&&dusk.warm===1,'atmosphere day night dusk');
ok(JSON.stringify(atmosphere(24))===JSON.stringify(midnight),'midnight wraps');
ok(JSON.stringify(atmosphere(-1))===JSON.stringify(atmosphere(23)),'negative clock wraps');
ok(JSON.stringify(atmosphere(NaN))===JSON.stringify(day),'invalid clock fallback');
ok(colorMix(0,0xffffff,.5)===0x808080&&hex(0x00ff00)==='#00ff00','color interpolation');
let continuous=true;for(let h=0;h<24;h+=.01){const a=atmosphere(h),b=atmosphere(h+.01);if(a.night<0||a.night>1||a.cloud<0||a.cloud>1||Math.abs(a.night-b.night)>.02)continuous=false;for(const k of ['skyTop','skyBottom','tint'] as const){for(const shift of [0,8,16])if(Math.abs(((a[k]>>shift)&255)-((b[k]>>shift)&255))>4)continuous=false;}}
ok(continuous,'24h continuous bounded atmosphere');

const start=Date.UTC(2026,11,11);
let hasRain=false,hasDry=false,localWeather=false,lingeringWetness=false;
for(let time=start;time<start+6*WEATHER_PERIOD;time+=1000){
 const first=districtWeather(0,time),same=districtWeather(0,time);
 const other=districtWeather(1,time);
 okWeather(first, same);
 hasRain||=first.rain>.90;
 hasDry||=first.rain===0&&first.wetness===0;
 localWeather||=Math.abs(first.rain-other.rain)>.40;
 lingeringWetness||=first.rain===0&&first.wetness>.40;
}
function okWeather(first:ReturnType<typeof districtWeather>,second:ReturnType<typeof districtWeather>){
 if(JSON.stringify(first)!==JSON.stringify(second)||Object.values(first).some(n=>n<0||n>1))
  throw Error('weather is not deterministic and bounded');
}
ok(hasRain&&hasDry&&localWeather,'district clock produces shared rain with independent nearby districts');
ok(lingeringWetness,'wet roads dry after rainfall ends');
ok(atmosphere(6).mist>day.mist&&atmosphere(8).mist<atmosphere(6).mist,'mist lifts after dawn');
ok(streetLampPower(.43,0)>0&&streetLampPower(.43,0)>streetLampPower(.43,1)&&streetLampPower(1,1)===1,
 'street lamps light in sequence during dusk');
ok(feverLighting(start,start+60000,start-1,true)===0&&feverLighting(start,start+60000,start+500,true)>0&&
 feverLighting(start,start+60000,start+60000,true)===0&&
 feverLighting(start,start+60000,start+1000,false)===feverLighting(start,start+60000,start+2000,false),
 'Fever lighting uses its live window and respects reduced motion');
