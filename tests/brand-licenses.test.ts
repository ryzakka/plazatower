import {addRoom,addStructure} from '../src/building';
import {brandAds,BRAND_VIRTUAL_DEFAULTS,BRAND_CONTRACT_DAYS,BRAND_DEPOSIT_G} from '../src/brand-licenses';
import {roomType} from '../src/catalog';
import {type Target} from '../src/construction';
import {advanceLiveSales,closeLiveDistrict,DAY,prepareLiveDistrict,settleDistrict} from '../src/economy';
import {roomKey,simulate} from '../src/management';
import {LICENSED_STORES,NATIONAL_RESTAURANTS} from '../src/specialty-stores';
import {advanceWorld,command,constructionQuote,createWorld,isUnitResearch,projection,researchQuote,researchRequirement,unlocked,type Member} from '../src/world';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const now=Date.UTC(2026,11,8);
const world=createWorld(now);
function join(id:string,district:number,slot:number,at=now){
 const result=command(world,id,{action:'join',district,slot,name:'Tower '+id,color:'#b57c78',emblem:'☀'},at);
 if(!result.ok)throw Error(result.reason);
 return world.members.find(player=>player.id===id)!;
}
const a=join('alfa',0,0),b=join('beta',0,1),c=join('gamma',1,0);
const lenovo='license_lenovo',acer='license_acer',gucci='license_gucci',louisVuitton='license_louis_vuitton';
const status=(p:Member,id:string,at=now)=>projection(world,p.id,at).brandLicenses.find(offer=>offer.room===id);
const claim=(p:Member,id:string,at=now)=>command(world,p.id,{action:'claimBrandLicense',id,expectedTerms:status(p,id,at)?.terms},at);
function build(p:Member,type:string,x:number,at=now){
 const target:Target={kind:'room',type,x,f:0};
 const quote=constructionQuote(world,p,target,1,at);
 return command(world,p.id,{action:'start',target,workers:1,expectedLocal:quote.cost,expectedGlobal:quote.global},at);
}
function reach(at:number){
 // Skip unrelated daily economic updates when testing a specific contract deadline.
 for(const district of world.districts)district.nextAt=at+DAY;
 for(const member of world.members)member.economy.nextAt=at+DAY;
 check(!advanceWorld(world,at),'world advances to contract event');
}

