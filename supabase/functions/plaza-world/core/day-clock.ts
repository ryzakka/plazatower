export const DAY=300_000;
export const LEGACY_DAY=600_000;
export function dayLength(saved:number|undefined){return saved===DAY?DAY:LEGACY_DAY;}
// Settle previously scheduled intervals at their original cadence, then change
// to the faster clock prospectively. Never mint extra historical days.
export function nextDay(at:number,now:number,saved:number|undefined){
 const old=dayLength(saved);
 if(old===DAY)return {nextAt:at+DAY,dayLengthMs:DAY};
 if(at+old<=now)return {nextAt:at+old,dayLengthMs:old};
 return {nextAt:at+DAY>now?at+DAY:now+DAY,dayLengthMs:DAY};
}
