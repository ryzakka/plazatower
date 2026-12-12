import {createWorld,command,projection,parseOpenDistricts,districtAdmission,districtCapacity} from '../src/world';
import {DAY,settleDay} from '../src/economy';
function ok(v:unknown,label:string){if(!v)throw Error(label);console.log('OK district gate: '+label);}
const now=DAY*100,w=createWorld(now);
const join=(id:string,district:number,slot:number)=>command(w,id,{action:'join',district,slot,name:'Tower '+id,color:'#b57c78',emblem:'☀'},now);
ok(parseOpenDistricts(undefined).length===5,'unset opens all');
ok(parseOpenDistricts('all').length===5,'all opens all');
ok(parseOpenDistricts(' Arunika, EMBUN,arunika ').join(',')==='0,1','names case-insensitive and deduplicated');
ok(parseOpenDistricts('Cakrawala,Savana,Nirmala').join(',')==='2,3,4','names map to actual IDs');
ok(parseOpenDistricts('none').length===0&&parseOpenDistricts('').length===0,'none and empty close all');
ok(parseOpenDistricts('arunika,typo').length===0,'invalid configuration fails closed');
w.openDistricts=parseOpenDistricts('arunika');
ok(projection(w,'new',now).districts.filter(d=>d.joinable).map(d=>d.name).join(',')==='Arunika','only open district advertised');
ok(!join('blocked',1,0).ok,'direct join to locked district rejected');
ok([0,1,2,3,4].map(districtCapacity).join(',')==='20,20,20,10,20','only Savana retains ten plots');
ok(!join('out-of-bounds',0,20).ok,'slot after the twentieth plot is invalid');
for(let i=0;i<20;i++)ok(join('p'+i,0,i).ok,'single open district fills slot '+i);
const overflow=join('extra',0,0);
ok(!overflow.ok&&overflow.reason.startsWith('Distrik penuh.'),'a twenty-first player is rejected');
ok(districtAdmission(w).every(d=>!d.joinable),'no automatic opening when full');
w.openDistricts=parseOpenDistricts('arunika,embun');
ok(join('new',1,0).ok,'newly opened district accepts join');
w.openDistricts=parseOpenDistricts('none');
ok(!join('blocked2',2,0).ok,'all closed prevents join');
ok(projection(w,'p0',now).me?.status==='active','existing member remains active');
ok(command(w,'p0',{action:'snapshot'},now).ok,'existing member still allowed snapshot');
const p=w.members.find(x=>x.id==='p0')!;p.status='dormant';p.frozenAt=now;
ok(command(w,'p0',{action:'resume'},now).ok,'dormant member may recover original district');
const last=w.members.find(x=>x.id==='p19')!;
p.status=last.status='dormant';p.frozenAt=last.frozenAt=now;
w.openDistricts=parseOpenDistricts('arunika');
ok(join('replacement',0,0).ok,'an open district can reassign a dormant player’s plot');
ok(command(w,'p0',{action:'resume'},now).ok&&p.slot===19,'dormant recovery can use the twentieth plot');
ok(!command(w,'p19',{action:'resume'},now).ok,'dormant recovery rejects a full district');
const b=createWorld(now);b.openDistricts=parseOpenDistricts('embun,nirmala');
const j=(id:string,district:number,slot:number)=>command(b,id,{action:'join',district,slot,name:'Tower '+id,color:'#b57c78',emblem:'☀'},now);
ok(j('a',1,0).ok&&j('b',1,1).ok,'join an open district even while another is empty');
ok(!j('late',1,1).ok&&j('late',1,2).ok,'a claimed slot rejects a second join and another plot stays available');
ok(j('c',2,0).ok,'other open district still available');

const recorded=(id:string,population:number)=>{
 const tower=b.members.find(member=>member.id===id)!;
 settleDay(tower.game,tower.management,tower.economy,now+DAY).population=population;
 return tower;
};
recorded('a',9);
recorded('b',4);
recorded('late',30).status='dormant';
recorded('c',21);
const preview=projection(b,'before-join',now+DAY);
ok(preview.me===null&&preview.competition===null&&preview.districts[1].population===13
 &&preview.districts[2].population===21&&preview.districts[0].population===0,
 'permit selection receives recent population totals by district, excluding dormant towers');
