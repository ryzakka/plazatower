import {simulate} from '../src/management';
import {createBrandPartnership,openBrandOutlet} from '../src/brand-licenses';
import {addRoom,addStructure} from '../src/building';
import {classifyBuilding,permitForUnit} from '../src/building-permits';
import {emptyBlueprints} from '../src/blueprints';
import {EXCLUSIVE_UNIT_ID} from '../src/pack-catalog';
import {advanceResources,enableResources} from '../src/resources';
import {LICENSED_STORES} from '../src/specialty-stores';
import {advanceWorld,command,createWorld,projection,researchQuote,unlocked} from '../src/world';

function check(value:unknown,label:string):asserts value{
 if(!value)throw new Error(label);
 console.log('OK '+label);
}
const time=Date.UTC(2026,11,9,6);
const world=createWorld(time);
const join=(id:string,slot:number,permit?:'mall'|'housing',district=0)=>command(world,id,{
 action:'join',district,slot,name:id,color:'#b57c78',emblem:'☀',permit,
},time);
const fixture=(id:string,slot:number)=>{
 check(join(id,slot).ok,'Legacy fixture '+id);
 const member=world.members.at(-1)!;
 for(let x=0;x<6;x++)check(addStructure(member.game.building,x,0).ok,'Fixture structure');
 return member;
};
const mixed=fixture('Menara Campur',0),pure=fixture('Hunian Lama',1),shared=fixture('Lobi Lama',2),legacyMall=fixture('Mall Lama',4);
const b=mixed.game.building;
check(addRoom(b,'entry',0,0).ok&&addRoom(b,'home1',2,0).ok&&addRoom(b,'restaurant',3,0).ok,'Mixed building setup');
check(addRoom(pure.game.building,'home2',2,0).ok,'Pure building setup');
check(addRoom(legacyMall.game.building,'restaurant',0,0).ok,'Retail building setup');
check(addRoom(shared.game.building,'entry',0,0).ok,'Shared room setup');
check(classifyBuilding(mixed.game)==='mixed','Legacy classification uses both unit permits');
check(permitForUnit('toko2_laundry')==='housing'&&permitForUnit('relax1_ruang_laundry')==='housing'
 &&permitForUnit('toko2_minimarket')==='housing'&&permitForUnit('toko2_atm_premium')===undefined
 &&permitForUnit('toko3_bank')===undefined,'Residential services and shared banking');
check(LICENSED_STORES.every(store=>permitForUnit(store.id)==='mall'),'Every licensed brand requires Mall');
for(const id of ['home_kos','home_kapsul','home_menengah','home3_kos','home3_kapsul']){
 check(permitForUnit(id)==='housing'&&unlocked({research:{},buildingPermit:'housing'},id)
  &&!unlocked({research:{},buildingPermit:'mall'},id),`${id} is available at the start for Menara Hunian`);
}
for(const id of ['home3_mewah','home3_privat']){
 check(!unlocked({research:{},buildingPermit:'housing'},id)
  &&researchQuote({research:{},buildingPermit:'housing'},'room:'+id),`${id} requires local-currency research for Menara Hunian`);
}
check(permitForUnit('relax1_loker_penyimpanan')===undefined,'Existing locker keeps its shared facility access');
check(permitForUnit('toko3_kafe_ringan')==='mall'&&permitForUnit('relax3_konter_penitipan')===undefined
 &&permitForUnit('relax3_informasi_saran')===undefined,'Cafe follows commerce permits while both counters are shared');
check(permitForUnit('home4_bangsawan')==='housing'&&permitForUnit('toko4_kompleks_vending')==='mall'
 &&permitForUnit('toko4_gudang_besar')===undefined,'Four-block housing and vending use their permits and storage is shared');
