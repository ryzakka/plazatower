import {joinDistrictFixture} from './district-fixture';
import {newGame} from '../src/construction';
import {addStructure,addRoom,roomAt} from '../src/building';
import {newManagement,roomKey,toggle} from '../src/management';
import {newEconomy,settleDistrict,DAY,GROUPS,setPrice,priceBounds,profile} from '../src/economy';
import {roomType} from '../src/catalog';
import {createWorld,command,projection} from '../src/world';
import {marketShare,marketOpportunity,publicDistrictMarket} from '../src/district-market';
import {districtMarketBreakdown} from '../src/district-market-breakdown';
const now=DAY*500;
function ok(v:unknown,label:string){if(!v)throw Error(label);console.log('OK '+label);}
function layout(types:string[]){const game=newGame(),management=newManagement(),economy=newEconomy(now);game.building.land=20;for(let x=0;x<20;x++)addStructure(game.building,x,0);for(const [type,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7]] as const){if(!addRoom(game.building,type,x,0).ok)throw Error(type);}let x=8;for(const type of types){if(!addRoom(game.building,type,x,0).ok)throw Error(type);x+=roomType(type)!.width;}return {game,management,economy};}
const home=layout(['home1','home1']),cheap=layout(['drink']),expensive=layout(['drink']);const cheapRoom=roomAt(cheap.game.building,8,0)!,expRoom=roomAt(expensive.game.building,8,0)!;const bounds=priceBounds(roomType('drink')!,1);ok(setPrice(cheap.economy,cheap.management,cheapRoom,bounds.min).ok&&setPrice(expensive.economy,expensive.management,expRoom,bounds.max).ok,'different prices accepted');
let cheapSales=0,expSales=0;
for(let i=1;i<=12;i++){settleDistrict([home,cheap,expensive],now+i*DAY);cheapSales+=cheap.economy.report!.participation!.food.sold;expSales+=expensive.economy.report!.participation!.food.sold;}
ok(cheapSales>expSales,`lower price attracts more scarce purchases (${cheapSales} vs ${expSales})`);
const members=[home,cheap,expensive],r=home.economy.report!;ok(home.economy.report!.population>0&&cheap.economy.report!.population===0&&cheap.economy.report!.participation!.food.sold>0,'housing supports neighbor commerce');
for(const k of GROUPS){const group=members.map(p=>p.economy.report!.participation![k]);ok(group.reduce((n,x)=>n+x.sold,0)===r.market[k].sold&&group.reduce((n,x)=>n+x.capacity,0)===r.market[k].capacity,'exact market totals '+k);ok(group.every(x=>x.classSales.reduce((a,b)=>a+b,0)===x.sold),'customer class counts '+k);}
ok(cheap.economy.report!.participation!.food.priceWeight/cheap.economy.report!.participation!.food.capacity===bounds.min/bounds.base,'posted price index');ok(marketShare(0,0)===null&&marketShare(2,8)===25,'market share zero and actual denominator');ok(marketOpportunity({demand:10,capacity:15,sold:5,spent:0}).shortage===0&&marketOpportunity({demand:10,capacity:15,sold:5,spent:0}).kind==='unmet','unserved demand does not mean supply shortage');
const equalA=layout(['drink']),equalB=layout(['drink']),smallHome=layout(['home1']);let salesA=0,salesB=0;for(let i=1;i<=20;i++){settleDistrict([smallHome,equalA,equalB],now+i*DAY);salesA+=equalA.economy.report!.participation!.food.sold;salesB+=equalB.economy.report!.participation!.food.sold;}ok(salesA>0&&salesB>0&&Math.abs(salesA-salesB)<=Math.max(4,(salesA+salesB)*.15),`similar outlets both receive demand (${salesA} vs ${salesB})`);
const w=createWorld(now);for(let i=0;i<5;i++)ok(joinDistrictFixture(w,'user'+i,{action:'join',district:i,slot:0,name:'Tower '+i,color:'#b57c78',emblem:'☀'},now).ok,'world join '+i);ok(command(w,'rival',{action:'join',district:0,slot:1,name:'Rival tower',color:'#b57c78',emblem:'☀'},now).ok,'local rival joins');Object.assign(w.members[0],home);Object.assign(w.members.find(p=>p.id==='rival')!,cheap);const at=now+13*DAY;const res=settleDistrict([home,cheap],at);w.districts[0].market=res.market;w.districts[0].nextAt=at+DAY;const view=projection(w,'user0',at);ok(view.districtMarket?.sellers.length===2&&view.districtMarket.complete,'district market matches last settlement');ok(view.districtMarket!.sellers.every(x=>!('economy' in x)&&!('game' in x)&&!('revenue' in x.groups.food)&&!('expense' in x.groups.food)),'rivals never receive private balances or profit');ok(projection(w,'user1',at).districtMarket===null&&projection(w,'unknown',at).districtMarket===null,'cross district isolation');delete cheap.economy.report!.participation;ok(publicDistrictMarket(w,'user0')?.complete===false,'legacy partial report not invented');settleDistrict([home,cheap],at);w.districts[0].market=home.economy.report!.market;w.members.find(p=>p.id==='rival')!.status='dormant';ok(publicDistrictMarket(w,'user0')?.complete===false&&publicDistrictMarket(w,'user0')?.sellers.length===1,'departed seller excluded, historical denominator retained');ok(publicDistrictMarket(w,'rival')===null,'dormant viewer cannot access market');
toggle(expensive.management,expRoom);settleDistrict([home,cheap,expensive],at+DAY);ok(expensive.economy.report!.participation!.food.outlets===0&&expensive.economy.report!.participation!.food.sold===0,'closed outlet excluded');

