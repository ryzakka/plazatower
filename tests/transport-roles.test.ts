import {addStructure,addRoom,emptyBuilding,exactRoom,key} from '../src/building';
import {checkTransportBuild,decodeGame,newGame,settle,start} from '../src/construction';
import {routeFinder} from '../src/life';
import {newManagement,roomKey,setTransportRole,simulate,transportRolePlan} from '../src/management';
import {transportRole,publicTransport} from '../src/transport-role';
import {createWorld,command} from '../src/world';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK transport roles '+label);
}
function fixture(){
 const b=emptyBuilding();b.land=12;
 for(let f=0;f<3;f++)for(let x=0;x<12;x++)addStructure(b,x,f);
 for(const [type,x,f] of [
  ['entry',0,0],['power',2,0],['water',4,0],
  ['stairs_kanan',0,0],['grocery',0,1],['home1',0,2],['toko1_gudang',6,1],
 ] as const)check(addRoom(b,type,x,f).ok,'place '+type);
 return b;
}
const b=fixture(),g=newGame(b),m=newManagement();
const stair=exactRoom(b,0,0,'stairs_kanan')!,shop=exactRoom(b,0,1,'grocery')!,warehouse=exactRoom(b,6,1,'toko1_gudang')!;
const state=()=>simulate(b,m);
const preview=()=>transportRolePlan(g,m,{},stair,'service');
const commit=()=>setTransportRole(g,m,{},stair,'service',preview().stamp);
check(state().rooms.get(roomKey(shop))?.active,'legacy stair grants public access');
check(preview().lost.includes(shop)&&!preview().lost.includes(warehouse),'preview reports only public-facing rooms losing access');
check(!setTransportRole(g,m,{},stair,'service','stale').ok&&transportRole(stair)==='public','stale preview changes nothing');
check(commit().ok,'convert the existing stair');
check(state().access.has(key(0,1))&&!state().publicAccess.has(key(0,1)),'service and public reachability differ');
check(state().rooms.get(roomKey(shop))?.reason==='Tidak ada akses umum'&&state().rooms.get(roomKey(warehouse))?.active,'service-only floor keeps its utility and closes shop access');

check(addRoom(b,'escalator_kanan',8,0).ok,'add public alternative');
const escalator=exactRoom(b,8,0,'escalator_kanan')!;
check(state().rooms.get(roomKey(shop))?.active&&state().rooms.get(roomKey(shop))?.transportPenalty===2,'public alternative reopens shop and its comfort ignores service shortcut');
const priority=transportRolePlan(g,m,{},escalator,'priority');
check(!setTransportRole(g,m,{},escalator,'service',priority.stamp).ok,'escalator cannot become service');
check(setTransportRole(g,m,{},escalator,'priority',priority.stamp).ok&&state().rooms.get(roomKey(shop))?.transportPenalty===1,'priority reduces penalty');
const from={x:9,f:0},to={x:9,f:1};
const verticalX=(path:ReturnType<ReturnType<typeof routeFinder>>)=>path.find((p,i)=>i>0&&p.f!==path[i-1].f)?.x;
check(verticalX(routeFinder(b,publicTransport)(from,to))===10,'public NPC uses its public escalator');
check(verticalX(routeFinder(b,()=>true,true)(from,to))===1,'operational NPC prefers service route');
check(verticalX(routeFinder(b,r=>r!==stair,true)(from,to))===10,'operational NPC falls back to public route');

const lift={x:11,f:0,kind:'room',type:'lift',role:'service'} as const;
check(start(g,lift,1,1000).ok&&settle(g,100_000).finished===1,'build a service lift');
const upper={...lift,f:1};
check(!checkTransportBuild(g,{...upper,role:'public'}).ok,'adjacent construction cannot override shaft role');
check(start(g,upper,1,100_000).ok,'extend the service shaft');
check(start(g,{...upper,f:2},1,100_000).ok,'pending floor also inherits the shaft');
const bottom=exactRoom(b,11,0,'lift')!;
const shaftPlan=transportRolePlan(g,m,{},bottom,'public');
check(shaftPlan.units.length===3&&setTransportRole(g,m,{},bottom,'public',shaftPlan.stamp).ok,'convert installed and pending lift units together');
const copy=decodeGame(JSON.stringify(g));
check(settle(copy,200_000).finished===2&&copy.building.rooms.filter(r=>r.type==='lift').every(r=>transportRole(r)==='public'),'reload and complete a converted lift shaft');
check(transportRole(exactRoom(copy.building,0,0,'stairs_kanan')!)==='service','service role survives reload');
check(addRoom(b,'lift',10,0,true,'service').ok&&addRoom(b,'lift',10,2).ok,'separate disconnected shafts may choose different roles');
check(!checkTransportBuild(g,{...lift,x:10,f:1}).ok,'block a bridge between different shaft roles');

const world=createWorld(1000);
check(command(world,'owner',{action:'join',district:0,slot:0,name:'Uji Jalur',color:'#b57c78',emblem:'☀'},1000).ok,'join world');
const member=world.members[0];member.game.building=fixture();
const unit=exactRoom(member.game.building,0,0,'stairs_kanan')!;
const action={action:'setTransportRole',...unit,role:'service'};
check(!command(world,'owner',action,1000).ok,'server requires a current preview');
const expected=transportRolePlan(member.game,member.management,member.economy.activity,unit,'service').stamp;
check(command(world,'owner',{...action,expected},1000).ok&&transportRole(unit)==='service','server accepts confirmed change');
