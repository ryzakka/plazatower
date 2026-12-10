export const FLOOR_SERVICES=['clean','security'] as const;
export type FloorServiceKind=typeof FLOOR_SERVICES[number];

export const BASIC_WASTE_LOAD=8;
export const WASTE_ALERT_LOAD=8;
export const CROWD_ALERT_LOAD=10;
export const FLOOR_COMFORT_BONUS={clean:6,security:4} as const;

type Coverage={capacity:number;demand:number;coverage:number};
export type FloorService={clean:Coverage;security:Coverage;waste:number;crowd:number};

export function floorCoverage(capacity:number,demand:number):Coverage{
 return {capacity,demand,coverage:demand?Math.min(1,capacity/demand):0};
}

export function crowdPressure(service:FloorService|undefined){
 if(!service)return 0;
 const unmet=Math.max(0,service.crowd-CROWD_ALERT_LOAD)*(1-service.security.coverage);
 return Math.min(10,Math.round(unmet));
}
