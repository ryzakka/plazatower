import {joinDistrictFixture} from './district-fixture';
import {accessCells,accessNetwork,addRoom,addStructure,emptyBuilding,key,type Room} from '../src/building';
import {newGame,footprint} from '../src/construction';
import {createWorld,command,rememberRequest,hasRequest,RECEIPT_TTL,projection,transferLimit} from '../src/world';
import {DAY} from '../src/economy';
import {newManagement,simulate} from '../src/management';
const ok=(v:unknown,n:string)=>{if(!v)throw Error(n);console.log('OK '+n);};
const b=emptyBuilding();for(let f=0;f<4;f++)for(let x=0;x<6;x++)addStructure(b,x,f);
for(const [id,x,f] of [['entry',0,0],['lift',2,0],['lift',2,1],['lift',2,2],['lift',2,3]] as const)ok(addRoom(b,id,x,f).ok,'network fixture '+id+f);
const selected=new Set<Room>();const network=accessNetwork(b,r=>r.type==='entry');
for(const r of b.rooms.filter(r=>r.type==='lift').reverse()){selected.add(r);network.activate(r);const reference=accessCells(b,r=>r.type==='entry'||selected.has(r));ok(reference.size===network.access.size&&[...reference].every(k=>network.access.has(k)),'incremental lift '+r.f);}
ok(network.access.size===24&&network.access.has(key(5,3)),'upper floor reached even in reverse activation order');
const now=DAY*100,w=createWorld(now);const join=(id:string,d:number,s:number,name=id)=>joinDistrictFixture(w,id,{action:'join',district:d,slot:s,name,color:'#b57c78',emblem:'☀'},now);
for(let d=0;d<5;d++)ok(join('user'+d,d,0).ok,'balanced fixture district '+d);ok(join('friend',0,1).ok,'same district recipient');
const owner=w.members[0];ok(command(w,owner.id,{action:'transfer',to:'friend',amount:50000},now).ok,'spend seasonal allowance');rememberRequest(w,owner.id,'resign-request',now);ok(command(w,owner.id,{action:'resign'},now).ok,'resign preserves quota ledger');ok(join(owner.id,0,0,'New tower').ok,'rejoin same account');const p=w.members.find(x=>x.id===owner.id)!;ok(p.sent===50000&&transferLimit(p)===50000,'quota retained after reset');ok(!command(w,p.id,{action:'transfer',to:'friend',amount:1},now).ok,'reset cannot refill transfer quota');ok(hasRequest(w,p.id,'resign-request',now+1),'receipt survives reset');ok(!hasRequest(w,p.id,'resign-request',now+RECEIPT_TTL),'account retry history expires');ok(!('receiptHistory' in projection(w,p.id,now))&&!('transferHistory' in projection(w,p.id,now)),'private account ledgers excluded');
const dangerous={kind:'room' as const,type:'restaurant',x:Number.MAX_SAFE_INTEGER,f:0};ok(footprint(dangerous).length===0,'overflow coordinate rejected before iteration');ok(!command(w,p.id,{action:'start',target:dangerous,workers:1},now).ok,'invalid remote footprint rejected');ok(!command(w,p.id,{action:'start',target:{kind:'room',type:'missing',x:0,f:0},workers:1},now).ok,'unknown room ID rejected');
// A full size stress fixture (synthetic, not an achievable starter layout).
const max=emptyBuilding();max.land=20;for(let f=-5;f<50;f++)for(let x=0;x<20;x++)max.cells.push({x,f});for(let f=-5;f<50;f++){for(let x=0;x<6;x++)max.rooms.push({type:'lift',x,f});for(let x=6;x<=16;x+=2)max.rooms.push({type:'power',x,f});if(f>0)max.rooms.push({type:'home1',x:18,f});}max.rooms.push({type:'entry',x:18,f:0});const st=simulate(max,newManagement(),{});ok(st.access.size===1100,'maximum building access');ok(st.used.power<=st.capacity.power,'maximum building power within capacity');
