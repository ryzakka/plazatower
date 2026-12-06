import {addRoom,addStructure,emptyBuilding,roomAt} from '../src/building';
import {checkStart,decodeGame,newGame,quote,settle,start} from '../src/construction';
import {advanceLiveSales,closeLiveDistrict,DAY,newEconomy,prepareLiveDistrict,settleDay} from '../src/economy';
import {BUS_TERMINAL,CITY_STOP,LARGE_TERMINAL,TICKET_OFFICE} from '../src/facilities';
import {externalVisits,hasUpgrade,newManagement,roomKey,setting,simulate,toggle,upgrade} from '../src/management';
import {advanceQueue,newQueue} from '../src/customer-queue';
import {pavementWalker} from '../src/tower-transit';
import {command,createWorld} from '../src/world';

function check(condition:unknown,label:string){
 if(!condition)throw Error(label);
 console.log('OK transit wing '+label);
}
const halt={kind:'room',type:CITY_STOP,x:-2,f:0} as const;
const small={kind:'room',type:BUS_TERMINAL,x:-4,f:0} as const;
const now=DAY;
function fixture(){
 const building=emptyBuilding();building.land=12;
 for(let x=0;x<building.land;x++)addStructure(building,x,0);
 for(const [type,x] of [['entry',0],['power',2],['water',4],['grocery',6],[TICKET_OFFICE,8]] as const)check(addRoom(building,type,x,0).ok,'place '+type);
 return {game:newGame(building),management:newManagement(),economy:newEconomy(now)};
}
const owner=fixture(),g=owner.game,b=g.building,m=owner.management;
check(!checkStart(g,{...halt,x:10},1).ok&&!checkStart(g,{...halt,f:1},1).ok,'new stop only fits its roadside plot');
check(!checkStart(g,{...small,type:LARGE_TERMINAL},1).ok,'large terminal is upgrade only');
check(start(g,halt,1,now).ok&&start(g,small,1,now).ok,'stop and terminal are separate concurrent projects');
check(!start(g,halt,1,now).ok,'reserved wing plot prevents duplicates');
const pending=decodeGame(JSON.stringify(g));
check(settle(pending,now+DAY).finished===2&&pending.building.cells.every(c=>c.x>=0),'wing projects survive reload without foundation cells');
settle(g,now+DAY);
const stop=roomAt(b,-1,0)!,terminal=roomAt(b,-3,0)!,ticket=roomAt(b,8,0)!,shop=roomAt(b,6,0)!;
check(externalVisits(b,simulate(b,m))===10,'active facilities offer their own external arrival limits');
toggle(m,ticket);
check(externalVisits(b,simulate(b,m))===10,'ticket office is separate from external shoppers');
toggle(m,stop);
check(externalVisits(b,simulate(b,m))===6,'turning off the stop leaves the bus route');
check(upgrade(g,m,terminal).ok&&upgrade(g,m,terminal).ok&&setting(m,terminal).level===3&&terminal.type===BUS_TERMINAL,'terminal remains small through level three');
toggle(m,terminal);
check(upgrade(g,m,terminal).ok&&roomAt(b,-4,0)?.type===LARGE_TERMINAL&&setting(m,terminal).off&&!hasUpgrade(m,terminal),'terminal expands in the same plot while retaining its operating setting');
check(roomAt(decodeGame(JSON.stringify(g)).building,-4,0)?.type===LARGE_TERMINAL,'expanded terminal survives save and reload');
check(settleDay(g,m,owner.economy,now+DAY).rooms[roomKey(shop)].sold===0,'without active transit or resident demand the shop receives no customers');
toggle(m,terminal);
const report=settleDay(g,m,owner.economy,now+DAY*2);
check(report.population===0&&(report.rooms[roomKey(shop)].externalSales??0)>0,'external visitors purchase without increasing resident population');
check(report.market.daily.sold===report.rooms[roomKey(shop)].sold&&report.market.daily.spent===report.rooms[roomKey(shop)].revenue,'external transactions conserve market sales and spend');

const live=fixture();
check(addRoom(live.game.building,CITY_STOP,-2,0).ok,'live stop');
prepareLiveDistrict([live],now,now+DAY);
const liveShop=roomAt(live.game.building,6,0)!;
check((live.economy.liveDay?.sales[roomKey(liveShop)].externalPlanned??0)>0,'live forecast includes outside demand');
toggle(live.management,roomAt(live.game.building,-2,0)!);
advanceLiveSales(live,now+DAY);
closeLiveDistrict([live],now+DAY);
check(!live.economy.report?.rooms[roomKey(liveShop)].externalSales,'closed stop prevents new live external arrivals');
const queue=newQueue('automatic',1,1,0,0,[0,0,0],0);
advanceQueue(queue,4,5,t=>({local:0,external:t===0?1:0}),()=>true,true,()=>true,()=>false);
check(queue.left===1&&!queue.redirectable.some(Boolean),'external buyer never redirects into the resident market');

const world=createWorld(now),join={action:'join',district:0,slot:0,name:'Transit test',color:'#b57c78',emblem:'☀'};
check(command(world,'owner',join,now).ok,'join server');
const player=world.members[0];
player.game=fixture().game;
const cost=quote(small,1).cost;
check(command(world,'owner',{action:'start',target:small,workers:1,expectedLocal:cost,expectedGlobal:0},now).ok,'online construction accepts the external petak');
settle(player.game,now+DAY);
for(let i=0;i<3;i++)check(command(world,'owner',{action:'upgrade',x:-4,f:0,type:BUS_TERMINAL},now+DAY).ok,'online terminal upgrade '+(i+1));
check(roomAt(player.game.building,-4,0)?.type===LARGE_TERMINAL,'online promotion changes terminal type');

const sidewalk=pavementWalker(-200,64,.5),door=pavementWalker(-200,64,.9),inside=pavementWalker(-200,64,1);
check(sidewalk.y===16&&sidewalk.outside&&door.x===64&&door.pose==='back'&&!inside.outside&&inside.y===-9,'NPC walks along the sidewalk and crosses the door at a fixed x');
