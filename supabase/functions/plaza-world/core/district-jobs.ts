import type {Result,Room} from './building.ts';
import {roomType} from './catalog.ts';
import {DAY,LEGACY_DAY} from './day-clock.ts';
import {price} from './economy.ts';
import {housingPolicyAt,leaseOffer,wifiLevel,type HousingLease} from './housing-policy.ts';
import {roomKey,simulate} from './management.ts';
import {mallOwnerOperates,mallPolicyAt} from './mall-policy.ts';
import {initializePeople,shopJobs,type Resident} from './people.ts';
import {residentWage} from './resident-finances.ts';
import {housingCapacity} from './room-profile.ts';
import {isProfession,jobProfession,professionOf,trainingCost,SENIOR_XP,leadSalary} from './resident-career.ts';
import {LEASE_DAYS,LEASE_TERM_MS} from './tower-operations.ts';
import type {Member,World} from './world.ts';

type Employer={employer:string;room:string;district:number;salary:number};
type Opening=Employer&{id:number;slots:number};
type Applicant={resident:string;origin:string;listing:number};
type Hire=Employer&Applicant&{startsAt:number;pausedAt?:number;leadAt?:number};
type Displaced={person:Resident;origin:string;district:number;expiresAt:number;placement?:{owner:string;lease:HousingLease;startsAt:number}};
export type DistrictJobs={next:number;openings:Opening[];applications:Applicant[];hires:Hire[];displaced?:Displaced[]};
export type JobStaffPlan={held:string[];shops:Record<string,{reserved:number;hires:{resident:string;salary:number;lead?:true}[]}>};
type Notice=(id:string,message:string)=>void;
type Blocked=(a:string,b:string)=>boolean;
type Snapshot=ReturnType<typeof simulate>;

const fail=(reason:string):Result=>({ok:false,reason});
const ok:Result={ok:true};
const numberIn=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const member=(w:World,id:string)=>w.members.find(p=>p.id===id&&p.status==='active'&&!p.economy.bankrupt);
const roomAtKey=(p:Member|undefined,key:string)=>p?.game.building.rooms.find(r=>roomKey(r)===key);
const resident=(p:Member|undefined,id:unknown)=>p?.economy.people?.residents.find(person=>person.id===id&&roomAtKey(p,person.home));
const activeRoom=(p:Member,room:Room,at:number)=>simulate(p.game.building,p.management,p.economy.activity,at).rooms.get(roomKey(room));

function conditions(p:Member,room:Room,at:number,snapshot?:Snapshot){
 const key=roomKey(room),state=snapshot?snapshot.rooms.get(key):activeRoom(p,room,at);
 const policy=mallPolicyAt(p.management.mallPolicy,p.economy.day+1,p.management.agencyOptOut);
 const owner=mallOwnerOperates(p.game.building,key,policy);
 return {active:!!state?.active,need:state&&!owner?shopJobs(room,state.capacityFactor):0};
}
function temporaryClosure(p:Member,room:Room,at:number,snapshot?:Snapshot){
 const day=p.economy.liveDay,key=roomKey(room);
 return !conditions(p,room,at,snapshot).active||!!(day&&at<day.at&&(day.sales[key]?.stockoutShift?.standby||day.report.rooms[key]?.mall?.standby));
}
export function jobSalaryRange(room:Room){
 const base=residentWage(roomType(room.type)!);
 return {base,min:Math.ceil(base*.75),max:Math.floor(base*1.5)};
}
const startsOrder=(a:Hire,b:Hire)=>b.startsAt-a.startsAt;
const upcoming=(state:DistrictJobs,id:string,now:number)=>state.hires.some(job=>job.resident===id&&job.startsAt>now);

