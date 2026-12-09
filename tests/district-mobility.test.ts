import {residentAccounts} from '../src/resident-finances';
import {DEFAULT_MOBILITY,readMobilityPolicy,splitVisits,filterMobilityRoutes,mobilityRecorder,keepMobility,visibleMobility,summarizeNeighborRoutes} from '../src/district-mobility';
import {newGame} from '../src/construction';
import {addRoom,addStructure} from '../src/building';
import {newManagement,roomKey,toggle} from '../src/management';
import {advanceLiveSales,closeLiveDistrict,newEconomy,prepareLiveDistrict,settleDistrict,DAY,GROUPS} from '../src/economy';
import {createWorld,command,advanceWorld,projection} from '../src/world';
const ok=(v:unknown,l:string)=>{if(!v)throw Error(l);console.log('OK mobility '+l);};
const now=500*DAY;
ok(JSON.stringify(readMobilityPolicy(()=>undefined))===JSON.stringify(DEFAULT_MOBILITY),'defaults');
ok(!readMobilityPolicy(n=>n==='PLAZA_MOBILITY_ENABLED'?'false':undefined).enabled,'disabled');
ok(readMobilityPolicy(()=> '999').historyDays===7&&readMobilityPolicy(()=> '999').density===1,'invalid bounds');
ok(readMobilityPolicy(n=>n==='PLAZA_NPC_DENSITY'?'0':n==='PLAZA_MOBILITY_HISTORY_DAYS'?'1':undefined).density===0,'zero density accepted');
for(let n=1;n<=30;n++)for(let i=0;i<10;i++){const s=splitVisits(n,[2,0,7,3],i/10);if(s.reduce((a,b)=>a+b,0)!==n||s[1]!==0||s.some(x=>!Number.isInteger(x)||x<0))throw Error('integer split');}ok(true,'300 integer allocation cases');
const record=mobilityRecorder([{id:'A',population:10,budgets:[10,5,0]},{id:'B',population:5,budgets:[5,10,0]}],now);
record.work('B',{type:'grocery',f:0,x:12},9);record.work('A',{type:'drink',f:0,x:10},6);record.sale('B','daily',{type:'grocery',f:0,x:12},21,16,0);
const sample=record.finish();ok(sample.routes.filter(r=>r.group==='work').reduce((s,r)=>s+r.count,0)===15,'worker count conserved');ok(sample.routes.filter(r=>r.group==='work'&&r.from==='A').reduce((s,r)=>s+r.count,0)===10,'worker origin bounded');ok(sample.routes.filter(r=>r.group==='daily').reduce((s,r)=>s+r.value,0)===336,'gross sales conserved');
let history=keepMobility(undefined,sample,7);for(let i=1;i<20;i++)history=keepMobility(history,{...sample,at:now+i*DAY},7);ok(history.length===7,'history bounded');ok(visibleMobility(history,new Set(['A']),now+19*DAY,2).every(d=>d.routes.every(r=>r.from==='A'&&r.to==='A')),'inactive or foreign tower excluded');ok(visibleMobility(history,new Set(['A','B']),now+40*DAY,7).length===0,'expired history omitted');ok(visibleMobility(history,new Set(['A','B']),now+19*DAY,7,new Map([['A',now+19*DAY],['B',now+19*DAY]])).slice(0,-1).every(d=>!d.routes.length),'previous building of rejoined account hidden');
function layout(id:string,kind:'home'|'business'|'mixed'){
 const game=newGame(),management=newManagement(),economy=newEconomy(now);game.building.land=20;for(let x=0;x<20;x++)addStructure(game.building,x,0);
 const base:[string,number][]=[['entry',0],['power',2],['water',4],['clean',6],['security',7]];
 if(kind!=='business')base.push(['home1',8],['home1',9],['home2',10]);if(kind!=='home')base.push(['drink',12],['grocery',13],['pharmacy',14],['restaurant',15]);for(const [type,x] of base)if(!addRoom(game.building,type,x,0).ok)throw Error(type);return {id,game,management,economy};
}
const a=[layout('A','home'),layout('B','business'),layout('C','mixed')],b=JSON.parse(JSON.stringify(a)) as typeof a;let cross=false;
for(let i=1;i<=30;i++){const at=now+i*DAY,off=settleDistrict(a,at,undefined,false),on=settleDistrict(b,at,undefined,true);if(JSON.stringify(a)!==JSON.stringify(b)||JSON.stringify(off.market)!==JSON.stringify(on.market)||off.rate!==on.rate)throw Error('mobility changed economy');const routes=on.mobility!.routes;for(const g of GROUPS){const group=routes.filter(r=>r.group===g);if(group.reduce((n,r)=>n+r.count,0)!==on.market[g].sold||group.reduce((n,r)=>n+r.value,0)!==on.market[g].spent)throw Error('sale conservation '+g);}for(const m of b){const work=routes.filter(r=>r.group==='work'&&r.to===m.id).reduce((n,r)=>n+r.count,0);if(work!==m.economy.report!.employed)throw Error('work destination conservation');const originated=routes.filter(r=>r.group==='work'&&r.from===m.id).reduce((n,r)=>n+r.count,0);if(originated>m.economy.report!.population)throw Error('worker origin');}cross||=routes.some(r=>r.from!==r.to&&r.count>0);}
ok(cross,'cross tower trips arise from real district activity');ok(true,'30 days, exact per-group sale volume and money, jobs and unchanged economy');
const w=createWorld(now);w.openDistricts=[0,1];for(const [id,d,kind] of [['A',0,'home'],['B',1,'mixed'],['C',0,'business']] as const){ok(command(w,id,{action:'join',district:d,slot:id==='C'?1:0,name:'Tower '+id,color:'#b57c78',emblem:'☀'},now).ok,'join '+id);const {game,management,economy}=layout(id,kind);Object.assign(w.members.find(p=>p.id===id)!,{game,management,economy});}
ok(!advanceWorld(w,now+DAY),'world tick');ok(!!w.districts[0].mobility?.length,'world history stored');ok(projection(w,'A',now+DAY).mobility.every(day=>day.routes.every(r=>r.from!=='B'&&r.to!=='B')),'cross district projection isolation');ok(projection(w,'unknown',now+DAY).mobility.length===0,'unregistered player no mobility');w.mobilityPolicy={...DEFAULT_MOBILITY,enabled:false};ok(projection(w,'A',now+DAY).mobility.length===0,'feature flag hides mobility');const old=JSON.stringify(w.districts[0].mobility);advanceWorld(w,now+2*DAY);ok(JSON.stringify(w.districts[0].mobility)===old,'disabled flag stops new records');

