import {joinDistrictFixture} from './district-fixture';
import {newGame,buyLand,start,settle,type Target} from '../src/construction';
import {advanceLiveSales,closeLiveDistrict,newEconomy,prepareLiveDistrict,settleDistrict,DAY,GROUPS,type DistrictMember} from '../src/economy';
import {newManagement,roomKey,simulate} from '../src/management';
import {createWorld,command,advanceWorld,projection} from '../src/world';
import {addRoom,addStructure,emptyBuilding} from '../src/building';
import {permitAllows,type BuildingPermit} from '../src/building-permits';
import {aggregateTrade} from '../src/district-market';
import {respondHousingApplication,visibleHousingApplications} from '../src/housing-applications';
import {residentAccounts} from '../src/resident-finances';
import {enableResources,merchandise,stockPrize} from '../src/resources';
import {runStarterMallScenarios} from './starter-mall-balance';
const assert=(x:unknown,n:string)=>{if(!x)throw Error(n);};
const origin=DAY*1000;
function layout(kind:'mixed'|'housing'|'retail'|'overbuilt'){
 const game=newGame(),management=newManagement();let now=origin;const paid=(t:Target)=>{const result=start(game,t,now);if(!result.ok)throw Error(result.reason);now=game.jobs[0].ends;settle(game,now);};assert(buyLand(game,6).ok,'land purchase');for(let x=0;x<12;x++)paid({kind:'structure',x,f:0});
 for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7]] as const)paid({kind:'room',type:id,x,f:0});
 const types=kind==='mixed'?['home1','home1','drink','grocery']:kind==='housing'?['home1','home1','home1','home1']:kind==='retail'?['drink','grocery','pharmacy','drink']:['home1','drink','drink','drink'];
 for(let i=0;i<types.length;i++)paid({kind:'room',type:types[i],x:8+i,f:0});return {game,management,economy:newEconomy(origin)};
}
function check(members:DistrictMember[]){for(const p of members){const r=p.economy.report!;assert(Number.isSafeInteger(p.game.local),'finite saldo');assert(r.net===r.income-r.expenses-r.tax,'net identity');assert(r.tax===Math.floor(Math.max(0,r.income-r.expenses)*.1),'tax identity');for(const k of GROUPS){const m=r.market[k];assert(m.sold<=m.capacity&&m.sold<=m.demand,'market limits '+k);}assert(r.districtConsumption?.remaining.every(n=>n>=0),'consumer budget');}}
function scenario(name:string,members:DistrictMember[],days:number){const capital=members.map(p=>p.game.local);let settled=0;const started=performance.now();for(let i=1;i<=days;i++){const a=members.filter(p=>!p.economy.bankrupt);if(!a.length)break;settleDistrict(a,origin+i*DAY);check(a);settled=i;}return {name,days:settled,ms:Math.round(performance.now()-started),members:members.map((p,i)=>({initialAfterConstruction:capital[i],final:p.game.local,netLast:p.economy.report?.net,population:p.economy.report?.population,bankrupt:p.economy.bankrupt}))};}
const scenarios=[scenario('mixed', [layout('mixed')],1008),scenario('housing only',[layout('housing')],1008),scenario('retail only',[layout('retail')],1008),scenario('retail oversupply',[layout('overbuilt')],1008),scenario('shared housing and retail',[layout('housing'),layout('retail')],1008)];
function permittedDistrict(){
 const world=createWorld(origin);
 world.permitRulesAt=origin;
 const permits:BuildingPermit[]=['housing','mall'];
 for(const [slot,permit] of permits.entries()){
  const joined=command(world,permit,{action:'join',district:0,slot,permit,name:'Menara '+permit,color:'#b57c78',emblem:'☀'},origin);
  assert(joined.ok,'Join with a building permit');
  const tower=world.members.find(p=>p.id===permit)!;
  const b=tower.game.building;
  b.land=20;
  for(let x=0;x<b.land;x++)addStructure(b,x,0);
  const shared=[['entry',0],['power',2],['water',4],['util_kantor_operasional',6],['clean',7],['security',8]];
  const rooms=permit==='housing'?[['home2',12],['home2',14],['home2',16]]:[['toko1_gudang',9],['util_loading_dock',10],['drink',12]];
  for(const [type,x] of [...shared,...rooms] as [string,number][]){
   assert(permitAllows(tower.buildingPermit,type)&&addRoom(b,type,x,0).ok,`Valid ${permit} unit: ${type}`);
  }
  enableResources(tower.management,b);
 }
 const [home,mall]=world.members,sku=merchandise('drink')!.products[0],store='0:12:drink';
 for(let day=1;day<=12;day++){
  const now=origin+day*DAY;
  settleDistrict([home],now,undefined,false,true,false,now-1,true);
  for(const offer of visibleHousingApplications(home.economy,now)){
   if(offer.accepted)continue;
   const room=home.game.building.rooms.find(room=>roomKey(room)===offer.lease.home);
   assert(respondHousingApplication(home,room,{id:offer.id,decision:'accept'},now).ok,'Accept an available housing contract');
  }
  settleDistrict([mall],origin+day*DAY,undefined,false,true,false,origin+day*DAY-1,true);
 }
 const start=origin+12*DAY,end=start+DAY;
 const run=(name:string,neighbors:boolean,restock:boolean,cadence?:number)=>{
  const apartment=structuredClone(home),shop=structuredClone(mall);
  const members=neighbors?[apartment,shop]:[shop];
  const stock=shop.management.resources!;
  stock.starter[store]=0;
  if(restock){
   const sim=simulate(shop.game.building,shop.management,shop.economy.activity,start);
   assert(stockPrize(shop.game,shop.management,sim,sku.id,30).ok,'Warehouse accepts compatible stock');
  }
  prepareLiveDistrict(members,start,end,undefined,true,true,true);
  const tick=(at:number)=>{
   const accounts=residentAccounts(members);
   for(const p of members)advanceLiveSales(p,at,true,accounts);
  };
  if(cadence)for(let at=start+cadence;at<end;at+=cadence)tick(at);
  tick(end);
  closeLiveDistrict(members,end);
  check(members);
  const report=shop.economy.report!,food=aggregateTrade([report]).food;
  const sales=report.rooms[store].sold;
  const hourly=food?.hourly??Array<number>(24).fill(0);
  assert(hourly.reduce((sum,n)=>sum+n,0)===sales,'Timed transactions reconcile to settled sales');
  assert((food?.buyers.reduce((sum,n)=>sum+n,0)??0)+(food?.external??0)===sales,'Buyer transactions reconcile');
  let interest=0;
  if(neighbors){
   settleDistrict(members,end+DAY,undefined,false,true,false,end+DAY-1,true);
   interest=apartment.economy.report!.rooms['0:12:home2'].housing?.interest??0;
  }
  return {name,population:apartment.economy.report!.population,sales,staff:report.rooms[store].staff,
   net:report.net,interest,hourly,stockouts:food?.stock?.empty??0};
 };
 const isolated=run('Mal terisi stok, tanpa tetangga',false,true);
 const empty=run('Mal bertetangga, stok habis',true,false);
 const stocked=run('Mal bertetangga dan terisi stok',true,true);
 const polled=run('Mal terisi stok, sinkron tiap 15 dtk',true,true,15000);
 assert(stocked.sales>isolated.sales&&stocked.staff>isolated.staff,'Housing creates customer demand and supplies staff to the mall');
 assert(stocked.sales>empty.sales&&empty.stockouts===1&&stocked.net>empty.net,'Inventory converts demand to sales and reduces losses');
 assert(stocked.interest>empty.interest,'Stocked retail improves rental interest on the next day');
 assert(stocked.sales===polled.sales&&JSON.stringify(stocked.hourly)===JSON.stringify(polled.hourly),'Hourly demand is independent of polling');
 return [isolated,empty,stocked,polled];
}
const permittedScenarios=permittedDistrict();
const starterMall=runStarterMallScenarios();
const w=createWorld(origin);for(let slot=0;slot<10;slot++)for(let d=0;d<5;d++){const id=`player-${d}-${slot}`;assert(joinDistrictFixture(w,id,{action:'join',district:d,slot,name:id,color:'#b57c78',emblem:'☀'},origin).ok,'50 player fixture');const p=w.members.find(x=>x.id===id)!;const fixture=layout(slot%2?'housing':'mixed');p.game=fixture.game;p.management=fixture.management;p.economy=fixture.economy;p.economy.nextAt=w.districts[d].nextAt;}
const startAt=performance.now();for(let i=1;i<=144;i++){assert(!advanceWorld(w,origin+i*DAY),'no backlog in sequential model');check(w.members.filter(p=>p.status==='active'));}const view=projection(w,w.members[0].id,origin+144*DAY);assert(view.competition?.districts.length===w.districts.length&&view.competition.players.length===50,'rankings for all 50 players');assert(view.competition?.towers.length===10,'only local district interiors');
const b=emptyBuilding();b.land=20;for(let f=-5;f<50;f++)for(let x=0;x<20;x++)b.cells.push({x,f});
console.log(JSON.stringify({scenarios,permittedScenarios,starterMall,world:{players:w.members.length,districts:w.districts.length,days:144,ms:Math.round(performance.now()-startAt),population:w.members.reduce((n,p)=>n+(p.economy.report?.population??0),0),bankrupt:w.members.filter(p=>p.status==='bankrupt').length,bytes:BufferByteLength(JSON.stringify(w)),projectionBytes:BufferByteLength(JSON.stringify(view))}},null,2));
function BufferByteLength(s:string){return new TextEncoder().encode(s).length;}
