import {addRoom,addStructure,exactRoom,hasCell} from '../src/building';
import {decodeGame,demolish,newGame,start,type DemolitionTarget} from '../src/construction';
import {createWorld,command} from '../src/world';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
}
const now=Date.now();
const game=newGame(),b=game.building;
for(let x=0;x<6;x++)for(const f of [0,1,-1])check(addStructure(b,x,f).ok,'fixture structure');
check(addRoom(b,'stairs_kanan',2,0).ok,'layer spans two floors');
check(addRoom(b,'home1',2,1).ok,'room behind the layer');
check(addRoom(b,'lift',5,1).ok,'lift on L2');

const structure=(x:number,f:number)=>({kind:'structure' as const,x,f});
check(!demolish(game,structure(2,1)).ok,'cannot remove occupied tile');
check(!demolish(game,structure(0,0)).ok,'cannot remove support for both upper and basement tiles');
check(!demolish(game,{kind:'room',x:2,f:0,type:'stairs_kanan'}).ok,'room tool cannot remove a layer');
check(!demolish(game,{kind:'layer',x:2,f:1,type:'home1'}).ok,'layer tool cannot remove room');
check(demolish(game,{kind:'layer',x:2,f:0,type:'stairs_kanan'}).ok,'one stair segment removed');
check(exactRoom(b,2,1,'home1')&&hasCell(b,2,0)&&hasCell(b,2,1),'room and structure behind layer stay');
check(demolish(game,{kind:'room',x:2,f:1,type:'home1'}).ok&&hasCell(b,2,1),'room removed without structure');
check(demolish(game,structure(2,1)).ok&&!hasCell(b,2,1),'empty endpoint can be removed');
check(!demolish(game,structure(2,0)).ok,'basement support protected separately');
check(demolish(game,{kind:'layer',x:5,f:1,type:'lift'}).ok&&hasCell(b,5,1),'lift removed by layer tool');
check(start(game,structure(0,2),1,now).ok&&!demolish(game,structure(0,1)).ok,'support for unfinished structure protected');
check(start(game,{kind:'room',type:'home1',x:1,f:1},1,now).ok&&!demolish(game,structure(1,1)).ok,'room project reserves existing structure');
check(decodeGame(JSON.stringify(game)).jobs.length===2,'demolished save remains valid');

const world=createWorld(now);
check(command(world,'alice',{action:'join',district:0,slot:0,name:'Tower Alice',color:'#b57c78',emblem:'☀'},now).ok,'join fixture');
const member=world.members[0];
member.game=game;
const submit=(target:DemolitionTarget)=>command(world,'alice',{action:'demolish',...target},now);
const balance=game.local;
check(!submit(structure(0,1)).ok&&hasCell(b,0,1),'server rechecks the support rule');
check(submit(structure(4,1)).ok&&!hasCell(b,4,1),'server removes valid structure');
check(!submit(structure(4,1)).ok&&game.local===balance,'duplicate removal leaves balance untouched');
check(!command(world,'alice',{action:'demolish',kind:'wrong',x:0,f:1},now).ok,'invalid tool rejected');
console.log('Room, layer, structure, construction dependency, and server demolition checks passed');
