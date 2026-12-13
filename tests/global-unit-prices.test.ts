import {addStructure} from '../src/building';
import {landQuote,type Target} from '../src/construction';
import type {MarketPricing,ResearchOverride} from '../src/market-pricing';
import {advanceWorld,command,constructionQuote,createWorld,projection,researchQuote,unlocked} from '../src/world';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK Global prices: '+label);}
const now=Date.UTC(2026,11,13);
const world=createWorld(now);
const researchPrices={
 mall:{toko2_arena_arkade:2,toko2_toko_ponsel:2,toko2_barbershop:2},
 housing:{relax2_kolam_hangat:1,relax3_konter_penitipan:1,home3_privat:1},
};
const constructionPrices={
 mall:{toko1_kios_aksesori:1,toko1_kios_kosmetik:1},
 housing:{home2_tradisional:2,home2_gothic:2},
};
const researchUnits:Record<string,ResearchOverride>={};
for(const [id,price] of Object.entries({...researchPrices.mall,...researchPrices.housing})){
 researchUnits[id]={tier:null,local_price:null,ordinary_count:null,legendary_count:null,global_price:price};
}
const pricing:MarketPricing={researchUnits,constructionUnits:{...constructionPrices.mall,...constructionPrices.housing},
 landPermitFees:{17:5,18:8,19:12,20:16}};

for(const [slot,permit] of (['mall','housing'] as const).entries()){
 const act=(op:Record<string,unknown>,at=now)=>command(world,permit,op,at,pricing);
 check(act({action:'join',district:0,slot,name:'Menara '+permit,color:'#b57c78',emblem:'☀',permit}).ok,'join '+permit);
 const member=world.members.find(p=>p.id===permit)!;
 const {game,economy}=member;
 if(permit==='mall'){
  const localResearch=researchQuote(member,'room:toko2_kedai_kopi',undefined,pricing);
  check(localResearch?.cost===3000&&localResearch.global===0,'unselected Local research still uses Local');
  const blueprint=researchQuote(member,'room:toko2_bioskop',undefined,pricing);
  check(blueprint?.blueprint?.ordinary===5&&blueprint.global===0,'unselected blueprint research still uses its recipe');
 }
 check(researchQuote(member,'technology',undefined,pricing)?.cost===3000,'building research keeps its price');
 check(Object.keys(researchPrices[permit]).every(id=>!unlocked(member,id)),'priced research units still start locked');
 let at=now;
 economy.global=10;
 const initialLocal=game.local;
 for(const [id,price] of Object.entries(researchPrices[permit])){
  const key='room:'+id;
  const before=economy.global;
  const q=researchQuote(member,key,undefined,pricing)!;
  const old=researchQuote(member,key)!;
  check(q.cost===0&&q.global===price&&q.seconds===old.seconds,'Global quote preserves duration for '+id);
  check(!act({action:'research',id:key,expectedCost:old.cost},at).ok&&economy.global===before,'stale research quote rejected for '+id);
  check(act({action:'research',id:key,expectedCost:0,expectedGlobal:price},at).ok&&
   economy.global===before-price&&game.local===initialLocal&&member.researchJob?.globalCost===price,'research debits Global for '+id);
  at+=q.seconds*1000;
  advanceWorld(world,at);
  check(unlocked(member,id,at),'paid research unlocks '+id);
 }
 const insufficientKey='room:'+Object.keys(researchPrices[permit])[0];
 check(!act({action:'research',id:insufficientKey,expectedCost:0,expectedGlobal:1},at).ok,'completed research cannot be bought again');
 const constructionLocal=game.local;
 let x=0;
 for(const [id,price] of Object.entries(constructionPrices[permit])){
  check(unlocked(member,id,at),'construction candidate starts unlocked '+id);
  const target:Target={kind:'room',type:id,x,f:0};
  const width=permit==='housing'?2:1;
  for(let i=0;i<width;i++)check(addStructure(game.building,x+i,0).ok,'foundation for '+id);
  const q=constructionQuote(world,member,target,at,pricing);
  check(q.cost===0&&q.global===price,'construction quote for '+id);
  economy.global=price-1;
  const order={action:'start',target,expectedLocal:0,expectedSeconds:q.seconds,expectedGlobal:price};
  check(!act(order,at).ok&&game.jobs.length===0&&economy.global===price-1,'insufficient Global leaves site open');
  economy.global=price;
  check(!act({...order,expectedGlobal:0},at).ok&&game.jobs.length===0&&economy.global===price,'stale construction quote rejected');
  check(act(order,at).ok&&economy.global===0&&game.local===constructionLocal&&game.jobs[0]?.globalCost===price,'construction debits Global for '+id);
  check(!act(order,at).ok&&game.jobs.length===1,'duplicate construction cannot reserve or charge twice');
  at+=q.seconds*1000;
  advanceWorld(world,at);
  check(game.building.rooms.some(room=>room.type===id),'completion builds '+id);
  x+=width;
 }
}

const member=world.members[0],game=member.game,economy=member.economy;
const land=(op:Record<string,unknown>)=>command(world,member.id,{action:'land',...op},now,pricing);
game.building.land=15;
game.local=landQuote(game,3)!;
economy.global=12;
const order={count:3,expectedLand:15,expectedLocal:game.local,expectedGlobal:13};
check(!land(order).ok&&game.building.land===15&&game.local===order.expectedLocal,'short Global payment cannot buy partial land');
economy.global=13;
game.local--;
check(!land(order).ok&&game.building.land===15&&economy.global===13,'short Local payment cannot deduct the permit');
game.local++;
check(!land({...order,expectedGlobal:0}).ok&&economy.global===13,'stale land quote cannot skip permits');
check(land(order).ok&&game.building.land===18&&economy.global===0&&game.local===0,'15 to 18 charges only the permits for blocks 17 and 18');
check(!land(order).ok&&game.building.land===18,'retry cannot purchase more land under the original quote');
game.local=landQuote(game,2)!;
economy.global=28;
check(land({count:2,expectedLand:18,expectedLocal:game.local,expectedGlobal:28}).ok
 &&game.building.land===20&&economy.global===0&&game.local===0,'existing land purchases charge only permits for added blocks');
const publicPrices=projection(world,member.id,now,undefined,undefined,pricing).marketPricing;
check(publicPrices?.constructionUnits?.home2_gothic===2&&publicPrices.landPermitFees?.[20]===16
 &&publicPrices.researchUnits?.toko2_arena_arkade.global_price===2,'client receives all quote sources');
