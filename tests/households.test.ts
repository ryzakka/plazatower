import {addRoom,addStructure} from '../src/building';
import {DAY} from '../src/day-clock';
import {initializePeople} from '../src/people';
import {householdLinks} from '../src/neighborhood';
import {supportHousehold,type ResidentFinance} from '../src/resident-finances';
import {advanceWorld,command,createWorld} from '../src/world';

function check(value:unknown,message:string){if(!value)throw Error(message);console.log('OK households '+message);}
const wallet=(bank:number):ResidentFinance=>({bank,cash:0,period:1,salary:0,rentPaid:0,bankHeld:0,cashHeld:0});
const donor={...wallet(100),bankHeld:60,cash:5,cashHeld:4,rentDue:20,feesDue:5,rentPaid:20,feesPaid:5};
const recipient={...wallet(0),rentDue:15,feesDue:5,arrears:20,arrearsDays:2};
supportHousehold(donor,recipient);
check(donor.bank===84&&donor.cash===5&&recipient.rentPaid===15&&recipient.feesPaid===1&&recipient.arrears===4,
 'payments cover rent first, preserve reserved funds and save one more housing bill');
const original=JSON.stringify([donor,recipient]);
supportHousehold(donor,recipient);
check(JSON.stringify([donor,recipient])===original,'replaying the same invoice is safe');
for(const other of [{...wallet(100),arrears:1},wallet(0),{...wallet(100),period:2}]){
 const unpaid={...wallet(0),rentDue:20,arrears:20};
 supportHousehold(other,unpaid);
 check(unpaid.arrears===20,'no support from an ineligible account');
}

const origin=DAY*2500,world=createWorld(origin);
world.permitRulesAt=origin;
check(command(world,'owner',{action:'join',name:'Rumah bersama',color:'#b57c78',emblem:'☀',district:0,slot:0,permit:'housing'},origin).ok,'new housing permit');
const owner=world.members[0],building=owner.game.building;
building.land=12;
for(let x=0;x<12;x++)addStructure(building,x,0);
for(const [id,x] of [['entry',0],['power',2],['water',4],['home2',6]] as const){
 if(!addRoom(building,id,x,0).ok)throw Error(id);
}
const home='0:6:home2';
owner.economy.residents[home]=[3,0,0];
initializePeople(owner);
const [student,giver,mate]=owner.economy.people!.residents;
for(const person of [student,giver,mate]){
 person.life!.profile=person===student?'student':'family';
 person.finance=wallet(10000);
}
for(let day=1;day<=28;day++){
 if(advanceWorld(world,world.districts[0].nextAt))throw Error('unexpected backlog');
 const records=owner.community!.residents;
 if(day===7)check(records[student.id].graduate,'student graduates after seven satisfied days');
 if(day===14)check(records[mate.id].partner&&!records[mate.id].family,'couples form even with another housemate present');
}
const bios=owner.community!.residents,people=owner.economy.people!.residents;
check(bios[giver.id].family&&bios[mate.id].family&&bios[mate.id].friend===giver.id,'family is mutual');
check(!householdLinks(people.map(p=>p.id===mate.id?{...p,home:'different'}:p),bios)[giver.id],'separate homes do not share money');
people.reverse();
people.find(p=>p.id===mate.id)!.finance=wallet(0);
const comparison=structuredClone(world);
comparison.members[0].community!.residents={};
for(const live of [true,false]){
 const test=structuredClone(world),tower=test.members[0];
 test.liveSalesEnabled=live;
 const now=test.districts[0].nextAt;
 advanceWorld(test,now);
 const account=(id:string)=>tower.economy.people!.residents.find(p=>p.id===id)!.finance!;
 const report=(live?tower.economy.liveDay!.report:tower.economy.report!).rooms[home];
 const funded=account(mate.id),payer=account(giver.id);
 check(!!funded.familyReceived&&payer.familyGiven===funded.familyReceived&&funded.arrears===0&&!funded.arrearsDays,
  'family pays a real shortfall on '+(live?'live':'catch-up')+' settlement');
 check(report.occupants===3&&report.revenue===tower.economy.people!.residents.reduce((n,p)=>n+p.finance!.rentPaid+(p.finance!.feesPaid??0),0),
  'owner receives only collected rent and fees without extra tenants');
 const before=payer.bank+payer.cash;
 advanceWorld(test,now);
 check(account(giver.id).bank+account(giver.id).cash===before,'sync cannot charge partner twice');
}
advanceWorld(world,world.districts[0].nextAt);
advanceWorld(comparison,comparison.districts[0].nextAt);
check(owner.community!.residents[mate.id].joy>comparison.members[0].community!.residents[mate.id].joy,
 'shared family home improves satisfaction');
check(comparison.members[0].economy.people!.residents.find(p=>p.id===mate.id)!.finance!.arrears!>0,'ordinary housemates keep separate finances');
