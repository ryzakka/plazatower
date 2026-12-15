import {addRoom,addStructure} from '../src/building';
import {roomKey,simulate,toggle} from '../src/management';
import {DAY} from '../src/day-clock';
import {initializePeople} from '../src/people';
import {advanceWorld,command,createWorld,projection,type Member} from '../src/world';
import {jobSalaryRange,plannedJobs,postableJobUnits} from '../src/district-jobs';


function check(value:unknown,message:string){if(!value)throw Error(message);console.log('OK jobs '+message);}
const now=DAY*2200,world=createWorld(now);
world.permitRulesAt=now;
for(const [id,permit,district,slot] of [
 ['owner','housing',0,0],['mall','mall',0,1],['receiver','housing',0,2],['remote','housing',1,0],
] as const){
 check(command(world,id,{action:'join',name:'Tower '+id,color:'#b57c78',emblem:'☀',district,slot,permit},now).ok,'create '+id);
}
const [owner,mall,receiver,remote]=world.members;
function build(p:Member,extra:readonly [string,number][]){
 const b=p.game.building;
 b.land=20;p.game.local=25_000;
 for(let x=0;x<b.land;x++)addStructure(b,x,0);
 for(const [type,x] of [['entry',0],['power',2],['water',4],...extra] as [string,number][])
  check(addRoom(b,type,x,0).ok,'build '+type);
 return b.rooms.at(-1)!;
}
const home=build(owner,[['home2',8]]),store=build(mall,[['drink',8]]);
const target=build(receiver,[['home2',8]]),remoteHome=build(remote,[['home2',8]]);
for(const [p,unit] of [[owner,home],[receiver,target],[remote,remoteHome]] as const){
 p.economy.residents[roomKey(unit)]=[2,0,0];initializePeople(p);
}
const applicant=owner.economy.people!.residents[0].id;
const other=receiver.economy.people!.residents[0].id;
const next=world.districts[0].nextAt,wage=jobSalaryRange(store).base;
const send=(id:string,op:Record<string,unknown>,time=now)=>command(world,id,op,time);
const board=(id:string,time=now)=>projection(world,id,time).jobMarket!;
check(simulate(mall.game.building,mall.management).rooms.get(roomKey(store))?.active,'shop is active');
check(postableJobUnits(board(mall.id)).some(unit=>roomKey(unit.room)===roomKey(store))&&!postableJobUnits(board(owner.id)).length,
 'only the Mall owner has a postable vacancy in its job board');
check(!send(mall.id,{action:'postJob',...store,slots:99,salary:wage}).ok,'publication cannot overbook a room');
check(send(mall.id,{action:'postJob',...store,slots:2,salary:wage}).ok,'Mall posts available places and a fixed salary');
check(!postableJobUnits(board(mall.id)).length,'an existing job listing clears the suggestion to post');
const listing=board(owner.id).openings[0].id;
check(!board(remote.id).openings.length&&!send(remote.id,{action:'applyJob',listing,resident:remote.economy.people!.residents[0].id,expectedLocal:wage}).ok,'market and applications stay in one district');
check(!send(owner.id,{action:'applyJob',listing,resident:other,expectedLocal:wage}).ok,'owners cannot apply with a neighbor’s resident');
check(send(owner.id,{action:'applyJob',listing,resident:applicant,expectedLocal:wage}).ok&&
 !send(owner.id,{action:'applyJob',listing,resident:applicant,expectedLocal:wage}).ok,'one resident can submit exactly one active application');
check(board(mall.id).openings[0].applications.length===1&&!board(receiver.id).openings[0].applications.length,'applications are private to the two owners');
check(plannedJobs(world,mall,now)?.shops[roomKey(store)].reserved===2,'published positions are reserved before filling');
const balance=owner.game.local;
check(send(mall.id,{action:'decideJob',listing,resident:applicant,accept:true}).ok,'employer schedules an accepted applicant');
check(owner.game.local===balance-wage&&!send(mall.id,{action:'decideJob',listing,resident:applicant,accept:true}).ok,'placement fee is debited once');
check(board(owner.id).hires[0].status==='scheduled','new hire is scheduled for the following virtual day');
check(send(owner.id,{action:'trainResident',resident:applicant,profession:'food',expectedLocal:288}).ok,'housing owner can pay for a new profession');
check(send(receiver.id,{action:'applyJob',listing,resident:other,expectedLocal:wage}).ok,'second vacancy has an independent applicant');

world.liveSalesEnabled=true;
advanceWorld(world,next);
const sale=mall.economy.liveDay!.sales[roomKey(store)];
check(sale.payroll===wage&&owner.economy.people!.residents.find(p=>p.id===applicant)?.finance?.salary===wage,'a prepared workday credits the salary and records the matching employer expense');
check(board(owner.id,next).hires[0].status==='working','hire starts at the day boundary');
toggle(mall.management,store);
advanceWorld(world,next+1);
check(board(owner.id,next+1).hires[0].status==='paused','an inactive shop preserves the job during temporary closure');
toggle(mall.management,store);

