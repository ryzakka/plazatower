import {addRoom,addStructure} from '../src/building';
import {DAY,closeLiveDistrict,decodeEconomy,prepareLiveDistrict,pruneEconomy,settleDistrict} from '../src/economy';
import {housingApplicationDeadline,respondHousingApplication,visibleHousingApplications} from '../src/housing-applications';
import {housingCapacity} from '../src/room-profile';
import {roomType} from '../src/catalog';
import {roomKey,setting,simulate,toggle} from '../src/management';
import {initializePeople} from '../src/people';
import {assessResident,LEASE_DAYS,LEASE_TERM_MS} from '../src/tower-operations';
import {command,createWorld,projection} from '../src/world';

function check(value:unknown,message:string):asserts value{
 if(!value)throw new Error(message);
 console.log('OK '+message);
}

const start=DAY*1100,world=createWorld(start);
world.permitRulesAt=start;
for(const [slot,permit] of ['housing','mall'].entries())
 check(command(world,permit,{action:'join',district:0,slot,name:`For Contract ${permit}`,color:'#b57c78',emblem:'☀',permit},start).ok,`join ${permit}`);
const [owner,mall]=world.members,{game,management,economy}=owner,b=game.building;
b.land=14;game.local=100_000;
for(let x=0;x<b.land;x++)addStructure(b,x,0);
for(const [id,x] of [['entry',0],['power',2],['water',4],['home2',7],['home2',9]] as const)
 check(addRoom(b,id,x,0).ok,`build ${id} at ${x}`);
const [home,other]=b.rooms.filter(room=>room.type==='home2');
const key=roomKey(home),otherKey=roomKey(other);
const cap=housingCapacity(roomType(home.type)!,setting(management,home).level);
check(simulate(b,management).rooms.get(key)?.active,'applications fixture has an operating apartment');
const newOwner=structuredClone(owner);
const welcomeAt=start+DAY;
settleDistrict([newOwner],welcomeAt);
const welcome=newOwner.economy.housingApplications![key][0];
const expires=welcomeAt+12*60*60*1000;
check(welcome.expiresAt===expires,'a new tower has twelve real hours to read its first offer');
for(let day=2;day<=8;day++)settleDistrict([newOwner],start+day*DAY);
const savedWelcome=decodeEconomy(structuredClone(newOwner.economy));
check(savedWelcome.housingWelcomeOfferIssued&&housingApplicationDeadline(welcome,savedWelcome)===expires
 &&visibleHousingApplications(savedWelcome,expires-1).some(offer=>offer.id===welcome.id)
 &&!visibleHousingApplications(savedWelcome,expires).some(offer=>offer.id===welcome.id),
 'first offer persists across virtual days and reload with the same real deadline');
check(!respondHousingApplication(newOwner,home,{id:welcome.id,decision:'accept'},expires).ok
 &&respondHousingApplication(newOwner,home,{id:welcome.id,decision:'accept'},expires-1).ok,
 'server enforces the real deadline while keeping the last valid response');
check(visibleHousingApplications(newOwner.economy,expires+1).some(offer=>offer.id===welcome.id&&offer.accepted),
 'a confirmed reservation remains valid after the offer deadline');
economy.residents[otherKey]=[1,0,0];
initializePeople(owner);
const existing=economy.people!.residents[0].id;
const decide=(id:string,decision:string,room=home,actor=owner.id)=>
 command(world,actor,{action:'housingApplication',id,decision,...room},start);

settleDistrict([owner,mall],start+DAY);
const first=economy.housingApplications![key][0];
check(first&&!economy.residents[key].some(Boolean)&&economy.report!.housingTurnover?.arrivals===0,'vacancy generates a proposal without creating a resident or arrival');
check(economy.people!.residents.some(person=>person.id===existing),'existing occupants keep their profiles');
const exposed=projection(world,mall.id,start);
check(!exposed.me?.economy.housingApplications&&!exposed.people?.candidates.some(person=>person.id===first.id),'offer and applicant are unavailable to neighboring towers');
check(!decide(first.id,'accept',other).ok&&!decide(first.id,'accept',home,mall.id).ok&&!decide(first.id,'change').ok,
 'another unit, a Mall, and an invalid decision cannot accept the contract');
check(decide(first.id,'skip').ok&&!decide(first.id,'accept').ok,'skip removes the offer and invalidates later attempts');
check(!visibleHousingApplications(economy).some(entry=>entry.id===first.id),'skip does not mint a replacement in the same day');

