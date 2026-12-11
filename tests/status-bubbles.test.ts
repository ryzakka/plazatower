import {BUBBLE_FRAMES,BUBBLE_ICONS,bubbleWidth} from '../src/status-bubble-assets';
import {unitBubbleIssues} from '../src/unit-bubble-status';
import {notableVisitorIcon,queuedBubbleIcon,visitorBubbleIcon} from '../src/visitor-bubble';
import {recordVisitorCue,trimVisitorMoves,type VisitorMovement} from '../src/visitor-needs';
import {advanceQueue,newQueue} from '../src/customer-queue';
import {addRoom,addStructure,emptyBuilding} from '../src/building';
import {newManagement,roomKey,simulate} from '../src/management';

function check(on:unknown,label:string){if(!on)throw Error(label);console.log('OK '+label);}
check(new Set(BUBBLE_ICONS).size===35&&BUBBLE_ICONS.includes('kontrak-masuk')&&BUBBLE_ICONS.includes('hunian-kosong')
 &&Object.keys(BUBBLE_FRAMES).length===3,'35 distinct status icons include both housing markers and retain 3 frames');
check(bubbleWidth(.2)===14&&bubbleWidth(1.2)===20,'only small activity icons are shown across camera zooms');

const b=emptyBuilding(),m=newManagement();
for(let x=0;x<5;x++)addStructure(b,x,0);
addRoom(b,'entry',0,0);
addRoom(b,'drink',4,0);
const unit=b.rooms[1],state=simulate(b,m).rooms.get(roomKey(unit))!;
const kinds=unitBubbleIssues({state:{...state,active:false,condition:0,shortages:undefined,reason:'Belum mendapat akses'},stock:true,shipment:true});
check(kinds.join(',')==='repair,access,stock,shipment','primary issue is damage while the other conditions stay available in diagnosis');
check(unitBubbleIssues({state:{...state,active:false,shortages:['power','water']},disabled:true})[0]==='disabled','manual deactivation leads the unit status');
check(unitBubbleIssues({state:{...state,active:false,shortages:['power','water']}}).join(',')==='power,water','separate actual electricity and water shortages');
check(unitBubbleIssues({state:{...state,shortages:undefined,active:true},closed:true,renewed:true})[0]==='hours','closure is a separate scheduled condition');
check(unitBubbleIssues({state:{...state,shortages:undefined,active:true},patrol:['waste','security'],waste:true}).join(',')==='waste,security',
 'patrol and depot issues are available once per unit');

const moves:VisitorMovement[]=[];
const walk:VisitorMovement={id:'unit/1',goal:'cash',phase:'walk',from:1,until:8,path:[{x:0,f:0},{x:1,f:0}],kinds:['walk'],cue:{icon:'uang-tunai-habis',until:2}};
check(visitorBubbleIcon(walk,1.5,false)==='uang-tunai-habis'&&visitorBubbleIcon(walk,3,false)==='atm','low cash cue switches to ATM once the trip is underway');
check(notableVisitorIcon(walk,1.5,false)==='uang-tunai-habis'&&notableVisitorIcon(walk,3,true)===undefined&&
 notableVisitorIcon({...walk,goal:'shop',phase:'wait',cue:undefined},3,true)===undefined,
 'routine shopping, walking, and waiting have no overhead icon');
check(visitorBubbleIcon({...walk,goal:'toilet',phase:'wait',waitingRoom:true},3,true)==='ruang-tunggu','assigned waiting room has its own cue');
check(queuedBubbleIcon(false,false,9,12)==='tidak-sabar'&&queuedBubbleIcon(false,true,9,12)==='ruang-tunggu','queue impatience and seating follow different recorded states');

const q=newQueue('drink',1,1,1,1,[2,0,0],0);
advanceQueue(q,8,20,s=>s===0||s===7?1:0,()=>true,true,()=>true,()=>true,undefined,undefined,undefined,
 (customer,at,served)=>recordVisitorCue(moves,20,'unit/'+customer.arrival,{x:4,f:0},at,served?'senang':'kecewa'));
advanceQueue(q,15,20,()=>0,()=>true,true,()=>true,()=>false,undefined,undefined,undefined,
 (customer,at,served)=>recordVisitorCue(moves,20,'unit/'+customer.arrival,{x:4,f:0},at,served?'senang':'kecewa'));
check(q.served===1&&q.left===1&&moves.map(move=>move.event).join(',')==='senang,kecewa','settled and failed checkouts emit their actual reactions once');
check(visitorBubbleIcon(moves[0],5,false)===undefined&&visitorBubbleIcon(moves[0],5,true)==='senang','brief expressions are available only at close zoom');
trimVisitorMoves(moves,60);
check(!moves.length,'visitor reactions expire and are removed from replay');

const crowded:VisitorMovement[]=[walk];
for(let i=0;i<120;i++)recordVisitorCue(crowded,60,'reaction/'+i,{x:4,f:0},8,'senang');
trimVisitorMoves(crowded,9);
check(crowded.includes(walk)&&crowded.length===25,'a busy checkout cannot evict visitors following a route from replay');
