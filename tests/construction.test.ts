import {newGame,start,settle,cancel,quote,legacyCrewQuote,buyLand,landQuote,decodeGame,landPrice} from '../src/construction';
import {addStructure,hasCell,addRoom,roomAt} from '../src/building';
function ok(x:unknown,n:string){if(!x)throw Error(n);console.log('OK '+n);}
const g=newGame(),t={kind:'structure' as const,x:0,f:0},now=10000;
const q=quote(t);
ok(start(g,t,now).ok&&g.local===100000-q.cost,'start charges the quote upfront');
ok(!hasCell(g.building,0,0),'not built instantly');
ok(!start(g,t,now).ok,'duplicate reserved');
ok(!start(g,{...t,f:1},now).ok,'completed support required');
ok(settle(g,now+q.seconds*1000-1).finished===0,'not yet due');
const restored=decodeGame(JSON.stringify(g));
ok(settle(restored,now+q.seconds*1000).finished===1&&hasCell(restored.building,0,0),'offline completion');
ok(settle(restored,now+999999).finished===0,'no double completion');
ok(start(restored,{kind:'room',type:'home1',x:0,f:0},now).ok,'room project');
ok(!roomAt(restored.building,0,0),'no room before completion');
const funds=restored.local;
ok(cancel(restored,restored.jobs[0].id).ok&&restored.local===funds,'cancel no refund');
ok(landPrice(13)===8000&&landPrice(14)===12000,'land price bands');
const c=landQuote(restored,6)!;
ok(buyLand(restored,6).ok&&restored.building.land===12&&restored.local===funds-c,'bulk land');
for(let x=1;x<12;x++)ok(start(restored,{...t,x},now).ok,'parallel '+x);
ok(start(restored,{kind:'room',type:'home1',x:0,f:0},now).ok,'a room can start while eleven structures are in progress');
ok(decodeGame(JSON.stringify(restored)).jobs.length===12,'reload twelve parallel jobs');
restored.local=0;
ok(!buyLand(restored,1).ok,'no funds');
ok(!start(restored,{...t,f:1},now).ok,'no build funds');

const old=newGame();addStructure(old.building,0,0);addRoom(old.building,'home1',0,0);
const legacyTarget={...t,x:1},accepted=legacyCrewQuote(legacyTarget,1);
old.local-=accepted.cost;
old.jobs.push({id:old.nextId++,target:legacyTarget,workers:1,started:now,ends:now+accepted.seconds*1000,cost:accepted.cost});
const legacy=decodeGame(JSON.stringify(old));
ok(legacy.building.rooms.length===1&&legacy.jobs[0].ends===old.jobs[0].ends&&legacy.jobs[0].cost===old.jobs[0].cost,
 'old save retains the room and the accepted cost and duration of a one-worker job');