const rooms=mobilityRecorder([{id:'A',population:12,budgets:[1,0,0]},{id:'B',population:2,budgets:[0,0,0]}],now);
rooms.work('B',{type:'grocery',f:0,x:4},3,['A','A','A']);
rooms.work('B',{type:'drink',f:1,x:2},2,['A','A']);
rooms.sale('B','daily',{type:'grocery',f:0,x:4},10,4,0);
rooms.sale('B','daily',{type:'grocery',f:1,x:4},7,5,0);
rooms.sale('A','food',{type:'drink',f:0,x:6},3,3,0);
const routes=rooms.finish().routes;
const work=filterMobilityRoutes(routes,{tower:'B',direction:'incoming',activity:'work'});
ok(work.length===1&&work[0].count===5&&work[0].estimatedWork===undefined&&work[0].destinations?.length===2,'incoming work combines exact employee origins with room counts');
const shopping=filterMobilityRoutes(routes,{tower:'A',direction:'outgoing',activity:'shopping',category:'daily'});
ok(shopping.length===1&&shopping[0].destinations?.reduce((n,r)=>n+r.count,0)===17&&shopping[0].destinations?.reduce((n,r)=>n+r.value,0)===75,'outgoing shopping filters by category and conserves per-room counts and sales');
ok(filterMobilityRoutes(routes,{tower:null,direction:'internal',activity:'shopping'}).every(r=>r.from===r.to),'district internal view omits cross-building routes');
ok(filterMobilityRoutes(routes,{tower:null,direction:'cross',activity:'shopping'}).length===1,'district cross-building view omits internal transactions');
ok(visibleMobility([{at:now,routes:[{...shopping[0],destinations:undefined}]}],new Set(['A','B']),now,7)[0].routes[0].count===17,'older summary-only routes remain readable');


