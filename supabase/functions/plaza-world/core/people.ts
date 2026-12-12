import {readHousingLease,type HousingLease} from './housing-policy.ts';
import type {Building,Result,Room} from './building.ts';
import {roomType} from './catalog.ts';
import {roomKey,simulate,type Management} from './management.ts';
import {mallOwnerOperates,mallPolicyAt} from './mall-policy.ts';
import {roomProfile} from './room-profile.ts';
import {readResidentFinance,type ResidentFinance} from './resident-finances.ts';
import {validCareer,type Career} from './resident-career.ts';
import {HOUSING_ISSUES,LEASE_DAYS,RESIDENT_PROFILES,residentProfile,type ResidentLife} from './tower-operations.ts';

export type Resident={id:string;home:string;finance?:ResidentFinance;lease?:HousingLease;life?:ResidentLife;career?:Career};
export type People={next:number;residents:Resident[];staff:Record<string,string[]>;manual:Record<string,string[]>};
type RoomTotals={staff:number;jobs:number};
export type PeopleMember={
 id?:string;joinedAt?:number;identity?:{name:string};game:{building:Building};management:Management;
 economy:{day?:number;residents:Record<string,number[]>;activity:Record<string,number>;people?:People;bankrupt:boolean;
  report?:{rooms:Record<string,RoomTotals>}|null;liveDay?:{report:{rooms:Record<string,RoomTotals>}}};
};
type Source={building:string;name:string;people:People};
type Candidate=Resident&{building:string};
export type ShopSlot={building:string;key:string;need:number;weight:number;reserved?:number;hires?:readonly string[]};
type CrewShop=ShopSlot&{staff:string[];target:number};

const buildingId=(member:PeopleMember,index=0)=>member.id??(index?'local-'+index:'local');
export function personSeed(id:string){
 let hash=2166136261;
 for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);
 return hash>>>0;
}
const givenNames=['Adi','Aksa','Arga','Ari','Ayu','Bima','Citra','Dara','Dewi','Dian','Farah','Gita','Hana','Indra','Intan','Jati','Kirana','Laras','Mira','Nara','Nisa','Putri','Raka','Rani','Ratri','Rina','Sari','Sena','Tari','Tio','Vina','Yoga'];
const surnames=['Anggraini','Anindita','Ardiansyah','Basri','Darmawan','Hartono','Hidayat','Kusuma','Lestari','Mahendra','Ningrum','Nugraha','Prasetya','Putra','Rahmawati','Santoso','Saputra','Siregar','Utami','Wibowo','Wijaya'];
export function residentName(id:string){
 const seed=personSeed(id);
 return givenNames[seed%givenNames.length]+' '+surnames[Math.floor(seed/givenNames.length)%surnames.length];
}

function residentState(member:PeopleMember,index=0):People{
 const {economy:e}=member,previous=e.people;
 const homes=member.game.building.rooms.filter(r=>roomType(r.type)?.kind==='housing').sort((a,b)=>a.f-b.f||a.x-b.x);
 const residentsByHome=new Map<string,Resident[]>();
 for(const person of previous?.residents??[]){
  const list=residentsByHome.get(person.home)??[];
  list.push(person);residentsByHome.set(person.home,list);
 }
 const residents:Resident[]=[],vacancies:{home:string;count:number}[]=[];
 let next=previous?.next??1;
 for(const room of homes){
  const home=roomKey(room),count=(e.residents[home]??[]).reduce((a,b)=>a+b,0);
  const old=residentsByHome.get(home)??[];
  const staying=old.splice(0,count);residents.push(...staying.map(person=>({...person})));
  if(count>staying.length)vacancies.push({home,count:count-staying.length});
 }
 const relocating=[...residentsByHome.values()].flat();
 let relocation=0;
 for(const {home,count} of vacancies)for(let i=0;i<count;i++){
  const previous=relocating[relocation++];
  const id=previous?.id??`${buildingId(member,index)}/${member.joinedAt??0}/${next++}`;
  residents.push({...previous,id,home});
 }
 const current=new Map<string,Resident[]>();
 for(const person of residents){
  const group=current.get(person.home)??[];
  group.push(person);current.set(person.home,group);
 }
 for(const room of homes){
  const home=roomKey(room);
  const remaining=[...(e.residents[home]??[0,0,0])];
  const group=(current.get(home)??[]).sort((a,b)=>personSeed(a.id)-personSeed(b.id)||a.id.localeCompare(b.id));
  const unassigned:Resident[]=[];
  for(const person of group){
   const cls=person.life?.class;
   if(cls!==undefined&&remaining[cls]>0)remaining[cls]--;
   else unassigned.push(person);
  }
  for(const person of unassigned){
   const cls=remaining.findIndex(count=>count>0) as 0|1|2;
   remaining[cls]--;
   const seed=personSeed(person.id);
   person.life={...(person.life??{profile:residentProfile(room.type,seed),renewal:(e.day??0)+1+seed%LEASE_DAYS,satisfaction:75,complaints:0}),class:cls};
  }
 }
 const shops=new Set(member.game.building.rooms.filter(r=>roomType(r.type)?.kind==='business').map(roomKey));
 const livePosts=(posts:People['staff']|undefined)=>Object.fromEntries(Object.entries(posts??{}).filter(([key])=>shops.has(key)));
 return {next,residents,staff:livePosts(previous?.staff),manual:livePosts(previous?.manual)};
}

