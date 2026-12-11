import {SAVANA_DISTRICT} from '../src/savana-buildings';
import {command,createWorld,type World} from '../src/world';

// Scenarios that need a player in every district use an existing owner in Savana.
export function joinDistrictFixture(world:World,id:string,op:Record<string,unknown>,now:number){
 if(op.district!==SAVANA_DISTRICT)return command(world,id,op,now);
 const staging=createWorld(now);
 staging.centralResources=world.centralResources;
 staging.permitRulesAt=world.permitRulesAt;
 const result=command(staging,id,{...op,district:0},now);
 if(!result.ok)return result;
 const owner=staging.members[0],district=world.districts[SAVANA_DISTRICT];
 owner.district=SAVANA_DISTRICT;
 owner.economy.nextAt=district.nextAt;
 owner.economy.dayLengthMs=district.dayLengthMs??staging.districts[0].dayLengthMs;
 owner.economy.rate=district.rate;
 world.members.push(owner);
 return result;
}
