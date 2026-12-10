import {BUILDING_EFFECT_ICONS,LICENSE_STAGE_ICONS,RESEARCH_ACTIVITY_ICON,SHIPMENT_ICON} from '../src/activity-icons';
import {buildingActivities} from '../src/building-activities';
import {createBrandPartnership} from '../src/brand-licenses';
import {newGame} from '../src/construction';
import {DAY,LEGACY_DAY} from '../src/day-clock';
import {newEconomy} from '../src/economy';
import {newManagement,roomKey} from '../src/management';
import {newResources} from '../src/resources';

function check(ok:unknown,label:string):asserts ok{
 if(!ok)throw Error(label);
 console.log('OK building activity '+label);
}

const start=DAY*100;
const game=newGame(),management=newManagement(),economy=newEconomy(start);
economy.dayLengthMs=DAY;
economy.nextAt=start+DAY;
const id='license_lenovo';
const {period}=createBrandPartnership({id:'player',district:0},id,start,{
 deposit:20,support:500,bonus:1000,target:80,schedule:{dayMs:DAY,warning:3,build:12,ready:3},
});
const brand=period.partnership!;
management.brandLicenses={[id]:period};
const track=(key:string,now=start)=>buildingActivities(game,management,economy,now).find(item=>item.id===key);
check(track(id)?.deadline.at===brand.buildBy&&track(id)?.status==='Siap untuk dibangun'&&!track(id)?.progress,
 'a signed contract uses its actual build deadline without invented progress');
check(track(id)?.icon===LICENSE_STAGE_ICONS.signed,'a new contract shows the signed parchment');
game.jobs.push({id:1,target:{kind:'room',type:id,x:1,f:0},cost:0,started:start,ends:start+2000});
const building=track(id,start+1000);
check(building?.progress?.value===50&&building.deadline.at===brand.buildBy,
 'the build percentage tracks the job while the contract shows its own deadline');
check(building?.icon===LICENSE_STAGE_ICONS.building,'a construction job switches the contract art to the helmet');
game.jobs=[];
brand.builtAt=start+2000;
brand.readyBy=brand.buildBy+3*DAY;
period.endsAt=brand.readyBy;
check(track(id)?.deadline.at===brand.readyBy&&track(id)?.deadline.label==='Tenggat kesiapan',
 'the built outlet shows its separate readiness deadline');
check(track(id)?.icon===LICENSE_STAGE_ICONS.preparing,'the readiness step uses the door and wrench');
brand.openedAt=start+3000;
period.endsAt=brand.openedAt+7*86_400_000;
brand.sold=28;
const operating=track(id,start+6000);
check(operating?.progress?.max===80&&operating.progress.value===28&&operating.deadline.at===period.endsAt,
 'operating contracts use sales toward the target and the real contract end');
check(operating?.icon===LICENSE_STAGE_ICONS.operating,'an open outlet uses the storefront icon');
brand.sold=80;
check(track(id)?.progress?.label==='Target transaksi tercapai','meeting the target updates the activity');

management.effects={items:{floor:1},campaigns:{sale:{fromDay:1},concert:{fromDay:1}}};
check(track('sale')?.status==='Terjadwal'&&track('sale')?.deadline.at===economy.nextAt&&!track('sale')?.progress,
 'activating a campaign tracks the next boundary before the effect starts');
check(track('sale')?.icon===BUILDING_EFFECT_ICONS.sale,'scheduled effects use their own artwork');
check(!track('floor'),'stored inventory is excluded from activity');
economy.day=1;
economy.nextAt=start+2*DAY;
const midway=track('sale',start+DAY*1.5);
check(midway?.status==='Aktif'&&midway.progress?.value===.5&&midway.progress.max===2&&midway.deadline.at===start+3*DAY,
 'campaign progress uses the fractional virtual day and its actual duration');
economy.day=2;
economy.nextAt=start+3*DAY;
check(!track('concert',start+DAY*2)&&track('sale',start+DAY*2)?.deadline.at===economy.nextAt,
 'one-day and two-day effects expire at different boundaries');
economy.day=3;
check(!track('sale',start+DAY*3),'an expired effect leaves the dock');

economy.dayLengthMs=LEGACY_DAY;
economy.day=1;
economy.nextAt=start+LEGACY_DAY;
check(track('sale')?.deadline.at===economy.nextAt+DAY,'the legacy clock honors the current boundary before the faster cadence');

const room={type:'power',x:0,f:0};
game.building.rooms.push(room);
management.resources=newResources();
management.resources.repairs={[roomKey(room)]:{technicians:1,ends:start+4000,quickened:true}};
management.resources.orders=[{id:4,arrives:start+5000,extraUnits:5,cargo:[]}];
check(track('repair:'+roomKey(room))?.deadline.at===start+4000,'using a repair kit follows the shortened job');
check(track('truck:4',start+5500)?.deadline.reached==='Menunggu bongkar','extra supply follows its truck after arrival');
check(track('truck:4')?.icon===BUILDING_EFFECT_ICONS.truck&&String(BUILDING_EFFECT_ICONS.truck)!==SHIPMENT_ICON,
 'the extra load and ordinary delivery have distinct icons');
management.resources.orders=[];
check(!track('truck:4',start+5500),'a delivered order leaves the dock');

const research={id:'technology',name:'Teknologi Konstruksi',ends:start+12_000};
const running=buildingActivities(game,management,economy,start,research).find(item=>item.group==='research');
check(running?.icon===RESEARCH_ACTIVITY_ICON&&running.deadline.at===research.ends&&running.destination.kind==='research',
 'research tracks its actual completion time and opens the research market');
check(!track('research:technology'),'the dock hides research when no job is running');
