import type {RoomDay} from './economy';
import type {ResidentProfile} from './tower-operations';

export const visibleShopStaff=(day:Pick<RoomDay,'staff'|'mall'>|undefined)=>
 (day?.staff??0)+(day?.mall?.staffAgency??0)+(day?.mall?.owner?1:0);

export function residentRoutine(hour:number,seed:number,active:boolean,working:boolean,profile?:ResidentProfile){
 if(working)return 'away';
 if(hour>=8&&hour<17&&(profile==='worker'||profile==='student')&&seed%3!==0)return 'away';
 if(!active)return 'waiting';
 if(hour>=22||hour<6)return 'resting';
 return 'home';
}

export type RoomActivity='shop'|'counter'|'desk'|'home'|'waiting'|'resting';
type Pose='left'|'right'|'front'|'back';
type Performance={offset:number;drop:number;pose:Pose;step:number};
const still=(pose:Pose='front',drop=0):Performance=>({offset:0,drop,pose,step:0});

export function roomPerformance(activity:RoomActivity,now:number,seed:number,motion:boolean,wide:boolean):Performance{
 if(activity==='resting')return still('front',7);
 if(activity==='waiting')return still('front');
 if(!motion)return still(activity==='home'?'front':'back');
 const elapsed=now+(seed%197)*83;
 const progress=(elapsed%5600)/5600;
 if(activity==='desk'||activity==='counter'){
  const handling=progress<.17||progress>=.67&&progress<.81;
  return {offset:handling?Math.sin(elapsed/100)*2.5:0,drop:0,
   pose:handling?(seed%2?'left':'right'):progress<.67?'back':'front',step:handling?Math.floor(elapsed/150):0};
 }
 const reach=(activity==='shop'?16:22)*(wide?1.35:1);
 const side=seed%2?-1:1;
 const direction=side<0?'left':'right',returning=side<0?'right':'left';
 if(progress<.22)return {offset:side*reach*progress/.22,drop:0,pose:direction,step:Math.floor(elapsed/140)};
 if(progress<.58)return {offset:side*reach,drop:activity==='home'?4:0,pose:'back',step:0};
 if(progress<.8)return {offset:side*reach*(.8-progress)/.22,drop:0,pose:returning,step:Math.floor(elapsed/140)};
 return still('front');
}
