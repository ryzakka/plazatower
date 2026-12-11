import {addRoom,addStructure,emptyBuilding,type Room} from './building.ts';
import {ALWAYS_OPEN,overlappingHours,type OperatingHours} from './building-hours.ts';
import type {BuildingPermit} from './building-permits.ts';
import {roomType} from './catalog.ts';
import type {PublicTower} from './competition.ts';
import {dayLength} from './day-clock.ts';
import type {MobilityRoom,MobilityRoute} from './district-mobility.ts';
import type {ExteriorSettings} from './exterior-catalog.ts';
import {CITY_STOP,BUS_TERMINAL,LEFT_TRANSIT_EDGE} from './facilities.ts';
import {facadeModule,type FacadeId} from './facade-catalog.ts';
import {facadeOnBuilding,readFacade,type FacadePlacement,type FacadeState} from './facade-modules.ts';
import {PORTRAITS,BACKGROUNDS} from './player-identity.ts';
import {housingCapacity,roomProfile} from './room-profile.ts';
import {stockCommodity} from './supply-chain.ts';

export const SAVANA_DISTRICT=3;
export const SAVANA_PLOT_COUNT=10;
type Unit=[x:number,id:string];
type Exterior=[x:number,f:number,id:FacadeId];
type Design={
 key:string;name:string;permit:BuildingPermit;color:string;emblem:string;
 heights:number[];lifts:number[];units:Record<number,Unit[]>;wall:FacadeId;facade:Exterior[];
 hours?:OperatingHours;brand?:string;billboard?:ExteriorSettings;bus?:boolean;
};
const designs:Design[]=[
 {
  key:'rempah',name:'Mal Pasar Rempah',permit:'mall',color:'#b67550',emblem:'✦',
  heights:[2,2,4,4,4,4,4,4,3,2,2,1],lifts:[3],hours:{start:7,hours:15},bus:true,
  units:{
   [-1]:[[0,'power'],[4,'water'],[6,'toko4_gudang_besar']],
   0:[[0,'entry'],[4,'restoran_spesialis_indonesia_besar'],[8,'util_loading_dock'],[10,'relax2_toilet_pria']],
   1:[[0,'toko2_toko_rempah'],[4,'restoran_spesialis_thailand_besar'],[8,'toko3_kafe_dan_bakeri']],
   2:[[4,'restoran_spesialis_tiongkok_besar']],3:[[4,'toko4_food_court']],
  },
  wall:'dinding-bata-terakota',facade:[[4,0,'kanopi-kain-2x1'],[6,0,'kanopi-kain-2x1'],[8,1,'balkon-tanaman-lebar-2x1'],[4,3,'kaca-rangka-perunggu-1x1']],
 },
 {
  key:'teknologi',name:'Galeri Teknologi Savana',permit:'mall',color:'#456b89',emblem:'◆',
  heights:[3,3,7,7,7,7,7,6,4,2],lifts:[3],hours:{start:10,hours:11},brand:'license_asus_rog',
  billboard:{model:'23_lampu_biru',slot:'facadeRight'},
  units:{
   [-1]:[[0,'power'],[4,'water'],[6,'toko2_gudang']],
   0:[[0,'entry'],[4,'license_asus_rog'],[8,'util_loading_dock']],
   1:[[0,'toko2_jasa_reparasi'],[4,'toko4_toko_elektronik']],
   2:[[0,'toko2_toko_ponsel'],[4,'toko3_toko_elektronik']],3:[[4,'toko2_toko_komputer'],[7,'relax2_lounge_vip']],
   4:[[4,'toko3_arena_arkade']],5:[[4,'toko2_toko_kamera']],6:[[4,'toko2_kedai_kopi']],
  },
  wall:'dinding-beton',facade:[[4,1,'kaca-atrium-emas-2x2'],[4,5,'kaca-pabrik-panoramik-3x1'],[3,6,'kaca-gelap-1x1'],[5,4,'lis-baja-keling-1x1'],[6,0,'lampu-tiga-tabung-1x1']],
 },
 {
  key:'arena',name:'Mal Arena Angin',permit:'mall',color:'#547858',emblem:'▲',
  heights:[1,2,3,5,5,5,5,4,4,3,2,1],lifts:[4],hours:{start:8,hours:15},
  units:{
   [-1]:[[0,'power'],[2,'water'],[6,'toko2_gudang']],
   0:[[0,'entry'],[5,'license_asics'],[9,'toko2_toko_sepatu'],[11,'toko1_toilet']],
   1:[[1,'toko3_pusat_kebugaran'],[5,'toko4_arena_arkade']],2:[[2,'toko2_kedai_jus'],[5,'toko4_bioskop']],
   3:[[5,'toko4_pusat_kebugaran']],4:[[5,'toko2_kedai_jus']],
  },
  brand:'license_asics',billboard:{model:'26_dua_tiang_emas',slot:'right'},
  wall:'dinding-logam-hijau',facade:[[5,3,'kaca-pabrik-panoramik-3x1'],[5,1,'kanopi-baja-gelombang-2x1'],[5,2,'lis-baja-keling-1x1'],[7,0,'lampu-sangkar-baja-1x1']],
 },
 {
  key:'arsa',name:'Paviliun Mode Arsa',permit:'mall',color:'#aa796a',emblem:'✧',
  heights:[2,6,6,6,6,6,5,3,2],lifts:[1],hours:{start:9,hours:12},brand:'license_gucci',
  billboard:{model:'20_mahkota_emas',slot:'facadeLeft'},
  units:{
   [-1]:[[2,'power'],[5,'water']],
   0:[[2,'entry'],[4,'license_gucci'],[8,'toko1_toilet']],
   1:[[2,'toko4_toko_pakaian'],[6,'toko2_toko_parfum']],2:[[2,'toko3_toko_kosmetik'],[5,'toko3_toko_aksesori']],
   3:[[2,'toko4_toko_perhiasan']],4:[[2,'toko4_toko_tas']],5:[[2,'toko3_salon_dan_spa']],
  },
  wall:'dinding-plester-gading',facade:[[0,0,'kaca-rangka-perunggu-1x1'],[3,0,'kaca-atrium-emas-2x2'],[3,0,'kanopi-kipas-art-deco-2x1'],[2,4,'lis-geometri-emas-3x1'],[4,2,'balkon-anggrek-emas-2x1'],[5,5,'kaca-lengkung-klasik-1x1']],
 },
 {
  key:'senja',name:'Mal Pelataran Senja',permit:'mall',color:'#805873',emblem:'☾',
  heights:[4,5,5,5,3,3,3,3,5,5,5,4,1],lifts:[3,8],hours:{start:14,hours:12},bus:true,
  units:{
   [-1]:[[0,'power'],[4,'water'],[9,'toko2_gudang']],
   0:[[0,'entry'],[4,'restoran_spesialis_prancis_besar'],[9,'paket_kedai_tengah_malam'],[11,'util_loading_dock']],
   1:[[0,'toko3_karaoke'],[4,'toko4_restoran_keluarga'],[9,'toko3_kedai_kopi']],
   2:[[0,'toko2_bioskop'],[4,'restoran_spesialis_tiongkok_besar'],[9,'toko2_karaoke']],
   3:[[0,'toko3_restoran_sushi'],[9,'toko3_restoran_ramen']],4:[[1,'toko2_kedai_teh'],[9,'toko2_kedai_kopi']],
  },
  wall:'dinding-bata-arang',facade:[[4,0,'kanopi-perunggu-2x1'],[1,3,'kaca-gelap-1x1'],[9,3,'kaca-lebar-2x1'],[9,1,'lampu-lentera-1x1'],[5,2,'lampu-bola-opal-1x1'],[10,0,'lampu-lentera-1x1']],
 },
 {
  key:'taman',name:'Apartemen Taman Angin',permit:'housing',color:'#648457',emblem:'❋',
  heights:[2,3,5,6,6,6,5,4,3,2],lifts:[3],hours:{start:7,hours:15},
  units:{
   [-1]:[[0,'power'],[4,'water']],
   0:[[0,'toko3_lobi_apartemen'],[4,'toko3_laundry'],[7,'toko2_ruang_tunggu'],[9,'toko1_atm']],
   1:[[0,'home2_tradisional'],[4,'toko4_apartemen_keluarga'],[8,'toko2_taman_dalam']],
   2:[[1,'home2_pasangan'],[4,'home4_indonesia']],3:[[4,'home3']],4:[[4,'home3_mewah']],5:[[4,'home2_feminin']],
  },
  wall:'dinding-ubin-giok',facade:[[0,1,'balkon-monstera-2x1'],[4,1,'balkon-tanaman-lebar-2x1'],[7,3,'balkon-lavender-1x1'],[6,4,'balkon-lavender-1x1'],[4,5,'balkon-anggrek-emas-2x1'],[5,2,'kaca-jalusi-tropis-1x1']],
 },
 {
  key:'puspa',name:'Menara Puspa',permit:'housing',color:'#c09c69',emblem:'✵',
  heights:[3,4,8,8,9,9,8,8,5,3],lifts:[4],
  units:{
   [-1]:[[0,'power'],[5,'water'],[8,'toko1_ruang_kelistrikan']],
   0:[[0,'toko4_lobi_apartemen'],[5,'toko2_ruang_tunggu'],[7,'toko2_atm_premium'],[9,'toko1_toilet']],
   1:[[1,'home3_privat'],[5,'home4_eksklusif']],2:[[1,'home3_mewah'],[5,'home4_bangsawan']],3:[[1,'home3_privat'],[5,'home4_jepang']],
   4:[[2,'home2_pasangan'],[5,'home4_eksklusif']],5:[[2,'home2_feminin'],[5,'home3_mewah']],
   6:[[2,'home2_gothic'],[5,'home3_privat']],7:[[2,'home2_pasangan'],[5,'home3_mewah']],8:[[5,'home_menengah']],
  },
  wall:'dinding-batu-kapur',facade:[[2,5,'kaca-vertikal-1x2'],[5,3,'kaca-lengkung-klasik-1x1'],[6,6,'kaca-atrium-emas-2x2'],[3,7,'lis-ukir-gading-2x1'],[5,6,'balkon-lavender-1x1'],[1,2,'kanopi-portiko-klasik-2x1']],
 },
 {
  key:'jati',name:'Hunian Rumpun Jati',permit:'housing',color:'#916a48',emblem:'◇',
  heights:[3,3,3,4,4,4,4,4,3,3,3,2,1],lifts:[3],hours:{start:6,hours:16},bus:true,
  units:{
   [-1]:[[0,'power'],[4,'water'],[8,'util_depo_sampah']],
   0:[[0,'toko3_lobi_apartemen'],[4,'toko4_laundry_plus'],[8,'toko2_minimarket'],[10,'toko2_taman_dalam'],[12,'toko1_toilet']],
   1:[[0,'home3'],[4,'home4_indonesia'],[8,'toko4_apartemen_keluarga']],
   2:[[0,'home3_privat'],[4,'toko4_apartemen_keluarga'],[8,'home3']],3:[[4,'home4_indonesia']],
  },
  wall:'dinding-kayu-jati',facade:[[0,0,'kanopi-atap-tropis-2x1'],[1,1,'kaca-jalusi-tropis-1x1'],[7,2,'kaca-jalusi-tropis-1x1'],[4,3,'lis-jati-1x1'],[6,3,'balkon-monstera-2x1'],[9,2,'lampu-anyaman-bambu-1x1']],
 },
 {
  key:'nusa',name:'Apartemen Nusa Muda',permit:'housing',color:'#547f75',emblem:'✚',
  heights:[4,6,8,8,8,7,5,3],lifts:[3],hours:{start:7,hours:16},
  units:{
   [-1]:[[0,'power'],[4,'water'],[7,'clean']],
   0:[[0,'toko3_lobi_apartemen'],[4,'toko2_minimarket'],[6,'toko1_laundry_mini'],[7,'toko1_atm']],
   1:[[0,'home3_kos'],[4,'home4_kos_privat']],2:[[0,'home3_kapsul'],[4,'home4_kos_privat']],
   3:[[0,'home3_kos'],[4,'home3_kapsul']],4:[[1,'home2_ringkas'],[4,'home3_kos']],
   5:[[1,'home2_maskulin'],[4,'home2_feminin']],6:[[2,'home_kapsul'],[4,'home2_ringkas']],7:[[2,'home_kos'],[4,'home_kapsul']],
  },
  wall:'dinding-logam-hijau',facade:[[1,5,'dinding-bata-terakota'],[2,6,'kaca-jalusi-tropis-1x1'],[3,7,'kaca-gelap-1x1'],[4,4,'dinding-bata-terakota'],[4,3,'kanopi-baja-gelombang-2x1'],[4,1,'balkon-palung-baja-2x1'],[6,2,'lampu-sangkar-baja-1x1']],
 },
 {
  key:'cakra',name:'Residensi Cakra Kembar',permit:'housing',color:'#7677a2',emblem:'✶',
  heights:[7,7,8,8,7,2,2,2,8,8,8,7,6],lifts:[3,8],hours:{start:8,hours:14},
  units:{
   [-1]:[[0,'power'],[4,'water'],[9,'toko2_gudang']],
   0:[[0,'toko3_lobi_apartemen'],[4,'toko4_laundry_plus'],[9,'toko4_lobi_apartemen']],
   1:[[0,'home3_privat'],[4,'relax4_lounge_taman_kaca'],[9,'toko4_apartemen_keluarga']],
   2:[[0,'home3_kos'],[9,'toko4_apartemen_keluarga']],3:[[0,'home3_privat'],[9,'home4_eksklusif']],
   4:[[0,'home3_kos'],[9,'home4_jepang']],5:[[0,'home3_privat'],[9,'home4_thailand']],
   6:[[0,'home2_pasangan'],[9,'home3_mewah']],7:[[2,'home_menengah'],[9,'home2_pasangan']],
  },
  wall:'dinding-beton',facade:[[4,3,'kaca-vertikal-1x2'],[7,0,'kaca-vertikal-1x2'],[10,6,'kaca-vertikal-1x2'],[0,2,'balkon-tanaman-lebar-2x1'],[10,4,'balkon-palung-baja-2x1'],[0,6,'balkon-lavender-1x1'],[9,1,'kaca-lebar-2x1']],
 },
];

