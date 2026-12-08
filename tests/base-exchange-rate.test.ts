import {addRoom,addStructure} from '../src/building';
import {BASE_EXCHANGE_RATE,indexedExchangeRate} from '../src/currency';
import {DAY,exchangeQuote} from '../src/economy';
import {DEFAULT_POLICY} from '../src/economic-policy';
import {publishedDistrictRate} from '../src/exchange-rates';
import {advanceWorld,command,createWorld,districtIndex,projection} from '../src/world';

function check(condition:unknown,label:string){
 if(!condition)throw Error(label);
 console.log('OK '+label);
}
const now=Date.UTC(2026,11,8);
const world=createWorld(now);
const id='merchant';
check(command(world,id,{action:'join',district:0,slot:0,name:'Gedung Bursa',color:'#b57c78',emblem:'☀'},now).ok,'exchange fixture joins');
const player=world.members[0];
player.economy.global=20;
const oldQuote=exchangeQuote(player.economy,'GL',1);
const oldBalance=player.game.local;
const configure=(baseExchangeRate:number,at:number)=>advanceWorld(world,at,24,{policy:{...DEFAULT_POLICY},updatedAt:at,baseExchangeRate});

configure(3000,now+1000);
let view=projection(world,id,now+1000);
check(view.baseExchangeRate===3000&&view.rate===3000&&view.competition?.skyline.every(entry=>entry.rate===3000),'updated base reaches the wallet and all unindexed districts');
check(!command(world,id,{action:'exchange',direction:'GL',amount:1,expectedRate:BASE_EXCHANGE_RATE,expectedOutput:oldQuote},now+1000).ok,'stale quote rejected');
check(player.economy.global===20&&player.game.local===oldBalance,'stale quote leaves balances intact');
const output=exchangeQuote(player.economy,'GL',1);
check(output===2790&&command(world,id,{action:'exchange',direction:'GL',amount:1,expectedRate:3000,expectedOutput:output},now+1500).ok,'server uses the configured base for settlement');
check(player.game.local===oldBalance+2790&&player.economy.global===19,'server settles the exact wallet quote');

const building=player.game.building;
building.land=8;
for(let x=0;x<8;x++)check(addStructure(building,x,0).ok,'prepare structure '+x);
for(const [type,x] of [['entry',0],['power',2],['water',4],['drink',6]] as const)check(addRoom(building,type,x,0).ok,'prepare '+type);
advanceWorld(world,now+DAY);
check(player.economy.report,'district has an economic report');
const current=districtIndex(world,0);
const oldReportRate=player.economy.report?.rate;
const strength=.35*current.productivity+.25*current.fulfillment+.20*current.assets+.15*current.stability+.05*current.population;

configure(6000,now+DAY+1000);
view=projection(world,id,now+DAY+1000);
check(view.rate===indexedExchangeRate(strength,6000)&&view.rate!==6000,'developed district retains its adjustment around the new base');
check(publishedDistrictRate(view,0)===view.rate&&publishedDistrictRate(view,1)===6000,'own and foreign quotes accept rates outside the old hardcoded range');
check(player.economy.report?.rate===oldReportRate,'editing the base leaves settled reports intact');

configure(100,now+DAY+2000);
view=projection(world,id,now+DAY+2000);
check(publishedDistrictRate(view,1)===100,'a configured low base is distinguishable from a legacy value');
configure(100,now+DAY+3000);
check(player.economy.rate===world.districts[0].rate&&player.economy.rate<=120,'later snapshots retain the configured low rate');
