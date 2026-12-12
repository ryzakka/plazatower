import {cancel,commitStructureBatch,newGame,planStructureBatch,settle} from '../src/construction';
import {DAY,newEconomy,prepareLiveDistrict} from '../src/economy';
import {newManagement} from '../src/management';
import {newResources} from '../src/resources';
import {towerEventChanges,type TowerEvent} from '../src/tower-event-effects';

function check(value:unknown,label:string){
 if(!value)throw new Error(label);
 console.log('OK tower effects '+label);
}

const now=DAY*100;
const game=newGame(),economy=newEconomy(now),management=newManagement(),resources=newResources();
const read=(previous:Parameters<typeof towerEventChanges>[0],at=now,newRooms:string[]=[])=>towerEventChanges(previous,game.building,economy,resources,newRooms,at);
const batch=planStructureBatch(game,{x:0,f:0},{x:3,f:0},now);
if(!batch.ok)throw new Error(batch.reason);
commitStructureBatch(game,batch);
const initial=read(undefined);
check(initial.events.length===0,'loaded state is just a baseline');
check(cancel(game,batch.jobs[3].id).ok&&read(initial.state).events.length===0,'cancelling a project does not show success');
settle(game,now+batch.seconds*1000);
const constructed=read(initial.state,now+batch.seconds*1000);
const [structure]=constructed.events;
check(constructed.events.length===1&&structure.kind==='structure'&&structure.count===3&&structure.x===1.5,
 'adjacent completed blocks share a single effect at the centre');
check(read(constructed.state).events.length===0,'repeated renders do not replay construction');

prepareLiveDistrict([{game,economy,management}],now,now+DAY);
const start=now+1000;
const home='0:1:home2',dock='0:3:util_loading_dock',plant='0:0:power',store='0:4:drink';
const life={class:0 as const,profile:'worker' as const,tenancyStartedAt:start,renewal:8,satisfaction:75,complaints:0};
economy.people={next:4,residents:[{id:'tenant-1',home,life},{id:'tenant-2',home,life}],staff:{},manual:{}};
resources.lastUnload={dock,at:start,quantity:9};
resources.completedRepairs=[{key:plant,at:start}];
economy.liveDay!.fever={startsAt:start,endsAt:start+30_000,visits:{[store]:4,ignored:0}};
const changes=read(constructed.state,start,[home]);
const expected:TowerEvent[]=[
 {kind:'delivery',room:dock,count:9},{kind:'moveIn',room:home,count:2},{kind:'room',room:home},
 {kind:'repair',room:plant},{kind:'fever',room:store},
];
check(JSON.stringify(changes.events)===JSON.stringify(expected),'confirmed delivery, new tenants, room completion, repair and Fever have distinct effects');
check(read(changes.state,start+1).events.length===0,'a repeated snapshot does not replay confirmed events');
resources.lastUnload.quantity+=3;
economy.people.residents[0].home='0:2:home2';
const later=read(changes.state,start+1);
check(later.events.length===1&&later.events[0].kind==='delivery'&&later.events[0].count===3,
 'more cargo at the same recorded time shows only the newly unloaded units and room switches do not count as arrivals');
check(read(constructed.state,start+50_000).events.length===0,'stale recorded events from a catch-up do not animate');
check(read(undefined,start,[home]).events.length===0,'a first view never displays historical effects');