function build(design:Design){
 const building=emptyBuilding(),{heights,lifts,units}=design;
 building.land=heights.length;
 const {cells}=building;
 for(const [x,height] of heights.entries()){
  for(let f=0;f<height;f++)addStructure(building,x,f);
  if(units[-1])addStructure(building,x,-1);
 }
 for(const x of lifts)for(let f=units[-1]?-1:0;f<heights[x];f++)addRoom(building,'lift',x,f);
 for(const [level,rooms] of Object.entries(units))for(const [x,type] of rooms){
  const result=addRoom(building,type,x,Number(level));
  if(!result.ok)throw Error(design.name+' · '+type+' · '+result.reason);
 }
 addRoom(building,CITY_STOP,-2,0);
 if(design.bus)addRoom(building,BUS_TERMINAL,LEFT_TRANSIT_EDGE,0);
 const decorations=design.facade.map(([x,f,id])=>({x,f,id}));
 const wall:FacadePlacement[]=[];
 for(const {x,f} of cells){
  if(f<0||(x+f*2)%5!==0)continue;
  // Keep the room artwork visible, with materials on pillars and around windows.
  if(decorations.some(p=>{
   const module=facadeModule(p.id)!;
   return ['material','glass'].includes(module.category)&&x>=p.x&&x<p.x+module.width&&f>=p.f&&f<p.f+module.height;
  }))continue;
  wall.push({x,f,id:design.wall});
 }
 const placements=[...decorations,...wall];
 const owned:FacadeState['owned']={};
 for(const p of placements)owned[p.id]=facadeModule(p.id)?.category==='material'?1:(owned[p.id]??0)+1;
 const facade=facadeOnBuilding(building,readFacade({owned,placements}));
 if(facade.length!==placements.length)throw Error('Fasad tidak muat · '+design.name);
 return {...building,facade};
}
const layouts=new Map<number,ReturnType<typeof build>>();
const idAt=(slot:number)=>'savana-'+designs[slot].key;
export function savanaBuildingSlot(id:unknown){
 const slot=designs.findIndex(d=>'savana-'+d.key===id);
 return slot<0?undefined:slot;
}
export function savanaVacancies(used:ReadonlySet<number>){
 return Array.from({length:SAVANA_PLOT_COUNT},(_,slot)=>slot).filter(slot=>!used.has(slot));
}
export function savanaDimensions(slot:number){
 const {heights}=designs[slot];
 return {height:Math.max(...heights),land:heights.length};
}

