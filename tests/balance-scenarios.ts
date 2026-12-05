import {newGame,buyLand,start,settle,type Target} from '../src/construction';
import {newEconomy,settleDistrict,DAY,GROUPS,type DistrictMember} from '../src/economy';
import {newManagement} from '../src/management';
import {createWorld,command,advanceWorld,projection} from '../src/world';
import {emptyBuilding} from '../src/building';
const assert=(x:unknown,n:string)=>{if(!x)throw Error(n);};
const origin=DAY*1000;
function layout(kind:'mixed'|'housing'|'retail'|'overbuilt'){
 const game=newGame(),management=newManagement();let now=origin;const paid=(t:Target)=>{const result=start(game,t,1,now);if(!result.ok)throw Error(result.reason);now=game.jobs[0].ends;settle(game,now);};assert(buyLand(game,6).ok,'land purchase');for(let x=0;x<12;x++)paid({kind:'structure',x,f:0});
 for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7]] as const)paid({kind:'room',type:id,x,f:0});
 const types=kind==='mixed'?['home1','home1','drink','grocery']:kind==='housing'?['home1','home1','home1','home1']:kind==='retail'?['drink','grocery','pharmacy','drink']:['home1','drink','drink','drink'];
 for(let i=0;i<types.length;i++)paid({kind:'room',type:types[i],x:8+i,f:0});return {game,management,economy:newEconomy(origin)};
}
function check(members:DistrictMember[]){for(const p of members){const r=p.economy.report!;assert(Number.isSafeInteger(p.game.local),'finite saldo');assert(r.net===r.income-r.expenses-r.tax,'net identity');assert(r.tax===Math.floor(Math.max(0,r.income-r.expenses)*.1),'tax identity');for(const k of GROUPS){const m=r.market[k];assert(m.sold<=m.capacity&&m.sold<=m.demand,'market limits '+k);}assert(r.districtConsumption?.remaining.every(n=>n>=0),'consumer budget');}}
function scenario(name:string,members:DistrictMember[],days:number){const capital=members.map(p=>p.game.local);let settled=0;const started=performance.now();for(let i=1;i<=days;i++){const a=members.filter(p=>!p.economy.bankrupt);if(!a.length)break;settleDistrict(a,origin+i*DAY);check(a);settled=i;}return {name,days:settled,ms:Math.round(performance.now()-started),members:members.map((p,i)=>({initialAfterConstruction:capital[i],final:p.game.local,netLast:p.economy.report?.net,population:p.economy.report?.population,bankrupt:p.economy.bankrupt}))};}
const scenarios=[scenario('mixed', [layout('mixed')],1008),scenario('housing only',[layout('housing')],1008),scenario('retail only',[layout('retail')],1008),scenario('retail oversupply',[layout('overbuilt')],1008),scenario('shared housing and retail',[layout('housing'),layout('retail')],1008)];
const w=createWorld(origin);for(let slot=0;slot<10;slot++)for(let d=0;d<5;d++){const id=`player-${d}-${slot}`;assert(command(w,id,{action:'join',district:d,slot,name:id,color:'#b57c78',emblem:'☀'},origin).ok,'50 player join');const p=w.members.find(x=>x.id===id)!;const fixture=layout(slot%2?'housing':'mixed');p.game=fixture.game;p.management=fixture.management;p.economy=fixture.economy;p.economy.nextAt=w.districts[d].nextAt;}
const startAt=performance.now();for(let i=1;i<=144;i++){assert(!advanceWorld(w,origin+i*DAY),'no backlog in sequential model');check(w.members.filter(p=>p.status==='active'));}const view=projection(w,w.members[0].id,origin+144*DAY);assert(view.competition?.districts.length===5&&view.competition.players.length===50,'rankings for all 50 players');assert(view.competition?.towers.length===10,'only local district interiors');
const b=emptyBuilding();b.land=20;for(let f=-5;f<50;f++)for(let x=0;x<20;x++)b.cells.push({x,f});
console.log(JSON.stringify({scenarios,world:{players:w.members.length,districts:w.districts.length,days:144,ms:Math.round(performance.now()-startAt),population:w.members.reduce((n,p)=>n+(p.economy.report?.population??0),0),bankrupt:w.members.filter(p=>p.status==='bankrupt').length,bytes:BufferByteLength(JSON.stringify(w)),projectionBytes:BufferByteLength(JSON.stringify(view))}},null,2));
function BufferByteLength(s:string){return new TextEncoder().encode(s).length;}
