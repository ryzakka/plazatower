import {addRoom,addStructure,exactRoom,type Room} from '../src/building';
import {OPERATIONS_OFFICE} from '../src/catalog';
import {newGame} from '../src/construction';
import {decodeManagement,newManagement,roomKey,simulate,toggle,upgrade} from '../src/management';
import {ELECTRICAL,enableResources} from '../src/resources';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK electrical room '+label);
}
const game=newGame(),b=game.building,m=newManagement();
b.land=15;
for(const x of [0,1,2,3,4,5,6,7,8,9,10,12])addStructure(b,x,0);
function build(type:string,x:number):Room{
 if(!addRoom(b,type,x,0).ok)throw Error(`Could not build ${type}`);
 return exactRoom(b,x,0,type)!;
}
build('entry',0);
const generator=build('power',2),office=build(OPERATIONS_OFFICE,4);
enableResources(m,b);
const power=()=>simulate(b,m).capacity.power;
check(power()===80,'existing staffed genset starts at its base output');
const panel=build(ELECTRICAL,5);
check(power()===92,'level 1 applies +15% to a working genset');
check(upgrade(game,m,panel).ok&&power()===94,'level 2 applies +17% with whole-unit rounding');
check(upgrade(game,m,panel).ok&&power()===96,'level 3 applies +19% with whole-unit rounding');
const spare=build(ELECTRICAL,6),disconnected=build(ELECTRICAL,12);
check(power()===96,'adding another active panel does not stack the bonus');
toggle(m,panel);
check(power()===92&&upgrade(game,m,disconnected).ok&&power()===92,'only reachable active panels compete for the bonus');
const pump=build('water',7);
const otherGenerator=build('power',9);
m.resources!.crew[roomKey(pump)]={operator:true};
check(upgrade(game,m,office).ok,'add capacity for a third operator');
m.resources!.crew[roomKey(otherGenerator)]={operator:true};
check(power()===184&&simulate(b,m).capacity.water===70,'bonus applies to all operating gensets and leaves water output unchanged');
const reloaded=decodeManagement(JSON.parse(JSON.stringify(m)));
check(simulate(b,reloaded).capacity.power===184,'the bonus is reconstructed from saved room settings');
m.resources!.condition[roomKey(generator)]=45;
check(power()===134,'degraded output is rounded once after applying the bonus');
m.resources!.condition[roomKey(generator)]=0;
check(power()===92,'a damaged genset contributes no output');
toggle(m,spare);
check(power()===80,'switching off the last panel removes the bonus');
toggle(m,spare);
toggle(m,office);
check(power()===0,'a panel never supplies power by itself or replaces an operator');
