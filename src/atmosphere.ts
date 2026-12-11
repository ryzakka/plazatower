/** The district forecast is a visual clock shared by everyone viewing the same district. */
export const WEATHER_PERIOD=180_000;
export type DistrictWeather={overcast:number;rain:number;wetness:number};
const clearWeather:DistrictWeather={overcast:0,rain:0,wetness:0};
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const smooth=(from:number,to:number,value:number)=>{
 const t=clamp((value-from)/(to-from));
 return t*t*(3-2*t);
};
export function districtWeather(district:number,now:number):DistrictWeather{
 if(!Number.isFinite(now))return clearWeather;
 const period=Math.floor(now/WEATHER_PERIOD);
 const seed=Math.imul(period+1,0x45d9f3b)^Math.imul(district+1,0x119de1f3);
 const roll=(Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0)%100;
 const time=(now-period*WEATHER_PERIOD)/1000;
 if(roll>=62)return clearWeather;
 const start=18+roll%17,end=start+63+roll%24;
 const overcast=smooth(start-16,start+4,time)*(1-smooth(end,end+35,time));
 const rain=smooth(start,start+10,time)*(1-smooth(end-9,end,time));
 const wetness=smooth(start+4,start+24,time)*(1-smooth(end,end+43,time));
 return {overcast,rain,wetness};
}

export type Atmosphere={
 skyTop:number;skyBottom:number;far:number;near:number;sun:number;tint:number;night:number;warm:number;
 cloud:number;light:number;celestialX:number;celestialY:number;celestialAlpha:number;mist:number;traffic:number;weather:DistrictWeather;
};
type Palette=[number,number,number,number,number,number,number,number];
const points:{h:number;p:Palette}[]=[
 {h:0,p:[0x142341,0x424f70,0x314664,0x26394f,0xe5ebdc,0x8297c5,1,0]},
 {h:4,p:[0x293759,0x685e76,0x4a5672,0x425267,0xe5ebdc,0xa294be,.94,0]},
 {h:6,p:[0x738fc1,0xffcb96,0xb1acb1,0x8b9b93,0xffdfa0,0xffd6b5,.16,.75]},
 {h:9,p:[0x71b5e7,0xd3e9de,0xa2c7cd,0x82ab9b,0xfff0c4,0xffffff,0,0]},
 {h:15,p:[0x6eafe0,0xd6e8dc,0xa4c3cb,0x86a799,0xffefb9,0xffffff,0,0]},
 {h:18,p:[0x896db0,0xffad72,0xb687a2,0x947b91,0xffd183,0xffba8b,.12,1]},
 {h:20,p:[0x37356a,0x97809b,0x5d5e84,0x454566,0xe5ebdc,0xb5a2cf,.86,.25]},
 {h:22,p:[0x142341,0x424f70,0x314664,0x26394f,0xe5ebdc,0x8297c5,1,0]},
 {h:24,p:[0x142341,0x424f70,0x314664,0x26394f,0xe5ebdc,0x8297c5,1,0]},
];
export const colorMix=(a:number,b:number,t:number)=>{const c=(k:number)=>Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t);return (c(16)<<16)|(c(8)<<8)|c(0);};
export const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');

export function atmosphere(hour:number,weather:DistrictWeather=clearWeather):Atmosphere{
 const h=Number.isFinite(hour)?((hour%24)+24)%24:12;
 const j=points.findIndex(p=>p.h>h),a=points[j-1],b=points[j];
 const s=smooth(a.h,b.h,h);
 const p=a.p.map((v,i)=>i<6?colorMix(v,b.p[i],s):v+(b.p[i]-v)*s);
 const night=p[6],warm=p[7],overcast=weather.overcast;
 const lunarHour=h<6?h+24:h;
 const sunUp=h>=6&&h<19.5;
 const path=sunUp?clamp((h-5)/15):clamp((lunarHour-19)/11);
 const celestialAlpha=(sunUp?smooth(6,6.8,h)*(1-smooth(18.8,19.5,h)):smooth(19.5,20.5,lunarHour)*(1-smooth(28.5,30,lunarHour)))*(1-overcast*.92);
 const morning=smooth(4,5.7,h)*(1-smooth(6,8.8,h));
 const commute=Math.max(smooth(6,7.5,h)*(1-smooth(8.5,10,h)),smooth(15.5,17,h)*(1-smooth(18.5,20.5,h)));
 return {
  skyTop:colorMix(p[0],colorMix(0x525e78,0x242943,night),overcast*.78),
  skyBottom:colorMix(p[1],colorMix(0xacabb8,0x576782,night),overcast*.79),
  far:p[2],near:p[3],sun:p[4],tint:colorMix(p[5],0x9bafcd,overcast*.65),
  night,warm,cloud:clamp((1-night*.64)+overcast*.4),light:clamp(night*.88+warm*.18+overcast*.17),
  celestialX:.10+path*.8,celestialY:.42-.30*Math.sin(path*Math.PI),celestialAlpha,
  mist:clamp(morning*.81+overcast*.24),traffic:clamp(.15+(1-night)*.28+commute*.48),weather,
 };
}

/** Exterior fixtures come on from one end of the street to the other at dusk. */
export function streetLampPower(light:number,index:number){
 return smooth(.20+index*.14,.54+index*.12,light);
}
export function feverLighting(startsAt:number,endsAt:number,now:number,motion:boolean){
 if(now<startsAt||now>=endsAt)return 0;
 if(!motion)return .77;
 const elapsed=(now-startsAt)/1000;
 return (.74+.26*(.5+.5*Math.sin(elapsed*1.8)))*smooth(0,1,elapsed)*(1-smooth(0,1,(now-endsAt+1600)/1600));
}

/** Update scene variables without rebuilding or touching interactive map contents. */
export function applyAtmosphere(root:HTMLElement,a:Atmosphere){
 const values={
  'sky-top':hex(a.skyTop),'sky-bottom':hex(a.skyBottom),'land-light':String(1-a.night*.25-a.weather.overcast*.12),
  'land-saturation':String(1-a.night*.20-a.weather.overcast*.2),'night':String(a.night),'warm':String(a.warm),
  'cloud-alpha':String(a.cloud*(1-a.weather.overcast*.3)),'lamp-alpha':String(streetLampPower(a.light,0)),
  'orb-x':`${a.celestialX*100}%`,'orb-y':`${a.celestialY*100}%`,'orb-color':hex(a.sun),
  'orb-alpha':String(a.celestialAlpha),'orb-fraction':String(a.celestialX),
  'caption':hex(colorMix(0x294753,0xf8e6be,Math.max(a.night,a.weather.overcast*.64))),
  'damp':String(a.weather.wetness),'rain':String(a.weather.rain),'mist':String(a.mist),
 };
 for(const [key,value] of Object.entries(values))root.style.setProperty('--atm-'+key,value);
}