b.land=7;
mixed.game.local=8000;
mixed.economy.global=39;
mixed.blueprints=emptyBlueprints();
mixed.blueprints.ordinary.culinary=7;
mixed.research.technology=1;
const mallResearch='room:toko2_toko_teh';
mixed.researchJob={id:mallResearch,cost:0,ends:time+90_000};
mixed.game.jobs.push({id:1,target:{kind:'structure',x:6,f:0},workers:2,cost:300,started:time,ends:time+90_000});
mixed.international['1']=1;
enableResources(mixed.management,b);
mixed.management.resources!.inventory['fixture']={legacy_food:12};
const store=LICENSED_STORES[0];
const terms=projection(world,mixed.id,time).brandLicenses.find(offer=>offer.room===store.id)?.terms;
check(terms,'Existing brand offer fixture');
const {contract,period}=createBrandPartnership(mixed,store.id,time,terms);
check(openBrandOutlet(contract,period,{x:0,f:0,type:store.id},time),'Active brand fixture');
mixed.management.brandLicenses={[store.id]:period};
world.brandContracts=[contract];
world.permitRulesAt=time;
advanceWorld(world,time);
check(period.partnership,'Brand partnership fixture');
period.partnership.sold=terms.target;
check(!join('Tanpa Izin',3).ok,'A new player must choose a permit');
const classified=projection(world,pure.id,time).permitRegulation;
check(projection(world,shared.id,time).permitCase?.kind==='unassigned'&&classified?.kind==='classified'
 &&classified.permit==='housing'&&pure.buildingPermit==='housing','Assign existing pure towers and prompt shared-only tower');
const mallLetter=projection(world,legacyMall.id,time).permitRegulation;
check(mallLetter?.kind==='classified'&&mallLetter.permit==='mall','Legacy commercial towers receive the Mall classification');
check(!command(world,pure.id,{action:'acknowledgePermitRegulation',permitsAt:time-1},time).ok
 &&projection(world,pure.id,time).permitRegulation?.kind==='classified','An earlier dated acknowledgement cannot dismiss the current letter');
check(command(world,pure.id,{action:'acknowledgePermitRegulation',permitsAt:time},time).ok
 &&command(world,pure.id,{action:'acknowledgePermitRegulation',permitsAt:time},time).ok
 &&!projection(world,pure.id,time).permitRegulation,'The notification stays dismissed after acknowledgement');
const migrated={...pure,joinedAt:time-1,permitAssignedAt:undefined,permitNoticeReadAt:undefined};
check(projection({...world,members:[migrated]},pure.id,time).permitRegulation?.kind==='classified','Previously classified legacy saves receive the letter');
check(command(world,shared.id,{action:'chooseBuildingPermit',permit:'mall'},time).ok&&shared.game.building.rooms.length===1,'Existing shared layout stays intact');
check(!projection(world,shared.id,time).permitCase&&!projection(world,shared.id,time).permitRegulation,'Choosing a permit resolves the shared-only letter');
const notice=projection(world,mixed.id,time).permitCase;
check(notice?.kind==='mixed','Owner receives takeover letter');
check(projection(world,pure.id,time).relocation===undefined,'Relocation wallet is private');
check(!command(world,mixed.id,{action:'resign'},time).ok,'General resignation cannot bypass takeover');
check(command(world,mixed.id,{action:'snapshot'},time).ok
 &&!command(world,mixed.id,{action:'playerProfile',avatarId:'koki-pr',avatarBackgroundId:'03'},time).ok
 &&!command(world,mixed.id,{action:'block',to:pure.id},time).ok
 &&!command(world,mixed.id,{action:'start',target:{kind:'structure',x:6,f:0},workers:1},time).ok,
 'Pending towers can load their snapshot and cannot mutate gameplay or account settings');
const claim={action:'claimPermitCompensation',confirm:true,plot:notice.plot,expectedLocal:notice.compensation.local,
 expectedGlobal:notice.compensation.deposit+notice.workerRefund};
