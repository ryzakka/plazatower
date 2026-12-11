export const SHARES=[0,25,50,75,100] as const;
export const HAUL_THRESHOLDS=[0,50,75,90] as const;
export const REPAIR_THRESHOLDS=[30,50,80] as const;
export const WIFI_COST=[0,3,6] as const;
export const AUTO_HAUL_COST=24;
export const DEFAULT_HAUL_THRESHOLD=75;
export function autoHaulThreshold(waste:HousingPolicy['waste']|undefined){
 return waste&&(waste.auto??waste.haul>0)?waste.haul||DEFAULT_HAUL_THRESHOLD:0;
}

export type HousingPolicy={
 utilities:{power:number;water:number};
 wifi:{level:0|1|2|null;bill:boolean};
 waste:{floor:number|null;haul:number;auto?:boolean};
 maintenance:{mode:'perUnit'|'manual'|'auto';threshold:number;priority:'condition'|'utilities'|'transport'};
 arrears:{grace:number;installments:boolean};
};
export type HousingPolicySchedule={current:HousingPolicy;pending?:{day:number;policy:HousingPolicy}};
export type HousingLease={
 home:string;rent:number;power:number;water:number;wifi:number;grace:number;installments:boolean;
};
export type HousingMeter={power:number;water:number;wifi:number};
export const DEFAULT_HOUSING_POLICY:Readonly<HousingPolicy>={
 utilities:{power:0,water:0},
 wifi:{level:null,bill:false},
 waste:{floor:null,haul:0},
 maintenance:{mode:'perUnit',threshold:80,priority:'condition'},
 arrears:{grace:3,installments:true},
};

const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const oneOf=(value:unknown,options:readonly unknown[])=>options.includes(value);
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;

export function readPolicySection<K extends keyof HousingPolicy>(key:K,value:unknown):HousingPolicy[K]|undefined{
 const x=record(value);
 let section:HousingPolicy[keyof HousingPolicy]|undefined;
 switch(key){
  case 'utilities':
   if(oneOf(x.power,SHARES)&&oneOf(x.water,SHARES))section={power:Number(x.power),water:Number(x.water)};
   break;
  case 'wifi':
   if((x.level===null||integer(x.level,0,2))&&typeof x.bill==='boolean')section={level:x.level as HousingPolicy['wifi']['level'],bill:x.bill};
   break;
  case 'waste':
   if((x.floor===null||integer(x.floor,-5,49))&&oneOf(x.haul,HAUL_THRESHOLDS)&&(x.auto===undefined||typeof x.auto==='boolean'))
    section={floor:x.floor,haul:Number(x.haul),...(x.auto===undefined?{}:{auto:x.auto})};
   break;
  case 'maintenance':
   if(oneOf(x.mode,['perUnit','manual','auto'])&&oneOf(x.priority,['condition','utilities','transport'])&&oneOf(x.threshold,REPAIR_THRESHOLDS))
    section={mode:x.mode as HousingPolicy['maintenance']['mode'],threshold:Number(x.threshold),priority:x.priority as HousingPolicy['maintenance']['priority']};
   break;
  case 'arrears':
   if(integer(x.grace,0,4)&&typeof x.installments==='boolean')section={grace:x.grace,installments:x.installments};
   break;
 }
 return section as HousingPolicy[K]|undefined;
}
function readPolicy(value:unknown):HousingPolicy{
 const x=record(value);
 return {
  utilities:readPolicySection('utilities',x.utilities)??DEFAULT_HOUSING_POLICY.utilities,
  wifi:readPolicySection('wifi',x.wifi)??DEFAULT_HOUSING_POLICY.wifi,
  waste:readPolicySection('waste',x.waste)??DEFAULT_HOUSING_POLICY.waste,
  maintenance:readPolicySection('maintenance',x.maintenance)??DEFAULT_HOUSING_POLICY.maintenance,
  arrears:readPolicySection('arrears',x.arrears)??DEFAULT_HOUSING_POLICY.arrears,
 };
}
export function readHousingPolicy(value:unknown):HousingPolicySchedule|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const x=record(value),pending=record(x.pending);
 return {current:readPolicy(x.current),...(integer(pending.day,1,Number.MAX_SAFE_INTEGER)?
  {pending:{day:pending.day,policy:readPolicy(pending.policy)}}:{})};
}
export function housingPolicyAt(schedule:HousingPolicySchedule|undefined,day:number):HousingPolicy{
 if(!schedule)return DEFAULT_HOUSING_POLICY;
 return schedule.pending&&day>=schedule.pending.day?schedule.pending.policy:schedule.current;
}
export function queueHousingPolicy<K extends keyof HousingPolicy>(schedule:HousingPolicySchedule|undefined,currentDay:number,day:number,key:K,value:HousingPolicy[K]):HousingPolicySchedule{
 const current=housingPolicyAt(schedule,currentDay);
 const edited=schedule?.pending&&schedule.pending.day===day?schedule.pending.policy:current;
 return {current,pending:{day,policy:{...edited,[key]:value}}};
}

export function wifiLevel(policy:HousingPolicy,researched:number):0|1|2{
 const unlocked=researched>=2?2:researched>=1?1:0;
 return Math.min(policy.wifi.level??unlocked,unlocked) as 0|1|2;
}
export function leaseOffer(home:string,rent:number,policy:HousingPolicy,level:0|1|2,operatingCost=1):HousingLease{
 return {home,rent,...policy.utilities,wifi:policy.wifi.bill?Math.round(WIFI_COST[level]*operatingCost):0,...policy.arrears};
}
export function readHousingLease(value:unknown):HousingLease|undefined{
 const x=record(value);
 if(typeof x.home!=='string'||!integer(x.rent,1,1_000_000)||!oneOf(x.power,SHARES)||!oneOf(x.water,SHARES)||
  !integer(x.wifi,0,1_000_000)||!integer(x.grace,0,4)||typeof x.installments!=='boolean')return;
 return {home:x.home,rent:x.rent,power:Number(x.power),water:Number(x.water),wifi:x.wifi,grace:x.grace,installments:x.installments};
}
export function housingShare(meter:HousingMeter,lease:HousingLease,occupants:number){
 return (meter.power*lease.power/100+meter.water*lease.water/100+Math.min(meter.wifi,lease.wifi))/Math.max(1,occupants);
}
export function allocateHousingFees(meter:HousingMeter,leases:HousingLease[]){
 // Round the group total once and award the remaining units in stable resident order.
 const quotas=leases.map((lease,index)=>{
  const share=housingShare(meter,lease,leases.length),whole=Math.floor(share);
  return {index,whole,fraction:share-whole};
 });
 const extra=Math.floor(quotas.reduce((sum,q)=>sum+q.fraction,0)+1e-9);
 const totals=quotas.map(q=>q.whole);
 for(const {index} of quotas.sort((a,b)=>b.fraction-a.fraction||a.index-b.index).slice(0,extra))totals[index]++;
 return totals;
}