settleDistrict([owner,mall],start+2*DAY);
const next=economy.housingApplications![key][0];
check(next&&next.id!==first.id,'the next day can send a different applicant');
const saved=decodeEconomy(structuredClone(economy));
check(saved.housingApplications?.[key]?.[0].id===next.id,'an unsigned offer survives save decoding');
const expired=economy.housingApplications![otherKey][0];
check(!decide(expired.id,'accept',other).ok,'an offer is rejected when its deadline is reached');
const batchAt=start+2*DAY;
const batch=structuredClone(world),batchOwner=batch.members[0],batchEconomy=batchOwner.economy;
const offers=batchEconomy.housingApplications!;
const draft=(entry:typeof next,id:string,expiresAt=batchAt+DAY)=>({...entry,id,expiresAt});
batchEconomy.residents[key]=[cap-2,0,0];
batchEconomy.residents[otherKey]=[0,0,0];
offers[key]=[{...draft(next,'reserved'),accepted:true},draft(next,'fits'),draft(next,'overflow')];
offers[otherKey]=[draft(expired,'expired',batchAt),draft(expired,'second-unit')];
const bulk={action:'acceptHousingApplications'};
const off=structuredClone(batch);
toggle(off.members[0].management,other);
check(command(off,owner.id,bulk,batchAt).ok&&!off.members[0].economy.housingApplications![otherKey][1].accepted,
 'bulk acceptance leaves contracts for inactive units pending');
check(!command(batch,mall.id,bulk,batchAt).ok,'a Mall cannot accept housing contracts in bulk');
check(command(batch,owner.id,bulk,batchAt).ok&&offers[key][1].accepted&&offers[otherKey][1].accepted,
 'one bulk request accepts available contracts across units');
check(!offers[key][2].accepted&&!offers[otherKey][0].accepted,
 'bulk acceptance skips expired contracts and respects occupied and previously reserved places');
check(!command(batch,owner.id,bulk,batchAt).ok&&offers[key].filter(offer=>offer.accepted).length===2,
 'repeating bulk acceptance does not overbook a full unit');
toggle(management,home);
check(!decide(next.id,'accept').ok,'an inactive unit cannot accept a new contract');
toggle(management,home);
const prior=economy.residents[key];
economy.residents[key]=[cap,0,0];
check(!decide(next.id,'accept').ok,'a stale application cannot reserve a full unit');
economy.residents[key]=prior;
check(decide(next.id,'accept').ok&&decide(next.id,'accept').ok&&!decide(next.id,'skip').ok,'acceptance is idempotent and cannot be skipped afterward');
check(!economy.people!.residents.some(person=>person.id===next.id),'an accepted reservation waits for the housing cycle');
const changedRent=next.lease.rent+2;
check(command(world,owner.id,{action:'housingRentUnit',value:changedRent,...home},start).ok,'owner can change the asking rent');

const delayed=structuredClone(owner);
toggle(delayed.management,home);
settleDistrict([delayed],start+3*DAY);
check(delayed.economy.housingApplications?.[key]?.some(entry=>entry.id===next.id&&entry.accepted)
 &&!delayed.economy.people!.residents.some(person=>person.id===next.id),'an outage after acceptance keeps a reservation without billing the resident');
toggle(delayed.management,home);
settleDistrict([delayed],start+4*DAY);
check(delayed.economy.people!.residents.some(person=>person.id===next.id),'the reserved resident moves in once the unit is active again');

const period=start+3*DAY;
economy.nextAt=period;
prepareLiveDistrict([owner,mall],period-DAY,period,undefined,true,true);
const firstArrival=economy.people!.residents.find(person=>person.id===next.id);
check(firstArrival?.lease?.rent===next.lease.rent&&firstArrival.life?.profile===next.profile&&firstArrival.life.class===next.class,
 'the next live day installs the selected profile, class, and signed terms');
check(firstArrival.life.renewal===3+LEASE_DAYS,'the lease runs for the full term from arrival');
check(firstArrival.life.tenancyStartedAt===period-DAY&&firstArrival.life.renewalAt===period-DAY+LEASE_TERM_MS,
 'the real tenancy clock starts when the resident moves in');
const renewed=assessResident(firstArrival.life,{},100,0,3+LEASE_DAYS,false,firstArrival.life.renewalAt).life;
check(renewed.tenancyStartedAt===firstArrival.life.tenancyStartedAt&&renewed.renewalAt===period-DAY+2*LEASE_TERM_MS,
 'automatic renewal extends the deadline without resetting the time already renting');
check(economy.liveDay?.report.housingTurnover?.arrivals===1&&economy.liveDay.report.rooms[key].occupants===1,
 'only the accepted offer counts in the housing report');
prepareLiveDistrict([owner,mall],period-DAY,period,undefined,true,true);
closeLiveDistrict([owner,mall],period);
check(economy.people!.residents.filter(person=>person.id===next.id).length===1&&Number(economy.report!.housingTurnover?.arrivals)===1,
 'replaying preparation and then closing does not add or bill the same resident twice');
check(decodeEconomy(structuredClone(economy)).people?.residents.find(person=>person.id===next.id)?.life?.tenancyStartedAt===period-DAY,
 'the original tenancy start survives a save round trip');
check(!visibleHousingApplications(economy).some(entry=>entry.id===expired.id),'expired offers are replaced during settlement');
b.rooms=b.rooms.filter(room=>roomKey(room)!==key);
pruneEconomy(economy,b);
check(!economy.housingApplications?.[key]&&!decide(next.id,'accept').ok,'demolishing the apartment removes any offers on the unit');
