import {addRoom,addStructure} from '../src/building';
import {BRAND_CONTRACT_DAYS} from '../src/brand-licenses';
import {roomType} from '../src/catalog';
import {settle,type Target} from '../src/construction';
import {advanceLiveSales,prepareLiveDistrict} from '../src/economy';
import {roomKey,simulate} from '../src/management';
import {LICENSED_STORES,NATIONAL_RESTAURANTS} from '../src/specialty-stores';
import {command,constructionQuote,createWorld,isUnitResearch,projection,researchQuote,researchRequirement,unlocked,type Member} from '../src/world';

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
const claim=(p:Member,id:string,at=now)=>command(world,p.id,{action:'claimBrandLicense',id},at);
const status=(p:Member,id:string,at=now)=>projection(world,p.id,at).brandLicenses.find(offer=>offer.room===id);
function build(p:Member,type:string,x:number,at=now){
 const target:Target={kind:'room',type,x,f:0};
 const quote=constructionQuote(world,p,target,1);
 return command(world,p.id,{action:'start',target,workers:1,expectedLocal:quote.cost,expectedGlobal:quote.global},at);
}
a.game.local=100_000;
a.game.building.land=20;
for(let x=0;x<20;x++)check(addStructure(a.game.building,x,0).ok,'structure '+x);
for(const [room,x] of [['entry',0],['power',2],['water',4],['clean',6],['security',8],['home1',10]] as const)
 check(addRoom(a.game.building,room,x,0).ok,'fixture '+room);
check(!build(a,lenovo,12).ok,'direct server construction requires a district license');
check(!claim(a,'grocery').ok,'ordinary shop cannot be claimed');
check(claim(a,lenovo).ok&&unlocked(a,lenovo,now),'contract unlocks construction');
check(!claim(b,lenovo).ok&&status(b,lenovo)?.status==='taken','brand is exclusive in its district');
check(!claim(a,acer).ok&&status(a,acer)?.status==='lineTaken','one brand per line in the same building');
check(claim(a,gucci).ok&&!claim(a,louisVuitton).ok,'other lines are independent, Gucci locks Louis Vuitton');
check(claim(c,lenovo).ok,'same brand is available in a different district');
check(!claim(a,lenovo).ok,'repeating claim cannot extend an active contract');
const expiry=now+BRAND_CONTRACT_DAYS*86400000;
const ownOffer=status(a,lenovo);
check(ownOffer?.status==='yours'&&ownOffer.endsAt===expiry&&Object.keys(ownOffer).length===3,'projection exposes status and exact expiry');
check(build(a,lenovo,12).ok&&!build(a,lenovo,16).ok,'second outlet rejected while first is queued');
settle(a.game,a.game.jobs[0].ends);
const outlet=a.game.building.rooms.find(room=>room.type===lenovo)!;
const outletKey=roomKey(outlet);
check(outlet&&simulate(a.game.building,a.management,undefined,expiry-1).rooms.get(outletKey)?.active,'built outlet operates before expiry');
check(simulate(a.game.building,a.management,undefined,expiry).rooms.get(outletKey)?.reason==='Kontrak jenama tidak aktif','outlet stops operating at expiry');
check(!build(a,lenovo,16,expiry-1).ok,'second outlet rejected when first is complete');

const live=structuredClone(a);
const start=expiry-20_000,end=expiry+20_000;
prepareLiveDistrict([live],start,end,undefined,false);
const sale=live.economy.liveDay!.sales[outletKey];
check(sale,'live day includes the licensed outlet before expiry');
sale.planned=40;
sale.start=0;
sale.hours=24;
advanceLiveSales(live,end);
check(sale.sold>0&&sale.sold<40&&sale.attempted===40,'live day credits eligible sales before the license cutoff only');
check(command(world,'gamma',{action:'resign'},now+1000).ok,'old building can resign');
const replacement=join('gamma',1,0,now+2000);
check(status(replacement,lenovo,now+2000)?.status==='taken'&&!unlocked(replacement,lenovo,now+2000),'new building cannot inherit a resigned building contract');
check(status(b,lenovo,expiry)?.status==='available'&&claim(b,lenovo,expiry).ok,'brand can be claimed immediately after expiry');
check(!build(a,lenovo,16,expiry).ok&&a.game.building.rooms.some(room=>room.type===lenovo),'expired player cannot build but retains the existing outlet');
check(claim(a,acer,expiry).ok,'expired line is free for a different brand');

check(LICENSED_STORES.length===18&&LICENSED_STORES.every(store=>!isUnitResearch(store.id)),'all 18 licensed stores are excluded from research');

check(NATIONAL_RESTAURANTS.length===8,'four countries each have two restaurant sizes');
for(const restaurant of NATIONAL_RESTAURANTS){
 const type=roomType(restaurant.id)!;
 const research={'technology':2,...(restaurant.prerequisite?{['room:'+restaurant.prerequisite]:1}:{})};
 const quote=researchQuote({research},'room:'+type.id,world.districts[0]);
 check(isUnitResearch(type.id)&&!unlocked(a,type.id,now),'restaurant begins locked '+type.id);
 check(quote?.cost===0&&quote.blueprint?.field==='culinary'&&quote.blueprint.ordinary===(type.width===2?5:10)&&quote.blueprint.legendary===1,'culinary and legendary recipe '+type.id);
 if(type.width===4)check(researchRequirement(type).room===restaurant.prerequisite&&!researchQuote({research:{technology:2}},'room:'+type.id,world.districts[0]),'large restaurant requires smaller restaurant of its own country '+type.id);
}
