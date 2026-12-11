import {joinDistrictFixture} from './district-fixture';
import {DEFAULT_POLICY,readEconomicPolicy} from '../src/economic-policy';
import {newGame,quote,planStructureBatch} from '../src/construction';
import {addStructure,addRoom} from '../src/building';
import {newManagement} from '../src/management';
import {newEconomy,settleDistrict,DAY} from '../src/economy';
import {createWorld,command,projection,constructionQuote,advanceWorld} from '../src/world';
const ok=(v:unknown,l:string)=>{if(!v)throw Error(l);console.log('OK '+l)};
const now=DAY*500,config=readEconomicPolicy(n=>({PLAZA_PURCHASING_POWER:'1.5',PLAZA_CONSTRUCTION_COST:'0.8',PLAZA_OPERATING_COST:'0.85',PLAZA_SERVICE_CAPACITY:'1.25',PLAZA_POPULATION_GROWTH:'0.25',PLAZA_TAX_RATE:'0.10'} as Record<string,string>)[n]);
ok(config.purchasingPower===1.5&&config.constructionCost===.8&&config.populationGrowth===.25,'configured values');
ok(JSON.stringify(readEconomicPolicy(()=>undefined))===JSON.stringify(DEFAULT_POLICY),'missing values preserve legacy');
ok(JSON.stringify(readEconomicPolicy(()=>'-5'))===JSON.stringify(DEFAULT_POLICY),'invalid values preserve legacy');
ok(readEconomicPolicy(n=>n==='PLAZA_TAX_RATE'?'0':undefined).taxRate===0,'zero tax accepted');
const w=createWorld(now);w.economicPolicy=config;ok(command(w,'p',{action:'join',district:0,slot:0,name:'Test tower',color:'#b57c78',emblem:'☀'},now).ok,'join with policy');const p=w.members[0],t={kind:'structure' as const,x:0,f:0};const q=constructionQuote(w,p,t,now);ok(q.cost===Math.round(quote(t).cost*.8),'server discounted structure quote');ok(q.cost===quote(t,.8).cost,'frontend quote agrees');
ok(!command(w,'p',{action:'start',target:t,expectedLocal:quote(t).cost,expectedGlobal:0},now).ok,'stale construction quote rejected');ok(command(w,'p',{action:'start',target:t,expectedLocal:q.cost,expectedGlobal:0},now).ok,'discounted construction accepted');const old=JSON.stringify(p.game.jobs);w.economicPolicy={...DEFAULT_POLICY};ok(JSON.stringify(p.game.jobs)===old,'existing job remains unchanged');advanceWorld(w,now+100000);ok(p.game.jobs.length===0&&p.game.building.cells.length===1,'existing job finishes after policy change');
const plan=planStructureBatch(p.game,{x:1,f:0},{x:3,f:0},now+100000,.8);ok(plan.ok&&plan.local===3*quote(t,.8).cost,'batch discount');ok(projection(w,'p',now).economicPolicy.constructionCost===1,'public configuration projection');
function layout(){const game=newGame(),management=newManagement(),economy=newEconomy(now);game.building.land=20;for(let i=0;i<20;i++)addStructure(game.building,i,0);for(const [type,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7],['home1',8],['home1',9],['drink',10],['grocery',11]] as const){if(!addRoom(game.building,type,x,0).ok)throw Error(type);}return {game,management,economy};}
const a=layout(),b=layout();settleDistrict([a],now+DAY);settleDistrict([b],now+DAY,config);ok(b.economy.report!.population>=a.economy.report!.population,'faster arrival');let netA=0,netB=0;for(let i=2;i<=36;i++){settleDistrict([a],now+i*DAY);settleDistrict([b],now+i*DAY,config);netA+=a.economy.report!.net;netB+=b.economy.report!.net;const r=b.economy.report!;ok(r.expenses===Object.values(r.rooms).reduce((s,d)=>s+d.expense,0)+r.utility+r.relaxation&&r.net===r.income-r.expenses-r.tax,'ledger conservation '+i);}
ok(netB>netA,`sample 35 days net ${netA} -> ${netB}`);console.log('SAMPLE',netA,netB);
const many=createWorld(now);many.economicPolicy=config;
for(let slot=0;slot<10;slot++)for(let d=0;d<5;d++){const id=`test-${d}-${slot}`;if(!joinDistrictFixture(many,id,{action:'join',district:d,slot,name:id,color:'#b57c78',emblem:'☀'},now).ok)throw Error('join');Object.assign(many.members.find(p=>p.id===id)!,layout());}
for(let i=1;i<=144;i++)if(advanceWorld(many,now+i*DAY))throw Error('unexpected catch-up');
ok(many.members.length===50&&many.members.every(p=>p.economy.report?.taxRate===config.taxRate&&Number.isSafeInteger(p.game.local)),'configured 50 player 144 day simulation');
for(let d=0;d<5;d++){const m=many.members.filter(p=>p.district===d);const market=many.districts[d].market;for(const k of Object.keys(market))if(market[k].sold>market[k].capacity||market[k].sold>market[k].demand)throw Error('market conservation');ok(m.every(p=>p.economy.report!.net===p.economy.report!.income-p.economy.report!.expenses-p.economy.report!.tax),'district ledger '+d);}

