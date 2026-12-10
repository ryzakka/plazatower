import {roomType} from '../src/catalog';
import {newGame} from '../src/construction';
import {addStructure,addRoom,removeRoom,roomAt} from '../src/building';
import {newManagement,simulate,setting,upgrade,toggle,roomKey,prune,decodeManagement,floorThemes,roomUtilityDemand,displayRoomDemand} from '../src/management';
function ok(v:unknown,s:string){if(!v)throw Error(s);console.log('OK '+s);}
const g=newGame();const b=g.building;b.land=15;const m=newManagement();
for(let f=0;f<3;f++)for(let x=0;x<b.land;x++)ok(addStructure(b,x,f).ok,`cell ${x}/${f}`);
for(const [type,x,f] of [['entry',0,0],['power',2,0],['water',4,0],['lift',6,0],['lift',6,1],['lift',6,2],['clean',7,0],['security',8,0],['home1',0,1],['restaurant',1,1],['relax1_sudut_baca',3,1],['home1',1,2]] as [string,number,number][])ok(addRoom(b,type,x,f).ok,`place ${type}`);
const home=roomAt(b,0,1)!,upper=roomAt(b,1,2)!,power=roomAt(b,2,0)!,clean=roomAt(b,7,0)!,lift=roomAt(b,6,0)!,relax=roomAt(b,3,1)!;
const state=()=>simulate(b,m);const status=(r:typeof home)=>state().rooms.get(roomKey(r))!;
ok(status(home).active&&status(upper).active,'powered lift chain and populated rooms');ok(state().used.power<=state().capacity.power,'capacity conserved');
const basicComfort=status(home).comfort;
toggle(m,clean);ok(status(home).active&&status(home).comfort===basicComfort&&status(home).serviceBonus?.clean===0,'a post on another floor has no effect on basic comfort');
toggle(m,clean);toggle(m,power);ok(!status(home).active&&!status(lift).active,'power shortage disables lift and service');ok(state().used.power===0,'no unused power cost');toggle(m,power);toggle(m,lift);ok(!status(upper).active,'disabled lift cuts access');toggle(m,lift);
const prev=state().used.power;m.activity=100;ok(state().used.power>prev,'activity increases load');m.activity=50;const money=g.local;ok(upgrade(g,m,power).ok&&g.local<money&&state().capacity.power===120,'utility upgrade increases capacity');ok(upgrade(g,m,power).ok&&!upgrade(g,m,power).ok,'maximum level 3');ok(!upgrade(g,m,lift).ok,'no transport stars');ok(upgrade(g,m,relax).ok&&status(home).relax>0,'radius upgrade gives nearby benefit');ok(status(upper).synergy===15,'same-floor matching theme');ok(floorThemes(b).get(1)?.theme==='Kuliner'&&floorThemes(b).get(1)?.bonus===5,'dominant half-floor theme');
const copy=decodeManagement(JSON.parse(JSON.stringify(m)));ok(setting(copy,power).level===3,'settings restored');removeRoom(b,2,0);prune(m,b);ok(!m.settings[roomKey(power)],'demolished room settings removed');addRoom(b,'power',2,0);ok(setting(m,roomAt(b,2,0)!).level===1,'replacement starts level one');
// Two equally sized rooms competing for limited electricity: priority reorders allocations.
const h=newGame();const c=h.building;c.land=20;for(let x=0;x<20;x++)addStructure(c,x,0);addRoom(c,'entry',0,0);addRoom(c,'power',2,0);addRoom(c,'water',4,0);addRoom(c,'supermarket',6,0);addRoom(c,'supermarket',10,0);addRoom(c,'home1',14,0);addRoom(c,'home1',15,0);addRoom(c,'supermarket',16,0);const p=newManagement();p.activity=100;for(const r of c.rooms.filter(r=>r.type==='supermarket')){upgrade(h,p,r);upgrade(h,p,r);}const st1=simulate(c,p);ok(st1.used.power<=st1.capacity.power&&st1.used.water<=st1.capacity.water,'priority capacity bound');ok(st1.rooms.get(roomKey(roomAt(c,14,0)!))?.active,'housing served first');p.priority=['business','housing','relaxation','utility'];const st2=simulate(c,p);ok(st2.rooms.get(roomKey(roomAt(c,6,0)!))?.active,'business served first');ok(st1.rooms.get(roomKey(roomAt(c,16,0)!))?.active===false,'shortage prevents excess demand');

// Catalog estimates share the same load rules as facility allocation.
const shopDemand=roomUtilityDemand(roomType('grocery')!,true,1,1);
const upgradedDemand=roomUtilityDemand(roomType('grocery')!,true,1,2);
ok(shopDemand.power>0&&shopDemand.water>0&&upgradedDemand.power>=shopDemand.power&&upgradedDemand.water>=shopDemand.water,'utility preview reflects the level and operating load');
ok(roomUtilityDemand(roomType('water')!,true,1,1).power===roomType('water')!.width*2,'pump preview includes required power');
ok(roomUtilityDemand(roomType('power')!,true,1,1).power===0&&roomUtilityDemand(roomType('lift')!,true,1,1).power===roomType('lift')!.width*3,'supply and transport use their actual utility rules');

const dining=roomAt(b,1,1)!;
toggle(m,dining);
const closed=status(dining);
const displayed=displayRoomDemand(roomType(dining.type)!,false,closed,m.activity/100);
ok(closed.used.power===0&&displayed.power>0&&displayed.water>0,'disabled stores retain useful demand estimates alongside zero consumption');