function housingSpace(p:Member,room:Room,at:number,snapshot?:Snapshot){
 const type=roomType(room.type);
 if(type?.kind!=='housing')return 0;
 const key=roomKey(room),status=snapshot?snapshot.rooms.get(key):activeRoom(p,room,at);
 const occupants=(p.economy.residents[key]??[]).reduce((sum,n)=>sum+n,0);
 const reserved=p.economy.housingApplications?.[key]?.filter(entry=>entry.accepted).length??0;
 return status?.active?Math.max(0,housingCapacity(type,status.level)-occupants-reserved):0;
}
function moveResident(p:Member,person:Resident,room:Room,lease:HousingLease){
 const economy=p.economy,key=roomKey(room),people=economy.people??={next:1,residents:[],staff:{},manual:{}};
 const counts=economy.residents[key]??=[0,0,0];
 counts[person.life?.class??0]++;
 person.home=key;
 person.lease=lease;
 if(!people.residents.includes(person))people.residents.push(person);
}

function vacancy(w:World,opening:Employer,at:number,snapshot?:Snapshot){
 const p=member(w,opening.employer),room=roomAtKey(p,opening.room);
 if(!p||!room)return 0;
 const shop=conditions(p,room,at,snapshot),key=opening.room;
 const staff=new Set([...(p.economy.people?.staff[key]??[]),...(p.economy.people?.manual[key]??[])]);
 for(const h of w.districtJobs?.hires??[])if(h.employer===p.id&&h.room===key)staff.add(h.resident);
 return shop.active?Math.max(0,shop.need-staff.size):0;
}

