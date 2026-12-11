import {emptyBlueprints,unitBlueprintRecipe} from '../src/blueprints';
import {partnershipOutcome,recordBrandSales} from '../src/brand-licenses';
import {CATALOG,roomType} from '../src/catalog';
import {DAY} from '../src/economy';
import {MANAGER_CATALOG,recruitmentPrice} from '../src/manager-catalog';
import {DEFAULT_BRAND_PRICE,DEFAULT_RESEARCH_PRICES,MANAGER_BASE_G,type MarketPricing} from '../src/market-pricing';
import {EXCLUSIVE_UNIT_ID} from '../src/pack-catalog';
import {advanceWorld,command,createWorld,isUnitResearch,projection,researchQuote,unitResearchOffer} from '../src/world';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const now=Date.UTC(2026,11,9);
const w=createWorld(now),owner='market-price-owner';
const prices:MarketPricing={
 research:{basic:{...DEFAULT_RESEARCH_PRICES.basic,local_per_tile:1900,upgrade_local_per_level:4500}},
 researchUnits:{toko1_atm:{tier:'exclusive',local_price:null,ordinary_count:null,legendary_count:2}},
 premium:{'tier-2':{coins:2222,rupiah:6666,visible:false}},
 effects:{discount:85},
 managers:{senior:23},
 packs:{small:9},
 brandCategories:{computers:{...DEFAULT_BRAND_PRICE,deposit_g:4,missed_build_g:3,support_percent:40}},
 brands:{license_lenovo:{bonus_local:900,missed_build_g:2}},
};
const act=(op:Record<string,unknown>,pricing=prices)=>command(w,owner,op,now,pricing);
const view=(pricing=prices)=>projection(w,owner,now,undefined,undefined,pricing);
check(act({action:'join',district:0,slot:0,name:'Uji Harga',color:'#b57c78',emblem:'☀'}).ok,'pricing fixture joins');
const member=w.members[0];
member.game.local=100000;
member.economy.global=100;
const cash=()=>member.game.local;
const global=()=>member.economy.global;
check(MANAGER_CATALOG.every(candidate=>recruitmentPrice(candidate,MANAGER_BASE_G)===candidate.costG),'seed rank prices preserve every individual manager price');
check(CATALOG.filter(type=>isUnitResearch(type.id)).every(type=>{
 const initial=unitBlueprintRecipe(type),seed=unitResearchOffer(type,{research:DEFAULT_RESEARCH_PRICES});
 return JSON.stringify(seed.blueprint)===JSON.stringify(initial);
}),'seed research tiers preserve the existing blueprint recipes');
check(!isUnitResearch(EXCLUSIVE_UNIT_ID),'pack-only prize remains outside paid research');
check(view().marketPricing?.premium?.['tier-2']?.rupiah===6666&&view().marketPricing?.premium?.['tier-2']?.visible===false,'catalog exposes configured premium amounts and visibility');
check(researchQuote(member,'technology',undefined,prices)?.cost===4500,'technology improvements read the market base price');
const local=unitResearchOffer(roomType('toko1_atm')!,{research:prices.research});
check(local.cost===1900,'Local research uses the configured price per tile');
check(!act({action:'research',id:'technology',expectedCost:3000}).ok&&cash()===100000,'stale Local research price leaves wallet intact');
check(!act({action:'research',id:'technology'}).ok,'configured Local research requires accepted price');
check(act({action:'research',id:'technology',expectedCost:4500}).ok,'technology research accepts the new price');
check(member.researchJob?.cost===4500&&cash()===95500,'the paid research amount is stored in the job');
member.researchJob=null;
member.blueprints={...emptyBlueprints(),legendary:3,ordinary:{operations:6}};
const atm='room:toko1_atm';
const exclusive=researchQuote(member,atm,undefined,prices)!;
check(exclusive.cost===0&&exclusive.blueprint?.ordinary===0&&exclusive.blueprint.legendary===2&&!exclusive.blueprint.field,'exclusive research quote uses only Legendary blueprints');
check(!act({action:'research',id:atm,expectedCost:1500}).ok,'server prevents an old cash quote from buying an exclusive research');
check(act({action:'research',id:atm,expectedCost:0,expectedBlueprint:exclusive.blueprint}).ok&&member.blueprints.legendary===1&&member.blueprints.ordinary.operations===6&&cash()===95500,'exclusive research debits only Legendary sheets');
check(!act({action:'buyBuildingEffect',id:'discount',expectedCost:60}).ok&&cash()===95500,'stale effect price leaves wallet intact');
check(act({action:'buyBuildingEffect',id:'discount',expectedCost:85}).ok&&cash()===95415&&member.management.effects?.items.discount===1,'configured effect price debits the Local wallet');
check(!act({action:'hireManager',id:'dimas-mahendra',expectedGlobal:15}).ok&&global()===100,'stale manager price leaves wallet intact');
check(act({action:'hireManager',id:'dimas-mahendra',expectedGlobal:24}).ok&&global()===76,'manager recruitment uses the configured rank plus the initial candidate difference');
const pack={action:'buyRewardPack',size:'small',purchaseId:'market-price-pack-1'};
check(!act({...pack,expectedGlobal:5}).ok&&global()===76,'stale pack price leaves wallet intact');
check(act({...pack,expectedGlobal:9}).ok&&global()===67,'the configured pack price debits the Global wallet');
check(act({...pack,expectedGlobal:9},{...prices,packs:{small:11}}).ok&&global()===67&&member.packMarket?.packs.length===1,'retry does not buy a second pack after a price change');
const lenovo='license_lenovo';
const oldOffer=view({}).brandLicenses.find(offer=>offer.room===lenovo)!.terms;
const terms=view().brandLicenses.find(offer=>offer.room===lenovo)!.terms!;
const acer=view().brandLicenses.find(offer=>offer.room==='license_acer')!.terms!;
check(terms.deposit===4&&terms.bonus===900&&terms.missedBuildG===2&&terms.support>0&&acer.deposit===4&&acer.missedBuildG===3&&acer.bonus!==900,'brand overrides and category defaults resolve independently');
const license={action:'claimBrandLicense',id:lenovo};
check(!act({...license,expectedTerms:oldOffer}).ok&&global()===67,'stale brand terms leave the deposit untouched');
check(act({...license,expectedTerms:terms}).ok&&global()===63,'signing deducts the quoted category deposit');
const period=member.management.brandLicenses![lenovo]!;
const contract=period.partnership!;
const outlet={type:lenovo,x:0,f:0};
contract.openedAt=now;contract.outlet='0:0:'+lenovo;
const before=cash();
const legacy={...period,partnership:{...contract,terms:{...terms,targetOnly:undefined},sold:Math.ceil(terms.target/2)}};
check(partnershipOutcome(legacy)?.bonus===Math.floor(terms.bonus*legacy.partnership.sold/terms.target),'previous contracts retain their signed proportional bonus');
const advance=(at:number)=>{
 member.lastSeen=at;
 for(const district of w.districts)district.nextAt=at+DAY;
 member.economy.nextAt=at+DAY;
 check(!advanceWorld(w,at),'pricing fixture advances');
};
recordBrandSales(member.management.brandLicenses,outlet,now+1,terms.target-1);
advance(now+1);
check(cash()===before&&!contract.bonusPaidAt,'new contracts receive no bonus below target');
const changedPrices={...prices,brands:{license_lenovo:{bonus_local:1800}}};
check(view(changedPrices).brandLicenses.find(offer=>offer.room===lenovo)?.partnership?.terms.bonus===900,'signed bonus remains fixed after admin edits');
recordBrandSales(member.management.brandLicenses,outlet,now+2,1);
advance(now+2);
check(cash()===before+900&&contract.bonusPaidAt===now+2,'target completion pays the agreed bonus immediately');
advance(now+3);
advance(period.endsAt);
check(cash()===before+900&&global()===67&&member.brandOutcomes?.[lenovo]?.bonus===900,'contract expiry refunds the deposit without paying the bonus twice');

member.buildingPermit='mall';
const feverSeed={...prices,effects:{...prices.effects,fever:100}};
const feverChanged={...feverSeed,effects:{...feverSeed.effects,fever:135}};
const buyFever={action:'buyBuildingEffect',id:'fever'};
const feverBalance=cash();
check(view(feverSeed).marketPricing?.effects?.fever===100&&view(feverChanged).marketPricing?.effects?.fever===135,
 'the shop receives the seeded Fever price and subsequent admin edits through market pricing');
check(!act({...buyFever,expectedCost:100},feverChanged).ok&&cash()===feverBalance&&!member.management.effects?.items.fever,
 'a stale Fever quote cannot debit the player or add an item');
check(act({...buyFever,expectedCost:135},feverChanged).ok&&cash()===feverBalance-135&&member.management.effects?.items.fever===1,
 'buying Fever uses the configured Supabase price');