export function initializePeople(member:PeopleMember,index=0){
 const economy=member.economy;
 if(economy.people?.residents.every(person=>person.life)||economy.bankrupt||!Object.values(economy.residents).some(counts=>counts.some(n=>n>0)))return;
 economy.people=residentState(member,index);
}

function sourcesFor(members:PeopleMember[]){
 return members.map((m,i):Source=>({building:buildingId(m,i),name:m.identity?.name??'Gedung sendiri',
  people:m.economy.bankrupt?{next:1,residents:[],staff:{},manual:{}}:residentState(m,i)}));
}
function roster(sources:Source[]){
 const residents=sources.flatMap(s=>s.people.residents.map(r=>({...r,building:s.building})));
 // Spread the existing 65% district labour pool across buildings.
 const ranked=sources.map(s=>({source:s,eligible:Math.floor(s.people.residents.length*.65),fraction:(s.people.residents.length*65)%100}))
  .sort((a,b)=>b.fraction-a.fraction||a.source.building.localeCompare(b.source.building));
 let remaining=Math.floor(residents.length*.65)-ranked.reduce((n,s)=>n+s.eligible,0);
 const eligible=new Map<string,Candidate>();
 const preferred=new Set(sources.flatMap(s=>Object.values(s.people.manual).flat()));
 const employed=new Set(sources.flatMap(s=>Object.values(s.people.staff).flat()));
 const priority=(person:Resident)=>(preferred.has(person.id)?8:employed.has(person.id)?4:0)+
  (person.life?RESIDENT_PROFILES[person.life.profile].work:0);
 const serial=(person:Resident)=>Number(person.id.split('/').at(-1));
 for(const {source,eligible:limit} of ranked){
  const people=source.people.residents.slice().sort((a,b)=>priority(b)-priority(a)||serial(a)-serial(b));
  const count=limit+(remaining>0?1:0);
  if(remaining>0)remaining--;
  for(const person of people.slice(0,count))eligible.set(person.id,{...person,building:source.building});
 }
 return {residents,eligible};
}

export function shopJobs(r:Room,capacityFactor:number){
 const type=roomType(r.type)!;
 return Math.round(type.width*roomProfile(type).staff*capacityFactor);
}

export function settlePeople(members:PeopleMember[],slots:ShopSlot[],allocate:(rooms:CrewShop[],remaining:number)=>void,held:ReadonlySet<string>=new Set()){
 const sources=sourcesFor(members),byBuilding=new Map(sources.map(s=>[s.building,s.people]));
 const {eligible,residents}=roster(sources);
 const current=new Set(residents.map(p=>p.id));
 const available=new Map(eligible);
 for(const id of held)available.delete(id);
 const contracted=new Set<string>();
 const shops:CrewShop[]=slots.map(slot=>{
  const staff=(slot.hires??[]).filter(id=>current.has(id)&&!contracted.has(id)).slice(0,slot.need);
  for(const id of staff){contracted.add(id);available.delete(id);}
  return {...slot,need:Math.max(staff.length,slot.need-(slot.reserved??0)),staff,target:staff.length};
 });
 for(const shop of shops){
  for(const id of byBuilding.get(shop.building)?.manual[shop.key]??[]){
   if(shop.staff.length>=shop.need)break;
   if(available.delete(id))shop.staff.push(id);
  }
 }
 for(const shop of shops)shop.target=shop.staff.length;
 allocate(shops,available.size);
 // Keep an existing colleague whenever there is room for them in today's allocation.
 for(const shop of shops){
  for(const id of byBuilding.get(shop.building)?.staff[shop.key]??[]){
   if(shop.staff.length>=shop.target)break;
   if(available.delete(id))shop.staff.push(id);
  }
 }
 const byOrigin=new Map<string,Set<string>>();
 for(const person of available.values()){
  const group=byOrigin.get(person.building)??new Set<string>();
  group.add(person.id);byOrigin.set(person.building,group);
 }
 for(const shop of shops)while(shop.staff.length<shop.target&&available.size){
  const id=byOrigin.get(shop.building)?.values().next().value??available.keys().next().value!;
  shop.staff.push(id);
  byOrigin.get(available.get(id)!.building)?.delete(id);
  available.delete(id);
 }
 for(const source of sources){
  source.people.staff={};
  for(const [key,ids] of Object.entries(source.people.manual)){
   const present=ids.filter(id=>current.has(id));
   if(present.length)source.people.manual[key]=present;
   else delete source.people.manual[key];
  }
 }
 for(const shop of shops)byBuilding.get(shop.building)!.staff[shop.key]=shop.staff;
 members.forEach((m,i)=>{if(!m.economy.bankrupt)m.economy.people=sources[i].people;});
 return shops;
}