// The offer is server-priced, scoped to one active employment and starts at a day boundary.
const branch=structuredClone(world),[apartments,employer]=branch.members;
const promo={action:'promoteResident',...store,resident:applicant,listing,expectedSalary:106};
const promote=(who:string,op:Record<string,unknown>=promo)=>command(branch,who,op,next+2).ok;
const boardAfter=(id:string)=>projection(branch,id,next+2).jobMarket!.hires[0];
check(!promote(mall.id),'a new employee cannot skip the experience requirement');
const bio=apartments.community!.residents[applicant];
bio.xp=10;
check(boardAfter(mall.id).promotion===106&&!boardAfter(owner.id).promotion,'only the employer receives the promotion action');
check(!promote(owner.id)&&!promote(mall.id,{...promo,expectedSalary:1})&&!promote(mall.id,{...promo,listing:999}),'wrong owner, stale price and stale employment are refused');
const initial=employer.game.local;
check(promote(mall.id)&&!promote(mall.id)&&employer.game.local===initial,'promotion is scheduled once and no advance payroll is charged');
check(boardAfter(owner.id).nextSalary===106&&boardAfter(owner.id).salary===96,'housing can see both current and pending salary');
const second=apartments.economy.people!.residents[1].id;
apartments.community!.residents[second].xp=10;
const duplicate=structuredClone(branch);
duplicate.districtJobs!.hires.push({...duplicate.districtJobs!.hires[0],resident:second,leadAt:undefined});
check(!command(duplicate,mall.id,{...promo,resident:second},next+2).ok,'one lead per shop including scheduled leads');
const baseline=structuredClone(world);
advanceWorld(baseline,next+DAY);
advanceWorld(branch,next+DAY);
const promoted=employer.economy.liveDay!;
check(promoted.sales[roomKey(store)].payroll===106&&apartments.economy.people!.residents.find(r=>r.id===applicant)?.finance?.salary===106,
 'the promoted salary reaches the correct wallet and matches payroll');
check(promoted.report.rooms[roomKey(store)].productivity>baseline.members[1].economy.liveDay!.report.rooms[roomKey(store)].productivity,'a working lead improves productivity');
const wagesBefore=apartments.economy.people!.residents.find(r=>r.id===applicant)!.finance!.bank;
advanceWorld(branch,next+DAY);
check(apartments.economy.people!.residents.find(r=>r.id===applicant)!.finance!.bank===wagesBefore,'repeated sync cannot duplicate the raise');
const student=apartments.economy.people!.residents[1];
apartments.community!.residents[student.id].graduate=true;
const course={action:'trainResident',resident:student.id,profession:'food',expectedLocal:230};
const beforeTraining=apartments.game.local;
check(!command(branch,owner.id,{...course,expectedLocal:1},next+DAY+1).ok&&command(branch,owner.id,course,next+DAY+1).ok&&apartments.game.local===beforeTraining-230,
 'a graduate receives the server-priced 20 percent course discount');
const relocation=structuredClone(world),relocatedOwner=relocation.members[0],newLandlord=relocation.members[2];
relocatedOwner.community!.residents[applicant].xp=15;
relocatedOwner.community!.residents[applicant].graduate=true;
check(command(relocation,relocatedOwner.id,{action:'demolish',kind:'room',...home},next+5).ok,'housing can be demolished while the resident is employed');
check(relocation.districtJobs?.displaced?.[0]?.person.id===applicant&&relocation.districtJobs.hires.some(h=>h.resident===applicant),'displaced worker’s position is retained for district relocation');
const offer=projection(relocation,newLandlord.id,next+5).jobMarket!.relocationUnits[0];
check(offer&&command(relocation,newLandlord.id,{action:'houseDisplacedResident',resident:applicant,...offer.room,expectedRent:offer.rent},next+6).ok,'another housing owner offers an active replacement unit');
advanceWorld(relocation,next+DAY);
check(newLandlord.economy.people?.residents.some(p=>p.id===applicant)&&relocation.districtJobs?.hires.some(h=>h.resident===applicant&&h.origin===newLandlord.id),'district move preserves the resident ID, job and new home');

const moved=newLandlord.economy.people!.residents.find(r=>r.id===applicant)!;
check(moved.career?.experience===15&&moved.career?.graduate&&projection(relocation,mall.id,next+DAY).jobMarket!.hires[0].promotion===106,
 'relocation preserves graduation, seniority and eligibility');
check(send(mall.id,{action:'demolish',kind:'room',...store},next+10).ok,'shop can close permanently at mid-day');
check(!board(owner.id,next+10).hires.length&&!board(receiver.id,next+10).openings.length,'demolition removes contracts and outstanding vacancies');
check(mall.economy.liveDay?.sales[roomKey(store)].payroll===wage,'the open-day payroll survives demolition');
advanceWorld(world,next+DAY);
check((mall.economy.report?.rooms[roomKey(store)].fixedExpense??0)>=wage,'closing a demolished workplace still settles wages once');
check(owner.economy.people!.residents.find(p=>p.id===applicant)?.career?.profession==='food','training finishes at the scheduled boundary');
