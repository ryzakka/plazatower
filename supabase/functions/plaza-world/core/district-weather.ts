/** The district forecast is a visual clock shared by everyone viewing the same district. */
export const WEATHER_PERIOD=180_000;
export type DistrictWeather={overcast:number;rain:number;wetness:number};
export const clearWeather:DistrictWeather={overcast:0,rain:0,wetness:0};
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