function districtRoster(members:PeopleMember[]){
 const sources=sourcesFor(members),{residents,eligible}=roster(sources);
 const byId=new Map(residents.map(person=>[person.id,person]));
 const shops=members.flatMap((m,i)=>{
  if(m.economy.bankrupt)return [];
  const active=simulate(m.game.building,m.management,m.economy.activity).rooms;
  const report=m.economy.liveDay?.report??m.economy.report;
  const policy=mallPolicyAt(m.management.mallPolicy,(m.economy.day??0)+1,m.management.agencyOptOut);
  const {staff,manual}=sources[i].people;
  return m.game.building.rooms.flatMap(room=>{
   if(roomType(room.type)?.kind!=='business')return [];
   const key=roomKey(room),status=active.get(key)!;
   const need=mallOwnerOperates(m.game.building,key,policy)?0:shopJobs(room,status.capacityFactor);
   return [{key,room,building:sources[i].building,active:status.active,reason:status.reason,need,
    staff:staff[key]??[],manual:manual[key]??[],legacy:staff[key]===undefined?report?.rooms[key]?.staff??0:0}];
  });
 });
 const jobs=new Map<string,typeof shops[number]>();
 const reserved=new Map<string,typeof shops[number]>();
 const activeShops=shops.filter(shop=>shop.active);
 for(const shop of shops){
  shop.staff=shop.active?shop.staff.filter(id=>byId.has(id)&&!jobs.has(id)).slice(0,shop.need):[];
  for(const id of shop.staff)jobs.set(id,shop);
 }
 // Saves from before named rosters use published staff counts until the next daily allocation.
 const free=new Map([...eligible].filter(([id])=>!jobs.has(id)));
 for(const shop of activeShops)if(shop.legacy){
  for(const [id] of free){
   if(shop.staff.length>=Math.min(shop.legacy,shop.need))break;
   shop.staff.push(id);jobs.set(id,shop);free.delete(id);
  }
 }
 for(const shop of activeShops){
  shop.manual=shop.need?shop.manual.filter(id=>eligible.has(id)&&!reserved.has(id)&&(!jobs.has(id)||jobs.get(id)===shop)):[];
  for(const id of shop.manual)reserved.set(id,shop);
 }
 return {sources,residents,eligible,byId,shops,jobs,reserved};
}

export function peopleView(members:PeopleMember[],viewer:string,canRecruit:(building:string)=>boolean=()=>true){
 const {sources,residents,eligible,byId,shops,jobs,reserved}=districtRoster(members);
 const available=residents.filter(p=>eligible.has(p.id)&&!jobs.has(p.id)&&!reserved.has(p.id));
 const district=sources.map(s=>({id:s.building,name:s.name,population:s.people.residents.length,
  employed:s.people.residents.filter(p=>jobs.has(p.id)).length,available:available.filter(p=>p.building===s.building).length}));
 const publicPerson=({id,home,building}:Candidate)=>({id,home:building===viewer?home:'',building});
 const homeRooms=members.find(m=>buildingId(m)===viewer)?.game.building.rooms??[];
 const residentsHere=residents.filter(p=>p.building===viewer).map(p=>({
  ...p,eligible:eligible.has(p.id),
  job:jobs.has(p.id)?{building:jobs.get(p.id)!.building,room:jobs.get(p.id)!.room}:undefined,
  pending:reserved.has(p.id)&&!jobs.has(p.id),
 }));
 return {district,homes:homeRooms.filter(r=>roomType(r.type)?.kind==='housing'),residents:residentsHere,
  shops:shops.filter(shop=>shop.building===viewer).map(({legacy,...shop})=>({...shop,
   staff:shop.staff.map(id=>publicPerson(byId.get(id)!)),
   manual:shop.manual.flatMap(id=>{const person=byId.get(id);return person?[publicPerson(person)]:[];}),
  })),
  candidates:available.filter(p=>canRecruit(p.building)).map(publicPerson)};
}
export type PeopleView=ReturnType<typeof peopleView>;

