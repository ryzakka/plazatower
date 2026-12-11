import {addRoom,addStructure} from '../src/building';
import {BUILDING_EFFECTS,campaignOn} from '../src/building-effect-shop';
import {publicDistrictMarket} from '../src/district-market';
import {closeLiveDistrict,DAY,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {roomKey,simulate,toggle} from '../src/management';
import {peopleView,readPeople} from '../src/people';
import {assessResident,commercialCoverage,housingServices,THEMED_HOMES,type ResidentLife} from '../src/tower-operations';
import {advanceWorld,command,createWorld,researchQuote,unlocked} from '../src/world';

function check(value:unknown,message:string):asserts value{
 if(!value)throw Error(message);
 console.log('OK '+message);
}

const now=DAY*1000;
const w=createWorld(now);
w.permitRulesAt=now;
const permits=['housing','mall'] as const;
for(const [slot,permit] of permits.entries()){
 check(command(w,permit,{action:'join',district:0,slot,name:'Operasi '+permit,color:'#b57c78',emblem:'☀',permit},now).ok,'join '+permit);
 const b=w.members[slot].game.building;
 b.land=30;
 for(let floor=0;floor<2;floor++)for(let x=0;x<b.land;x++)addStructure(b,x,floor);
 for(const [type,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',7]] as const)
  check(addRoom(b,type,x,0).ok,'utility '+type+' '+permit);
}
const [home,mall]=w.members;
const hh=home.game.building,mm=mall.game.building;
check(addRoom(hh,'home2',8,0).ok&&addRoom(hh,'home3',10,0).ok,'housing includes studio and family floor plans');
check(addRoom(mm,'drink',8,0).ok&&addRoom(mm,'toko2_kedai_kopi',9,0).ok
 &&addRoom(mm,'relax1_ruang_event',12,0).ok&&addRoom(mm,'relax1_toilet',13,0).ok
 &&addRoom(mm,'stairs_kanan',19,0,true).ok&&addRoom(mm,'toko2_bioskop',22,1).ok,'mall includes a food court, venue and reachable cinema');
const studio=hh.rooms.find(r=>r.type==='home2')!;
const homeKey=roomKey(studio),foodKey='0:8:drink',venue='0:12:relax1_ruang_event';
home.economy.residents[homeKey]=[2,1,1];
home.economy.residents['0:10:home3']=[2,1,1];
home.research.housingWifi=2;

const ordinary=structuredClone([home,mall]);
settleDistrict(ordinary,now+DAY,undefined,false,false);
const commercial=ordinary[1].economy.report!.rooms[foodKey];
check(commercial.mall?.zoning===8&&commercial.mall.passing===10,'food court and route to an upstairs cinema both reach the active shop');
const status=simulate(hh,home.management);
const noWifi=housingServices(hh,home.management,status,{})(studio,status.rooms.get(homeKey)!,1);
const fastWifi=housingServices(hh,home.management,status,{housingWifi:2})(studio,status.rooms.get(homeKey)!,1);
check(noWifi.internet&&!fastWifi.internet,'Wi-Fi research addresses apartment internet complaints');
const person:ResidentLife={profile:'student',class:2,satisfaction:80,renewal:1,complaints:0};
const first=assessResident(person,{water:35,internet:15},80,0,1,false);
const repeated=assessResident({...first.life,renewal:2},{water:35,internet:15},80,0,2,false);
const protectedTenant=assessResident({...first.life,renewal:2},{water:35,internet:15},80,0,2,true);
check(!first.leaving&&repeated.leaving&&!protectedTenant.leaving,'recurring outages only end a lease after the complaint threshold, with extra grace from monitoring');
check(commercialCoverage({food:100,daily:100,health:100,leisure:100},10,10)===20,'district rent interest has a bounded upside');

const policies=structuredClone([home,mall]);
settleDistrict(policies,now+DAY,undefined,false,false);
const tenant=peopleView(policies,home.id);
const resident=tenant.residents.find(p=>p.home===homeKey)!;
check(!!resident.life&&tenant.residents.length===policies[0].economy.report!.population
 &&tenant.residents.filter(p=>p.home===homeKey&&p.life?.class===2).length===policies[0].economy.residents[homeKey][2],
 'named profiles retain the exact household class mix and public counts');
check(!Object.hasOwn(peopleView(policies,mall.id).shops[0]?.staff[0]??{},'life'),'other owners do not receive private tenant profiles');
check(JSON.stringify(readPeople(policies[0].economy.people))===JSON.stringify(policies[0].economy.people),'profiles survive a saved-state round trip');
const homeOnly=structuredClone([policies[0]]);
settleDistrict(homeOnly,now+2*DAY,undefined,false,false);
const survey=settleDistrict(policies,now+2*DAY,undefined,false,false)!;
check(policies[0].economy.report!.rooms[homeKey].housing!.interest>homeOnly[0].economy.report!.rooms[homeKey].housing!.interest,
 'paying customers and jobs at the district mall increase apartment rent interest');
check(policies[0].economy.people?.residents.some(p=>p.id===resident.id&&p.life?.profile===resident.life?.profile),
 'tenant role is stable across virtual days');

const district=structuredClone(w);
district.members=policies;
district.districts[0].market=survey.market;
district.districts[0].lastSettledAt=now+2*DAY;
const publicLife=publicDistrictMarket(district,home.id)?.life;
check(publicLife&&Object.values(publicLife.profiles).reduce((n,c)=>n+c,0)===policies[0].economy.report!.population,
 'district report shows aggregate profiles without personal finances');

const outage=structuredClone(home);
const water=outage.game.building.rooms.find(r=>r.type==='water')!;
toggle(outage.management,water);
settleDistrict([outage],now+DAY,undefined,false,false);
check(outage.economy.report!.rooms[homeKey].housing?.issues.includes('water')
 &&outage.economy.report!.rooms[homeKey].occupants===4&&outage.economy.report!.rooms[homeKey].revenue===0,
 'water outage raises a complaint without immediate eviction or rent charges');
const stay=outage.economy.people!.residents.find(p=>p.home===homeKey)!;
stay.life={...stay.life!,complaints:1,renewalAt:now+2*DAY-1};
settleDistrict([outage],now+2*DAY,undefined,false,false);
check(!outage.economy.people!.residents.some(p=>p.id===stay.id)&&outage.economy.report!.rooms[homeKey].housing!.departures>0,
 'a tenant who declines renewal departs permanently instead of silently moving to an open unit');

const live=structuredClone([home,mall]);
prepareLiveDistrict(live,now,now+DAY,undefined,false,true);
const liveId=live[0].economy.people!.residents[0].id;
const planned=live[0].economy.people!.residents[0].life;
prepareLiveDistrict(live,now,now+DAY,undefined,false,true);
closeLiveDistrict(live,now+DAY);
check(live[0].economy.people!.residents[0].id===liveId
 &&live[0].economy.people!.residents[0].life===planned,'live preparation and closing assess a tenant once');

const mallOnly=structuredClone(mall),optOut=structuredClone(mall);
optOut.management.agencyOptOut=true;
settleDistrict([mallOnly],now+DAY,undefined,false,false);
settleDistrict([optOut],now+DAY,undefined,false,false);
const staffed=mallOnly.economy.report!.rooms['1:22:toko2_bioskop'],vacant=optOut.economy.report!.rooms['1:22:toko2_bioskop'];
check(staffed.mall!.staffAgency>0&&staffed.expense>vacant.expense&&staffed.capacity>vacant.capacity&&staffed.staff===0,
 'paid agency staffing relieves shortages without inventing district residents');
check(command(w,mall.id,{action:'mallStaffAgency',enabled:false},now).ok&&mall.management.agencyOptOut
 &&!command(w,home.id,{action:'mallStaffAgency',enabled:false},now).ok,'only a Mall can set the agency hiring policy');
mall.management.agencyOptOut=undefined;

const allowed=(op:Record<string,unknown>)=>command(w,mall.id,op,now);
for(const id of ['expo','concert','sale'] as const){
 const buy={action:'buyBuildingEffect',id,expectedCost:BUILDING_EFFECTS[id].price};
 check(allowed(buy).ok&&!command(w,home.id,buy,now).ok,'Mall-only event purchase '+id);
}
check(allowed({action:'activateBuildingEffect',id:'concert',target:venue}).ok
 &&!allowed({action:'activateBuildingEffect',id:'expo',target:venue}).ok
 &&campaignOn(mall.management.effects,'concert',1)&&!campaignOn(mall.management.effects,'concert',2),'concert scheduling requires a venue and prevents overlap');
const concert=structuredClone(mall);
concert.economy.day=1;
const sale=structuredClone(concert);
sale.management.effects={items:{},campaigns:{sale:{fromDay:1}}};
settleDistrict([concert],now+DAY,undefined,false,false);
settleDistrict([sale],now+DAY,undefined,false,false);
check(concert.economy.report!.rooms[foodKey].mall!.eventVisits>0,'a concert drives outside visits into available store capacity');
check(sale.economy.report!.rooms[foodKey].externalUnit===10,'Mall-wide sale applies the outside-visitor discount');

const themes='room:'+THEMED_HOMES[0];
check(researchQuote(home,'housingMonitoring')&&!researchQuote(mall,'housingWifi')&&!researchQuote(mall,themes)
 &&!researchQuote(home,themes),'housing systems and theme prerequisites respect the permit');
home.research.technology=1;
home.blueprints={ordinary:{housing:3},progress:{},legendary:0,legendaryProgress:0,lastDay:0};
const quote=researchQuote(home,themes)!;
check(quote.blueprint?.field==='housing'&&quote.blueprint.ordinary===3
 &&command(w,home.id,{action:'research',id:themes,expectedCost:quote.cost,expectedBlueprint:quote.blueprint},now).ok,'one theme research spends three Housing blueprints');
advanceWorld(w,now+quote.seconds*1000);
check(THEMED_HOMES.every(id=>unlocked(home,id)),'one completed research unlocks all five themes');
const owned=addRoom(hh,'home3_mewah',14,0);
check(owned.ok,'legacy premium room fixture');
advanceWorld(w,now+quote.seconds*1000+1);
check(unlocked(home,'home3_mewah'),'a previously built apartment keeps its rebuild rights');
