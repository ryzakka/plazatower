import {buildingReputation,reputationSample,type ReputationDay} from '../src/building-reputation';
import {newQueue,queueStats} from '../src/customer-queue';
import {DAY,newEconomy,type Report} from '../src/economy';
import {newGame} from '../src/construction';
import {newManagement} from '../src/management';
import {publicTower} from '../src/competition';
import {createWorld,command} from '../src/world';

function check(value:unknown,label:string):asserts value{
 if(!value)throw Error(label);
 console.log('OK building reputation '+label);
}
const ledger=(day:number,reputation?:ReputationDay)=>({day,reputation,net:0,tax:0,balance:1000});
const service=(day:number,arrived:number,served:number)=>ledger(day,{service:{arrived,served}});
const homes=(day:number,due:number,renewed:number,recurring:number)=>ledger(day,{
 retention:{due,renewed,assessed:10,recurring},
});
const steady=[service(1,20,20),service(3,5,5),service(6,5,5)];
check(!buildingReputation('mall',steady,6),'the first window covers seven virtual days');
const badge=buildingReputation('mall',steady,7);
check(badge?.kind==='service'&&badge.served===30&&badge.arrived===30&&badge.days===3&&badge.from===1&&!badge.grace,
 'actual queue totals are aggregated over the window');
const bad=[...steady,service(8,20,5),service(9,20,5)];
check(buildingReputation('mall',bad,8)?.grace,'one failed window grants one further day');
check(!buildingReputation('mall',bad,9),'two failed windows remove the title');
check(!buildingReputation('mall',[service(7,200,200)],7),'a single busy day cannot earn the title');
check(!buildingReputation('mall',[1,2,3,4,5,6,7].map(day=>ledger(day)),7),'older ledgers need real queue samples');
check(!buildingReputation('housing',steady,7),'a housing permit uses its own metric');

const satisfied=[homes(3,2,2,1),homes(4,2,1,1),homes(7,2,2,0)];
const residentBadge=buildingReputation('housing',satisfied,7);
check(residentBadge?.kind==='retention'&&residentBadge.renewed===5&&residentBadge.due===6&&residentBadge.recurring===2,
 'renewals and resident-day complaints both contribute');
check(buildingReputation('housing',satisfied.map(row=>homes(row.day,0,0,0)),7),'resident assessments count before real-time leases come due');
check(!buildingReputation('housing',satisfied.map(row=>homes(row.day,2,2,3)),7),'recurring complaints can disqualify a highly occupied building');

const queue=newQueue('food',1,1,1,1,[8,0,0],0);
queue.arrived=8;queue.served=7;
const report={rooms:{food:{customerQueue:queueStats(queue)},empty:{}}} as unknown as Report;
check(reputationSample(report)?.service?.served===7&&reputationSample(report)?.service?.arrived===8,
 'daily observation comes from recorded queue outcomes');
check(reputationSample({rooms:{grocery:{sold:100}}} as unknown as Report)===undefined,'daily sales without queues remain unmeasured');

const at=DAY*10,world=createWorld(at);
world.permitRulesAt=at;
check(command(world,'player',{action:'join',district:0,slot:0,permit:'mall',name:'Menara Uji',color:'#b57c78',emblem:'◆'},at).ok,'public sign fixture');
const player=world.members[0];
player.game=newGame();player.management=newManagement();player.economy=newEconomy(at);
player.economy.day=7;player.economy.history=steady;
check(publicTower(player,at).reputation?.kind==='service','the district projection publishes the earned title and evidence');
player.economy.bankrupt=true;
check(!publicTower(player,at).reputation,'closed bankrupt buildings do not advertise an active title');
