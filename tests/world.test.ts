import {joinDistrictFixture} from './district-fixture';
import {createWorld,command,advanceWorld,projection,constructionQuote,PROJECTS,transferLimit} from '../src/world';
import {newGame,landQuote} from '../src/construction';
import {newManagement} from '../src/management';
import {newEconomy,settleDistrict,DAY,GROUPS,INSOLVENCY} from '../src/economy';
import {addRoom,addStructure} from '../src/building';
let count=0;function ok(v:unknown,label:string){if(!v)throw Error(label);count++;console.log('OK '+label);}
const now=DAY*100;const w=createWorld(now);const join=(id:string,d:number,slot=0,name=id)=>command(w,id,{action:'join',district:d,slot,name,color:'#b57c78',emblem:'☀'},now);
ok(join('alice',0).ok,'first join');ok(!join('bobby',1,0,'ALICE').ok,'global normalized unique name');for(let i=1;i<5;i++)ok(joinDistrictFixture(w,'user'+i,{action:'join',district:i,slot:0,name:'user'+i,color:'#b57c78',emblem:'☀'},now).ok,'balance district '+i);ok(!join('bobby',0,0).ok,'occupied slot');ok(join('bobby',0,1).ok,'join a busier open district');ok(!join('alice',1,1).ok,'one building per account');const a=w.members[0],b=w.members.find(p=>p.id==='bobby')!;ok(a.game.local===100000&&a.economy.global===0&&a.game.building.cells.length===0,'fresh server state');
const t={kind:'structure' as const,x:0,f:0};
const q=constructionQuote(w,a,t,now);
ok(!command(w,'alice',{action:'start',target:t,expectedLocal:1},now).ok,'reject tampered quote');
ok(!command(w,'alice',{action:'start',target:t,expectedLocal:q.cost,expectedSeconds:q.seconds+1},now).ok,'reject stale duration');
ok(command(w,'alice',{action:'start',target:t,expectedLocal:q.cost,expectedSeconds:q.seconds},now).ok,'server starts construction without a worker selection');
ok(!command(w,'alice',{action:'start',target:t,expectedLocal:q.cost},now).ok,'reject overlap');
advanceWorld(w,now+60_000);
ok(a.game.building.cells.length===1,'server finishes construction');
const expansion={action:'land',count:1,expectedLand:a.game.building.land,expectedLocal:landQuote(a.game,1)!};
ok(command(w,'alice',expansion,now+60_000).ok,'buy quoted land');
const afterExpansion=a.game.local;
ok(!command(w,'alice',expansion,now+60_001).ok&&a.game.local===afterExpansion&&a.game.building.land===expansion.expectedLand+1,'reject stale land confirmation without charging');
const before=a.game.local+b.game.local;ok(command(w,'alice',{action:'transfer',to:'bobby',amount:1000},now+60_000).ok,'local transfer');ok(a.game.local+b.game.local===before,'transfer conservation');ok(!command(w,'alice',{action:'transfer',to:'user1',amount:1000},now+60_000).ok,'cross district transfer blocked');ok(!command(w,'alice',{action:'transfer',to:'bobby',amount:transferLimit(a)},now+60_000).ok,'season quota enforced');
const view=projection(w,'alice',now);ok(view.me?.id==='alice'&&view.neighbors.length===2,'own projection and district neighbors');ok(!('game' in view.neighbors[1])&&!('economy' in view.neighbors[1]),'private balances not exposed');ok(command(w,'alice',{action:'research',id:'technology'},now+60_000).ok,'paid research starts');ok(!command(w,'alice',{action:'research',id:'economy'},now+60_000).ok,'one active research');a.economy.global=10000;const cost=Math.max(1,Math.ceil((a.researchJob!.ends-now-60000)/60000)*2);ok(command(w,'alice',{action:'researchFinish',expectedGlobal:cost},now+60_000).ok&&a.research.technology===1,'global research finish');a.game.local=200000;
ok(command(w,'alice',{action:'openProjectVote',id:PROJECTS[0].id,variant:'01_taman_klasik'},now+60_000).ok,'project voting opens');
ok(command(w,'alice',{action:'contributeLocalProject',id:PROJECTS[0].id,variant:'01_taman_klasik',amount:PROJECTS[0].target*100},now+360_000).ok,'project fully funded');advanceWorld(w,now+3600_000);ok(w.districts[0].projects[0].complete,'project auto complete');
const home={game:newGame(),management:newManagement(),economy:newEconomy(now)},shop={game:newGame(),management:newManagement(),economy:newEconomy(now)};for(const p of [home,shop]){p.game.building.land=20;for(let x=0;x<20;x++)addStructure(p.game.building,x,0);for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7]] as const)ok(addRoom(p.game.building,id,x,0).ok,'fixture '+id);}ok(addRoom(home.game.building,'home1',8,0).ok,'fixture home');ok(addRoom(shop.game.building,'restaurant',8,0).ok,'fixture shop');for(let i=1;i<=6;i++)settleDistrict([home,shop],now+i*DAY);ok(home.economy.report!.population>0&&shop.economy.report!.population===0,'residents in separate building');ok(shop.economy.report!.income>0&&shop.economy.report!.employed>0,'cross building commerce and work');ok(home.economy.rate===shop.economy.rate,'shared district exchange rate');for(const k of GROUPS){const m=home.economy.report!.market[k];ok(m.sold<=m.capacity&&m.sold<=m.demand,'shared market conservation '+k);}
const dormant=createWorld(now);ok(command(dormant,'owner',{action:'join',district:0,slot:0,name:'Dorman',color:'#b57c78',emblem:'☀'},now).ok,'dormancy fixture');while(advanceWorld(dormant,now+7*INSOLVENCY,200)){}ok(dormant.members[0].status==='dormant','dormant after seven days');ok(command(dormant,'owner',{action:'resume'},now+7*INSOLVENCY).ok,'resume dormant');while(advanceWorld(dormant,now+17*INSOLVENCY,200)){}ok(dormant.members.length===0,'expired after ten days since resume');console.log(`${count} world checks`);
