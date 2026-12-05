import {CATALOG,roomType} from '../src/catalog';
import {roomProfile,utilityLoad} from '../src/room-profile';
import {addRoom,addStructure,emptyBuilding} from '../src/building';
import {transportPenalties} from '../src/transport-comfort';
import {newEconomy,recordRoomHistory,pruneEconomy} from '../src/economy';
import {researchQuote} from '../src/world';
function ok(v:unknown,n:string){if(!v)throw Error(n);console.log('OK '+n);}
const get=(id:string)=>roomType(id)!;
ok(CATALOG.every(t=>{const p=roomProfile(t);return p.price>0&&p.hours>0&&p.hours<=24&&p.staff>=0&&p.capacity>=0&&p.variable>=0&&p.variable<=1;}),'all catalog entries have valid profile values');
ok(roomProfile(get('toko1_atm')).staff===0,'ATM autonomous');ok(roomProfile(get('toko1_atm')).hours===24,'ATM opens 24h');ok(utilityLoad(get('toko1_atm'),1,1).water===0,'ATM has no water requirement');ok(roomProfile(get('restaurant')).staff>0,'restaurant staff');ok(utilityLoad(get('toko2_laundry'),1,1).water>utilityLoad(get('toko1_atm'),1,1).water,'laundry water load');ok(roomProfile(get('toko2_bioskop')).capacity>roomProfile(get('toko2_klinik')).capacity,'cinema and clinic capacity distinct');
const b=emptyBuilding();for(let f=0;f<3;f++)for(let x=0;x<6;x++)addStructure(b,x,f);addRoom(b,'entry',0,0);addRoom(b,'stairs_kanan',2,0);addRoom(b,'stairs_kiri',2,1);ok(transportPenalties(b,()=>true).get('3:2')===10,'stairs two flights reduce comfort');addRoom(b,'lift',5,0);addRoom(b,'lift',5,1);addRoom(b,'lift',5,2);ok(transportPenalties(b,()=>true).get('3:2')===0,'lift gives more comfortable route');ok(transportPenalties(b,r=>r.type!=='lift').get('3:2')===10,'unpowered lift ignored');
const e=newEconomy(0);for(let i=1;i<=9;i++){e.day=i;recordRoomHistory(e,{'0:0:entry':{occupants:0,classes:[0,0,0],staff:0,jobs:0,capacity:0,sold:0,revenue:0,expense:0,activity:0,productivity:0},missing:{occupants:0,classes:[0,0,0],staff:0,jobs:0,capacity:0,sold:0,revenue:0,expense:0,activity:0,productivity:0}});}ok(e.roomHistory!['0:0:entry'].length===7&&e.roomHistory!['0:0:entry'][0].day===3,'bounded room history');pruneEconomy(e,b);ok(!e.roomHistory!.missing,'removed room history pruned');ok(researchQuote({research:{}},'room:toko2_toko_perhiasan')===null,'luxury needs economics prerequisite');ok(!!researchQuote({research:{economy:2}},'room:toko2_toko_perhiasan'),'luxury research available after prerequisite');
