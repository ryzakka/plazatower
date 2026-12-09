import type {Room} from './building';
import {roomType} from './catalog';
import {profile,DAY} from './economy';
export {routeFinder,routeLegKind} from './tower-routes';
export const hourAt=(nextAt:number,now:number,duration=DAY)=>Math.max(0,Math.min(23.999,24-24*(nextAt-now)/duration));
export function phase(h:number){return h<5||h>=20?'Malam':h<8?'Pagi':h<17?'Siang':'Sore';}
export function openAt(r:Room,h:number){const t=roomType(r.type)!;if(t.kind!=='business')return true;const p=profile(t);return ((h-p.start+24)%24)<p.hours;}
