import {addRoom,addStructure} from '../src/building';
import {emptyBlueprints} from '../src/blueprints';
import {permitAllows,type BuildingPermit} from '../src/building-permits';
import {CATALOG} from '../src/catalog';
import {DAY,prepareLiveDistrict} from '../src/economy';
import {roomKey} from '../src/management';
import {HOUSING_MINIMARKET,MALL_FOOD_COURT,unitMilestoneProgress} from '../src/unit-progression';
import {advanceWorld,command,constructionQuote,createWorld,isUnitResearch,researchQuote,starter,unlocked,type Member,type World} from '../src/world';

function check(result:unknown,label:string){
 if(!result)throw Error(label);
 console.log('OK unit progression '+label);
}
const origin=Date.UTC(2026,11,10);
function join(w:World,id:string,permit:BuildingPermit,slot=0,now=origin){
 check(command(w,id,{action:'join',district:0,slot,name:`Menara ${id}`,permit,color:'#b57c78',emblem:'☀'},now).ok,`join ${id}`);
 return w.members.find(player=>player.id===id)!;
}
function tower(p:Member){
 const b=p.game.building;
 b.land=20;
 for(let x=0;x<20;x++)addStructure(b,x,0);
 for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7]] as const){
  if(!addRoom(b,id,x,0).ok)throw Error('Could not build '+id);
 }
}
const w=createWorld(origin);
w.permitRulesAt=origin;
const mall=join(w,'mall','mall'),home=join(w,'housing','housing',1);
const startup=(p:Member)=>CATALOG.filter(t=>t.kind==='business'&&unlocked(p,t.id));
check(startup(mall).length===10&&startup(mall).every(t=>t.width<=2),'new mall has ten small starter businesses');
check(startup(home).map(t=>t.id).sort().join()==='grocery,toko1_kios_umum','new housing tower starts with small kiosks');
check(starter('entry','housing')&&starter('entry','mall'),'shared starter utilities remain buildable');
check(isUnitResearch(MALL_FOOD_COURT,'mall')&&!isUnitResearch(MALL_FOOD_COURT,'housing')
 &&!isUnitResearch(HOUSING_MINIMARKET,'housing')&&!isUnitResearch('toko4_laundry_plus','mall')
 &&isUnitResearch('toko4_laundry_plus','housing')&&isUnitResearch('supermarket','mall'),'permit research only includes its own units and approved shared units');
check(!researchQuote(home,'room:'+MALL_FOOD_COURT)&&!researchQuote(mall,'room:toko4_laundry_plus'),'server quotes reject another permit');
mall.research.technology=1;
const research=researchQuote(mall,'room:'+MALL_FOOD_COURT);
check(research,'food court has a research route besides the milestone');
const alt=join(w,'alternative','mall',2);
alt.research.technology=1;
const quote=researchQuote(alt,'room:'+MALL_FOOD_COURT)!;
if(quote.blueprint){
 const {field,ordinary,legendary}=quote.blueprint;
 alt.blueprints=emptyBlueprints();
 if(field)alt.blueprints.ordinary[field]=ordinary;
 alt.blueprints.legendary=legendary;
}
check(command(w,alt.id,{action:'research',id:'room:'+MALL_FOOD_COURT,expectedCost:quote.cost,expectedBlueprint:quote.blueprint},origin).ok,
 'food court research can actually start');