check(notice.compensation.land>0&&notice.compensation.structure>0&&notice.compensation.rooms>0&&notice.compensation.projects===300&&notice.workerRefund===3&&notice.compensation.deposit===terms.deposit&&notice.compensation.bonus===terms.bonus,'Valuation includes paid assets and queued workers');
check(!command(world,mixed.id,{...claim,confirm:false},time).ok&&!command(world,mixed.id,{...claim,expectedLocal:1},time).ok,'Invalid confirmations preserve tower and balances');
check(projection(world,mixed.id,time).me?.game.local===8000,'Old balance remains before confirmation');
check(command(world,mixed.id,claim,time).ok&&command(world,mixed.id,claim,time).ok,'A repeated claim is safe while awaiting placement');
const waiting=projection(world,mixed.id,time);
check(!waiting.me&&waiting.relocation?.local===8000+notice.compensation.local&&waiting.relocation.global===42+terms.deposit,'The single settlement keeps previous balances');
check(waiting.relocation.archive.rooms===3&&!waiting.districts[0].slots.includes(0)&&!world.brandContracts?.length,'Archive kept and old plot and brand become available');
check(join('Pemilik Berikutnya',0,'mall').ok,'Another player can take the released plot');
check(!projection(world,'Pemilik Berikutnya',time).permitRegulation,'A new owner who chose a permit receives no legacy letter');
check(!join(mixed.id,3,'mall',1).ok,'Relocation stays in its original district');
world.openDistricts=[];
check(join(mixed.id,3,'housing').ok,'A displaced owner can return while registration is closed');
const rebuilt=world.members.find(member=>member.id===mixed.id)!;
check(rebuilt.game.local===waiting.relocation.local&&rebuilt.game.building.cells.length===0
 &&rebuilt.buildingPermit==='housing'&&rebuilt.permitArchive?.slot===0,'Replacement tower starts on vacant land with existing settlement');
check(rebuilt.blueprints?.ordinary.culinary===7&&rebuilt.research.technology===1&&rebuilt.researchJob?.id===mallResearch,'Research and blueprints survive the move');
check(!command(world,rebuilt.id,{action:'researchFinish',expectedGlobal:4},time).ok
 &&rebuilt.economy.global===waiting.relocation.global&&rebuilt.researchJob?.ends===time+90_000,
 'A research job from the old permit cannot be accelerated or charge Global');
check(rebuilt.management.resources?.relocationStock?.legacy_food===12,'Stock is held in relocation reserve');
for(let x=0;x<6;x++)addStructure(rebuilt.game.building,x,0);
const warehouse={x:2,f:0,type:'toko1_gudang'};
check(addRoom(rebuilt.game.building,warehouse.type,warehouse.x,warehouse.f).ok,'Replacement warehouse fixture');
const warehouseKey='0:2:toko1_gudang';
const snapshot=simulate(rebuilt.game.building,rebuilt.management);
const warehouseStatus=snapshot.rooms.get(warehouseKey);
check(warehouseStatus,'Warehouse status fixture');
warehouseStatus.active=true;
advanceResources(rebuilt.game,rebuilt.management,snapshot,time);
check(rebuilt.management.resources?.inventory[warehouseKey]?.legacy_food===12,'Reserve transfers when warehouse room becomes available');
check(!command(world,mixed.id,claim,time).ok&&!projection(world,mixed.id,time).relocation,'Final wallet cannot be reclaimed');
check(!unlocked(rebuilt,'restaurant',time)&&unlocked(rebuilt,'home1',time)
 &&!researchQuote(rebuilt,'room:'+store.id),'Housing permit controls unlocks and research');
check(!command(world,rebuilt.id,{action:'start',target:{kind:'room',type:'restaurant',x:0,f:0},workers:1},time).ok,'Housing cannot start mall construction directly');
check(!command(world,rebuilt.id,{action:'claimBrandLicense',id:store.id},time).ok&&projection(world,mixed.id,time).brandLicenses.length===0,'Housing does not receive licensed brand offers');
rebuilt.packMarket={nextId:2,packs:[{id:1,purchaseId:'old-sealed-purchase',size:'large',rewards:[{kind:'unit',id:EXCLUSIVE_UNIT_ID,exclusive:true,field:'culinary',rarity:4}]}]};
check(command(world,rebuilt.id,{action:'revealRewardPack',id:1},time).ok&&rebuilt.blueprints?.legendary===1
 &&!rebuilt.packUnlocks?.includes(EXCLUSIVE_UNIT_ID),'An incompatible sealed reward becomes a legendary blueprint');
const mall=world.members.find(member=>member.id==='Pemilik Berikutnya')!;
check(unlocked(mall,'restaurant',time)&&!unlocked(mall,'home1',time)
 &&projection(world,mall.id,time).brandLicenses.length>0,'Mall permits shops and brand offers');
advanceWorld(world,time+90_000);
check(!rebuilt.researchJob&&rebuilt.research[mallResearch]===1&&!unlocked(rebuilt,mallResearch.slice(5),time+90_000),
 'Research from the old permit can finish on schedule without opening construction under the new permit');
