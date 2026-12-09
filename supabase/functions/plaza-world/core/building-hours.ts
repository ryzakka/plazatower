import {LEGACY_DAY} from './day-clock.ts';

export type OperatingHours={start:number;hours:number};
export type BuildingHoursSchedule={current:OperatingHours;pending?:{day:number;hours:OperatingHours}};
export type OpeningWindow=readonly [start:number,end:number];
export type PublicBuildingHours={hours:Readonly<OperatingHours>;nextAt:number;dayLengthMs?:number};
export type PublicServiceHours={windows:readonly OpeningWindow[];standby?:boolean};
export const ALWAYS_OPEN:Readonly<OperatingHours>={start:0,hours:24};

export function readOperatingHours(value:unknown):OperatingHours|undefined{
 if(!value||typeof value!=='object')return;
 const {start,hours}=value as Partial<OperatingHours>;
 if(typeof start!=='number'||!Number.isInteger(start)||start<0||start>23
  ||typeof hours!=='number'||!Number.isInteger(hours)||hours<0||hours>24)return;
 return {start:hours===0||hours===24?0:start,hours};
}
export function readBuildingHours(value:unknown):BuildingHoursSchedule|undefined{
 if(!value||typeof value!=='object')return;
 const {current,pending}=value as Partial<BuildingHoursSchedule>;
 const active=readOperatingHours(current);
 if(!active)return;
 const day=pending?.day,hours=readOperatingHours(pending?.hours);
 return {current:active,...(typeof day==='number'&&Number.isSafeInteger(day)&&day>0&&hours?{pending:{day,hours}}:undefined)};
}
export function buildingHoursAt(schedule:BuildingHoursSchedule|undefined,day:number):Readonly<OperatingHours>{
 return schedule?.pending&&day>=schedule.pending.day?schedule.pending.hours:schedule?.current??ALWAYS_OPEN;
}

export function openingWindows({start,hours}:OperatingHours):OpeningWindow[]{
 if(hours===0)return [];
 if(hours===24)return [[0,24]];
 const end=start+hours;
 return end<=24?[[start,end]]:[[0,end-24],[start,24]];
}
export function overlappingHours(building:OperatingHours,unit:OperatingHours):OpeningWindow[]{
 const unitWindows=openingWindows(unit);
 return openingWindows(building).flatMap(([start,end])=>unitWindows.flatMap(([opens,closes]):OpeningWindow[]=>{
  const from=Math.max(start,opens),to=Math.min(end,closes);
  return from<to?[[from,to]]:[];
 }));
}
export const hoursIn=(windows:readonly OpeningWindow[])=>windows.reduce((total,[start,end])=>total+end-start,0);
export const opensAt=(windows:readonly OpeningWindow[],hour:number)=>windows.some(([start,end])=>hour>=start&&hour<end);
export function buildingOpenAt(hours:OperatingHours,hour:number){
 return ((hour-hours.start+24)%24)<hours.hours;
}
export function clockHour(hour:number){
 return String(hour%24).padStart(2,'0')+'.00';
}
export function hoursLabel(hours:OperatingHours){
 if(hours.hours===24)return 'Buka 24 jam';
 if(hours.hours===0)return 'Tutup untuk umum';
 return clockHour(hours.start)+'–'+clockHour(hours.start+hours.hours);
}

export function publicHourAt(clock:PublicBuildingHours,now:number):number|undefined{
 const duration=clock.dayLengthMs??LEGACY_DAY;
 if(!Number.isFinite(clock.nextAt)||!Number.isFinite(now)||!Number.isFinite(duration)||duration<=0||now>=clock.nextAt)return;
 return Math.max(0,24*(now-(clock.nextAt-duration))/duration);
}

export function publicGateOpen(clock:PublicBuildingHours|undefined,now:number):boolean|undefined{
 if(!clock)return;
 const hour=publicHourAt(clock,now);
 return hour===undefined?undefined:buildingOpenAt(clock.hours,hour);
}

export function trafficHoursPhase(windows:readonly OpeningWindow[],hour:number,work:boolean,standby=false):'shopping'|'depart'|'return'|undefined{
 const open=opensAt(windows,hour);
 if(!work&&open)return standby?'return':'shopping';
 // A window on both sides of midnight represents a continuing shift.
 const overnight=windows[0]?.[0]===0&&windows.at(-1)?.[1]===24;
 if(windows.some(([,end])=>!(overnight&&end===24)&&(hour-end+24)%24<1))return 'return';
 if(work&&windows.some(([start,end])=>!(overnight&&start===0)
  &&((start-hour+24)%24<=1||hour>=start&&hour<Math.min(start+1,end))))return 'depart';
}
