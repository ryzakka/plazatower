import {BASE_EXCHANGE_RATE} from '../src/currency';
import {CATALOG,roomType} from '../src/catalog';
import {ROOM_PROFILES,roomProfile,housingMix} from '../src/room-profile';
import {createWorld,command,advanceWorld,districtIndex,refreshDistrictRate,researchQuote,researchRequirement,isUnitResearch,projectEffects,projection,PROJECTS} from '../src/world';
import {newGame,start,decodeGame} from '../src/construction';
import {newManagement,toggle,roomKey} from '../src/management';
import {newEconomy,settleDay,settleDistrict,DAY,GROUPS,exchangeQuote} from '../src/economy';
import {addStructure,addRoom} from '../src/building';
function ok(x:unknown,n:string){if(!x)throw Error(n);console.log('OK '+n);}
ok(Object.keys(ROOM_PROFILES).length===CATALOG.length&&CATALOG.every(t=>Object.hasOwn(ROOM_PROFILES,t.id)),'explicit profiles for all catalog IDs');
ok(CATALOG.filter(t=>t.kind==='housing').every(t=>housingMix(t).reduce((a,b)=>a+b,0)===100&&roomProfile(t).housing>0),'housing profiles have valid class mix');
ok(roomProfile(roomType('toko1_kios_alat_tulis')!).water===0&&roomProfile(roomType('toko2_toko_ikan')!).water>0,'stationery and fish operations differ');
ok(roomProfile(roomType('toko1_mesin_capit_boneka')!).staff===0,'automated claw machine');
ok(CATALOG.filter(t=>!['business','housing'].includes(t.kind)).every(t=>roomProfile(t).capacity===0&&roomProfile(t).staff===0),'support profiles not modeled as shops');
const w=createWorld(DAY*100),now=DAY*100;
ok(command(w,'owner',{action:'join',district:0,slot:0,name:'Tower owner',color:'#b57c78',emblem:'☀'},now).ok,'join fixture');const p=w.members[0];
const fixture=(g:ReturnType<typeof newGame>)=>{g.building.land=20;for(let x=0;x<20;x++)addStructure(g.building,x,0);for(const [id,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7],['home1',8],['home2',9],['drink',11],['grocery',12],['pharmacy',13]] as const){const q=addRoom(g.building,id,x,0);if(!q.ok)throw Error(q.reason);}};
ok(districtIndex(w,1).rate===BASE_EXCHANGE_RATE,'empty district baseline');fixture(p.game);const first=refreshDistrictRate(w,0);ok(first===BASE_EXCHANGE_RATE&&p.economy.rate===first,'first virtual day uses the base rate even after building');
for(let i=1;i<=6;i++)advanceWorld(w,now+i*DAY);const report=p.economy.report!;const c=report.districtConsumption!;ok(!!c&&c.classes.reduce((a,b)=>a+b,0)===report.population,'class consumption aggregate exists');
ok(c.spent.reduce((a,b)=>a+b,0)===GROUPS.reduce((n,k)=>n+report.market[k].spent,0),'class spending conserved against market');ok(c.remaining.every(n=>n>=0)&&c.primaryFulfillment.every(n=>n>=0&&n<=100),'no negative purchasing budgets or invalid fulfillment');
for(const k of GROUPS)ok(report.market[k].sold<=report.market[k].capacity&&report.market[k].sold<=report.market[k].demand,'market caps '+k);
const t=now+6*DAY;const rate=refreshDistrictRate(w,0);const old=p.game.local;const amount=4000;const out=exchangeQuote(p.economy,'LG',amount);
ok(!command(w,p.id,{action:'exchange',direction:'LG',amount,expectedRate:rate+1,expectedOutput:out},t).ok&&p.game.local===old,'stale rate rejected without debit');ok(!command(w,p.id,{action:'exchange',direction:'LG',amount,expectedRate:rate,expectedOutput:out+1},t).ok,'tampered exchange quote rejected');ok(command(w,p.id,{action:'exchange',direction:'LG',amount,expectedRate:rate,expectedOutput:out},t).ok&&p.game.local===old-amount,'confirmed conversion succeeds');
const room=p.game.building.rooms.find(r=>r.type==='drink')!;const assets=districtIndex(w,0).assets;ok(command(w,p.id,{action:'toggle',x:room.x,f:room.f,type:room.type},t).ok&&districtIndex(w,0).assets<assets,'toggle refreshes assets immediately');ok(projection(w,p.id,t).rate===p.economy.rate,'projected rate matches own wallet');
const d=w.districts[0];const q=researchQuote(p,'technology',d)!;d.projects.find(x=>x.id==='library')!.complete=true;ok(researchQuote(p,'technology',d)!.seconds===Math.ceil(q.seconds*.9),'library shortens new research');d.projects.find(x=>x.id==='park')!.complete=true;ok(projectEffects(d).quality===4&&projectEffects(d).satisfaction===3,'project benefits additive');
const reachable:Record<string,number>={technology:5,economy:5};const locked=CATALOG.filter(x=>isUnitResearch(x.id)).sort((a,b)=>a.width-b.width);for(const x of locked){ok(!!researchQuote({research:reachable},'room:'+x.id,d),'research path reachable '+x.id);reachable['room:'+x.id]=1;}
const g=newGame();const m=newManagement();const e=newEconomy(now);fixture(g);const g2=JSON.parse(JSON.stringify(g)),m2=JSON.parse(JSON.stringify(m)),e2=JSON.parse(JSON.stringify(e));settleDay(g,m,e,now+DAY);settleDistrict([{game:g2,management:m2,economy:e2}],now+DAY);ok(JSON.stringify(e)===JSON.stringify(e2)&&g.local===g2.local,'local uses identical single-member engine');
const oldGame=newGame();ok(start(oldGame,{kind:'structure',x:0,f:0},1,now).ok&&decodeGame(JSON.stringify(oldGame)).jobs.length===1,'legacy construction jobs remain decodable');
