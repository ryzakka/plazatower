import {roomType} from './catalog.ts';

export type TransportRole='public'|'service'|'priority';
type TransportUnit={type:string;role?:TransportRole};

export const roleLabel:Record<TransportRole,string>={public:'Umum',service:'Servis',priority:'Prioritas'};
export function transportRoles(type:string):readonly TransportRole[]{
 const kind=roomType(type)?.kind;
 if(kind==='lift'||kind==='stairs')return ['public','service'];
 if(kind==='escalator')return ['public','priority'];
 return [];
}
export const validTransportRole=(type:string,value:unknown):value is TransportRole =>
 transportRoles(type).includes(value as TransportRole);
export const transportRole=(unit:TransportUnit):TransportRole =>
 validTransportRole(unit.type,unit.role)?unit.role:'public';
export const publicTransport=(unit:TransportUnit)=>transportRole(unit)!=='service';
