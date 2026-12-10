import {roomType} from './catalog.ts';
import {INITIAL_LAND} from './building.ts';
import {landPrice,legacyCrewQuote,type Game} from './construction.ts';
import {LARGE_TERMINAL,BUS_TERMINAL,transitPlot} from './facilities.ts';
import {BALANCE,setting,type Management} from './management.ts';

export const BUILDING_PERMITS={mall:'Menara Mall',housing:'Menara Hunian'} as const;
export type BuildingPermit=keyof typeof BUILDING_PERMITS;
export type PermitClassification=BuildingPermit|'mixed'|'unassigned';
export const isBuildingPermit=(value:unknown):value is BuildingPermit=>value==='mall'||value==='housing';

export function permitForUnit(id:string):BuildingPermit|undefined{
 const type=roomType(id);
 if(!type)return;
 if(type.kind==='housing'||/^toko[34]_lobi_apartemen$/.test(id))return 'housing';
 if(/laundry|penatu/.test(id))return 'housing';
 if(type.kind!=='business'||/^toko\d_(?:atm|loket_bank|bank)(?:_|$)/.test(id))return;
 if(id==='grocery'||id==='toko1_kios_umum'||/minimarket|mini_market/.test(id))return 'housing';
 return 'mall';
}
export function permitAllows(permit:BuildingPermit|undefined,id:string){
 const required=permitForUnit(id);
 return !permit||!required||required===permit;
}
export function classifyBuilding(game:Game):PermitClassification{
 const types=[...game.building.rooms.map(r=>r.type),...game.jobs.flatMap(j=>j.target.kind==='room'?[j.target.type]:[])];
 return classifyUnitPermits(types);
}
export function classifyUnitPermits(types:readonly string[]):PermitClassification{
 const permits=new Set(types.flatMap(id=>{const permit=permitForUnit(id);return permit?[permit]:[];}));
 return permits.size===2?'mixed':permits.values().next().value??'unassigned';
}

export type PermitCompensation={land:number;structure:number;rooms:number;upgrades:number;projects:number;bonus:number;deposit:number;local:number};
export function permitCompensation(game:Game,management:Management):PermitCompensation{
 const b=game.building;
 let land=0,structure=0,rooms=0,upgrades=0,bonus=0,deposit=0;
 for(let block=INITIAL_LAND+1;block<=b.land;block++)land+=landPrice(block);
 for(const cell of b.cells)structure+=legacyCrewQuote({kind:'structure',...cell},1).cost;
 for(const room of b.rooms){
  const type=roomType(room.type);
  if(!type)continue;
  rooms+=transitPlot(room.type===LARGE_TERMINAL?BUS_TERMINAL:room.type)?.cost??legacyCrewQuote({kind:'room',...room},1).cost;
  for(let level=1;level<setting(management,room).level;level++)upgrades+=level*type.width*BALANCE.upgradePerBlock;
 }
 const projects=game.jobs.reduce((cost,job)=>cost+job.cost,0);
 for(const period of Object.values(management.brandLicenses??{})){
  const p=period?.partnership;
  if(!p)continue;
  deposit+=p.terms.deposit;
  if(p.bonusPaidAt===undefined&&p.openedAt!==undefined&&p.sold>=p.terms.target)bonus+=p.terms.bonus;
 }
 return {land,structure,rooms,upgrades,projects,bonus,deposit,local:land+structure+rooms+upgrades+projects+bonus};
}
