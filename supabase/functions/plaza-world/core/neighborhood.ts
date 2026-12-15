import type {Member,World} from './world.ts';
import type {Report,RoomDay} from './economy.ts';
import type {Result} from './building.ts';
import {districtWeather} from './district-weather.ts';
import {SENIOR_XP} from './resident-career.ts';
import {DAY} from './day-clock.ts';
import {roomType} from './catalog.ts';
import {merchandise} from './resources.ts';
import {roomKey} from './management.ts';
import {roomProfile,type MarketGroup} from './room-profile.ts';
import {personSeed,residentName,type Resident} from './people.ts';

const events=[
 ['Hari gajian','shopping'],['Akhir pekan','leisure'],['Tahun ajaran baru','daily'],
 ['Festival distrik','food'],['Liburan','services'],['Pekan olahraga','health'],['Wisata premium','luxury']
] as const;
export function districtCalendar(district:number,end:number,length=DAY){
 const index=Math.floor((end-1)/DAY)+district*3;
 const phase=((index%7)+7)%7;
 const n=((Math.floor(index/7)%events.length)+events.length)%events.length;
 const [name,group]=events[n],upcoming=phase<5?n:(n+1)%events.length;
 const untilFestival=(3*7+5-index%49+49)%49;
 const rainy=districtWeather(district,end-length/2).rain>.2;
 return {name:phase>=5?name:'Hari biasa',group:phase>=5?group:undefined,rainy,
  festivalIn:phase>=5&&name==='Festival distrik'?0:untilFestival,next:events[upcoming][0],inDays:phase<5?5-phase:12-phase,festival:phase>=5&&name==='Festival distrik'};
}
export type NeighborhoodEffects={comfort:number;visits:number;trend?:MarketGroup;rainy:boolean;
 households:Record<string,{partner:string;family:boolean}>;staff:Record<number,number>;shops:Record<string,{appeal:number}>};
type Story={day:number;text:string};
type Biography={days:number;energy:number;joy:number;bond:number;xp:number;employed:boolean;graduate:boolean;
 savings:boolean;supported?:boolean;friend?:string;socialDays:number;partner?:boolean;family?:boolean;favorite?:string;product?:string;goal:string};
type Favorite={shop:string;product:string};
type Shop={popularity:number;regulars:number;buyers:Record<number,{last:number;days:number}>;skill:number};
type RequestKind='welcome'|'rest'|'study'|'serve'|'variety'|'crew';
type Errand={id:number;kind:RequestKind;name:string;resident?:string;accepted?:boolean;later?:number;progress:number};
export type Community={at:number;firstSuccess:boolean;stars:number;next:string;stories:Story[];
 residents:Record<string,Biography>;shops:Record<string,Shop>;staff:Record<number,number>;
 request?:Errand;offerAt:number;boostUntil:number;partnerUntil:number};
