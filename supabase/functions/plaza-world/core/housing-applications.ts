import type {Room,Result} from './building.ts';
import {roomType,type RoomType} from './catalog.ts';
import type {Classes,DistrictMember,Economy} from './economy.ts';
import {dayLength} from './day-clock.ts';
import {readHousingLease,type HousingLease} from './housing-policy.ts';
import {roomKey,simulate,type RoomStatus} from './management.ts';
import {personSeed} from './people.ts';
import {housingCapacity,housingMix} from './room-profile.ts';
import {LEASE_DAYS,LEASE_TERM_MS,RESIDENT_PROFILES,residentProfile,type ResidentLife,type ResidentProfile} from './tower-operations.ts';

const APPLICATION_DAYS=2;
const FIRST_APPLICATION_MS=12*60*60*1000;
type ResidentClass=ResidentLife['class'];
export type HousingApplication={
 id:string;class:ResidentClass;profile:ResidentProfile;lease:HousingLease;expiresDay:number;expiresAt?:number;accepted?:true;
};
export type HousingApplications=Record<string,HousingApplication[]>;

export function housingClass(type:RoomType,seed:string,comfort=0):ResidentClass{
 const [baseBasic,baseMiddle]=housingMix(type);
 const bonus=Math.min(12,Math.max(0,Math.floor((comfort-110)/2)));
 const basic=Math.max(0,baseBasic-bonus),middle=Math.min(100-basic,baseMiddle+Math.floor(bonus/2));
 const roll=personSeed(seed)%100;
 return roll<basic?0:roll<basic+middle?1:2;
}

const countResidents=(counts:Classes|undefined)=>counts?.reduce((n,count)=>n+count,0)??0;
const isOpen=(entry:HousingApplication,day:number,now:number)=>!entry.accepted&&
 (entry.expiresAt!==undefined?entry.expiresAt>now:entry.expiresDay>day);

export function housingApplicationDeadline(entry:HousingApplication,e:Pick<Economy,'day'|'nextAt'|'dayLengthMs'>){
 return entry.expiresAt??e.nextAt+(entry.expiresDay-e.day-2)*dayLength(e.dayLengthMs);
}

export function visibleHousingApplications(e:Economy,now=Date.now()){
 return Object.values(e.housingApplications??{}).flat().filter(entry=>entry.accepted||isOpen(entry,e.day+1,now));
}

function unreservedPlaces(type:RoomType,state:RoomStatus,counts:Classes|undefined,offers:readonly HousingApplication[]){
 return Math.max(0,housingCapacity(type,state.level)-countResidents(counts)-offers.filter(entry=>entry.accepted).length);
}

export function acceptableHousingApplications(owner:Pick<DistrictMember,'game'|'economy'>,snapshot:Pick<ReturnType<typeof simulate>,'rooms'>,now:number){
 const e=owner.economy;
 return owner.game.building.rooms.flatMap(room=>{
  const home=roomKey(room),offers=e.housingApplications?.[home],state=snapshot.rooms.get(home),type=roomType(room.type);
  if(!offers?.length||!state?.active||type?.kind!=='housing')return [];
  const places=unreservedPlaces(type,state,e.residents[home],offers);
  return offers.filter(entry=>isOpen(entry,e.day+1,now)).slice(0,places);
 });
}

export function acceptHousingApplications(owner:DistrictMember,now:number):Result{
 const e=owner.economy;
 if(owner.buildingPermit!=='housing'||e.bankrupt)return {ok:false,reason:'Kontrak hanya tersedia untuk Menara Hunian yang aktif.'};
 const offers=acceptableHousingApplications(owner,simulate(owner.game.building,owner.management,e.activity,now),now);
 if(!offers.length)return {ok:false,reason:'Tidak ada kontrak yang masih dapat diterima.'};
 for(const entry of offers)entry.accepted=true;
 return {ok:true};
}

