import {joinDistrictFixture} from './district-fixture';
import {BASE_EXCHANGE_RATE,validExchangeRate} from '../src/currency';
import {createWorld,advanceWorld,projection} from '../src/world';
import {DAY,closeLiveDistrict,advanceLiveSales,decodeEconomy,exchangeQuote,newEconomy,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {addRoom,addStructure} from '../src/building';
import {newGame} from '../src/construction';
import {newManagement} from '../src/management';
import {reportFinance,reportUnits,UNIT_HISTORY_DAYS} from '../src/finance';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
}

const now=DAY*1000,world=createWorld(now);
world.openDistricts=[0,1,2,3,4];
for(const district of world.openDistricts){
 const id='finance-'+district;
 check(joinDistrictFixture(world,id,{action:'join',district,slot:0,name:'Tower '+district,color:'#b57c78',emblem:'☀'},now).ok,'join '+district);
 const view=projection(world,id,now);
 check(view.rate===BASE_EXCHANGE_RATE&&view.competition?.skyline.every(d=>d.rate===1500),'all districts start at 1,500');
 check(exchangeQuote(view.me!.economy,'GL',1)===1395,'global exchange with fee');
 check(exchangeQuote(view.me!.economy,'LG',1500)===0&&exchangeQuote(view.me!.economy,'LG',3000)===1,'local exchange floors result with fee');
 check(exchangeQuote(view.me!.economy,'GL',Number.MAX_SAFE_INTEGER)===0,'out-of-range exchange rejected');
}
const migrated=newEconomy(now);
Object.assign(migrated,{day:5,rate:105,totalTax:2100,taxGlobal:undefined});
const loaded=decodeEconomy(structuredClone(migrated));
check(loaded.rate===1575&&loaded.taxGlobal===20&&loaded.totalTax===2100,'migrate legacy rate without repricing prior taxes');
world.districts[0].rate=100;
Object.assign(world.members[0].economy,{rate:100,totalTax:200,taxGlobal:undefined});
advanceWorld(world,now+1);
check(world.districts[0].rate===1500&&world.members[0].economy.taxGlobal===2,'online snapshots migrate the old base and accumulated tax');

const member={game:newGame(),management:newManagement(),economy:newEconomy(now)};
const building=member.game.building;building.land=20;
for(let x=0;x<20;x++)addStructure(building,x,0);
for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7],['home3',8],['home3',11],['grocery',14],['toko1_gudang',15]] as const)
 check(addRoom(building,id,x,0).ok,'place '+id);
for(let day=1;day<=10;day++)settleDistrict([member],now+DAY*day);
const live=structuredClone(member);
const end=now+DAY*11;
settleDistrict([member],end);
prepareLiveDistrict([live],end-DAY,end);
advanceLiveSales(live,end);
closeLiveDistrict([live],end);
for(const tower of [member,live]){
 const report=tower.economy.report!,data=reportFinance(report),history=tower.economy.history.at(-1)!;
 check(history.finance?.income===report.income&&history.finance.expenses===report.expenses,'store closed-day income and expenses');
 check(data.revenue.rent!>0&&data.revenue.daily!>0,'source breakdown includes rent and shop sales');
 check(data.fixed>0&&data.variable>0&&data.housing>0&&data.support>0&&!!data.utilityCosts,'expense categories recorded');
 check(Object.values(data.revenue).reduce((a,b)=>a+b,0)===report.income,'revenues reconcile');
 check(Object.values(data.utilityCosts!).reduce((a,b)=>a+b,0)===report.utility,'utility components reconcile');
 check(data.fixed+data.variable+data.housing+data.support+data.directOther+data.utilities+data.relaxation+report.tax===report.income-report.net,'expenses plus tax reconcile');
 const units=Object.values(reportUnits(report));
 check(units.reduce((sum,row)=>sum+(row[2]??0),0)===report.utility,'per-unit utility adds up to billed utility');
 check(units.reduce((sum,row)=>sum+row[1]+(row[2]??0),0)+report.relaxation+report.tax===report.income-report.net,'unit and shared costs reconcile');
 check(units.reduce((sum,row)=>sum+row[0],0)===report.income,'unit incomes reconcile');
 check(tower.economy.history.filter(day=>day.units).length===UNIT_HISTORY_DAYS&&!tower.economy.history[0].units,'unit ledger retains seven days only');
 check(validExchangeRate(report.rate),'indexed rates are at the new scale');
 const restored=decodeEconomy(structuredClone(tower.economy));
 check(restored.history.at(-2)?.units?.['0:14:grocery']?.[0]!>0,'previous day retains a named shop after loading');
 check(restored.history.at(-1)?.finance?.revenue.rent===data.revenue.rent,'report details survive saving');
}
console.log('Base rates, saved game migration and batch/live financial reconciliation passed');
