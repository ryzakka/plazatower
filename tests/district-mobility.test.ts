import {DEFAULT_MOBILITY,readMobilityPolicy,splitVisits,filterMobilityRoutes,mobilityRecorder,keepMobility,visibleMobility} from '../src/district-mobility';
import {newGame} from '../src/construction';
import {addRoom,addStructure} from '../src/building';
import {newManagement} from '../src/management';
import {newEconomy,settleDistrict,DAY,GROUPS} from '../src/economy';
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