const measured=mobilityRecorder([{id:'A',population:12,budgets:[1,0,0]},{id:'B',population:3,budgets:[0,0,0]}],now);
const desk={type:'drink',f:0,x:12};
measured.work('B',desk,3,['A','A']);
measured.sale('B','food',desk,30,4,0);
measured.confirmedSale('A','B','food',desk,4,{count:3,hours:{17:1,18:2}});
measured.confirmedSale('A','B','daily',desk,4,{count:4,hours:{17:3}});
measured.confirmedSale('B','A','services',desk,4,{count:2});
const exact=visibleMobility([measured.finish()],new Set(['A','B']),now,7).at(-1);
const pair=summarizeNeighborRoutes(exact,'A')?.neighbors.B;
ok(pair?.incoming?.transactions===2&&pair.incoming.peak===undefined&&pair.outgoing?.workers===2&&
 pair.outgoing.transactions===7&&pair.outgoing.timed===6&&pair.outgoing.peak?.join()==='15,18','confirmed pair excludes estimated origins, aggregates measured hours and preserves direction');
ok(summarizeNeighborRoutes({at:now,routes:exact!.routes},'A')===null,'legacy period is not shown as verified');
ok(!summarizeNeighborRoutes(exact,'C')?.neighbors.A,'third-party activity is not an own-neighbor route');

const funded=[layout('Home','home'),layout('Mall','business')];
for(let i=1;i<=8;i++)settleDistrict(funded,now+i*DAY,undefined,false,true,false,now+i*DAY-1,true);
const daily=structuredClone(funded),start=now+8*DAY,end=start+DAY;
const catchup=settleDistrict(daily,end,undefined,true,true,false,end-1,true);
const catchupRoute=summarizeNeighborRoutes(catchup.mobility,'Home')?.neighbors.Mall?.outgoing;
ok(catchupRoute&&catchupRoute.workers>0&&catchupRoute.transactions>0&&!catchupRoute.peak,'daily catch-up confirms wallets and work without inventing transaction hours');

prepareLiveDistrict(funded,start,end,undefined,true,true,true,true);
const store=funded[1].game.building.rooms.find(r=>r.type==='drink')!;
const sale=funded[1].economy.liveDay?.sales[roomKey(store)]!;
ok(sale.purchases?.flat().some(order=>order.origin==='Home')&&!sale.observedSales,'reservations carry provenance and do not count before checkout');
toggle(funded[1].management,store);
const poll=structuredClone(funded);
function run(members:typeof funded,at:number){
 const accounts=residentAccounts(members);
 for(const member of members)advanceLiveSales(member,at,true,accounts);
}
for(let at=start+15000;at<end;at+=15000)run(poll,at);
run(funded,end);run(poll,end);
const closed=closeLiveDistrict(funded,end,true)!,polled=closeLiveDistrict(poll,end,true)!;
const route=summarizeNeighborRoutes(closed.mobility,'Home')?.neighbors.Mall?.outgoing;
ok(route&&route.workers>0&&route.transactions>0&&route.timed===route.transactions&&route.peak,'completed live purchases carry the actual resident origin and checkout hour');
ok(closed.mobility?.routes.every(r=>r.group==='work'||r.destinations?.every(d=>d.room.type!=='drink')),'closed store reservations never become reported transactions');
ok(JSON.stringify(closed.mobility)===JSON.stringify(polled.mobility)&&funded[1].game.local===poll[1].game.local,'recorded routes are stable across frequent polls and catch-up');
const result=closed.mobility!;
w.districts[0].mobility=[{...result,routes:result.routes.map(r=>({...r,from:r.from==='Home'?'A':'C',to:r.to==='Home'?'A':'C'}))}];
w.districts[0].lastSettledAt=end;
w.mobilityPolicy={...DEFAULT_MOBILITY};
ok(!!projection(w,'A',end).neighborRoutes?.neighbors.C,'projection exposes the verified neighboring pair');
w.blocks={C:['A']};
ok(!projection(w,'A',end).neighborRoutes?.neighbors.C,'mutual blocking suppresses the pair on the neighbor card');
