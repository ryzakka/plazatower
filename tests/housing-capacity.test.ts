import {addRoom,addStructure} from '../src/building';
import {roomType} from '../src/catalog';
import {newGame} from '../src/construction';
import {newEconomy,price,priceBounds,prepareLiveDistrict,settleDay} from '../src/economy';
import {newManagement,roomKey,roomUtilityDemand,simulate,upgrade} from '../src/management';
import {housingCapacity,housingMix} from '../src/room-profile';

function check(value:unknown,label:string):asserts value{
 if(!value)throw new Error(label);
 console.log('OK '+label);
}

for(const [id,base,mix] of [
 ['home1',4,[80,18,2]],
 ['home2',7,[80,18,2]],
 ['home3',5,[50,40,10]],
 ['toko4_apartemen_keluarga',5,[50,40,10]],
 ['home_kos',2,[90,10,0]],
 ['home_kapsul',4,[95,5,0]],
 ['home_menengah',3,[25,60,15]],
 ['home2_ringkas',3,[80,18,2]],
 ['home2_feminin',4,[80,18,2]],
 ['home2_maskulin',4,[80,18,2]],
 ['home2_tradisional',4,[80,18,2]],
 ['home2_gothic',4,[80,18,2]],
 ['home2_pasangan',2,[80,18,2]],
 ['home3_mewah',2,[20,40,40]],
 ['home3_privat',2,[50,40,10]],
 ['home3_kos',4,[90,10,0]],
 ['home3_kapsul',6,[95,5,0]],
 ['home4_eksklusif',2,[10,40,50]],
 ['home4_bangsawan',2,[5,30,65]],
 ['home4_kos_privat',2,[25,55,20]],
 ['home4_jepang',4,[50,40,10]],
 ['home4_tiongkok',4,[50,40,10]],
 ['home4_indonesia',4,[50,40,10]],
 ['home4_thailand',4,[50,40,10]],
 ['home4_arab',4,[50,40,10]],
] as const){
 const type=roomType(id)!;
 check(housingMix(type).join()===mix.join(),`${id} has the requested class weights`);
 const game=newGame(),management=newManagement(),economy=newEconomy(0);
 game.building.land=16;
 for(let x=0;x<16;x++)addStructure(game.building,x,0);
 for(const [unit,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',8],[id,10]] as const){
  check(addRoom(game.building,unit,x,0).ok,`Place ${unit}`);
 }
 const home=game.building.rooms.at(-1)!,key=roomKey(home);
 const initial=simulate(game.building,management).rooms.get(key)!;
 check(initial.active,`${id} has working utilities`);
 economy.residents[key]=[20,10,4];
 const first=settleDay(game,management,economy,economy.nextAt);
 check(first.rooms[key].capacity===base&&first.rooms[key].occupants===base,`${id} clamps a pre-existing population to the base cap`);
 const basePower=roomUtilityDemand(type,false,1,1).power;
 for(const level of [2,3]){
  check(upgrade(game,management,home).ok,`Upgrade ${id} to level ${level}`);
  const after=simulate(game.building,management).rooms.get(key)!;
  const demand=roomUtilityDemand(type,false,1,level);
  check(after.comfort===initial.comfort+5*(level-1)&&demand.power<basePower
   &&demand.power<roomUtilityDemand(type,false,1,level-1).power
   &&demand.water===roomUtilityDemand(type,false,1,1).water,`${id} gains comfort and saves electricity at level ${level}`);
  check(housingCapacity(type,level)===base+1&&priceBounds(type,level).max===priceBounds(type,1).max,
   `${id} adds exactly one slot total with a flat rental ceiling`);
  const report=settleDay(game,management,economy,economy.nextAt);
  check(report.rooms[key].capacity===base+1,`${id} day report applies the updated maximum`);
 }
 prepareLiveDistrict([{game,management,economy}],economy.lastAt,economy.nextAt);
 check(economy.liveDay?.report.rooms[key].capacity===base+1,`${id} live projection uses the same slot rule`);
 economy.prices[key]=priceBounds(type,1).max+1;
 check(price(economy,management,home)===economy.prices[key],`${id} retains an existing valid tariff`);
}