tower(mall);
tower(home);
function start(p:Member,type:string,now:number){
 const target={kind:'room' as const,type,x:15,f:0};
 const quote=constructionQuote(w,p,target,now);
 return command(w,p.id,{action:'start',target,expectedLocal:quote.cost,expectedSeconds:quote.seconds},now);
}
check(!start(mall,MALL_FOOD_COURT,origin).ok,'server denies building a locked food court');
check(!start(home,HOUSING_MINIMARKET,origin).ok,'server denies building a locked minimarket');
const b=mall.game.building;
for(const [id,x] of [['drink',8],['drink',9],['toko1_kios_roti',10]] as const)check(addRoom(b,id,x,0).ok,`build milestone fixture ${id}`);
const homeB=home.game.building;
check(addRoom(homeB,'home2',8,0).ok,'build a first studio');
home.economy.residents['0:8:home2']=[6,1,0];
function closeDay(day:number,sales:string[]){
 const ends=origin+(day+1)*DAY;
 prepareLiveDistrict([mall,home,alt],ends-DAY,ends,undefined,false);
 for(const [key,sale] of Object.entries(mall.economy.liveDay!.sales)){
  sale.sold=Number(sales.includes(key));
  sale.attempted=sale.planned;
 }
 advanceWorld(w,ends);
 return ends;
}
closeDay(0,['0:8:drink','0:9:drink']);
check(unitMilestoneProgress(MALL_FOOD_COURT,mall.economy.report)===1&&!unlocked(mall,MALL_FOOD_COURT),
 'two outlets of the same culinary type count once');
check(!unlocked(home,HOUSING_MINIMARKET),'fewer than ten residents stays below the milestone');
check(addRoom(homeB,'home2',10,0).ok,'build a second studio');
home.economy.residents['0:10:home2']=[6,1,0];
const after=closeDay(1,['0:8:drink','0:10:toko1_kios_roti']);
check(unlocked(mall,MALL_FOOD_COURT)&&!researchQuote(mall,'room:'+MALL_FOOD_COURT),'two categories in a closed day unlock the food court and remove its price');
check(unlocked(home,HOUSING_MINIMARKET),'housing unlocks minimarket at ten residents');
check(unlocked(alt,MALL_FOOD_COURT),'the research-only route unlocks the same food court');
check(start(mall,MALL_FOOD_COURT,after).ok&&start(home,HOUSING_MINIMARKET,after).ok,'server accepts construction after milestones are granted');
mall.game.building.rooms=mall.game.building.rooms.filter(r=>r.type!=='toko1_kios_roti');
home.game.building.rooms=home.game.building.rooms.filter(r=>r.type!=='home2');
closeDay(2,[]);
check(unlocked(mall,MALL_FOOD_COURT)&&unlocked(home,HOUSING_MINIMARKET),'lower sales or occupancy never retracts either unlock');
check(w.notices?.[mall.id]?.filter(n=>n.message.startsWith('Food court terbuka')).length===1,'milestone notifies once');
const saved=structuredClone(w);
const savedHome=saved.members.find(p=>p.id===home.id)!;
check(unlocked(savedHome,HOUSING_MINIMARKET),'earned unlock survives save and reload');
check(command(saved,home.id,{action:'resign'},after+DAY).ok,'retire the original housing tower');
const rebuilt=join(saved,home.id,'housing',1,after+DAY);
check(unlocked(rebuilt,HOUSING_MINIMARKET)&&!unlocked(rebuilt,MALL_FOOD_COURT),'rebuilding keeps account unlocks inside the chosen permit');

const old=join(w,'lama','mall',3,after+DAY);
delete old.unitUnlocks;
tower(old);
const current='toko2_toko_teh';
check(addRoom(old.game.building,current,8,0).ok,'existing unit outside the starter catalog');
old.game.jobs.push({id:1,target:{kind:'room',type:'toko2_bioskop',x:10,f:0},cost:100,started:after+DAY,ends:after+DAY+1000});
advanceWorld(w,after+DAY);
check(unlocked(old,'supermarket')&&unlocked(old,current)&&unlocked(old,'toko2_bioskop'),
 'migration preserves former starters, built units, and units under construction');
check(old.game.building.rooms.some(room=>roomKey(room)==='0:8:'+current)&&old.game.jobs.length===1,'legacy tower and its existing project stay intact');
check(!unlocked(old,HOUSING_MINIMARKET)&&permitAllows('mall','supermarket'),'grandfathering never bypasses permits');
