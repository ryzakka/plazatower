import type {BuildingPermit} from './building-permits.ts';
import type {Report} from './economy.ts';

export const REPUTATION_DAYS=7;
const MIN_ACTIVITY_DAYS=3;
const SERVICE_MIN=24;
const SERVICE_GOAL=85;
const ASSESSMENT_MIN=6;
const RENEWAL_GOAL=80;
const COMPLAINT_LIMIT=20;

type ServiceSample={arrived:number;served:number};
export type RetentionSample={due:number;renewed:number;assessed:number;recurring:number};
export type ReputationDay={service?:ServiceSample;retention?:RetentionSample};
type SampleDay={day:number;reputation?:ReputationDay};
type ReputationFacts={days:number;from:number;through:number;grace:boolean};
export type BuildingReputation=ReputationFacts&(
 {kind:'service';arrived:number;served:number;goal:number}
 |{kind:'retention';due:number;renewed:number;assessed:number;recurring:number;goal:number;complaintLimit:number}
);

export function reputationSample(report:Report):ReputationDay|undefined{
 const service:ServiceSample={arrived:0,served:0};
 const retention:RetentionSample={due:0,renewed:0,assessed:0,recurring:0};
 for(const room of Object.values(report.rooms)){
  const queue=room.customerQueue;
  if(queue){
   service.arrived+=queue.arrived;
   service.served+=queue.served;
  }
  const sample=room.housing?.retention;
  if(sample){
   retention.due+=sample.due;retention.renewed+=sample.renewed;
   retention.assessed+=sample.assessed;retention.recurring+=sample.recurring;
  }
 }
 if(!service.arrived&&!retention.assessed)return;
 return {
  ...(service.arrived?{service}:{}),
  ...(retention.assessed?{retention}:{}),
 };
}

export function buildingReputation(permit:BuildingPermit|undefined,history:readonly SampleDay[],day:number):BuildingReputation|undefined{
 if(!permit||day<REPUTATION_DAYS)return;
 const measure=(through:number):{facts:BuildingReputation;earned:boolean}=>{
  const from=through-REPUTATION_DAYS+1;
  const window=history.filter(row=>row.day>=from&&row.day<=through);
  if(permit==='mall'){
   const samples=window.flatMap(row=>row.reputation?.service?[row.reputation.service]:[]);
   const arrived=samples.reduce((total,row)=>total+row.arrived,0);
   const served=samples.reduce((total,row)=>total+row.served,0);
   const days=samples.length;
   return {facts:{kind:'service',days,from,through,arrived,served,goal:SERVICE_GOAL,grace:false},
    earned:from>=1&&days>=MIN_ACTIVITY_DAYS&&arrived>=SERVICE_MIN&&served*100>=SERVICE_GOAL*arrived};
  }
  const samples=window.flatMap(row=>row.reputation?.retention?[row.reputation.retention]:[]);
  const total=samples.reduce((a,b)=>({due:a.due+b.due,renewed:a.renewed+b.renewed,assessed:a.assessed+b.assessed,
   recurring:a.recurring+b.recurring}),{due:0,renewed:0,assessed:0,recurring:0});
  const days=samples.length;
  return {facts:{kind:'retention',days,from,through,...total,goal:RENEWAL_GOAL,complaintLimit:COMPLAINT_LIMIT,grace:false},
   earned:from>=1&&days>=MIN_ACTIVITY_DAYS&&total.assessed>=ASSESSMENT_MIN&&total.renewed*100>=RENEWAL_GOAL*total.due
    &&total.recurring*100<=COMPLAINT_LIMIT*total.assessed};
 };
 const today=measure(day);
 if(today.earned)return today.facts;
 if(measure(day-1).earned)return {...today.facts,grace:true};
}