function promotionOffer(w:World,p:Member,h:Hire,at:number){
 if(p.buildingPermit!=='mall'||p.economy.bankrupt||h.employer!==p.id||h.district!==p.district||
  h.startsAt>at||h.leadAt!==undefined||h.pausedAt!==undefined)return;
 const origin=member(w,h.origin),person=resident(origin,h.resident);
 if(!origin||origin.district!==p.district||!person||
  (origin.community?.residents[h.resident]?.xp??person.career?.experience??0)<SENIOR_XP)return;
 if(w.districtJobs?.hires.some(other=>other.employer===p.id&&other.room===h.room&&other.leadAt!==undefined||
  other.resident===h.resident&&other.startsAt>at))return;
 return leadSalary(h.salary);
}
export function jobCommand(w:World,p:Member,room:Room|undefined,op:Record<string,unknown>,now:number,blocked:Blocked,notify:Notice):Result{
 if(p.buildingPermit!=='mall'&&p.buildingPermit!=='housing')return fail('Bursa kerja tersedia untuk menara berizin.');
 initializePeople(p);
 const state=w.districtJobs??={next:1,openings:[],applications:[],hires:[]};
 const next=w.districts[p.district].nextAt;
 const person=resident(p,op.resident);
 if(op.action==='houseDisplacedResident'){
  const displaced=state.displaced?.find(entry=>entry.person.id===op.resident&&entry.district===p.district&&entry.expiresAt>now&&!entry.placement);
  if(p.buildingPermit!=='housing'||!room||!displaced||blocked(p.id,displaced.origin))return fail('Pilih calon relokasi dan unit hunian yang tersedia.');
  const key=roomKey(room),reserved=state.displaced?.filter(entry=>entry.placement?.owner===p.id&&entry.placement.lease.home===key).length??0;
  const rent=price(p.economy,p.management,room);
  if(housingSpace(p,room,now)<=reserved||op.expectedRent!==rent)return fail('Periksa ulang kapasitas dan tarif unit.');
  const policy=housingPolicyAt(p.management.housingPolicy,p.economy.day+2);
  const operatingCost=w.districts[p.district].economicPolicy?.operatingCost??w.economicPolicy?.operatingCost??1;
  displaced.placement={owner:p.id,lease:leaseOffer(key,rent,policy,wifiLevel(policy,p.research.housingWifi??0),operatingCost),startsAt:next};
  return ok;
 }
 if(op.action==='promoteResident'){
  const h=state.hires.find(h=>h.resident===op.resident&&h.listing===op.listing&&h.employer===p.id);
  if(!h||!room||roomKey(room)!==h.room||blocked(p.id,h.origin)||temporaryClosure(p,room,now))
   return fail('Pilih pegawai aktif di gerai ini.');
  const salary=promotionOffer(w,p,h,now);
  if(!salary||salary!==op.expectedSalary)return fail('Periksa kembali syarat promosi dan gaji.');
  if(p.game.local<salary)return fail('Siapkan saldo untuk satu hari gaji kepala sif.');
  h.leadAt=next;
  notify(h.origin,'Seorang penghuni diangkat menjadi kepala sif mulai hari virtual berikutnya.');
  return ok;
 }
 if(op.action==='trainResident'){
  if(p.buildingPermit!=='housing'||!person||!isProfession(op.profession))return fail('Pilih penghuni dan bidang pelatihan.');
  if(person.career?.training||professionOf(person)===op.profession)return fail('Bidang ini sudah dikuasai atau penghuni sedang berlatih.');
  const cost=trainingCost(op.profession,p.community?.residents[person.id]?.graduate??person.career?.graduate);
  if(op.expectedLocal!==cost||p.game.local<cost)return fail('Periksa kembali biaya dan saldo pelatihan.');
  p.game.local-=cost;
  (person.career??={}).training={profession:op.profession,endsAt:next+(w.districts[p.district].dayLengthMs??LEGACY_DAY)};
  return ok;
 }
 if(op.action==='postJob'){
  if(p.buildingPermit!=='mall'||!room||roomType(room.type)?.kind!=='business')return fail('Pilih unit usaha Menara Mall.');
  const employer={employer:p.id,room:roomKey(room),district:p.district};
  if(state.openings.some(entry=>entry.employer===p.id&&entry.room===employer.room))return fail('Unit ini sudah memiliki lowongan terbuka.');
  const {min,max}=jobSalaryRange(room);
  if(!numberIn(op.salary,min,max)||!numberIn(op.slots,1,vacancy(w,{...employer,salary:min},now)))return fail('Periksa jumlah posisi kosong dan rentang gaji.');
  state.openings.push({...employer,id:state.next++,slots:op.slots,salary:op.salary});
  return ok;
 }
 const opening=state.openings.find(entry=>entry.id===op.listing&&entry.district===p.district);
 if(!opening)return fail('Lowongan ini sudah ditutup.');
 if(op.action==='closeJob'){
  if(opening.employer!==p.id)return fail('Pilih lowongan milik gedungmu.');
  closeOpening(state,opening,notify);
  return ok;
 }
 if(op.action==='withdrawJob'){
  const match=state.applications.find(a=>a.resident===person?.id&&a.origin===p.id&&a.listing===opening.id);
  if(!match)return fail('Lamaran ini sudah ditutup.');
  state.applications=state.applications.filter(a=>a!==match);
  return ok;
 }
 if(op.action==='applyJob'){
  if(p.buildingPermit!=='housing'||!person||blocked(p.id,opening.employer))return fail('Pilih penghuni dan lowongan di distrik ini.');
  if(upcoming(state,person.id,now)||state.applications.some(a=>a.resident===person.id))return fail('Penghuni sudah memiliki lamaran atau penempatan terjadwal.');
  const employer=member(w,opening.employer),unit=roomAtKey(employer,opening.room);
  if(!employer||!unit||temporaryClosure(employer,unit,now)||vacancy(w,opening,now)<1)return fail('Posisi sedang tidak tersedia.');
  if(op.expectedLocal!==opening.salary||p.game.local<opening.salary)return fail('Biaya penempatan setara satu hari gaji. Periksa saldo dan tawaran.');
  if(state.hires.some(h=>h.resident===person.id&&h.employer===employer.id&&h.room===opening.room))return fail('Penghuni sudah memiliki pekerjaan di unit ini.');
  state.applications.push({resident:person.id,origin:p.id,listing:opening.id});
  return ok;
 }
 if(op.action!=='decideJob'||opening.employer!==p.id)return fail('Pilih pelamar dari lowongan milik gedungmu.');
 const applicant=state.applications.find(a=>a.listing===opening.id&&a.resident===op.resident);
 if(!applicant)return fail('Lamaran ini sudah tidak tersedia.');
 const origin=member(w,applicant.origin);
 if(op.accept===false){
  state.applications=state.applications.filter(a=>a!==applicant);
  if(origin)notify(origin.id,'Lamaran kerja ditutup oleh pemilik toko.');
  return ok;
 }
 const unit=roomAtKey(p,opening.room);
 if(op.accept!==true||!origin||!resident(origin,applicant.resident)||blocked(p.id,origin.id)||!unit||temporaryClosure(p,unit,now)||
  vacancy(w,opening,now)<1||upcoming(state,applicant.resident,now))return fail('Pelamar atau posisi ini sudah tidak tersedia.');
 if(origin.game.local<opening.salary)return fail('Saldo biaya penempatan gedung pelamar belum cukup.');
 if(p.game.local<opening.salary)return fail('Siapkan saldo untuk membayar satu hari gaji.');
 origin.game.local-=opening.salary;
 state.hires.push({...applicant,employer:p.id,room:opening.room,district:p.district,salary:opening.salary,startsAt:next});
 state.applications=state.applications.filter(a=>a!==applicant);
 notify(origin.id,`Lamaran diterima di ${roomType(unit.type)!.name}. Penghuni mulai bekerja pada pergantian hari.`);
 if(--opening.slots===0)closeOpening(state,opening,notify);
 return ok;
}

