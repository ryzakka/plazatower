import {addRoom,addStructure} from '../src/building';
import {DAY} from '../src/day-clock';
import {advanceWorld,command,createWorld,projection,type Member} from '../src/world';
import {districtCalendar,districtDemand,neighborhoodEffects,rememberBuyer,settleNeighborhood} from '../src/neighborhood';
import {type Report,type RoomDay} from '../src/economy';
import {mallOwnerOperates,mallPolicyAt} from '../src/mall-policy';
import {towerDaily} from '../src/tower-daily';
import {residentRoutes,tripFrame} from '../src/resident-trips';
import type {Resident} from '../src/people';

function check(value:unknown,message:string){
 if(!value)throw Error(message);
 console.log('OK neighborhood',message);
}
const origin=DAY*1000,world=Object.assign(createWorld(origin),{permitRulesAt:origin,centralResources:true,
 liveSalesEnabled:true,customerExperienceEnabled:true,supplyEnabled:true});
let now=origin;
function run(id:string,op:Record<string,unknown>){
 const result=command(world,id,op,now);
 if(!result.ok)throw Error(result.reason);
}
function join(id:string,permit:'housing'|'mall'){
 run(id,{action:'join',district:0,slot:world.members.length,permit,name:'Uji '+id,color:'#b57c78',emblem:'☀'});
 return world.members.at(-1)!;
}
const mall=join('mal','mall'),b=mall.game.building;
b.land=9;
for(let x=0;x<9;x++)addStructure(b,x,0);
for(const [type,x] of [['entry',0],['power',2],['water',4],['util_kantor_operasional',6],['drink',7]] as const){
 if(!addRoom(b,type,x,0).ok)throw Error(type);
}
for(const key of ['0:2:power','0:4:water'])run('mal',{action:'assignCrew',key,role:'operator',assigned:true});
run('mal',{action:'unlockTransit',type:'util_halte_kota',expectedCost:15000});
const drink='0:7:drink',bread='0:8:toko1_kios_roti';
run('mal',{action:'mallPolicy',section:'unit',x:7,f:0,type:'drink',starterShift:true,value:{owner:true,shift:'peak'}});
for(let i=1;i<=12;i++){
 if(i===7)check(addRoom(b,'toko1_kios_roti',8,0).ok,'can expand after the first week');
 now=world.districts[0].nextAt+1000;
 if(advanceWorld(world,now))throw Error('unexpected backlog');
 const report=mall.economy.report!;
 if(i===2)check(report.net>=0&&mall.community?.firstSuccess,'first owner shift covers costs with a city stop');
 if(i>7){
  const first=report.rooms[drink],second=report.rooms[bread];
  if(!first.mall?.owner||first.sold<4||first.mall.agencyCost||second.mall?.agencyCost||second.sold||second.capacity)throw Error('unexpected staffing after expansion');
 }
}
check(mallOwnerOperates(b,drink,mallPolicyAt(mall.management.mallPolicy,13))&&towerDaily('mall',mall.economy).current.action==='staff',
 'owner shift survives expansion, unstaffed bakery takes no visits and reports the next step');
const home=join('hunian','housing'),neighbor=join('tetangga','housing');
const q=mall.community!.request!;
const choose=(choice:string,id=q.id)=>command(world,mall.id,{action:'communityRequest',choice,id},now).ok;
check(!choose('accept',999)&&choose('later')&&!choose('accept'),'old IDs and premature acceptance are refused');
const makePerson=(id:string,profile:'family'|'student'):Resident=>({id,home:'0:0:home1',
 life:{profile,class:0,satisfaction:91,complaints:0,renewal:4}});
