import {BUILDING_EFFECT_ICONS,LICENSE_STAGE_ICONS,RESEARCH_ACTIVITY_ICON} from './activity-icons';
import {floorName} from './building';
import {BUILDING_EFFECTS,effectDuration,serviceGroup,type BuildingEffectId} from './building-effect-shop';
import {roomType} from './catalog';
import type {Game} from './construction';
import {DAY,dayLength} from './day-clock';
import type {Economy} from './economy';
import {roomKey,type Management} from './management';
import {licensedStore} from './specialty-stores';

export type ActivityGroup='licenses'|'effects'|'research';
export type BuildingActivity={
 id:string;group:ActivityGroup;name:string;icon:string;status:string;detail?:string;
 deadline:{at:number;label:string;reached:string;exact?:boolean};
 progress?:{value:number;max:number;label:string};
 destination:{kind:'license'|'effect'|'repair';id:string}|{kind:'shipment'|'research'};
 urgent?:boolean;
};

function elapsed(now:number,from:number,until:number){
 return Math.max(0,Math.min(1,(now-from)/Math.max(1,until-from)));
}

export function buildingActivities(game:Game,management:Management,economy:Economy,now:number,research?:{id:string;name:string;ends:number}){
 const items:BuildingActivity[]=[];
 for(const [id,period] of Object.entries(management.brandLicenses??{})){
  const store=licensedStore(id);
  if(!store||!period||period.startsAt>now)continue;
  const contract=period.partnership;
  if(!contract&&period.endsAt<=now)continue;
  const operating=contract?.openedAt!==undefined||!contract;
  const preparing=!operating&&contract?.builtAt!==undefined;
  const job=operating||preparing?undefined:game.jobs.find(job=>job.target.kind==='room'&&job.target.type===id);
  const builtPercent=job&&Math.floor(elapsed(now,job.started,job.ends)*100);
  const at=operating?period.endsAt:preparing?contract?.readyBy??period.endsAt:contract?.buildBy??period.endsAt;
  const status=operating?'Lisensi aktif':preparing?'Siapkan akses & utilitas':job?'Gerai sedang dibangun':'Siap untuk dibangun';
  const progress=contract&&operating&&contract.terms.target>0
   ?{value:contract.sold,max:contract.terms.target,label:
    contract.sold>=contract.terms.target?'Target transaksi tercapai':
     `${contract.sold.toLocaleString('id-ID')} / ${contract.terms.target.toLocaleString('id-ID')} transaksi`}
   :builtPercent!==undefined?{value:builtPercent,max:100,label:`Konstruksi · ${builtPercent}%`}:undefined;
  const icon=LICENSE_STAGE_ICONS[operating?'operating':preparing?'preparing':job?'building':'signed'];
  items.push({id,group:'licenses',name:store.brand,icon,status,progress,
   deadline:{at,label:operating?'Berakhir':preparing?'Tenggat kesiapan':'Tenggat bangun',
    reached:operating?'Menunggu hasil kontrak':'Tenggat lewat',exact:true},
   urgent:!operating&&at-now<=dayLength(economy.dayLengthMs),destination:{kind:'license',id}});
 }

 const {day,nextAt,dayLengthMs,liveDay}=economy;
 const rooms=game.building.rooms;
 const dayStart=liveDay?.at===nextAt?liveDay.start:nextAt-dayLength(dayLengthMs);
 const fever=liveDay?.fever;
 if(fever&&now>=fever.startsAt&&now<fever.endsAt){
  items.push({id:'fever',group:'effects',name:BUILDING_EFFECTS.fever.name,icon:BUILDING_EFFECT_ICONS.fever,status:'Aktif',urgent:true,
   deadline:{at:fever.endsAt,label:'Berakhir',reached:'Selesai'},
   progress:{value:elapsed(now,fever.startsAt,fever.endsAt),max:1,label:'Durasi terpakai'},destination:{kind:'effect',id:'fever'}});
 }
 for(const id of Object.keys(BUILDING_EFFECTS) as BuildingEffectId[]){
  if(id==='truck'||id==='repair'||id==='fever')continue;
  const effect=management.effects?.campaigns[id],duration=effectDuration(id);
  if(!effect||effect.fromDay+duration<=day)continue;
  const {fromDay,target}=effect;
  const scheduled=fromDay>day;
  // The current boundary is authoritative. Future days use the current standard cadence.
  const remainingDays=(scheduled?fromDay:fromDay+duration)-day;
  const at=nextAt+(remainingDays-1)*DAY;
  let scope:string|undefined;
  if(target!==undefined){
   if(id==='floor')scope=Number.isSafeInteger(Number(target))?floorName(Number(target)):undefined;
   else if(id==='service'){
    for(const room of rooms){
     const type=roomType(room.type),group=type&&serviceGroup(type);
     if(group?.id===target){scope=group.name;break;}
    }
   }else{
    const room=rooms.find(room=>roomKey(room)===target);
    if(room)scope=roomType(room.type)?.name;
   }
  }
  items.push({id,group:'effects',name:BUILDING_EFFECTS[id].name,icon:BUILDING_EFFECT_ICONS[id],status:scheduled?'Terjadwal':'Aktif',
   detail:[scope,duration===1?`Hari ${fromDay+1}`:`Hari ${fromDay+1}–${fromDay+duration}`].filter(Boolean).join(' · '),
   deadline:{at,label:scheduled?'Mulai':'Berakhir',reached:'Menunggu pembaruan hari virtual'},
   progress:scheduled?undefined:{value:day-fromDay+elapsed(now,dayStart,nextAt),max:duration,label:'Durasi terpakai'},
   destination:{kind:'effect',id}});
 }

 for(const [key,repair] of Object.entries(management.resources?.repairs??{})){
  if(!repair.quickened)continue;
  const room=rooms.find(room=>roomKey(room)===key);
  if(!room)continue;
  items.push({id:`repair:${key}`,group:'effects',name:BUILDING_EFFECTS.repair.name,icon:BUILDING_EFFECT_ICONS.repair,status:'Perbaikan dipercepat',
   detail:[roomType(room.type)?.name,floorName(room.f)].filter(Boolean).join(' · '),
   deadline:{at:repair.ends,label:'Selesai',reached:'Menunggu perbaikan selesai'},destination:{kind:'repair',id:key}});
 }
 for(const truck of management.resources?.orders??[]){
  if(!truck.extraUnits)continue;
  items.push({id:`truck:${truck.id}`,group:'effects',name:BUILDING_EFFECTS.truck.name,icon:BUILDING_EFFECT_ICONS.truck,status:'Dipakai pada kiriman',
   detail:`Truk #${truck.id} · +${truck.extraUnits} unit`,deadline:{at:truck.arrives,label:'Perkiraan tiba',reached:'Menunggu bongkar'},
   destination:{kind:'shipment'}});
 }
 if(research)items.push({id:`research:${research.id}`,group:'research',name:research.name,icon:RESEARCH_ACTIVITY_ICON,
  status:research.ends>now?'Sedang diteliti':'Menunggu hasil',
  deadline:{at:research.ends,label:'Selesai',reached:'Menunggu pembaruan riset'},destination:{kind:'research'}});
 return items.sort((a,b)=>Number(!!b.urgent)-Number(!!a.urgent)||
  Number(a.deadline.at<=now)-Number(b.deadline.at<=now)||a.deadline.at-b.deadline.at);
}
