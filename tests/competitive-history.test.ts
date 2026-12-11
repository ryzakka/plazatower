import {joinDistrictFixture} from './district-fixture';
import {ensureCompetition} from '../src/competition';
import {createWorld,projection,advanceWorld} from '../src/world';
import {recordCompetition,publicHistory,mergeHistory,rankMovement,rivalryEvents,historySegments,historyValue,HISTORY_INTERVAL as H,HISTORY_LIMIT,type Observation} from '../src/competitive-history';
import {addStructure} from '../src/building';
const ok=(x:unknown,n:string)=>{if(!x)throw Error(n);console.log('OK competitive '+n);};
const t=10*H,w=createWorld(t);
for(let i=0;i<5;i++)ok(joinDistrictFixture(w,'p'+i,{action:'join',district:i,slot:0,name:'Tower '+i,color:'#b57c78',emblem:'☀'},t).ok,'join '+i);
addStructure(w.members[0].game.building,0,0);addStructure(w.members[0].game.building,0,1);addStructure(w.members[1].game.building,0,0);
w.districts[0].rate=100;ensureCompetition(w,t);ok(recordCompetition(w,t),'first observation');ok(!recordCompetition(w,t+1000),'hourly throttle');ok(!recordCompetition(w,t+H,true),'pending not sampled');ok(!recordCompetition(w,t-1),'clock regression');
for(let f=1;f<4;f++)addStructure(w.members[1].game.building,0,f);w.districts[1].rate=80;ok(recordCompetition(w,t+H),'second observation');const h=w.competitiveHistory!;ok(rivalryEvents(h).some(e=>e.winner===1&&e.loser===0),'real overtake');ok(rankMovement(h,1)?.delta===1,'rank movement');ok(historyValue(h[1].districts[1],'local')===1.25,'local purchasing value');ok(!JSON.stringify(h).includes('Tower')&&!JSON.stringify(h).includes('p0'),'no identities in history');ok(projection(w,'p0',t+H).competition?.history.length===2,'public member history');ok(projection(w,'visitor',t+H).competition===null,'no visitor history');
const before=JSON.stringify(h);projection(w,'p0',t+H);ok(before===JSON.stringify(h),'projection read only');ok(recordCompetition(w,t+5*H),'record after gap');ok(historySegments(w.competitiveHistory!,1,'overall').length===2,'gap not bridged');
const a=h[0],b=h[1];const tied:Observation={...a,districts:a.districts.map(x=>({...x,overall:1}))};ok(!rivalryEvents([tied,b]).length,'ties not overtakes');const vacant={...a,districts:a.districts.map(x=>({...x,members:0}))};ok(!rivalryEvents([vacant,b]).length,'vacant districts not overtakes');ok(rankMovement([vacant,b],1)===null,'vacant rank no trend');ok(historySegments([a,{...b,season:a.season+1}],1,'seasonal').length===2,'season reset breaks trend');
for(let i=6;i<380;i++)recordCompetition(w,t+i*H);ok(w.competitiveHistory!.length<=HISTORY_LIMIT,'bounded history');ok(publicHistory(w,t+500*H).length<w.competitiveHistory!.length,'retention projection');
const legacy=createWorld(t);delete legacy.competitiveHistory;ok(publicHistory(legacy,t).length===0,'legacy world empty history');
const next=createWorld(t);ensureCompetition(next,t);recordCompetition(next,t);const pending=advanceWorld(next,t+7*86400000);ok(recordCompetition(next,t+7*86400000,pending),'new season after settled call');

const full=projection(w,'p0',t+379*H).competition!;const cursor=full.history.at(-2)!.at;const delta=projection(w,'p0',t+379*H,cursor).competition!;ok(delta.historyAfter===cursor&&delta.history.length===1,'incremental sync');ok(JSON.stringify(mergeHistory(full.history.slice(0,-1),delta.history,delta.historyAfter,t+379*H))===JSON.stringify(full.history),'client merge');const reset=projection(w,'p0',t+379*H,t-1).competition!;ok(reset.historyAfter===null&&reset.history.length===full.history.length,'unknown cursor full response');ok(mergeHistory(full.history,[],null,t+379*H).length===0,'reset cache replacement');ok(projection(w,'visitor',t+379*H,cursor).competition===null,'incremental privacy');


const seasonBefore={...a,districts:a.districts.map(r=>({...r,seasonal:r.district===0?9:2}))};
const seasonAfter={...b,districts:b.districts.map(r=>({...r,seasonal:r.district===1?8:3}))};
ok(rankMovement([seasonBefore,seasonAfter],1,'seasonal')?.delta===1,'season movement ranks by growth');
ok(rivalryEvents([seasonBefore,seasonAfter],6,'seasonal').some(e=>e.winner===1&&e.loser===0),'season overtake uses season score');
const seasonReset={...seasonAfter,season:seasonBefore.season+1};
ok(rankMovement([seasonBefore,seasonReset],1,'seasonal')===null&&!rivalryEvents([seasonBefore,seasonReset],6,'seasonal').length,'season reset does not generate movement');

const observedMetrics=w.competitiveHistory?.at(-1)?.districts[0];
ok(observedMetrics&&['population','economy','development'].every(key=>Number.isFinite(observedMetrics[key as 'population'|'economy'|'development'])),'new observations store trend metrics');
ok(historyValue({district:0,rank:1,rate:100,members:1,overall:0,seasonal:0},'population')===null,'legacy history has a gap for missing population data');
