import {addRoom,addStructure} from '../src/building';
import type {BuildingPermit} from '../src/building-permits';
import {DAY} from '../src/economy';
import {visibleHousingApplications} from '../src/housing-applications';
import {roomKey,simulate} from '../src/management';
import {COUNTER_STOCK_LIMIT,quoteStockCart,shopStockDetail} from '../src/resources';
import {advanceWorld,command,createWorld} from '../src/world';

function check(value:unknown,message:string){
 if(!value)throw new Error(message);
}

function smallMall(occupied:boolean,owner:boolean){
 const origin=DAY*1000;
 const world=Object.assign(createWorld(origin),{permitRulesAt:origin,centralResources:true,liveSalesEnabled:true,
  customerExperienceEnabled:true,supplyEnabled:true});
 let now=origin;
 const perform=(id:string,op:Record<string,unknown>)=>{
  const result=command(world,id,op,now);
  if(!result.ok)throw Error(result.reason);
 };
 const day=()=>{
  now=world.districts[0].nextAt+1000;
  check(!advanceWorld(world,now),'No backlog in starter scenario');
 };
 const join=(permit:BuildingPermit,rooms:[string,number][],land:number)=>{
  perform(permit,{action:'join',district:0,slot:world.members.length,permit,name:'Uji '+permit,color:'#b57c78',emblem:'☀'});
  const tower=world.members.at(-1)!,building=tower.game.building;
  building.land=land;
  for(let x=0;x<land;x++)check(addStructure(building,x,0).ok,'Starter structure');
  for(const [type,x] of [['entry',0],['power',2],['water',4],['util_kantor_operasional',6],...rooms] as [string,number][])
   check(addRoom(building,type,x,0).ok,'Starter room '+type);
  for(const key of ['0:2:power','0:4:water'])perform(permit,{action:'assignCrew',key,role:'operator',assigned:true});
  return tower;
 };
 const housing=occupied?join('housing',[['home2',7],['home2',9],['home2',11]],13):undefined;
 const accept=()=>{
  if(!housing)return;
  for(const offer of visibleHousingApplications(housing.economy,now)){
   if(offer.accepted)continue;
   const room=housing.game.building.rooms.find(candidate=>roomKey(candidate)===offer.lease.home)!;
   perform('housing',{action:'housingApplication',id:offer.id,decision:'accept',...room});
  }
 };
 if(housing)for(let i=0;i<12;i++){accept();day();}
 const mall=join('mall',[['drink',7]],8);
 const room=mall.game.building.rooms.find(candidate=>candidate.type==='drink')!,counter=roomKey(room);
 perform('mall',{action:'unlockTransit',type:'util_halte_kota',expectedCost:15000});
 perform('mall',{action:'mallPolicy',section:'unit',...room,value:{shift:'peak',...(owner?{owner:true}:undefined)}});
 const rows:{sold:number;staff:number;agency:number;net:number;ordered:number;visits:number;day:number}[]=[];
 let initial=mall.game.local;
 for(let i=0;i<9;i++){
  if(i===2)initial=mall.game.local;
  accept();
  const {building}=mall.game,{management,economy}=mall;
  const snapshot=simulate(building,management,economy.activity,now);
  const stock=shopStockDetail(building,management,snapshot,room)!;
  const ordered=Math.max(0,(occupied?COUNTER_STOCK_LIMIT:4)-stock.starter-stock.shelf);
  if(ordered){
   const items=[{sku:'teh',quantity:ordered}];
   const quote=quoteStockCart(building,management,snapshot,items,mall.game.local,false,room)!;
   check(!quote.problem&&quote.counter===counter,'Quoted a small package to the counter');
   perform('mall',{action:'orderStockCart',items,counter,expectedCost:quote.cost});
  }
  day();
  if(i<2)continue;
  const report=economy.report!,shop=report.rooms[counter];
  check(report.net===report.income-report.expenses-report.tax,'Starter Mall accounting reconciles');
  rows.push({sold:shop.sold,staff:shop.staff,agency:shop.mall!.agencyCost,net:report.net,ordered,
   visits:report.mallAttendance?.entries.reduce((n,v)=>n+v,0)??0,day:report.day});
 }
 return {district:occupied?'ramai':'sepi',mode:owner?'jaga sendiri':'tenaga kerja distrik dan agensi',
  cash:mall.game.local-initial,residents:housing?.economy.report?.population??0,days:rows};
}

export function runStarterMallScenarios(){
 const quiet=smallMall(false,true),busy=smallMall(true,false),agency=smallMall(false,false);
 check(quiet.cash>=0&&quiet.days.every(row=>row.sold>=4&&row.net>=0&&row.agency===0),
  'A quiet Mall covers expenses and purchases over seven days with an owner shift and a city stop: '+JSON.stringify(quiet));
 check(busy.cash>quiet.cash&&busy.days.every(row=>row.sold>=6&&row.staff>=1&&row.net>=0),
  'A busy Mall gains more from the district workforce and six-unit packages: '+JSON.stringify(busy));
 check(agency.cash<0&&agency.days.every(row=>row.agency===69),
  'Eight paid agency hours cost 69 SRA and are not viable for this quiet counter: '+JSON.stringify(agency));
 return [quiet,busy,agency];
}