a.game.local=100_000;
a.game.building.land=24;
for(const player of [a,b,c])player.economy.global=12;
for(let x=0;x<24;x++)check(addStructure(a.game.building,x,0).ok,'structure '+x);
for(const [room,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',8],['home1',10]] as const)
 check(addRoom(a.game.building,room,x,0).ok,'fixture '+room);
check(!build(a,lenovo,12).ok,'direct server construction requires a district license');
check(!claim(a,'grocery').ok,'ordinary shop cannot be claimed');
const terms=status(a,lenovo)?.terms!;
check(!command(world,a.id,{action:'claimBrandLicense',id:lenovo,expectedTerms:{...terms,target:terms.target+1}},now).ok&&a.economy.global===12,'stale terms rejected before deposit');
check(claim(a,lenovo).ok&&unlocked(a,lenovo,now)&&a.economy.global===12-BRAND_DEPOSIT_G,'signing holds the deposit and unlocks construction');
check(!claim(b,lenovo).ok&&status(b,lenovo)?.status==='taken','brand is exclusive in its district');
world.districts[0].market.shopping={demand:400,capacity:25,sold:20,spent:1000};
check(status(b,acer)!.terms!.target>terms.target&&status(a,lenovo)?.partnership?.terms.target===terms.target,
 'district demand changes future offers without changing a signed target');
delete world.districts[0].market.shopping;

check(!claim(a,acer).ok&&status(a,acer)?.status==='lineTaken','one brand per line in the same building');
check(claim(a,gucci).ok&&!claim(a,louisVuitton).ok,'other lines are independent, Gucci locks Louis Vuitton');
check(brandAds(a.management.brandLicenses,now).join(',')===[lenovo,gucci].join(',')
 &&!a.game.building.rooms.some(room=>room.type===lenovo||room.type===gucci),'both signed licenses appear before either outlet is built');
check(projection(world,b.id,now).competition?.towers.find(tower=>tower.id===a.id)?.brandAds.join(',')===[lenovo,gucci].join(','),
 'district visitors see signed licenses without waiting for construction');
b.economy.global=0;
check(!claim(b,acer).ok,'insufficient Global rejects signing');
b.economy.global=12;
check(claim(c,lenovo).ok,'same brand is available in a different district');
check(!claim(a,lenovo).ok,'repeating claim cannot extend an active contract');
const buildBy=now+BRAND_VIRTUAL_DEFAULTS.build*DAY;
const ownOffer=status(a,lenovo)!;
check(ownOffer.status==='yours'&&ownOffer.endsAt===buildBy&&ownOffer.partnership?.terms.target===terms.target&&!('owner' in ownOffer),'projection exposes deadline and terms only to the right player');
check(constructionQuote(world,a,{kind:'room',type:lenovo,x:12,f:0},1,now).support===terms.support&&terms.support>0,'construction quote deducts the brand material support');
check(!build(a,lenovo,12,buildBy-1000).ok,'work that would complete after the deadline cannot start');
check(build(a,lenovo,12).ok&&!build(a,lenovo,16).ok,'second outlet rejected while first is queued');
const finish=a.game.jobs[0].ends;
const expiry=finish+BRAND_CONTRACT_DAYS*86400000;
reach(finish);
const outlet=a.game.building.rooms.find(room=>room.type===lenovo)!;
const outletKey=roomKey(outlet);
check(outlet&&simulate(a.game.building,a.management,undefined,finish).rooms.get(outletKey)?.active,'finished outlet activates the partnership');
check(status(a,lenovo,finish)?.endsAt===expiry,'seven days begin at the actual construction completion');
const warnAt=now+BRAND_VIRTUAL_DEFAULTS.warning*DAY;
reach(warnAt);
reach(warnAt+1000);
check(world.notices?.[a.id]?.filter(n=>n.brandStory?.stage==='warning'&&n.brandStory.room===gucci).length===1,
 'one RPG warning for an idle contract before the virtual deadline');

check(brandAds(a.management.brandLicenses,finish).includes(lenovo),'billboard stays up when the outlet opens');
check(brandAds(a.management.brandLicenses,buildBy).join(',')===lenovo,'a missed deadline removes only its own advertisement');
check(!brandAds(a.management.brandLicenses,expiry).length,'all signs disappear when their licenses end');
check(simulate(a.game.building,a.management,undefined,expiry).rooms.get(outletKey)?.reason==='Kontrak jenama tidak aktif','outlet stops operating at expiry');
check(!build(a,lenovo,16,expiry-1).ok,'second outlet rejected when first is complete');

const live=structuredClone(a);
const start=expiry-20_000,end=expiry+20_000;
prepareLiveDistrict([live],start,end,undefined,false);
const sale=live.economy.liveDay!.sales[outletKey];
check(sale&&live.management.brandLicenses?.[lenovo]?.partnership?.sold===0,'planning does not count future transactions');
sale.planned=40;
sale.start=0;
sale.hours=24;
advanceLiveSales(live,end);
check(sale.sold>0&&sale.sold<40&&sale.attempted===40,'live day credits eligible sales before the license cutoff only');
check(live.management.brandLicenses?.[lenovo]?.partnership?.sold===sale.sold,'only fulfilled live transactions count toward contract');
advanceLiveSales(live,end);
check(live.management.brandLicenses?.[lenovo]?.partnership?.sold===sale.sold,'repeating a live snapshot cannot count a transaction twice');

const withAds=structuredClone(a);
for(const x of [16,20])check(addRoom(withAds.game.building,'toko4_toko_elektronik',x,0).ok,'competition fixture has a comparable generic outlet');
check(addRoom(withAds.game.building,'util_terminal_besar',-4,0,true).ok,'competition fixture has active terminal');
const noAds=structuredClone(withAds);
delete noAds.management.brandLicenses![lenovo]!.partnership;
check(simulate(noAds.game.building,noAds.management,undefined,finish).rooms.get(outletKey)?.active,'legacy period still permits operation');
check(brandAds(noAds.management.brandLicenses,finish).includes(lenovo),'an unexpired legacy license still gets signage');
const transitLive=structuredClone(withAds);
settleDistrict([withAds],finish+DAY,undefined,false,false);
settleDistrict([noAds],finish+DAY,undefined,false,false);
const preferred=withAds.economy.report!.rooms[outletKey];
const baseline=noAds.economy.report!.rooms[outletKey];
check((preferred.externalSales??0)>(baseline.externalSales??0),'billboard redirects a share of real transit arrivals to the branded outlet');
check(withAds.economy.report!.market.shopping.sold===noAds.economy.report!.market.shopping.sold,'advertisement does not add more district shoppers');
check(withAds.management.brandLicenses?.[lenovo]?.partnership?.sold===preferred.sold,'daily settlement also counts completed sales');
const advert=withAds.management.brandLicenses?.[lenovo]?.partnership;
check((advert?.adDirected??0)>0&&advert?.adSales===preferred.adSales&&advert?.adSales===advert?.adDirected,
 'daily settlement records ad redirection and paid conversions separately');
prepareLiveDistrict([transitLive],finish,finish+DAY,undefined,false,false);
advanceLiveSales(transitLive,finish+DAY);
const liveAd=transitLive.management.brandLicenses?.[lenovo]?.partnership;
check(liveAd?.adDirected===advert?.adDirected&&liveAd?.adSales===advert?.adSales,
 'live simulation credits the same ad conversions as daily settlement');

const event=structuredClone(a);
event.buildingPermit='mall';
event.management.effects={items:{},campaigns:{sale:{fromDay:event.economy.day}}};
const eventBatch=structuredClone(event);
settleDistrict([eventBatch],finish+DAY,undefined,false,false);
prepareLiveDistrict([event],finish,finish+DAY,undefined,false,false);
advanceLiveSales(event,finish+DAY);
closeLiveDistrict([event],finish+DAY);
const batchVisits=eventBatch.economy.report!.rooms[outletKey].externalSales;
check((batchVisits??0)>0&&event.economy.report!.rooms[outletKey].externalSales===batchVisits,
 'event customers can shop without active transit in daily and live simulation');
check(!event.management.brandLicenses?.[lenovo]?.partnership?.adDirected,
 'event attendees without transit do not count as ad referrals');


check(command(world,'gamma',{action:'resign'},finish+1000).ok,'building can resign');
const replacement=join('gamma',1,0,finish+2000);
check(status(replacement,lenovo,finish+2000)?.status==='available'&&!unlocked(replacement,lenovo,finish+2000),'resigning releases a new partnership without transferring it');
const depositHeld=a.economy.global;
reach(buildBy);
const missed=status(a,gucci,buildBy)?.outcome;
check(missed?.kind==='missedBuild'&&missed.refund===1&&a.economy.global===depositHeld+1,'missed construction costs one Global and releases the lineup');
const period=a.management.brandLicenses![lenovo]!;
period.partnership!.sold=Math.ceil(terms.target/2);
const beforeClose=a.game.local;
a.lastSeen=b.lastSeen=expiry-1000;
/ aNO/
reach(expiry);
const partial=status(a,lenovo,expiry)?.outcome;
check(partial?.kind==='partial'&&partial.refund===2&&partial.bonus===0,'new contracts below target refund the deposit without paying a bonus');
check(a.game.local===beforeClose+partial!.bonus&&a.economy.global===depositHeld+3,'settlement pays the calculated amounts');
reach(expiry+1);
check(a.game.local===beforeClose+partial!.bonus,'settlement cannot pay twice');
check(status(a,lenovo,expiry)?.terms?.support===0,'renewing an existing outlet offers no construction subsidy');
check(claim(a,lenovo,expiry).ok&&status(a,lenovo,expiry)?.partnership?.openedAt===expiry,'existing outlet starts immediately on renewal');
const renewed=a.management.brandLicenses![lenovo]!;
renewed.partnership!.sold=renewed.partnership!.terms.target;
a.lastSeen=b.lastSeen=renewed.endsAt-1000;
reach(renewed.endsAt);
check(status(a,lenovo,renewed.endsAt)?.outcome?.kind==='met'&&status(a,lenovo,renewed.endsAt)?.outcome?.bonus===renewed.partnership!.terms.bonus,'target met grants full bonus');
check(status(b,lenovo,renewed.endsAt)?.status==='available','another buyer may sign after expiry');
check(LICENSED_STORES.length===18&&LICENSED_STORES.every(store=>!isUnitResearch(store.id)),'all licensed stores stay outside research');

check(NATIONAL_RESTAURANTS.length===10,'five countries each have two restaurant sizes');
for(const restaurant of NATIONAL_RESTAURANTS){
 const type=roomType(restaurant.id)!;
 const research={'technology':2,...(restaurant.prerequisite?{['room:'+restaurant.prerequisite]:1}:{})};
 const quote=researchQuote({research},'room:'+type.id,world.districts[0]);
 check(isUnitResearch(type.id)&&!unlocked(a,type.id,now),'restaurant begins locked '+type.id);
 check(quote?.cost===0&&quote.blueprint?.field==='culinary'&&quote.blueprint.ordinary===(type.width===2?5:10)&&quote.blueprint.legendary===1,'culinary and legendary recipe '+type.id);
 if(type.width===4)check(researchRequirement(type).room===restaurant.prerequisite&&!researchQuote({research:{technology:2}},'room:'+type.id,world.districts[0]),'large restaurant requires smaller restaurant of its own country '+type.id);
}


const readiness=join('delta',2,0,now);
readiness.game.building.land=18;
readiness.economy.global=12;
for(let x=0;x<18;x++)addStructure(readiness.game.building,x,0);
check(addRoom(readiness.game.building,'entry',0,0).ok&&claim(readiness,lenovo).ok&&build(readiness,lenovo,10).ok,'build fixture with no electricity');
const built=readiness.game.jobs[0].ends;
reach(built);
const waiting=readiness.management.brandLicenses?.[lenovo]?.partnership;
check(waiting?.builtAt===built&&waiting.openedAt===undefined&&waiting.readyBy===buildBy+BRAND_VIRTUAL_DEFAULTS.ready*DAY,
 'construction completion holds the license through the separate readiness deadline');
check(world.notices?.[readiness.id]?.some(n=>n.brandStory?.stage==='ready'),'unfinished utility setup gets a story notice');
check(addRoom(readiness.game.building,'power',2,0).ok,'power installed');
reach(built+1000);
check(waiting?.openedAt===built+1000,'operating term begins once the existing outlet can serve');