const people=[makePerson('p1','family'),makePerson('p2','family'),makePerson('p3','student'),makePerson('p4','student'),makePerson('p5','student')];
home.economy.people={next:6,residents:people,staff:{},manual:{}};
mall.economy.people={next:1,residents:[],manual:{},staff:{[drink]:['p1']}};
const day=(at:number)=>{
 const report=(p:Member,rooms:Record<string,RoomDay>)=>{
  p.economy.day++;p.economy.report={day:p.economy.day,at,rooms,net:1} as Report;
 };
 const d={sold:8,staff:1,mall:{}} as RoomDay;
 rememberBuyer(d,'p1');rememberBuyer(d,'p1');rememberBuyer(d,'p2');
 report(mall,{[drink]:d,[bread]:{sold:3,staff:0,mall:{}} as RoomDay});
 report(home,{});report(neighbor,{});
 settleNeighborhood(world,0,world.members,at);
};
let at=world.districts[0].nextAt;
day(at);
check(mall.community!.shops[drink].buyers&&mall.community!.shops[drink].regulars===0,'two receipts on one day are not repeat visits');
check(choose('accept')&&!choose('accept'),'request accepted once after postponement');
at+=DAY;day(at);
const until=mall.community!.boostUntil;
check(!mall.community!.request&&until===mall.economy.day+3&&!choose('skip'),'completed task rewards exactly three future days');
const before=JSON.stringify(mall.community);
settleNeighborhood(world,0,world.members,at);
check(before===JSON.stringify(mall.community),'replaying a closed day cannot award XP, stories or rewards twice');
check(mall.community!.shops[drink].regulars===2&&home.community!.residents.p1.product==='Minuman','repeat purchases create regulars and product preferences');
for(let i=0;i<28;i++){at+=DAY;day(at);}
const life=home.community!.residents;
check(life.p1.family&&life.p2.partner&&life.p3.graduate&&life.p1.xp===30&&life.p1.bond>=80,'long-term routines and careers progress together');
check(home.community!.stars===5&&mall.community!.stars===5&&mall.community!.shops[drink].skill===10,'both permit paths reach five stars and staff skill is capped');
mall.economy.people.staff={};
at+=DAY;day(at);
check(!home.community!.residents.p1.employed&&home.community!.stories.some(s=>s.text.includes('selesai bertugas')),'job loss is recorded');
const dist=world.districts[0];
while(!districtCalendar(0,at).festival||districtCalendar(0,at-DAY).festival)at+=DAY;
dist.nextAt=at;
const hires=people.map((person,i)=>({resident:person.id,origin:home.id,employer:mall.id,district:0,room:drink,startsAt:at-DAY,salary:100,listing:i}));
world.districtJobs={hires:[...hires.slice(0,4),hires[0],{...hires[4],pausedAt:at-DAY}],next:1,applications:[],openings:[]};
day(at);
check(!dist.festivalUntil,'paused and duplicate hires do not unlock a festival');
world.districtJobs.hires=hires;
at+=DAY;dist.nextAt=at;day(at);
dist.nextAt+=DAY;
const a=projection(world,home.id,at),z=projection(world,mall.id,at);
check(a.neighborhood?.jobs===5&&JSON.stringify(a.neighborhood.calendar)===JSON.stringify(z.neighborhood?.calendar),'calendar and cooperative progress agree across towers');
check(dist.festivalUntil===at+3*DAY&&neighborhoodEffects(home,dist).comfort===neighborhoodEffects(neighbor,dist).comfort+1,'district reward plus a separate contributor bonus');
check(!JSON.stringify(a.neighbors).includes('customers')&&!JSON.stringify(a.neighbors).includes('socialDays'),'no private biographies in neighbor summaries');
check(districtDemand({...neighborhoodEffects(mall,dist),trend:'daily',rainy:true},drink,'daily')>1.3,'trend and popularity weight demand');
const flat={x:1,f:0,type:'home1'},lobby={x:0,f:0,type:'entry'},gym={x:2,f:0,type:'relax2_gym'};
const building={...b,rooms:[lobby,flat,gym]};
const route=residentRoutes(building,()=>true,()=>false);
const trip=route(flat,18,0,'worker',true,70,1)!;
check(trip.target===gym&&tripFrame(trip,19,0)?.arrived&&tripFrame(trip,20.4,0)?.back,'evening outing has a stay and return leg');
check(route(flat,7,0,'worker',true,70,1)?.target===lobby&&!route(flat,14,0,'worker',true,70,1),'commute uses the active lobby at the right hour');
check(!residentRoutes(building,r=>r!==gym,()=>false)(flat,18,0,'worker',false,70,1),'inactive amenities are skipped');
