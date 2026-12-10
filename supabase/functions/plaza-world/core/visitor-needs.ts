import type {Building,Cell,Room} from './building.ts';
import {roomType} from './catalog.ts';
import {facilityCatalogPlacement} from './facility-catalog-category.ts';
import {personSeed} from './people.ts';
import {resourceKey} from './resources.ts';
import {roomProfile} from './room-profile.ts';
import {publicTransport} from './transport-role.ts';
import {routeFinder,routeLegKind} from './tower-routes.ts';
import {journey,type LegKind} from './tower-motion.ts';
import {isWaitingRoom,linkedWaitingRoom,waitingRoomChoices,waitingSeats,type QueueSeating,type WaitingSeat} from './waiting-rooms.ts';
import type {ResidentPurchase} from './resident-finances.ts';

type Need='toilet'|'rest'|'cash';
type Goal=Need|'shop';
type VisitorCue='lelah'|'uang-tunai-habis'|'perlu-toilet'|'segar-kembali'|'jalur-buntu'|'senang'|'kecewa';
const needCue:Record<Need,VisitorCue>={rest:'lelah',cash:'uang-tunai-habis',toilet:'perlu-toilet'};

type Step={goal:Goal;site:string;cell:Cell;phase:'walk'|'wait'|'use';until:number};
export type VisitorTrip={
 id:string;position:Cell;needs:Need[];cash:number;reserve:number;deadline:number;started?:number;resident?:string;
 step?:Step;missed?:string[];waitSeat?:WaitingSeat;
};
export type VisitorNeedsSnapshot={site:string;needs:Need[];cash:number;reserve:number;started:number;deadline:number;resident?:string};
export type VisitorMovement={id:string;goal:Goal;phase:Step['phase'];from:number;until:number;path:Cell[];kinds:LegKind[];inspection?:VisitorNeedsSnapshot;cue?:{icon:VisitorCue;until:number};event?:VisitorCue;resident?:string;waitingRoom?:true};
export type VisitorQueue={
 begin:(arrival:number,second:number,price:number,purchase?:ResidentPurchase)=>VisitorTrip|'leave'|undefined;
 takeBreak?:(arrival:number,second:number,wait:number,price:number,purchase?:ResidentPurchase)=>VisitorTrip|undefined;
 advance:(trip:VisitorTrip,second:number,price:number,purchase?:ResidentPurchase)=>'walking'|'ready'|'leave';
 cancel:(trip:VisitorTrip,second:number)=>void;
};
type Status={active:boolean;level:number};
type Venue={key:string;room:Room;cell:Cell;capacity:number;start:number;hours:number};
const duration:Record<Need,number>={toilet:4,rest:6,cash:3};
const queuePatience:Record<Need,number>={toilet:5,rest:5,cash:8};
export const VISITOR_REPLAY_SECONDS=10;
const TRAIL_HISTORY=VISITOR_REPLAY_SECONDS+12;
const MAX_TRAILS=96;
const MAX_REACTIONS=24;
const roomCell=(r:Room):Cell=>({x:r.x+Math.floor((roomType(r.type)!.width-1)/2),f:r.f});
export const visitorId=(shop:string,arrival:number)=>`${shop}/${arrival}`;
export function recordVisitorCue(trails:VisitorMovement[],daySeconds:number,id:string,cell:Cell,second:number,event:VisitorCue,resident?:string){
 if(second>=daySeconds)return;
 const until=Math.min(daySeconds,second+(event==='jalur-buntu'?3:4));
 trails.push({id,goal:'shop',phase:'wait',from:second,until,path:[cell],kinds:[],event,resident});
}
export function trimVisitorMoves(trails:VisitorMovement[],second:number){
 const recent=trails.filter(move=>move.until>=second-TRAIL_HISTORY);
 const journeys=recent.filter(move=>!move.event).slice(-MAX_TRAILS);
 const reactionSpace=Math.min(MAX_REACTIONS,MAX_TRAILS-journeys.length);
 const reactions=reactionSpace?recent.filter(move=>move.event).slice(-reactionSpace):[];
 const keep=new Set([...journeys,...reactions]);
 trails.splice(0,trails.length,...recent.filter(move=>keep.has(move)));
}
export function visitorFacility(type:string):Need|undefined{
 if(isWaitingRoom(type))return 'rest';
 const room=roomType(type);
 if(!room)return;
 switch(facilityCatalogPlacement(room).section?.id){
  case 'toilet':return 'toilet';
  case 'seating':case 'lounge':return 'rest';
  case 'atm':case 'bank':return 'cash';
 }
}
export function visitorNeeds(building:Building,status:ReadonlyMap<string,Status>,daySeconds:number,dayStart:number,trails:VisitorMovement[],pending:readonly VisitorTrip[],withdraw?:(purchase:ResidentPurchase)=>boolean,seated:readonly WaitingSeat[]=[],preferredRoom?:(room:Room)=>string|undefined){
 const facilities:Record<Need,Venue[]>={toilet:[],rest:[],cash:[]};
 const sites=new Map<string,Venue>();
 const entrances:Cell[]=[];
 let waitingRooms=false;
 let installed=false;
 for(const room of building.rooms){
  const id=resourceKey(room),state=status.get(id),type=roomType(room.type)!;
  const goal=visitorFacility(room.type);
  if(goal)installed=true;
  if(!state?.active)continue;
  if(type.kind==='entry')entrances.push(roomCell(room));
  if(!goal)continue;
  if(isWaitingRoom(room.type))waitingRooms=true;
  const {start,hours}=roomProfile(type);
  const venue={key:id,room,cell:roomCell(room),capacity:goal==='rest'?waitingSeats(room,state.level):type.width*state.level,start,hours};
  facilities[goal].push(venue);
  sites.set(id,venue);
 }
 if(!installed&&!pending.length)return;
 const accessible=(r:Room)=>status.get(resourceKey(r))?.active===true&&publicTransport(r);
 const find=routeFinder(building,accessible),kind=routeLegKind(building,accessible);
 const open=(site:Venue,second:number)=>second<daySeconds&&((second/daySeconds*24-site.start+24)%24)<site.hours;
 const occupants=new Map<string,Map<string,number>>();
 const bookings=(key:string)=>{
  let list=occupants.get(key);
  if(!list){list=new Map();occupants.set(key,list);}
  return list;
 };
 for(const {id,step} of pending)if(step?.phase==='use')bookings(step.site).set(id,step.until);
 const seating=new Map<string,Set<number>>();
 for(const seat of [...seated,...pending.flatMap(trip=>trip.waitSeat?[trip.waitSeat]:[])]){
  const slots=seating.get(seat.room)??new Set<number>();
  slots.add(seat.slot);seating.set(seat.room,slots);
 }
 const occupied=(venue:Venue,second:number)=>
  (seating.get(venue.key)?.size??0)+[...(occupants.get(venue.key)?.values()??[])].filter(until=>until>second).length;
 const areas=new Map<string,QueueSeating|undefined>();
 function waitingArea(service:Room):QueueSeating|undefined{
  if(!waitingRooms)return;
  const serviceKey=resourceKey(service);
  if(areas.has(serviceKey))return areas.get(serviceKey);
  const room=linkedWaitingRoom(waitingRoomChoices(building,service),preferredRoom?.(service),r=>sites.has(resourceKey(r)));
  if(!room){areas.set(serviceKey,undefined);return;}
  const venue=sites.get(resourceKey(room))!;
  const {key,capacity}=venue;
  const seats=seating.get(key)??new Set<number>();
  seating.set(key,seats);
  const available=(second:number)=>open(venue,second)?Math.max(0,capacity-occupied(venue,second)):0;
  const area:QueueSeating={room:key,capacity,available,
   reserve(second){
    if(!available(second))return;
    let slot=0;
    while(seats.has(slot))slot++;
    seats.add(slot);
    return {room:key,slot};
   },
   valid:seat=>seat.room===key&&seat.slot<capacity,
  };
  areas.set(serviceKey,area);
  return area;
 }
 const releaseSeat=(seat:WaitingSeat)=>{seating.get(seat.room)?.delete(seat.slot);};

 // Each movement describes just one leg or one facility stop. A short history lets a
 // browser replay activity between world snapshots without advancing economic state.
 const recent=new Map(trails.filter(move=>!move.event).map(move=>[move.id,move]));
 function cancel(trip:VisitorTrip,second:number){
  const move=recent.get(trip.id);
  if(move&&move.until>second)move.until=second;
  if(trip.step?.phase==='use')occupants.get(trip.step.site)?.delete(trip.id);
  if(trip.waitSeat){releaseSeat(trip.waitSeat);delete trip.waitSeat;}
 }
 const showEvent=(id:string,cell:Cell,second:number,icon:VisitorCue,resident?:string)=>
  recordVisitorCue(trails,daySeconds,id,cell,second,icon,resident);
 function move(trip:VisitorTrip,goal:Goal,site:string,path:Cell[],second:number,travel:number,phase:Step['phase'],kinds:LegKind[]=[],cue?:VisitorCue,waitingRoom=false){
  cancel(trip,second);
  const until=second+travel;
  trip.step={goal,site,cell:path[path.length-1],phase,until};
  trip.started??=second;
  const inspection={site,needs:[...trip.needs],cash:trip.cash,reserve:trip.reserve,started:trip.started,deadline:trip.deadline,resident:trip.resident};
  const movement:VisitorMovement={id:trip.id,goal,phase,from:second,until,path,kinds,inspection,
   ...(cue?{cue:{icon:cue,until:Math.min(until,second+(cue==='segar-kembali'?2:1))}}:{}),
   ...(waitingRoom?{waitingRoom:true}:{})};

  trails.push(movement);
  recent.set(trip.id,movement);
 }
 const travelTo=(from:Cell,to:Cell)=>{
  const path=find(from,to);
  if(!path.length)return;
  const route=journey(path,kind);
  return {path,kinds:route.legs.map(leg=>leg.kind),seconds:Math.max(1,Math.ceil(route.travel/1000))};
 };
 function forShop(room:Room):VisitorQueue{
  const shop=resourceKey(room),destination=roomCell(room);
  let entrance:{cell:Cell;walk:number}|undefined;
  for(const cell of entrances){
   const route=travelTo(cell,destination);
   if(route&&(!entrance||route.seconds<entrance.walk))entrance={cell,walk:route.seconds};
  }
  const visitSeed=(id:string)=>personSeed(`${id}/${dayStart}`);

  function next(trip:VisitorTrip,second:number,recovered=false):ReturnType<VisitorQueue['advance']>{
   let cue:VisitorCue|undefined=recovered?'segar-kembali':undefined;
   while(trip.needs.length){
    const [goal]=trip.needs;
    const alternatives=facilities[goal].flatMap(venue=>{
     if(trip.missed?.includes(venue.key)||!open(venue,second))return [];
     const route=travelTo(trip.position,venue.cell);
     if(!route||!open(venue,second+route.seconds+duration[goal]-1))return [];
     const full=occupied(venue,second+route.seconds)>=venue.capacity;
     return [{venue,route,rating:route.seconds+(full?queuePatience[goal]:0)}];
    }).sort((a,b)=>a.rating-b.rating||a.venue.key.localeCompare(b.venue.key));
    const nearest=alternatives[0];
    if(nearest){
     const {venue,route}=nearest;
     move(trip,goal,venue.key,route.path,second,route.seconds,'walk',route.kinds,needCue[goal]);
     return 'walking';
    }
    const disconnected=facilities[goal].some(venue=>open(venue,second))&&!facilities[goal].some(venue=>open(venue,second)&&travelTo(trip.position,venue.cell));
    if(goal!=='rest'){
     showEvent(trip.id,trip.position,second,disconnected?'jalur-buntu':needCue[goal],trip.resident);
     return 'leave';
    }
    cue??=disconnected?'jalur-buntu':'lelah';
    trip.needs.shift();
   }
   const route=travelTo(trip.position,destination);
   if(!route){
    showEvent(trip.id,trip.position,second,'jalur-buntu',trip.resident);
    return 'leave';
   }
   move(trip,'shop',shop,route.path,second,route.seconds,'walk',route.kinds,cue);
   return 'walking';
  }
  function advance(trip:VisitorTrip,second:number,price:number,purchase?:ResidentPurchase):ReturnType<VisitorQueue['advance']>{
   if(second>=trip.deadline)return 'leave';
   const step=trip.step;
   if(!step)return next(trip,second);
   if(step.goal==='shop'){
    if(second<step.until)return 'walking';
    if(!find(trip.position,step.cell).length){
     showEvent(trip.id,trip.position,second,'jalur-buntu',trip.resident);
     return 'leave';
    }
    if(trip.cash<price){
     showEvent(trip.id,step.cell,second,'uang-tunai-habis',trip.resident);
     return 'leave';
    }
    return 'ready';
   }

   const goal=step.goal,venue=sites.get(step.site);
   if(step.phase==='walk'){
    if(second<step.until)return 'walking';
    if(find(trip.position,step.cell).length)trip.position=step.cell;
   }

   if(venue&&open(venue,second)&&trip.position.x===venue.cell.x&&trip.position.f===venue.cell.f){
    if(step.phase==='use'){
     if(second<step.until)return 'walking';
     if(goal==='cash'){
      if(purchase&&!withdraw?.(purchase)){
       showEvent(trip.id,trip.position,second,'uang-tunai-habis',trip.resident);
       return 'leave';
      }
      trip.cash+=trip.reserve;trip.reserve=0;
     }
     trip.needs.shift();
     return next(trip,second,goal==='rest');
    }
    if(occupied(venue,second)<venue.capacity){
     move(trip,goal,venue.key,[trip.position],second,duration[goal],'use');
     bookings(venue.key).set(trip.id,second+duration[goal]);
     return 'walking';
    }
    if(step.phase==='walk'){
     const seat=goal==='toilet'?waitingArea(venue.room)?.reserve(second):undefined;
     const cell=seat?sites.get(seat.room)!.cell:trip.position;
     move(trip,goal,venue.key,[cell],second,queuePatience[goal],'wait',[],undefined,!!seat);
     trip.waitSeat=seat;
     return 'walking';
    }
    if(second<step.until){
     if(trip.waitSeat&&!waitingArea(venue.room)?.valid(trip.waitSeat))
      move(trip,goal,venue.key,[trip.position],second,step.until-second,'wait');
     return 'walking';
    }
   }
   (trip.missed??=[]).push(step.site);
   return next(trip,second);
  }
  return {
   cancel,advance,
   begin(arrival,second,price,purchase){
    if(!entrance||!installed)return;
    const id=visitorId(shop,arrival),seed=visitSeed(id);
    const needs:Need[]=[];
    const away=3+(seed%19)+entrance.walk;
    if((away>=26&&seed%3===0)||((seed>>>5)%15===0))needs.push('toilet');
    if(entrance.walk>=6+((seed>>>9)%8))needs.push('rest');
    if(purchase?purchase.bank>0:price>0&&(seed>>>16)%9===0)needs.push('cash');
    if(!needs.length)return;
    const reserve=purchase?.bank??(needs.includes('cash')?price:0);
    const trip:VisitorTrip={id,needs,position:entrance.cell,cash:price-reserve,reserve,resident:purchase?.resident,deadline:Math.min(daySeconds,second+Math.max(36,entrance.walk*2+24))};
    return next(trip,second)==='leave'?'leave':trip;
   },
   takeBreak(arrival,second,wait,price,purchase){
    if(wait<6||!entrance)return;
    const id=visitorId(shop,arrival),seed=visitSeed(id);
    const needs:Need[]=[];
    if(wait+entrance.walk+3+(seed%19)>=27&&(seed>>>4)%4===0)needs.push('toilet');
    if(wait+entrance.walk>=12+((seed>>>9)%8))needs.push('rest');
    const reachable=needs.filter(goal=>facilities[goal].some(site=>{
     const route=travelTo(destination,site.cell);
     return route&&open(site,second)&&open(site,second+route.seconds+duration[goal]-1);
    }));
    if(!reachable.length)return;
    const trip:VisitorTrip={id,needs:reachable,position:destination,cash:price,reserve:0,resident:purchase?.resident,deadline:Math.min(daySeconds,second+36)};
    return next(trip,second)==='leave'?undefined:trip;
   },
  };
 }
 return {forShop,cancel,waitingArea,releaseSeat};
}