const sourceReport=home.economy.report!;
const mallReport=cheap.economy.report!;
w.districts[0].lastSettledAt=sourceReport.at;
w.districts[0].market=sourceReport.market;
w.members.find(p=>p.id==='rival')!.status='active';
const foreign=projection(w,'user1',sourceReport.at,undefined,0).visitDistrict?.marketAnalysis;
ok(foreign?.market.food?.sold===sourceReport.market.food.sold&&foreign?.sellers.length===0&&foreign.ownTrade===undefined,
 'Visited districts expose aggregate demand without seller detail');
ok(foreign?.trade?.food?.hourly===undefined,'Batch and older reports have no invented shopping hours');
const buyers=mallReport.participation!.food.classSales.reduce((n,x)=>n+x,0);
ok(foreign?.trade?.food?.buyers.reduce((n,x)=>n+x,0)===buyers&&buyers>0,'Public aggregate retains actual buyer segments');

const seller=view.districtMarket!.sellers.find(p=>p.id==='rival')!;
const tower=(id:string,outlets:number,capacity:number,sold:number)=>({
 ...seller,id,groups:{...seller.groups,food:{...seller.groups.food,outlets,capacity,sold}},
});
const rivals=[tower('sold-out',1,0,0),tower('small',1,12,10),tower('large',2,40,30),tower('home',0,0,0)];
const breakdown=districtMarketBreakdown(rivals,'food',{demand:100,capacity:65,sold:50,spent:0});
ok(breakdown.buildings.map(row=>row.seller.id).join(',')==='large,small,sold-out',
 'Food ranks actual building sales and retains open outlets with zero capacity');
ok(breakdown.buildings.map(row=>row.share).join(',')==='60,20,0'&&breakdown.other.sold===10&&
 breakdown.other.capacity===13&&breakdown.other.share===20,'Incomplete rows preserve the district sales denominator and unlisted capacity');
ok(districtMarketBreakdown(rivals,'shopping',{demand:30,capacity:0,sold:0,spent:0}).buildings.length===0&&
 districtMarketBreakdown([rivals[0]],'food',{demand:20,capacity:0,sold:0,spent:0}).buildings[0].share===null,
 'A category has independent sellers and no market share before the first sale');
