import type {Building,Result} from './building.ts';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,roomType} from './catalog.ts';
import type {Management} from './management.ts';
import {ELECTRICAL,resourceKey} from './resources.ts';

export const tutorialStages=['welcome','utilities','business','stock','district'] as const;
export type TutorialStage=typeof tutorialStages[number];
export const utilityTasks=[
 {id:'structure',label:'Bangun struktur L1',room:undefined},
 {id:'lobby',label:'Bangun lobi',room:'entry'},
 {id:'electrical',label:'Bangun ruang kelistrikan',room:ELECTRICAL},
 {id:'power',label:'Bangun genset',room:'power'},
 {id:'water',label:'Bangun pompa',room:'water'},
 {id:'crew',label:'Tempatkan operator',room:undefined},
 {id:'operationsOffice',label:'Bangun Kantor Operasional',room:OPERATIONS_OFFICE,optional:true},
 {id:'technicianWorkshop',label:'Bangun Bengkel Teknisi',room:TECHNICIAN_WORKSHOP,optional:true},
] as const;
type UtilityTask=typeof utilityTasks[number]['id'];
export type TutorialProgress={stage:TutorialStage|'done';completed:UtilityTask[]};
export const basicUtilitiesDone=(completed:readonly UtilityTask[])=>utilityTasks.every(task=>'optional' in task||completed.includes(task.id));

export function readTutorial(value:unknown):TutorialProgress{
 const saved=value as Partial<TutorialProgress>|undefined;
 const stage=saved?.stage==='done'||tutorialStages.some(stage=>stage===saved?.stage)?saved!.stage!:'welcome';
 const completed=Array.isArray(saved?.completed)?utilityTasks.map(task=>task.id).filter(id=>saved.completed!.includes(id)):[];
 return {stage,completed};
}
export function observeTutorial(building:Building,management:Management){
 const state=management.tutorial??{stage:'welcome' as const,completed:[]};
 if(state.stage!=='welcome'&&state.stage!=='utilities')return;
 if(state.completed.length===utilityTasks.length)return;
 const types=new Set(building.rooms.map(r=>r.type));
 const crew=management.resources?.crew;
 const staffed=(type:string)=>building.rooms.some(r=>r.type===type&&(!crew||crew[resourceKey(r)]?.operator));
 const achieved={
  structure:building.cells.filter(cell=>cell.f===0).length>=2,
  lobby:building.rooms.some(r=>r.f===0&&roomType(r.type)?.kind==='entry'),
  electrical:types.has(ELECTRICAL),
  power:types.has('power'),
  water:types.has('water'),
  crew:staffed('power')&&staffed('water'),
  operationsOffice:types.has(OPERATIONS_OFFICE),
  technicianWorkshop:types.has(TECHNICIAN_WORKSHOP),
 };
 const additions=utilityTasks.map(task=>task.id).filter(id=>achieved[id]&&!state.completed.includes(id));
 if(additions.length)management.tutorial={...state,completed:[...state.completed,...additions]};
}
export function advanceTutorial(management:Management,expected:unknown,skip=false):Result{
 const current=management.tutorial??readTutorial(undefined);
 if(current.stage==='done')return {ok:true};
 if(current.stage!==expected)return {ok:false,reason:'Tahap panduan sudah berubah.'};
 if(!skip&&current.stage==='utilities'&&!basicUtilitiesDone(current.completed)){
  return {ok:false,reason:'Selesaikan daftar utilitas atau pilih Lewati tahap.'};
 }
 const next=tutorialStages[tutorialStages.indexOf(current.stage)+1]??'done';
 management.tutorial={...current,stage:next};
 return {ok:true};
}
export function dismissTutorial(management:Management){
 management.tutorial={stage:'done',completed:management.tutorial?.completed??[]};
}
