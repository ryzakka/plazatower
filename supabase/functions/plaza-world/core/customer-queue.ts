// Authoritative, bounded, deterministic service queues. Times are seconds relative to the live day.
import {roomType} from './catalog.ts';
import type {Building,Room} from './building.ts';
import type {VisitorQueue,VisitorTrip} from './visitor-needs.ts';
import type {QueueSeating,WaitingSeat} from './waiting-rooms.ts';
import type {ResidentPurchase} from './resident-finances.ts';
import type {VisitOrigin} from './tower-attendance.ts';
export type CustomerClass=0|1|2;
export type Customer={since:number;cls:CustomerClass;retry:boolean;mallVisit?:VisitOrigin;external?:true;advertised?:true;arrival?:number;visit?:string;purchase?:ResidentPurchase;seat?:WaitingSeat};
type Serving=Customer&{done:number};
export type QueueStats={arrived:number;served:number;waiting:number;serving:number;left:number;redirected:number;incoming:number;slots:number;inside:number;queueLimit:number;progress:number;overflow:number;peakOverflow:number;overflowSeconds:number;waitTotal:number;started:number;slow:boolean;staffShort:boolean;duration:number;seated?:number;waitingRoom?:{room:string;capacity:number;available:number}};
export type CustomerQueue={cursor:number;seconds:number;slots:number;inside:number;corridor:number;patience:number;staffShort:boolean;remaining:[number,number,number];classesSold:[number,number,number];redirectable:[number,number,number];redirectHours?:Partial<Record<CustomerClass,(number|null)[]>>;wait:Customer[];service:Serving[];arrived:number;served:number;left:number;redirected:number;incoming:number;peakOverflow:number;overflowSeconds:number;waitTotal:number;started:number;trips?:{customer:Customer;trip:VisitorTrip}[];refunds?:ResidentPurchase[];residentRedirects?:ResidentPurchase[];waitingRoom?:QueueStats['waitingRoom']};
const durations:Record<string,number>={automatic:2,vending:2,bakery:3,drink:5,dining:8,fresh:3,grocery:3,pharmacy:4,clinic:10,salon:10,laundry:5,service:5,cinema:20,arcade:8,library:5,fitness:10,electronics:5,fashion:4,luxury:6,retail:4};
export function queueCorridor(b:Building,r:Room){const width=roomType(r.type)?.width??1;const free=(x:number)=>b.cells.some(c=>c.f===r.f&&c.x===x)&&!b.rooms.some(z=>{const t=roomType(z.type);return !!t&&z.f<=r.f&&z.f+(t.height??1)>r.f&&x>=z.x&&x<z.x+t.width;});const left:number[]=[],right:number[]=[];for(let x=r.x-1;x>=0&&left.length<4&&free(x);x--)left.push(x);for(let x=r.x+width;x<b.land&&right.length<4&&free(x);x++)right.push(x);return left.length>=right.length?left:right;}
export function newQueue(family:string,width:number,level:number,staff:number,jobs:number,classes:[number,number,number],corridorBlocks:number):CustomerQueue{
 const auto=family==='automatic'||family==='vending';const slots=auto?Math.max(1,width*level):Math.min(width*level+1,staff);return {cursor:-1,seconds:Math.max(1,(durations[family]??4)-(level-1)),slots,inside:Math.max(2,width*2),corridor:Math.min(8,corridorBlocks*2),patience:family==='cinema'||family==='clinic'?20:12,staffShort:!auto&&staff<jobs,remaining:[...classes],classesSold:[0,0,0],redirectable:[0,0,0],wait:[],service:[],arrived:0,served:0,left:0,redirected:0,incoming:0,peakOverflow:0,overflowSeconds:0,waitTotal:0,started:0};
}
function abandon(q:CustomerQueue,c:Customer){
 q.left++;
 if(c.purchase){
  if(!c.retry&&c.purchase.bank===0){
   c.purchase.redirectVisitHour=c.mallVisit?.hour;
   (q.residentRedirects??=[]).push(c.purchase);
  }else (q.refunds??=[]).push(c.purchase);
 }else if(!c.retry&&!c.external){
  const prior=q.redirectable[c.cls]++;
  if(c.mallVisit||q.redirectHours?.[c.cls]){
   const hours=((q.redirectHours??={})[c.cls]??=Array<number|null>(prior).fill(null));
   hours.push(c.mallVisit?.hour??null);
  }
 }
}
function nextClass(q:CustomerQueue):CustomerClass{let i:CustomerClass=0;for(const j of [1,2] as const)if(q.remaining[j]>q.remaining[i])i=j;if(q.remaining[i]>0)q.remaining[i]--;return i;}
export const standingCustomers=(q:CustomerQueue)=>q.wait.filter(c=>!c.seat).length;
export const regularQueueHasSpace=(q:CustomerQueue)=>standingCustomers(q)+q.service.length<q.inside+q.corridor+q.slots;
const SEATED_PATIENCE=6;
function join(q:CustomerQueue,c:Customer,eligible:boolean,area?:QueueSeating){
 if(!eligible||q.slots===0){abandon(q,c);return;}
 if(area&&standingCustomers(q)+q.service.length>=q.inside+q.slots)c.seat=area.reserve(c.since);
 if(c.seat||regularQueueHasSpace(q))q.wait.push(c);
 else abandon(q,c);
}
const tripSpace=(q:CustomerQueue)=>(q.trips?.length??0)<q.inside+q.corridor+q.slots+8;
function add(q:CustomerQueue,c:Customer,eligible:boolean,visitors?:VisitorQueue,cost=0,area?:QueueSeating){
 q.arrived++;
 if(eligible)c.arrival=q.arrived;
 const trip=c.arrival!==undefined&&q.slots>0&&tripSpace(q)?visitors?.begin(c.arrival,c.since,cost,c.purchase):undefined;
 if(trip==='leave'||!trip&&!!c.purchase?.bank){abandon(q,c);return;}
 if(trip){
  (q.trips??=[]).push({customer:c,trip});
  return;
 }
 join(q,c,eligible,area);
}
export function advanceQueue(q:CustomerQueue,through:number,daySeconds:number,dueAt:(second:number)=>number|{local:number;external:number;advertised?:number;fever?:number},isOpen:(second:number)=>boolean,eligible:boolean,hasStock:()=>boolean,complete:(cls:CustomerClass,external:true|undefined,customer:Customer,second:number)=>boolean,visitor?:{queue:VisitorQueue;price:(external?:true)=>number},claim?:(cls:CustomerClass)=>ResidentPurchase|undefined,seating?:{area?:QueueSeating;release:(seat:WaitingSeat)=>void},outcome?:(customer:Customer,second:number,served:boolean)=>void,enter?:(second:number,outsideIndex?:number)=>VisitOrigin|undefined){
 const end=Math.min(daySeconds,Math.max(-1,Math.floor(through)));let changed=false;
 const area=seating?.area;
 const stand=(c:Customer)=>{
  if(!c.seat)return;
  seating?.release(c.seat);delete c.seat;
 };
 for(let s=q.cursor+1;s<=end;s++){
  const open=eligible&&s<daySeconds&&isOpen(s);
  const leave=(customer:Customer)=>{
   abandon(q,customer);
   outcome?.(customer,s,false);
  };
  for(const c of q.service){
   if(!eligible||c.done>s&&!open){leave(c);changed=true;}
   else if(c.done<=s){
    if(complete(c.cls,c.external,c,s)){
     q.served++;
     if(!c.external)q.classesSold[c.cls]++;
     outcome?.(c,s,true);
    }else leave(c);
    changed=true;
   }
  }
  q.service=q.service.filter(c=>eligible&&c.done>s&&open);
  const prior=q.wait.length;
  let readyToServe=Math.max(0,q.slots-q.service.length);
  let standing=0;
  q.wait=q.wait.filter(c=>{
   if(c.seat&&!area?.valid(c.seat)){stand(c);changed=true;}
   if(!open||s-c.since>=q.patience+(c.seat?SEATED_PATIENCE:0)||!hasStock()){
    stand(c);leave(c);return false;
   }
   if(!c.seat&&standing+q.service.length>=q.inside+q.corridor+q.slots){
    leave(c);return false;
   }
   if(readyToServe>0){readyToServe--;if(!c.seat)standing++;return true;}
   if(c.seat)return true;
   if(c.arrival===undefined||c.visit||!visitor?.queue.takeBreak||!tripSpace(q)){standing++;return true;}
   const trip=visitor.queue.takeBreak(c.arrival,s,s-c.since,visitor.price(c.external),c.purchase);
   if(!trip){standing++;return true;}
   (q.trips??=[]).push({customer:c,trip});
   return false;
  });
  if(prior!==q.wait.length)changed=true;
  if(visitor&&q.trips?.length){
   const {queue,price}=visitor;
   q.trips=q.trips.filter(({customer,trip})=>{
    const result=open?queue.advance(trip,s,price(customer.external),customer.purchase):'leave';
    if(result==='walking')return true;
    queue.cancel(trip,s);
    const before=q.left;
    join(q,{...customer,since:s,visit:trip.id},result==='ready'&&hasStock(),area);
    if(q.left>before&&(result==='ready'||!open))outcome?.({...customer,visit:trip.id},s,false);
    return false;
   });
  }
  const due=dueAt(s),local=typeof due==='number'?due:due.local,external=typeof due==='number'?0:due.external;
  for(let i=0;i<local;i++){
   const cls=nextClass(q),mallVisit=enter?.(s),purchase=claim?.(cls);
   if(claim&&!purchase){q.arrived++;q.left++;}
   else add(q,{since:s,cls,retry:false,mallVisit,...(purchase?{purchase}:undefined)},open&&hasStock(),visitor?.queue,visitor?.price(),area);
   changed=true;
  }
  for(let i=0;i<external;i++){add(q,{since:s,cls:0,retry:false,external:true,mallVisit:enter?.(s,i),...(typeof due!=='number'&&i<(due.advertised??0)?{advertised:true as const}:undefined)},open&&hasStock(),visitor?.queue,visitor?.price(true),area);changed=true;}
  const fever=typeof due==='number'?0:due.fever??0;
  for(let i=0;i<fever;i++){
   add(q,{since:s,cls:0,retry:false,external:true,mallVisit:enter?.(s)},open&&hasStock(),visitor?.queue,visitor?.price(true),area);
   changed=true;
  }
  while(open&&q.service.length<q.slots&&q.wait.length&&hasStock()){const c=q.wait.shift()!;stand(c);q.waitTotal+=s-c.since;q.started=(q.started??0)+1;q.service.push({...c,done:s+q.seconds});changed=true;}
  const overflow=Math.max(0,standingCustomers(q)-q.inside);if(overflow){q.peakOverflow=Math.max(q.peakOverflow,overflow);q.overflowSeconds++;changed=true;}
 }
 // Cursor must be persisted even on idle ticks, to ensure no replay of time intervals.
 if(end>q.cursor){q.cursor=end;changed=true;}return changed;
}
export function receiveRedirect(q:CustomerQueue,cls:CustomerClass,second:number,purchase?:ResidentPurchase,mallVisit?:VisitOrigin){if(q.slots===0||!regularQueueHasSpace(q))return false;q.incoming++;add(q,{since:Math.max(q.cursor,second),cls,retry:true,mallVisit,...(purchase?{purchase}:undefined)},true);return true;}
export function queueStats(q:CustomerQueue|undefined):QueueStats|undefined{if(!q)return undefined;const standing=standingCustomers(q),seated=q.wait.length-standing;return {arrived:q.arrived,served:q.served,waiting:q.wait.length,serving:q.service.length,left:q.left,redirected:q.redirected,incoming:q.incoming,slots:q.slots,inside:q.inside,queueLimit:q.inside+q.corridor+seated+(q.waitingRoom?.available??0),progress:q.service.length?Math.max(0,Math.min(1,1-(Math.min(...q.service.map(c=>c.done))-q.cursor)/q.seconds)):0,overflow:Math.max(0,standing-q.inside),peakOverflow:q.peakOverflow,overflowSeconds:q.overflowSeconds,waitTotal:q.waitTotal,started:q.started??q.served+q.service.length,slow:q.wait.some(c=>q.cursor-c.since>=q.patience/2),staffShort:q.staffShort,duration:q.seconds,...(q.waitingRoom?{seated,waitingRoom:q.waitingRoom}:undefined)};}

export function finishQueue(q:CustomerQueue){for(const c of [...q.wait,...q.service,...(q.trips??[]).map(entry=>entry.customer)])abandon(q,c);q.wait=[];q.service=[];delete q.trips;q.redirectable=[0,0,0];delete q.redirectHours;}