function closeOpening(state:DistrictJobs,opening:Opening,notify:Notice){
 state.openings=state.openings.filter(entry=>entry!==opening);
 for(const application of state.applications.filter(a=>a.listing===opening.id))
  notify(application.origin,'Lowongan ditutup. Penghuni dapat memilih pekerjaan lain.');
 state.applications=state.applications.filter(a=>a.listing!==opening.id);
}

export function reconcileJobs(w:World,district:number,at:number,notify:Notice){
 const state=w.districtJobs;
 if(!state)return;
 if(state.displaced)state.displaced=state.displaced.filter(entry=>{
  if(entry.district!==district)return true;
  const placement=entry.placement;
  if(placement&&placement.startsAt<=at){
   const target=member(w,placement.owner),room=roomAtKey(target,placement.lease.home);
   if(target&&room&&housingSpace(target,room,at)>0){
    if(entry.person.life){
     entry.person.life.renewal=target.economy.day+1+LEASE_DAYS;
     entry.person.life.renewalAt=at+LEASE_TERM_MS;
     entry.person.life.tenancyStartedAt=at;
    }
    moveResident(target,entry.person,room,placement.lease);
    for(const hire of state.hires)if(hire.resident===entry.person.id)hire.origin=target.id;
    notify(target.id,'Penghuni relokasi telah pindah dan mempertahankan pekerjaannya.');
    return false;
   }
   delete entry.placement;
  }
  return entry.expiresAt>at;
 });
 for(const p of w.members)if(p.district===district)for(const person of p.economy.people?.residents??[]){
  const training=person.career?.training;
  if(training&&training.endsAt<=at){
   person.career!.profession=training.profession;
   delete person.career!.training;
   notify(p.id,'Pelatihan karier selesai. Penghuni dapat memakai keterampilannya di Bursa Kerja.');
  }
 }
 for(const opening of state.openings.slice())if(opening.district===district&&!roomAtKey(member(w,opening.employer),opening.room))closeOpening(state,opening,notify);
 const openings=new Set(state.openings.map(o=>o.id));
 state.applications=state.applications.filter(a=>openings.has(a.listing)&&!!resident(member(w,a.origin),a.resident));
 const current=new Set<string>();
 state.hires=state.hires.slice().sort(startsOrder).filter(h=>{
  if(h.district!==district)return true;
  const origin=member(w,h.origin);
  if(!resident(origin,h.resident)&&!state.displaced?.some(entry=>entry.person.id===h.resident)){
   if(member(w,h.employer))notify(h.employer,'Seorang pegawai meninggalkan distrik. Slot kerjanya kembali kosong.');
   return false;
  }
  const employer=member(w,h.employer),room=roomAtKey(employer,h.room);
  if(!employer||!room){
   if(origin&&h.startsAt>at)origin.game.local+=h.salary;
   notify(h.origin,h.startsAt>at?'Penempatan batal karena tempat kerja tutup.':'Penghuni kehilangan pekerjaan karena tempat kerja tutup permanen.');
   return false;
  }
  if(h.startsAt>at)return true;
  if(current.has(h.resident))return false;
  current.add(h.resident);
  if(temporaryClosure(employer,room,at))h.pausedAt??=at;
  else delete h.pausedAt;
  return true;
 });
}