function activityRoom(room:Room,design:Design,slot:number,day:number):PublicTower['rooms'][number]{
 const type=roomType(room.type)!,p=roomProfile(type);
 const seed=Math.abs(slot*53+room.x*11+room.f*17);
 const level=seed%7===0?3:seed%3===0?2:1;
 const business=type.kind==='business',home=type.kind==='housing';
 const serviceHours=business?{windows:overlappingHours(design.hours??ALWAYS_OPEN,p)}:undefined;
 const openings=serviceHours?.windows.reduce((n,[start,end])=>n+end-start,0)??0;
 const capacity=home?housingCapacity(type,level):openings&&p.hours?Math.round(type.width*p.capacity*openings/p.hours):0;
 const load=55+(seed+day)%39;
 const occupants=home?Math.round(capacity*load/100):0;
 const activity=business?Math.round(capacity*load/100):0;
 const staff=openings&&p.staff?Math.max(1,Math.round(p.staff*type.width*(.53+(seed%3)*.14))):0;
 const supply=business&&stockCommodity(type.id,p.key,p.group)&&capacity>0;
 return {...room,active:true,level,price:business||home?Math.round(p.price*(.9+(seed%4)*.09)):null,
  activity,staff,capacity,occupants,productivity:capacity?load:0,serviceHours,
  stock:supply?{remaining:capacity-activity,direct:capacity,reserve:Math.max(1,Math.round(capacity*.32))}:undefined};
}

