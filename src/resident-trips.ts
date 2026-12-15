import type {Building,Room} from './building';
import {roomType} from './catalog';
import {journey,sampleJourney} from './tower-motion';
import {routeFinder,routeLegKind} from './tower-routes';
import type {ResidentProfile} from './tower-operations';

export function residentRoutes(building:Building,active:(r:Room)=>boolean,transport:(r:Room)=>boolean){
 const find=routeFinder(building,transport),leg=routeLegKind(building,transport);
 const lobby=building.rooms.filter(r=>roomType(r.type)?.kind==='entry'&&active(r));
 const venues=building.rooms.filter(r=>roomType(r.type)?.kind==='relaxation'&&active(r));
 return (home:Room,hour:number,seed:number,profile:ResidentProfile,employed:boolean,energy:number,day:number)=>{
  if(!active(home))return;
  const commute=hour>=7&&hour<8||hour>=17&&hour<18;
  if(commute&&!(employed||(profile==='student'||profile==='worker')&&seed%3!==0))return;
  if(!commute&&(hour<18||hour>=21))return;
  const preferred=energy<45?/spa|taman|hangat|renung/:profile==='student'?/studi|baca|perpustakaan/:profile==='worker'?/gym|senam/:/taman|baca/;
  const matches=venues.filter(r=>preferred.test(r.type));
  const options=commute?lobby:matches.length?matches:venues;
  for(let i=0;i<options.length;i++){
   const target=options[(seed+day+i)%options.length];
   const path=find(home,{x:target.x+Math.floor((roomType(target.type)!.width-1)/2),f:target.f});
   if(path.length<2)continue;
   const activity=commute?(employed?'Berangkat kerja':profile==='student'?'Berangkat kuliah':'Berangkat beraktivitas'):
    /studi|baca|perpustakaan/.test(target.type)?'Belajar':/gym|senam/.test(target.type)?'Berolahraga':'Bersantai';
   return {plan:journey(path,leg,4000),target,activity,commute};
  }
 };
}
export type ResidentTrip=NonNullable<ReturnType<ReturnType<typeof residentRoutes>>>;
export function tripFrame(trip:ResidentTrip,hour:number,seed:number){
 const {plan,commute}=trip;
 const offset=seed%10/20;
 if(commute){
  if(hour<8){
   if(hour<7+offset)return;
   return sampleJourney(plan,plan.travel*(hour-7-offset)/(1-offset));
  }
  if(hour>18-offset)return;
  return sampleJourney(plan,plan.travel+plan.stay+plan.travel*(hour-17)/(1-offset));
 }
 const progress=(hour-18-offset)/2.5;
 if(progress>=0&&progress<1)return sampleJourney(plan,progress*(2*plan.travel+plan.stay));
}