const scheduled=createWorld(now);
const previous={...DEFAULT_POLICY,taxRate:.06};
const next={...DEFAULT_POLICY,taxRate:.18,constructionCost:.85};
const settings={policy:next,updatedAt:now+DAY/2};
scheduled.economicPolicy=previous;
scheduled.liveSalesEnabled=true;
ok(command(scheduled,'settings',{action:'join',district:0,slot:0,name:'Settings tower',color:'#b57c78',emblem:'☀'},now).ok,'settings transition fixture');
const registered=scheduled.members[0];
Object.assign(registered,layout());

advanceWorld(scheduled,settings.updatedAt,24,settings);
scheduled.economicPolicy=next;
const duringDay=projection(scheduled,registered.id,settings.updatedAt).economicPolicy;
ok(duringDay.taxRate===previous.taxRate&&duringDay.constructionCost===next.constructionCost,'construction quotes update while the current virtual day keeps its tax');
advanceWorld(scheduled,now+DAY,24,settings);
ok(registered.economy.report?.taxRate===previous.taxRate,'settling the day in progress uses the prior tax policy');
ok(registered.economy.liveDay?.report.taxRate===next.taxRate,'the next virtual day is prepared with the updated tax policy');
ok(projection(scheduled,registered.id,now+DAY).economicPolicy.taxRate===next.taxRate,'projection publishes the active daily policy');
const latest={policy:{...next,taxRate:.22},updatedAt:now+DAY+1};
advanceWorld(scheduled,now+2*DAY,24,latest);
ok(registered.economy.report?.taxRate===next.taxRate,'closing an open live day preserves its planned policy');
ok(registered.economy.liveDay?.report.taxRate===latest.policy.taxRate,'first request after a boundary applies the latest setting to the new day');

const delayed=createWorld(now);
delayed.economicPolicy=previous;
ok(command(delayed,'delayed',{action:'join',district:0,slot:0,name:'Delayed tower',color:'#b57c78',emblem:'☀'},now).ok,'settings catch-up fixture');
const participant=delayed.members[0];
const delayedSettings={policy:next,updatedAt:now+DAY+1};
ok(advanceWorld(delayed,now+2*DAY,1,delayedSettings),'policy change leaves earlier catch-up bounded');
ok(participant.economy.report?.taxRate===previous.taxRate,'the first missed day keeps the previous tax');
advanceWorld(delayed,now+2*DAY,1,delayedSettings);
ok(participant.economy.report?.taxRate===previous.taxRate,'the missed day that started before the change keeps the previous tax');
advanceWorld(delayed,now+3*DAY,1,delayedSettings);
ok(participant.economy.report?.taxRate===next.taxRate,'the first day that started after the change settles with the new tax');