export function savanaTower(slot:number,clock:{nextAt:number;dayLengthMs?:number}){
 const design=designs[slot],duration=dayLength(clock.dayLengthMs);
 let layout=layouts.get(slot);
 if(!layout){layout=build(design);layouts.set(slot,layout);}
 const day=Math.floor(clock.nextAt/duration);
 const rooms=layout.rooms.map(r=>activityRoom(r,design,slot,day));
 return {
  id:idAt(slot),slot,district:SAVANA_DISTRICT,
  identity:{name:design.name,color:design.color,emblem:design.emblem},
  playerProfile:{avatarId:PORTRAITS[slot],avatarBackgroundId:BACKGROUNDS[(slot*3)%SAVANA_PLOT_COUNT]},
  buildingPermit:design.permit,land:layout.land,cells:layout.cells,rooms,facade:layout.facade,
  height:Math.max(...design.heights),population:rooms.reduce((n,r)=>n+r.occupants,0),reportDay:day,
  publicHours:{hours:design.hours??ALWAYS_OPEN,nextAt:clock.nextAt,dayLengthMs:duration},
  brandAds:design.brand?[design.brand]:[],exterior:design.billboard,jobs:[],
 };
}

export function savanaFootTraffic(towers:readonly PublicTower[]):MobilityRoute[]{
 const pilots=towers.filter(t=>savanaBuildingSlot(t.id)!==undefined);
 const homes=pilots.filter(t=>t.buildingPermit==='housing');
 return pilots.flatMap(to=>{
  const origins=homes.filter(home=>home.id!==to.id);
  if(!origins.length)return [];
  const shops=to.rooms.filter(r=>r.activity>0).sort((a,b)=>b.activity-a.activity);
  const routes:MobilityRoute[]=[];
  const worker=shops.find(shop=>shop.staff);
  const roomPoint=({type,x,f}:MobilityRoom)=>({type,x,f});
  if(worker?.staff)routes.push({from:origins[to.slot%origins.length].id,to:to.id,group:'work',sample:roomPoint(worker),count:worker.staff,value:0});
  for(const [i,shop] of shops.slice(0,3).entries()){
   const group=roomProfile(roomType(shop.type)!).group;
   routes.push({from:origins[(to.slot+i+1)%origins.length].id,to:to.id,group,sample:roomPoint(shop),count:shop.activity,value:0});
  }
  return routes;
 });
}