export const requests:Record<RequestKind,{speech:string;goal:string;target:number}>={
 welcome:{speech:'Ada teman yang juga mencari tempat tinggal. Boleh saya ajak melihat-lihat?',goal:'Tampung 2 penghuni',target:2},
 rest:{speech:'Akhir-akhir ini saya susah beristirahat. Bisa bantu kami merasa lebih nyaman?',goal:'Rata-rata kebahagiaan 75',target:75},
 study:{speech:'Boleh kami belajar bersama sepulang kuliah?',goal:'Aktifkan pojok studi, baca, atau perpustakaan',target:1},
 serve:{speech:'Teman-teman ingin mampir. Bisakah kami semua dilayani hari ini?',goal:'Selesaikan 5 penjualan',target:5},
 variety:{speech:'Kami ingin singgah di dua gerai dalam sekali jalan.',goal:'Catat penjualan di 2 gerai',target:2},
 crew:{speech:'Ada yang sedang mencari kerja di sekitar sini. Bisa beri mereka kesempatan?',goal:'Pekerjakan 1 warga di gerai',target:1},
};
const cap=(n:number)=>Math.max(0,Math.min(100,Math.round(n)));
const values=Object.values;
export function districtDemand(effects:NeighborhoodEffects|undefined,key:string,group:MarketGroup){
 if(!effects)return 1;
 return 1+(effects.shops[key]?.appeal??0)+(effects.trend===group ? .3 : 0)
  +(effects.rainy&&(group==='food'||group==='leisure') ? .15 : 0);
}
const active=(p:Member)=>p.status==='active'&&!p.economy.bankrupt&&!!p.buildingPermit;
function story(p:Member,c:Community,text:string){
 c.stories.unshift({day:p.economy.day,text});
 c.stories.length=Math.min(c.stories.length,10);
}
export function rememberBuyer(day:RoomDay,id:string){
 const buyers=day.customers??=[],token=personSeed(id);
 if(buyers.length<48&&!buyers.includes(token))buyers.push(token);
}
function cooperation(w:World,district:number,at:number){
 const members=new Map(w.members.filter(p=>p.district===district&&active(p)).map(p=>[p.id,p]));
 const people=new Set<string>(),partners=new Set<string>();
 for(const h of w.districtJobs?.hires??[]){
  if(h.district!==district||h.pausedAt!==undefined||h.startsAt>at||people.has(h.resident)||
   members.get(h.origin)?.buildingPermit!=='housing'||members.get(h.employer)?.buildingPermit!=='mall')continue;
  people.add(h.resident);partners.add(h.origin);partners.add(h.employer);
 }
 return {count:people.size,partners};
}
export function neighborhoodView(w:World,p:Member){
 const d=w.districts[p.district],jobs=cooperation(w,p.district,d.nextAt-(d.dayLengthMs??DAY));
 const {comfort,visits}=neighborhoodEffects(p,d);
 return {calendar:districtCalendar(p.district,d.nextAt,d.dayLengthMs),jobs:jobs.count,partner:jobs.partners.has(p.id),
  festivalUntil:d.festivalUntil,effects:{comfort,visits}};
}
export const householdComfort=(family:boolean)=>family?8:4;
export function householdLinks(people:Resident[],residents:Community['residents']){
 const links:NeighborhoodEffects['households']={};
 const homes=new Map(people.map(person=>[person.id,person.home]));
 for(const {id,home} of people){
  const bio=residents[id],other=bio?.friend;
  if(!other||!bio.partner||homes.get(other)!==home)continue;
  const mate=residents[other];
  if(mate?.partner&&mate.friend===id)links[id]={partner:other,family:!!(bio.family&&mate.family)};
 }
 return links;
}
export function neighborhoodEffects(p:Member,d:World['districts'][number]):NeighborhoodEffects{
 const calendar=districtCalendar(p.district,d.nextAt,d.dayLengthMs),c=p.community;
 const bonus=Number((d.festivalUntil??0)>=d.nextAt)+Number((c?.partnerUntil??0)>=d.nextAt)
  +2*Number((c?.boostUntil??0)>=p.economy.day+1);
 const shops:NeighborhoodEffects['shops']={};
 for(const [key,s] of Object.entries(c?.shops??{})){
  shops[key]={appeal:Math.min(.2,s.popularity/1000+s.regulars*.02)};
 }
 const households=householdLinks(p.economy.people?.residents??[],c?.residents??{});
 return {shops,households,staff:c?.staff??{},trend:calendar.group,rainy:calendar.rainy,
  visits:bonus+Number(!!calendar.group),comfort:bonus+Number(calendar.group==='health'||calendar.group==='daily')};
}
export function requestAction(p:Member,op:Record<string,unknown>):Result{
 const c=p.community,r=c?.request;
 if(!active(p)||!c||!r||op.id!==r.id||(r.later??0)>p.economy.day)return {ok:false,reason:'Permintaan sudah berubah.'};
 if(op.choice==='accept'&&!r.accepted)r.accepted=true;
 else if(op.choice==='later'&&!r.accepted)r.later=p.economy.day+1;
 else if(op.choice==='skip'){delete c.request;c.offerAt=p.economy.day+3;}
 else return {ok:false,reason:'Pilihan sudah berubah.'};
 return {ok:true};
}
export function teamSkill(staff:Record<number,number>|undefined,crew:string[]=[]){
 if(!crew.length||!staff)return 0;
 return Math.floor(crew.reduce((n,id)=>n+(staff[personSeed(id)]??0),0)/crew.length/2);
}
function updateShops(p:Member,c:Community,r:Report,favorites:Map<number,Favorite>){
 const shops:Community['shops']={},staff:Community['staff']={};
 for(const room of p.game.building.rooms){
  const key=roomKey(room),day=r.rooms[key],type=roomType(room.type);
  if(!day||type?.kind!=='business'||roomProfile(type).office)continue;
  const old=c.shops[key],buyers:Shop['buyers']={};
  for(const token of day.customers??[]){
   const prior=old?.buyers[token];
   buyers[token]={last:r.day,days:prior&&prior.last>r.day-8?prior.days+1:1};
  }
  let retained=Object.keys(buyers).length;
  for(const [key,b] of Object.entries(old?.buyers??{})){
   if(retained>=48)break;
   if(b.last>r.day-7&&!buyers[+key]){buyers[+key]=b;retained++;}
  }
  const regulars=values(buyers).filter(b=>b.days>=2).length;
  for(const token of day.customers??[])if(buyers[token].days>=2&&!favorites.has(token)){
   const goods=merchandise(type.id);
   const product=goods?.dishMenu?goods.products[token%goods.products.length]?.label:
    ({drink:'Minuman',bakery:'Roti',fresh:'Buah',grocery:'Sembako',fashion:'Busana'} as Record<string,string>)[roomProfile(type).key];
   favorites.set(token,{shop:type.name,product:product??roomProfile(type).label});
  }
  const crew=(p.economy.people?.staff[key]??[]).slice(0,day.staff);
  for(const id of crew){
   const token=personSeed(id);
   staff[token]=Math.min(20,(c.staff[token]??0)+Number(day.sold>0));
   if(staff[token]===5&&c.staff[token]===4)story(p,c,residentName(id)+' makin terampil di '+type.name+'.');
  }
  const skill=teamSkill(staff,crew);
  const popularity=cap((old?.popularity??0)*.85+Math.min(12,day.sold*2)+Math.min(3,regulars));
  shops[key]={regulars,buyers,skill,popularity};
  if(regulars&&!old?.regulars)story(p,c,type.name+' kini punya pelanggan tetap.');
 }
 c.shops=shops;c.staff=staff;
}
function updateResidents(p:Member,c:Community,people:Resident[],workers:Set<string>,favorites:Map<number,Favorite>){
 const records:Community['residents']={};
 const byHome=new Map<string,Resident[]>();
 for(const person of people){
  const list=byHome.get(person.home)??[];list.push(person);byHome.set(person.home,list);
 }
 // Keep existing couples together even if a move-in changes the order of residents.
 const couples=new Map<string,Resident>();
 for(const group of byHome.values()){
  const candidates=group.filter(x=>x.life?.profile==='family');
  const pair=(a:Resident,b:Resident)=>{couples.set(a.id,b);couples.set(b.id,a);};
  for(const person of candidates){
   const previous=c.residents[person.id];
   const mate=candidates.find(x=>x.id===previous?.friend&&c.residents[x.id]?.friend===person.id);
   if(mate)pair(person,mate);
  }
  const remaining=candidates.filter(x=>!couples.has(x.id));
  for(let i=1;i<remaining.length;i+=2)pair(remaining[i-1],remaining[i]);
 }
 for(const person of people){
  const {id,life,finance}=person,old=c.residents[id],name=residentName(id),days=(old?.days??0)+1;
  const employed=workers.has(id),student=life?.profile==='student';
  const joy=cap(life?.satisfaction??50),energy=cap((old?.energy??70)*.6+joy*.4+(employed?-4:6)-(life?.complaints?8:0));
  const bond=cap((old?.bond??0)+(joy>=70?6:joy<45?-8:1));
  const xp=(old?.xp??person.career?.experience??0)+Number(employed&&energy>=35);
  const graduate=!!old?.graduate||!!person.career?.graduate||student&&days>=7&&joy>=65;
  const savings=!!old?.savings||!!finance&&finance.salary>0&&finance.bank>=finance.salary*3&&!finance.arrears;
  const companion=couples.get(id);
  const friend=companion?.id??byHome.get(person.home)?.find(x=>x.id!==id)?.id;
  const prior=friend&&old?.friend===friend?old:undefined;
  const socialDays=(prior?.socialDays??0)+Number(!!friend&&joy>=65&&(companion?.life?.satisfaction??65)>=65);
  const partner=!!companion&&(!!prior?.partner||socialDays>=14);
  const family=partner&&(!!prior?.family||socialDays>=28&&bond>=80);
  const pick=favorites.get(personSeed(id));
  const favorite=pick?.shop??old?.favorite,product=pick?.product??old?.product;
  const goal=student&&!graduate?'Lulus kuliah':!employed?'Cari kerja di distrik':!savings?'Tabung 3 kali gaji':xp<SENIOR_XP?'Menjadi pegawai senior':'Menetap dengan nyaman';
  records[id]={days,joy,energy,bond,xp,employed,graduate,savings,supported:!!finance?.familyReceived,friend,socialDays,partner,family,favorite,product,goal};
  const tell=(text:string)=>story(p,c,name+' '+text);
  if(!old)tell('pindah masuk.');
  if(graduate&&!old?.graduate&&!person.career?.graduate)tell('lulus kuliah!');
  if(employed&&!old?.employed)tell(xp<=1?'mulai bekerja di distrik.':'kembali bekerja di distrik.');
  if(!employed&&old?.employed)tell('selesai bertugas dan mencari pekerjaan baru.');
  if(xp===SENIOR_XP&&old?.xp===SENIOR_XP-1)tell('naik menjadi pegawai senior.');
  if(finance?.familyReceived&&!old?.supported)tell('mendapat bantuan biaya hunian dari keluarga.');
  if(savings&&!old?.savings)tell('berhasil menabung tiga kali gaji.');
  if(friend&&socialDays===4&&prior?.socialDays!==4)tell('berteman dengan '+residentName(friend)+'.');
  if(friend&&id<friend&&partner&&!old?.partner)tell('dan '+residentName(friend)+' kini berpasangan.');
  if(friend&&id<friend&&family&&!old?.family)tell('dan '+residentName(friend)+' membentuk keluarga.');
  if(favorite&&favorite!==old?.favorite)tell('jadi langganan '+favorite+'.');
  if(bond>=80&&(old?.bond??0)<80)tell('merasa gedung ini sudah seperti rumah sendiri.');
 }
 c.residents=records;
}
function assess(p:Member,c:Community,r:Report){
 const people=values(c.residents),shops=values(c.shops),days=values(r.rooms);
 const joy=people.length?Math.round(people.reduce((n,x)=>n+x.joy,0)/people.length):0;
 const sold=days.reduce((n,d)=>n+(d.mall?d.sold:0),0),outlets=days.filter(d=>d.mall&&d.sold>0).length;
 const crew=days.reduce((n,d)=>n+(d.mall?d.staff:0),0);
 const study=p.game.building.rooms.some(room=>/studi|pojok_baca|perpustakaan/.test(room.type)&&roomType(room.type)?.kind==='relaxation'&&!!r.rooms[roomKey(room)]?.activity);
 const housing=p.buildingPermit==='housing';
 c.firstSuccess ||= housing?people.length>0:sold>0;
 const regulars=new Set(shops.flatMap(shop=>Object.keys(shop.buyers).filter(id=>shop.buyers[+id].days>=2))).size;
 const steps:[boolean,string][]=housing?[
  [people.length>=2,'2 penghuni'],[joy>=70,'Kebahagiaan rata-rata 70'],[people.some(x=>x.bond>=60),'1 penghuni dengan keterikatan 60'],
  [people.length>=5&&joy>=80&&r.net>=0,'5 penghuni, kebahagiaan 80 dan impas']
 ]:[[sold>=5,'5 penjualan sehari'],[outlets>=2,'2 gerai menghasilkan penjualan'],[regulars>=2,'2 pelanggan tetap'],
  [shops.some(s=>s.popularity>=65)&&r.net>=0,'Popularitas gerai 65 dan impas']];
 const previous=c.stars,missing=steps.findIndex(([ok])=>!ok);
 c.stars=missing<0?5:missing+1;c.next=steps[missing]?.[1]??'Pertahankan mutu gedung';
 if(c.stars>previous)story(p,c,'Gedung meraih '+c.stars+' bintang!');
 const progress={welcome:people.length,rest:joy,study:Number(study),serve:sold,variety:outlets,crew};
 if(c.request?.resident&&!c.residents[c.request.resident]){
  delete c.request;c.offerAt=r.day+1;
 }
 if(!c.request&&r.day>=c.offerAt&&(housing?people.length:outlets)){
  const options:RequestKind[]=housing?['welcome','rest',...(people.some(x=>x.graduate)||people.length>=4?['study' as const]:[])]
   :['serve','variety','crew'];
  const kind=options[(Math.floor(r.day/3)+p.district)%options.length];
  const resident=housing?Object.keys(c.residents)[(r.day+p.district)%people.length]:undefined;
  c.request={id:r.day,kind,resident,progress:progress[kind],name:resident?residentName(resident):'Pengelola gerai'};
 }
 const q=c.request;
 if(q){
  q.progress=progress[q.kind];
  if(q.accepted&&q.progress>=requests[q.kind].target){
   c.boostUntil=r.day+3;c.offerAt=r.day+4;delete c.request;
   story(p,c,'Permintaan terpenuhi! '+(housing?'Kenyamanan +2':'Undangan +2')+' selama 3 hari.');
  }
 }
}
export function settleNeighborhood(w:World,district:number,participants:Member[],at:number){
 const d=w.districts[district],jobs=cooperation(w,district,at-1),calendar=districtCalendar(district,at,d.dayLengthMs);
 const fresh=participants.filter(p=>active(p)&&p.economy.report?.at===at&&(p.community?.at??-1)<at);
 if(!fresh.length)return;
 const celebrate=calendar.festival&&jobs.count>=5&&(d.festivalUntil??0)<at;
 if(celebrate)d.festivalUntil=at+3*DAY;
 const workers=new Set<string>(),favorites=new Map<number,Favorite>();
 for(const p of fresh){
  const c=p.community??={at:0,firstSuccess:false,stars:1,next:'',stories:[],residents:{},shops:{},staff:{},offerAt:1,boostUntil:0,partnerUntil:0};
  c.at=at;
  if(celebrate){
   if(jobs.partners.has(p.id))c.partnerUntil=d.festivalUntil!;
   story(p,c,'Festival berhasil! '+(jobs.partners.has(p.id)?'Bonus mitra +2':'Bonus distrik +1')+' selama 3 hari.');
  }
  for(const crew of values(p.economy.people?.staff??{}))for(const id of crew)workers.add(id);
  updateShops(p,c,p.economy.report!,favorites);
 }
 for(const p of fresh){
  const c=p.community!;
  updateResidents(p,c,p.economy.people?.residents??[],workers,favorites);
  assess(p,c,p.economy.report!);
 }
}