export function plannedJobs(w:World,p:Member,at:number):JobStaffPlan|undefined{
 const state=w.districtJobs;
 if(!state)return;
 const hires=state.hires.filter(h=>h.district===p.district&&h.startsAt<=at).sort(startsOrder);
 const unique=new Map<string,Hire>();
 for(const h of hires)if(!unique.has(h.resident))unique.set(h.resident,h);
 const shops:JobStaffPlan['shops']={};
 for(const h of unique.values())if(h.employer===p.id&&roomAtKey(p,h.room)){
  const room=shops[h.room]??={reserved:0,hires:[]};
  if(state.displaced?.some(entry=>entry.person.id===h.resident))room.reserved++;
  else if(h.leadAt!==undefined&&h.leadAt<=at)room.hires.push({resident:h.resident,salary:leadSalary(h.salary),lead:true});
  else room.hires.push({resident:h.resident,salary:h.salary});
 }
 for(const entry of state.openings)if(entry.employer===p.id){
  const shop=shops[entry.room]??={reserved:0,hires:[]};
  shop.reserved+=entry.slots;
 }
 return {shops,held:[...unique.keys()]};
}

export function jobMarketView(w:World,p:Member,at:number,blocked:Blocked){
 const state=w.districtJobs;
 const snapshots=new Map<string,Snapshot>();
 const inspect=(member:Member)=>{
  let value=snapshots.get(member.id);
  if(!value){value=simulate(member.game.building,member.management,member.economy.activity,at);snapshots.set(member.id,value);}
  return value;
 };
 const openings=(state?.openings??[]).flatMap(entry=>{
  const employer=member(w,entry.employer),room=roomAtKey(employer,entry.room);
  if(entry.district!==p.district||!employer||!room||blocked(p.id,employer.id)||p.buildingPermit==='mall'&&employer.id!==p.id)return [];
  const applications=(state?.applications??[]).flatMap(a=>{
   if(a.listing!==entry.id||(p.id!==entry.employer&&p.id!==a.origin)||blocked(p.id,a.origin))return [];
   const origin=member(w,a.origin),person=resident(origin,a.resident);
   return origin&&person?[{resident:a.resident,origin:origin.identity.name,profession:professionOf(person)}]:[];
  });
  return [{id:entry.id,room,employer:employer.identity.name,salary:entry.salary,slots:Math.min(entry.slots,vacancy(w,entry,at,inspect(employer))),
   active:!temporaryClosure(employer,room,at,inspect(employer)),applications}];
 });
 const hires=(state?.hires??[]).filter(h=>h.origin===p.id||h.employer===p.id).flatMap(h=>{
  const employer=member(w,h.employer),room=roomAtKey(employer,h.room);
  if(!employer||!room)return [];
  const status=h.startsAt>at?'scheduled':temporaryClosure(employer,room,at,inspect(employer))?'paused':'working';
  const lead=h.leadAt!==undefined&&h.leadAt<=at;
  const origin=member(w,h.origin);
  const xp=origin?.community?.residents[h.resident]?.xp??resident(origin,h.resident)?.career?.experience??0;
  const promotion=status==='working'&&!blocked(h.employer,h.origin)?promotionOffer(w,p,h,at):undefined;
  return [{resident:h.resident,room,employer:employer.identity.name,owned:h.employer===p.id,listing:h.listing,
   salary:lead?leadSalary(h.salary):h.salary,lead,promotion,xp,
   nextSalary:!lead&&h.leadAt!==undefined?leadSalary(h.salary):undefined,status,
   seeking:status==='paused'&&h.pausedAt!==undefined&&at-h.pausedAt>=2*DAY}];
 });
 const units=p.buildingPermit==='mall'?p.game.building.rooms.flatMap(room=>{
  if(roomType(room.type)?.kind!=='business')return [];
  const key=roomKey(room);
  return [{room,range:jobSalaryRange(room),slots:vacancy(w,{employer:p.id,room:key,district:p.district,salary:0},at,inspect(p)),
   hasOpening:openings.some(entry=>roomKey(entry.room)===key)}];
 }):[];
 const relocations=p.buildingPermit==='housing'?(state?.displaced??[]).filter(entry=>entry.district===p.district&&entry.expiresAt>at&&
  !blocked(p.id,entry.origin)&&(!entry.placement||entry.placement.owner===p.id)).map(entry=>({
  resident:entry.person.id,profession:professionOf(entry.person),scheduled:!!entry.placement,
 })):[];
 const relocationUnits=relocations.some(entry=>!entry.scheduled)?p.game.building.rooms.flatMap(room=>{
  const slots=housingSpace(p,room,at,inspect(p))-(state?.displaced?.filter(entry=>entry.placement?.owner===p.id&&entry.placement.lease.home===roomKey(room)).length??0);
  return slots>0?[{room,rent:price(p.economy,p.management,room)}]:[];
 }):[];
 return {openings,hires,units,relocations,relocationUnits};
}
export type JobMarketView=ReturnType<typeof jobMarketView>;
export const postableJobUnits=(market:JobMarketView|undefined)=>market?.units.filter(unit=>unit.slots>0&&!unit.hasOpening)??[];