export function peopleCommand(members:PeopleMember[],owner:PeopleMember,r:Room|undefined,op:Record<string,unknown>,canRecruit:(building:string)=>boolean=()=>true):Result{
 const no=(reason:string)=>({ok:false as const,reason});
 if(!r||owner.economy.bankrupt||roomType(r.type)?.kind!=='business')return no('Pilih toko yang tersedia.');
 const data=districtRoster(members),key=roomKey(r);
 const shop=data.shops.find(shop=>shop.key===key&&shop.building===buildingId(owner));
 if(!shop)return no('Toko tidak tersedia.');
 if(op.action==='resetShopStaff'){
  if(owner.economy.people)delete owner.economy.people.manual[key];
  return {ok:true};
 }
 const {resident:id}=op;
 if(typeof id!=='string')return no('Pilih penduduk yang tersedia.');
 const state=residentState(owner);
 if(op.action==='releaseShopStaff'){
  const remaining=(state.manual[key]??[]).filter(person=>person!==id);
  if(remaining.length)state.manual[key]=remaining;
  else delete state.manual[key];
 }else if(op.action==='assignShopStaff'){
  const person=data.eligible.get(id);
  if(!shop.active||!person||!canRecruit(person.building))return no('Toko atau penduduk ini sedang tidak tersedia.');
  if(data.jobs.has(id)&&data.jobs.get(id)!==shop||data.reserved.has(id)&&data.reserved.get(id)!==shop)
   return no('Penduduk ini sudah bekerja atau sudah dipilih untuk toko lain.');
  const manual=shop.manual;
  if(manual.includes(id))return {ok:true};
  if(manual.length>=shop.need)return no('Semua posisi sudah ditentukan manual. Lepas salah satu pilihan dulu.');
  state.manual[key]=[...manual,id];
 }else return no('Tindakan kepegawaian tidak dikenal.');
 owner.economy.people=state;
 return {ok:true};
}
export const PEOPLE_ACTIONS=['assignShopStaff','releaseShopStaff','resetShopStaff'];

export function readPeople(value:unknown):People{
 const data=value as Partial<People>|null;
 const object=(value:unknown)=>!!value&&typeof value==='object'&&!Array.isArray(value);
 const validId=(id:unknown)=>typeof id==='string'&&id.length>0&&id.length<=128;
 const validPosts=(posts:unknown)=>object(posts)&&Object.values(posts as Record<string,unknown>)
  .every(ids=>Array.isArray(ids)&&ids.every(validId)&&new Set(ids).size===ids.length);
 const validLife=(life:ResidentLife)=>!!life&&Object.hasOwn(RESIDENT_PROFILES,life.profile)&&[0,1,2].includes(life.class)&&
  [life.renewal,life.satisfaction,life.complaints].every(n=>Number.isSafeInteger(n)&&n>=0)&&life.satisfaction<=100&&
  (life.renewalAt===undefined||Number.isSafeInteger(life.renewalAt)&&life.renewalAt>0)&&
  (life.tenancyStartedAt===undefined||Number.isSafeInteger(life.tenancyStartedAt)&&life.tenancyStartedAt>=0)&&
  (life.mainIssue===undefined||Object.hasOwn(HOUSING_ISSUES,life.mainIssue))&&
  (life.history===undefined||Array.isArray(life.history)&&life.history.length<=5&&life.history.every(h=>h&&Number.isSafeInteger(h.day)&&h.day>=0&&
   Number.isSafeInteger(h.satisfaction)&&h.satisfaction>=0&&h.satisfaction<=100&&(h.issue===undefined||Object.hasOwn(HOUSING_ISSUES,h.issue))));
 if(!data||!Number.isSafeInteger(data.next)||typeof data.next!=='number'||data.next<1||!Array.isArray(data.residents)||
  data.residents.some(person=>!person||!validId(person.id)||typeof person.home!=='string'||person.finance!==undefined&&!readResidentFinance(person.finance)||
   person.life!==undefined&&!validLife(person.life)||person.lease!==undefined&&!readHousingLease(person.lease)||person.career!==undefined&&!validCareer(person.career))||
  new Set(data.residents.map(p=>p.id)).size!==data.residents.length||!validPosts(data.staff)||!validPosts(data.manual))
  throw Error('Data identitas penduduk tidak valid.');
 return data as People;
}
