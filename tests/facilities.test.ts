import {joinDistrictFixture} from './district-fixture';
import {facilityEffects,facility,facilityUnits,goodsFamily} from '../src/facilities';
import {newGame,quote,legacyQuote,decodeGame,settle,start,checkStart} from '../src/construction';
import {addStructure,addRoom,roomAt} from '../src/building';
import {newManagement,simulate,roomKey,toggle,upgrade,providerCapacity} from '../src/management';
import {newEconomy,settleDistrict,DAY} from '../src/economy';
import {roomType} from '../src/catalog';
import {inventoryWarehouses,merchandise} from '../src/resources';
import {createWorld,command,projection,blockedPair} from '../src/world';
import {transportTexture,TRANSPORT_TEXTURES} from '../src/transport-style';
function ok(x:unknown,n:string){if(!x)throw Error(n);console.log('OK '+n);}
const now=DAY*100;
const storageGame=newGame(),storageManagement=newManagement();
storageGame.building.land=8;
for(let x=0;x<8;x++)addStructure(storageGame.building,x,0);
for(const [type,x] of [['entry',0],['power',2],['toko4_gudang_besar',4]] as const){
 ok(addRoom(storageGame.building,type,x,0).ok,'large warehouse placement '+type);
}
const storage=()=>inventoryWarehouses(storageGame.building,storageManagement,simulate(storageGame.building,storageManagement))[0];
ok(storage()?.active&&storage().capacity===400,'large warehouse provides 400 usable stock slots');
ok(upgrade(storageGame,storageManagement,storage().room).ok&&storage().capacity===600,'large warehouse upgrade expands shared stock');
ok(merchandise('toko4_kompleks_vending')?.commodity==='food','vending complex can sell stocked goods');
const g=newGame();g.building.land=20;const b=g.building,m=newManagement();
for(let f=0;f<2;f++)for(let x=0;x<20;x++)addStructure(b,x,f);
for(const [id,x,f] of [['entry',0,0],['power',2,0],['water',4,0],['clean',6,0],['security',7,0],['home1',8,0],['grocery',9,0],['toko1_gudang',10,0],['util_loading_dock',11,0],['util_halte_kota',13,0],['lift',15,0],['lift',15,1],['util_stasiun_kota',16,1]] as const)ok(addRoom(b,id,x,f,true).ok,'facility fixture '+id+'/'+f);
const warehouse=roomAt(b,10,0)!,loading=roomAt(b,11,0)!,halt=roomAt(b,13,0)!,upper=roomAt(b,16,1)!;
let s=simulate(b,m,{});ok(s.facilities.storage===4&&s.facilities.loading===16,'storage and distribution capacity');ok(Math.abs(s.facilities.discount-.12)<1e-9,'logistics maximum 12%');ok(s.facilities.accessBonus===2,'ground transit bonus');ok(!s.rooms.get(roomKey(upper))?.active,'upper transit inactive without deleting old room');ok(s.dailyFacility===34,'support fixed costs');ok(facilityEffects(999,999,999,1).accessBonus===8,'transit capped');ok(facilityEffects(100,100,0,0).discount===0,'no goods activity no benefit');ok(goodsFamily('grocery')&&!goodsFamily('office'),'goods only');
toggle(m,warehouse);s=simulate(b,m,{});ok(s.facilities.storage===0&&s.facilities.discount===.04,'off storage gives no benefit');toggle(m,warehouse);toggle(m,loading);ok(simulate(b,m,{}).facilities.discount===.08,'loading disabled independently');toggle(m,loading);ok(upgrade(g,m,warehouse).ok&&simulate(b,m,{}).facilities.storage===6,'upgrade support units');toggle(m,halt);ok(simulate(b,m,{}).facilities.accessBonus===0,'off transport bonus removed');toggle(m,halt);
const e=newEconomy(now);settleDistrict([{game:g,management:m,economy:e}],now+DAY);const report=e.report!;ok(report.rooms[roomKey(warehouse)].expense===8&&report.rooms[roomKey(loading)].expense===18,'support operating expense billed');ok(report.rooms[roomKey(halt)].revenue===0&&report.rooms[roomKey(halt)].occupants===0,'support creates no revenue or residents');ok(report.rooms[roomKey(upper)].expense===0,'inactive support no cost');ok(report.expenses===Object.values(report.rooms).reduce((n,r)=>n+r.expense,0)+report.utility+report.relaxation,'expense reconciliation');ok(providerCapacity(roomType('util_incinerator')!,'clean',1)>providerCapacity(roomType('util_depo_sampah')!,'clean',1),'provider capacity varies');
const a={kind:'room' as const,type:'toko1_atm',x:0,f:0},d={...a,type:'drink'};ok(quote(a).material!==quote(d).material,'same size different build price');ok(quote(a).seconds!==quote(d).seconds,'same size different build duration');
const old=newGame();addStructure(old.building,0,0);const q=legacyQuote(a,1);old.local-=q.cost;old.jobs.push({id:1,target:a,workers:1,cost:q.cost,started:now,ends:now+q.seconds*1000});old.nextId=2;const restored=decodeGame(JSON.stringify(old));ok(restored.jobs[0].cost===q.cost&&restored.jobs[0].ends===now+q.seconds*1000,'old accepted quote preserved');ok(settle(restored,now+q.seconds*1000).finished===1,'old project still completes');const fresh=newGame();addStructure(fresh.building,0,0);ok(start(fresh,a,now).ok&&decodeGame(JSON.stringify(fresh)).jobs[0].cost===quote(a).cost,'new quote persists');
const w=createWorld(now);delete w.blocks;const join=(id:string,d:number,slot=0)=>joinDistrictFixture(w,id,{action:'join',district:d,slot,name:'Tower '+id,color:'#b57c78',emblem:'☀'},now);ok(join('alice',0).ok,'old world join');for(let i=1;i<5;i++)join('user'+i,i);ok(join('bobby',0,1).ok,'same district neighbor');ok(!command(w,'alice',{action:'block',to:'missing'},now).ok,'unknown target rejected');ok(command(w,'alice',{action:'block',to:'bobby'},now).ok&&blockedPair(w,'bobby','alice'),'block bidirectional');ok(command(w,'alice',{action:'block',to:'bobby'},now).ok&&w.blocks!.alice.length===1,'idempotent block');const before=w.members.map(p=>p.game.local);ok(!command(w,'bobby',{action:'transfer',to:'alice',amount:100},now).ok&&!command(w,'alice',{action:'transfer',to:'bobby',amount:100},now).ok,'blocked transfer both ways');ok(w.members.every((p,i)=>p.game.local===before[i]),'denied transfer leaves balance');const pa=projection(w,'alice',now),pb=projection(w,'bobby',now);ok(pa.blocked.length===1&&pb.blocked.length===0,'private block lists');ok(!pb.transferTargets.includes('alice')&&pb.neighbors.some(n=>n.id==='alice'),'public data still visible');w.chatEnabled=true;w.chat.push({id:'test',sender:'bobby',name:'Bobby',district:null,text:'hello',at:now});ok(projection(w,'alice',now).chat.length===0,'blocked chat excluded');w.chatEnabled=false;ok(!command(w,'alice',{action:'chat',scope:'global',text:'test'},now).ok,'public chat remains disabled');command(w,'alice',{action:'resign'},now);ok(blockedPair(w,'alice','bobby'),'block survives resign');ok(command(w,'alice',{action:'unblock',to:'bobby'},now).ok&&!blockedPair(w,'alice','bobby'),'unblock without building');
ok(Object.keys(TRANSPORT_TEXTURES).length===10,'transport role assets loaded');
ok(transportTexture(roomType('stairs_kiri')!,'service')==='stairs-prioritas-kiri','left service stairs');
ok(transportTexture(roomType('escalator_kanan')!,'priority')==='escalator-prioritas-kanan','priority escalator');
ok(transportTexture(roomType('lift')!,'service',5)==='lift-prioritas-5','service lift door frame');

const ground=newGame();for(let f=0;f<2;f++)for(let x=0;x<2;x++)addStructure(ground.building,x,f);const gt={kind:'room' as const,type:'util_halte_kota',x:0,f:1};ok(!checkStart(ground,gt).ok,'new transit construction above ground rejected');const gq=legacyQuote(gt,1);ground.jobs.push({id:1,target:gt,workers:1,cost:gq.cost,started:now,ends:now+gq.seconds*1000});ground.nextId=2;ground.local-=gq.cost;ok(decodeGame(JSON.stringify(ground)).jobs.length===1,'legacy upper transit project still loads');