export function notifyRemovedWorkplace(w:World,p:Member,room:Room,notify:Notice){
 if(roomType(room.type)?.kind!=='business')return;
 const key=roomKey(room);
 const staff=new Set(p.economy.people?.staff[key]??[]);
 for(const hire of w.districtJobs?.hires??[])if(hire.employer===p.id&&hire.room===key)staff.delete(hire.resident);
 if(!staff.size)return;
 for(const owner of w.members)if(owner.district===p.district&&owner.buildingPermit==='housing'&&owner.status==='active'){
  const count=owner.economy.people?.residents.filter(person=>staff.has(person.id)).length??0;
  if(count)notify(owner.id,`${count} penghuni kehilangan pekerjaan karena ${roomType(room.type)!.name} tutup permanen.`);
 }
}

export function relocateEmployedResidents(w:World,p:Member,room:Room,at:number,notify:Notice){
 const economy=p.economy,home=roomKey(room),people=economy.people;
 if(!people||!w.districtJobs)return;
 const employed=new Set(w.districtJobs.hires.filter(h=>h.origin===p.id).map(h=>h.resident));
 const snapshot=simulate(p.game.building,p.management,economy.activity,at);
 for(const person of people.residents.filter(person=>person.home===home&&employed.has(person.id))){
  const available=p.game.building.rooms.find(unit=>{
   const type=roomType(unit.type),key=roomKey(unit),status=snapshot.rooms.get(key);
   const reserved=economy.housingApplications?.[key]?.filter(entry=>entry.accepted).length??0;
   const used=(economy.residents[key]??[]).reduce((sum,n)=>sum+n,0)+reserved;
   return type?.kind==='housing'&&status?.active&&used<housingCapacity(type,status.level);
  });
  if(available&&person.life&&economy.residents[home]?.[person.life.class]){
   const next=roomKey(available),policy=housingPolicyAt(p.management.housingPolicy,economy.day+1);
   const lease=person.lease?{...person.lease,home:next}:leaseOffer(next,price(economy,p.management,available),policy,wifiLevel(policy,p.research.housingWifi??0));
   economy.residents[home][person.life.class]--;
   moveResident(p,person,available,lease);
   notify(p.id,'Penghuni pindah ke unit kosong di gedungmu dan mempertahankan pekerjaannya.');
  }else{
   // Keep the two career milestones when the old tower removes its community record.
   const displaced=structuredClone(person),bio=p.community?.residents[person.id];
   if(bio)displaced.career={...displaced.career,experience:bio.xp,graduate:bio.graduate};
   (w.districtJobs.displaced??=[]).push({person:displaced,origin:p.id,district:p.district,expiresAt:at+2*(economy.dayLengthMs??DAY)});
   people.residents=people.residents.filter(entry=>entry!==person);
   notify(p.id,'Penghuni mencari hunian pengganti di distrik. Posisi kerjanya dicadangkan sementara.');
  }
 }
}
