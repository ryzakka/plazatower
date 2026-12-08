import {BLUEPRINT_DAYS,LEGENDARY_BLUEPRINT_DAYS,earnBlueprints,emptyBlueprints,unitBlueprintRecipe} from '../src/blueprints';
import {CATALOG,roomType} from '../src/catalog';
import {DAY,type Report,type RoomDay} from '../src/economy';
import {advanceWorld,command,createWorld,researchQuote,researchRequirement,isUnitResearch,unlocked} from '../src/world';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const counts={local:0,blueprint:0,legendary:0};
for(const room of CATALOG.filter(room=>isUnitResearch(room.id))){
 const recipe=unitBlueprintRecipe(room);
 if(!recipe)counts.local++;
 else{
  check(recipe.ordinary>=5,room.id+' needs at least five ordinary blueprints');
  counts[recipe.legendary?'legendary':'blueprint']++;
 }
}
check(Object.values(counts).every(n=>n>0),'room research uses all three payment schedules '+JSON.stringify(counts));

const inventory=emptyBlueprints();
const sales={sold:4,occupants:0,revenue:500} as RoomDay;
const occupied={sold:0,occupants:4,revenue:400} as RoomDay;
const report={day:1,net:350,income:900,utility:40,rooms:{'0:2:drink':sales,'0:3:home1':occupied}} as unknown as Report;
for(let day=1;day<=LEGENDARY_BLUEPRINT_DAYS;day++){
 report.day=day;
 earnBlueprints(inventory,report);
 earnBlueprints(inventory,report);
}
check(inventory.legendary===1&&inventory.ordinary.culinary===LEGENDARY_BLUEPRINT_DAYS/BLUEPRINT_DAYS&&
 inventory.ordinary.housing===LEGENDARY_BLUEPRINT_DAYS/BLUEPRINT_DAYS,'qualified days grant matching blueprints only once');
check(!inventory.ordinary.technology&&!inventory.ordinary.entertainment,'ineligible fields do not receive progress');

const now=DAY*200,w=createWorld(now);
check(command(w,'buyer',{action:'join',district:0,slot:0,name:'Gedung Riset',color:'#b57c78',emblem:'☀'},now).ok,'blueprint fixture joins');
const player=w.members[0];
const start=(id:string)=>{const quote=researchQuote(player,id)!;return command(w,player.id,{action:'research',id,expectedCost:quote.cost,expectedBlueprint:quote.blueprint},now);};
const small='room:toko1_atm',cash=player.game.local;
check(start(small).ok&&player.game.local<cash,'entry research charges local currency');
advanceWorld(w,now+2*DAY);
check(unlocked(player,'toko1_atm'),'cash research unlocks through existing timer');

const next='toko2_toko_teh',recipe=unitBlueprintRecipe(roomType(next)!)!;
player.blueprints=emptyBlueprints();
player.blueprints.ordinary[recipe.field]=recipe.ordinary-1;
check(!start('room:'+next).ok&&player.blueprints.ordinary[recipe.field]===4,'four ordinary blueprints cannot start a five-sheet recipe');
player.blueprints.ordinary[recipe.field]=recipe.ordinary;
const balance=player.game.local;
check(!command(w,player.id,{action:'research',id:'room:'+next},now+2*DAY).ok,'stale cash-only request does not spend blueprints');
check(start('room:'+next).ok&&player.game.local===balance&&player.blueprints.ordinary[recipe.field]===0,'blueprint research spends the exact field and requires no local debit');

const advanced=roomType('toko4_toko_elektronik')!;
const advancedRecipe=unitBlueprintRecipe(advanced)!;
const req=researchRequirement(advanced);
player.researchJob=null;
player.research={technology:5,economy:5,...(req.room?{['room:'+req.room]:1}:{})};
player.blueprints.ordinary.technology=advancedRecipe.ordinary;
check(!start('room:'+advanced.id).ok,'combined recipe requires its legendary sheet');
player.blueprints.legendary=1;
check(start('room:'+advanced.id).ok&&player.blueprints.legendary===0&&player.blueprints.ordinary.technology===0,'combined recipe consumes both types in one action');