export function settleHousingApplications(owner:DistrictMember,type:RoomType,counts:Classes,terms:{
 lease:HousingLease;capacity:number;active:boolean;interested:number;comfort:number;now:number;
}):number{
 const e=owner.economy,day=e.day+1,home=terms.lease.home;
 const pending:HousingApplication[]=[];
 let vacancies=Math.max(0,terms.capacity-countResidents(counts)),arrivals=0;
 for(const entry of e.housingApplications?.[home]??[]){
  if(entry.accepted&&terms.active&&vacancies>0){
   const people=e.people??={next:1,residents:[],staff:{},manual:{}};
   const outside=personSeed(entry.id+'/outside')%5===0?36:undefined;
   people.residents.push({id:entry.id,home,lease:entry.lease,...(outside?{career:{outside}}:undefined),life:{
    class:entry.class,profile:entry.profile,tenancyStartedAt:terms.now,renewal:day+LEASE_DAYS,renewalAt:terms.now+LEASE_TERM_MS,satisfaction:75,complaints:0,
   }});
   counts[entry.class]++;vacancies--;arrivals++;
  }else if(entry.accepted||isOpen(entry,day,terms.now))pending.push(entry);
 }
 const offers=pending.filter(entry=>entry.accepted);
 if(vacancies>offers.length)offers.push(...pending.filter(entry=>!entry.accepted).slice(0,vacancies-offers.length));
 const available=terms.active?Math.min(vacancies,terms.interested-arrivals)-offers.length:0;
 for(let i=0;i<available;i++){
  const people=e.people??={next:1,residents:[],staff:{},manual:{}};
  const id=`${owner.id??'local'}/${owner.joinedAt??0}/${people.next++}`;
  const welcome=!e.housingWelcomeOfferIssued&&!people.residents.length&&!Object.keys(e.housingApplications??{}).length;
  e.housingWelcomeOfferIssued=true;
  const firstTutorialApplicant=welcome&&owner.management.tutorial?.scene&&type.id==='home1';
  offers.push({id,class:firstTutorialApplicant?0:housingClass(type,`${id}/class`,terms.comfort),profile:residentProfile(type.id,personSeed(id)),
   lease:terms.lease,expiresDay:day+APPLICATION_DAYS,...(welcome?{expiresAt:terms.now+FIRST_APPLICATION_MS}:undefined)});
 }
 if(offers.length)(e.housingApplications??={})[home]=offers;
 else if(e.housingApplications)delete e.housingApplications[home];
 return arrivals;
}

export function respondHousingApplication(owner:DistrictMember,room:Room|undefined,op:Record<string,unknown>,now:number):Result{
 const e=owner.economy,type=room&&roomType(room.type);
 if(owner.buildingPermit!=='housing'||e.bankrupt||!room||type?.kind!=='housing')
  return {ok:false,reason:'Pilih unit Menara Hunian yang aktif.'};
 const {decision,id}=op;
 if((decision!=='accept'&&decision!=='skip')||typeof id!=='string')return {ok:false,reason:'Pilih keputusan untuk kontrak ini.'};
 const home=roomKey(room),offers=e.housingApplications?.[home];
 const entry=offers?.find(application=>application.id===id);
 if(entry?.accepted&&decision==='accept')return {ok:true};
 if(!offers||!entry||!isOpen(entry,e.day+1,now))return {ok:false,reason:'Penawaran ini sudah tidak tersedia.'};
 if(decision==='skip'){
  const remaining=offers.filter(application=>application!==entry);
  if(remaining.length)e.housingApplications![home]=remaining;
  else delete e.housingApplications![home];
  return {ok:true};
 }
 const state=simulate(owner.game.building,owner.management,e.activity,now).rooms.get(home);
 if(!state?.active)return {ok:false,reason:'Aktifkan unit sebelum menerima kontrak.'};
 if(!unreservedPlaces(type,state,e.residents[home],offers))return {ok:false,reason:'Kapasitas unit sudah penuh.'};
 entry.accepted=true;
 return {ok:true};
}

export function readHousingApplications(value:unknown):HousingApplications{
 const result:HousingApplications={};
 if(!value||typeof value!=='object'||Array.isArray(value))return result;
 for(const [home,entries] of Object.entries(value)){
  const match=/^-?\d+:\d+:(\w+)$/.exec(home),type=match&&roomType(match[1]);
  if(!Array.isArray(entries)||type?.kind!=='housing')continue;
  const seen=new Set<string>();
  const offers=entries.slice(0,housingCapacity(type,3)).flatMap((entry):HousingApplication[]=>{
   const lease=readHousingLease(entry?.lease);
   if(lease?.home!==home||typeof entry.id!=='string'||!entry.id||seen.has(entry.id)||![0,1,2].includes(entry.class)||
    !Object.hasOwn(RESIDENT_PROFILES,entry.profile)||!Number.isSafeInteger(entry.expiresDay)||entry.expiresDay<1)return [];
   seen.add(entry.id);
   return [{id:entry.id,class:entry.class,profile:entry.profile,lease,expiresDay:entry.expiresDay,
    ...(Number.isSafeInteger(entry.expiresAt)&&entry.expiresAt>0?{expiresAt:entry.expiresAt}:undefined),...(entry.accepted===true?{accepted:true}:undefined)}];
  });
  if(offers.length)result[home]=offers;
 }
 return result;
}
