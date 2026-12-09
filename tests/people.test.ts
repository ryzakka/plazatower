import {addRoom,addStructure,removeRoom} from '../src/building';
import {newGame} from '../src/construction';
import {closeLiveDistrict,DAY,decodeEconomy,newEconomy,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {newManagement,roomKey,toggle} from '../src/management';
import {peopleCommand,peopleView,residentName} from '../src/people';
import {command,createWorld,projection} from '../src/world';

function assert(value:unknown,label:string):asserts value {
 if(!value)throw Error(label);
 console.log('OK '+label);
}
const at=12_000_000;
function owner(id:string,tower:string,n:number,business=true){
 const game=newGame(),management=newManagement(),economy=newEconomy(at);
 game.building.land=20;
 for(let x=0;x<20;x++)addStructure(game.building,x,0);
 for(const [type,x] of [['entry',0],['power',2],['water',4],['clean',6],['home3',7],['home3',10],['security',19]] as const){
  assert(addRoom(game.building,type,x,0).ok,'roster fixture '+type);
 }
 if(business)for(const [type,x] of [['restaurant',13],['grocery',16]] as const)assert(addRoom(game.building,type,x,0).ok,'roster fixture '+type);
 else for(const x of [13,16])assert(addRoom(game.building,'home3',x,0).ok,'extra housing for cross-tower hiring');
 let remaining=n;
 for(const home of game.building.rooms.filter(room=>room.type==='home3')){
  const occupants=Math.min(remaining,5);
  economy.residents[roomKey(home)]=[occupants,0,0];
  remaining-=occupants;
 }
 return {id,identity:{name:tower,emblem:'◆',color:'#849b75'},joinedAt:at,game,management,economy};
}
const a=owner('a','Mall A',8),b=owner('b','Mall B',13,false),c=owner('c','Mall C',5);
const members=[a,b,c];
const before=peopleView(members,a.id);
assert(before.district.find(m=>m.id==='b')?.population===13,'district view reads actual residents before a new daily report');
assert(new Set(before.candidates.map(p=>p.id)).size===Math.floor(26*.65),'district labour pool contains unique people and preserves the 65% rule');
assert(peopleView(members,a.id).residents[0].id===before.residents[0].id,'legacy saves yield stable resident IDs');
settleDistrict(members,at+DAY);
let view=peopleView(members,a.id);
const job=a.game.building.rooms.find(r=>r.type==='restaurant')!;
const other=c.game.building.rooms.find(r=>r.type==='restaurant')!;
const candidate=view.candidates.find(p=>p.building===b.id);
assert(candidate,'other buildings supply real candidates');
assert(view.shops.some(s=>s.staff.length>0),'automatic placement runs without player input');
assert(view.shops.every(s=>s.staff.length===a.economy.report?.rooms[s.key].staff),'named staff match the actual economy');
const saved=JSON.parse(JSON.stringify(a.economy));
assert(decodeEconomy(saved).people?.residents[0].id===a.economy.people?.residents[0].id,'named residents survive save and reload');

const makeMember=(p:typeof a,district=0,slot=0)=>({...p,district,slot,lastSeen:at,status:'active' as const,
 frozenAt:null,transferSeason:0,sent:0,seasonIncome:0,priorIncome:0,research:{},researchJob:null,contribution:0,international:{},lastAction:0,receipts:[]});
const w=createWorld(at);
w.members=[makeMember(a),makeMember(b,0,1),makeMember(c,0,2),makeMember(owner('z','District lain',12),1)];
const request={action:'assignShopStaff',...job,resident:candidate.id};
assert(command(w,a.id,request,at+DAY+1000).ok,'employer can reserve an available neighbour for the next day');
assert(!command(w,c.id,{...request,...other},at+DAY+2000).ok,'another employer cannot reserve the same resident');
assert(!command(w,'z',request,at+DAY+3000).ok,'another district cannot reserve the resident');
view=projection(w,a.id,at+DAY+3001).people!;
assert(view.shops.find(s=>s.key===roomKey(job))?.manual.some(p=>p.id===candidate.id),'queued manual assignment is visible');
assert(!view.shops.find(s=>s.key===roomKey(job))?.staff.some(p=>p.id===candidate.id),'current staff remain scheduled until the day boundary');
assert(!projection(w,b.id,at+DAY+3002).people?.candidates.some(p=>p.id===candidate.id),'reservation immediately reduces availability');
prepareLiveDistrict(members,at+DAY,at+DAY*2);
view=peopleView(members,a.id);
assert(view.shops.find(s=>s.key===roomKey(job))?.staff.some(p=>p.id===candidate.id),'manual preference becomes a named hire at the live-day boundary');
const allStaff=members.flatMap(p=>Object.values(p.economy.people?.staff??{}).flat());
assert(new Set(allStaff).size===allStaff.length,'a person holds at most one economic job');
assert(peopleView(members,b.id).residents.find(p=>p.id===candidate.id)?.job?.building===a.id,'resident profile shows the other tower as employer');
const observed=closeLiveDistrict(members,at+DAY*2,true)?.mobility;
assert(observed?.routes.some(r=>r.group==='work'&&r.from===b.id&&r.to===a.id&&r.count>=1),'mobility uses the actual origin of a named cross-building employee');
assert(!peopleCommand(members,c,other,{action:'assignShopStaff',resident:candidate.id}).ok,'a person at work cannot be taken by another employer');
assert(peopleCommand(members,a,job,{action:'resetShopStaff'}).ok&&!a.economy.people?.manual[roomKey(job)],'employer can restore automatic staffing');
toggle(a.management,job);
assert(!peopleView(members,a.id).shops.find(s=>s.key===roomKey(job))?.staff.length,'closed shops stop claiming residents in the current roster');

const prior=b.economy.people!.residents.find(p=>p.home==='0:7:home3')!;
const firstHome=b.game.building.rooms.find(r=>roomKey(r)===prior.home)!;
assert(removeRoom(b.game.building,firstHome.x,firstHome.f,firstHome.type).ok,'remove old apartment');
b.economy.residents[prior.home]=[0,0,0];
b.economy.residents['0:10:home3']=[b.economy.people!.residents.length,0,0];
const moved=peopleView(members,b.id).residents.find(p=>p.id===prior.id)!;
assert(moved.home==='0:10:home3'&&residentName(moved.id)===residentName(prior.id),'a resident keeps their identity when moving within the building');
