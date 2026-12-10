export type MallAttendance={
 entries:number[];buyers:number[];
};
export type VisitOrigin={hour:number;trip?:number};
export type TrackedTrip={hour:number;bought?:true};
export type OutsideStops={ordinary:number[];event:number[]};
export type OutsideVisitPlan={stops:Record<string,OutsideStops>;unassigned:{ordinary:number;event:number}};
export type HousingTurnover={arrivals:number;departures:number;renewed:number;due:number};

export function newMallAttendance():MallAttendance{
 return {entries:Array<number>(24).fill(0),buyers:Array<number>(24).fill(0)};
}

export function virtualVisitHour(second:number,daySeconds:number){
 return Math.min(23,Math.max(0,Math.floor(second*24/daySeconds)));
}

export function enterMall(stats:MallAttendance,trips:Record<number,TrackedTrip>,hour:number,trip?:number):VisitOrigin{
 const first=trip===undefined?undefined:trips[trip];
 if(first){
  // Outlet queues can advance separately. Keep the earliest entrance of a shared trip.
  if(hour<first.hour){
   stats.entries[first.hour]--;
   stats.entries[hour]++;
   if(first.bought){
    stats.buyers[first.hour]--;
    stats.buyers[hour]++;
   }
   first.hour=hour;
  }
 }else{
  stats.entries[hour]++;
  if(trip!==undefined)trips[trip]={hour};
 }
 return {hour,trip};
}

export function markMallBuyer(stats:MallAttendance,trips:Record<number,TrackedTrip>,visit:VisitOrigin){
 if(visit.trip===undefined){
  stats.buyers[visit.hour]++;
  return;
 }
 const trip=trips[visit.trip];
 if(!trip||trip.bought)return;
 trip.bought=true;
 stats.buyers[trip.hour]++;
}

// Keep trip identity aligned with the existing sale plan's proportional event batches.
export function outsideTripBatch(stops:OutsideStops,from:number,through:number,transitOpen:boolean){
 const total=stops.ordinary.length+stops.event.length;
 const trips:number[]=[];
 for(let index=from;index<through;index++){
  const eventIndex=Math.floor(index*stops.event.length/total);
  if(Math.floor((index+1)*stops.event.length/total)>eventIndex)trips.push(stops.event[eventIndex]);
  else if(transitOpen)trips.push(stops.ordinary[index-eventIndex]);
 }
 return trips;
}
