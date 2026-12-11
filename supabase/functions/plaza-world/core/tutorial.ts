import type {Building,Result} from './building.ts';
import {permitForUnit,type BuildingPermit} from './building-permits.ts';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,roomType} from './catalog.ts';
import type {Economy} from './economy.ts';
import {visibleHousingApplications} from './housing-applications.ts';
import type {Management,simulate} from './management.ts';
import {merchandise,resourceKey} from './resources.ts';

export const tutorialStages=['welcome','utilities','business','stock','district'] as const;
export type TutorialStage=typeof tutorialStages[number];
export const utilityTasks=[
 {id:'structure',label:'Bangun struktur L1',room:undefined},
 {id:'lobby',label:'Bangun lobi',room:'entry'},
 {id:'operationsOffice',label:'Bangun Kantor Operasional',room:OPERATIONS_OFFICE},
 {id:'power',label:'Bangun genset',room:'power'},
 {id:'water',label:'Bangun pompa',room:'water'},
 {id:'crew',label:'Tempatkan operator',room:undefined},
 {id:'technicianWorkshop',label:'Bangun Bengkel Teknisi',room:TECHNICIAN_WORKSHOP},
] as const;
type UtilityTask=typeof utilityTasks[number]['id'];
const rpgStart=['welcome','land','structure','lobby','office','power','water','crew','unit'] as const;
const rpgModes={housing:['premium','classes','contract'],mall:['stock','supply']} as const;
const rpgEnd=['halte','terminal','finish'] as const;
export type TutorialScene=typeof rpgStart[number]|typeof rpgModes[BuildingPermit][number]|typeof rpgEnd[number];
export type TutorialProgress={stage:TutorialStage|'done';completed:UtilityTask[];scene?:TutorialScene};
export const startupUtilityTasks=utilityTasks.filter(task=>task.id!=='technicianWorkshop');
export const basicUtilitiesDone=(completed:readonly UtilityTask[])=>startupUtilityTasks.every(task=>completed.includes(task.id));
export const tutorialStory=(permit:BuildingPermit):readonly TutorialScene[]=>[...rpgStart,...rpgModes[permit],...rpgEnd];
const knownScenes=new Set<string>([...tutorialStory('housing'),...rpgModes.mall]);
export const starterUnitType=(permit:BuildingPermit)=>permit==='housing'?'home1':'drink';
export const tutorialLandWidth=(permit:BuildingPermit)=>roomType(starterUnitType(permit))!.width+
 startupUtilityTasks.reduce((sum,task)=>sum+(task.room?roomType(task.room)!.width:0),0);

export function readTutorial(value:unknown):TutorialProgress{
 const saved=value as Partial<TutorialProgress>|undefined;
 const stage=saved?.stage==='done'||tutorialStages.some(stage=>stage===saved?.stage)?saved!.stage!:'welcome';
 const completed=Array.isArray(saved?.completed)?utilityTasks.map(task=>task.id).filter(id=>saved.completed!.includes(id)):[];
 const scene=stage!=='done'&&saved?.scene&&knownScenes.has(saved.scene)?saved.scene:undefined;
 return {stage,completed,...(scene?{scene}:undefined)};
}
export const newTutorialStory=():TutorialProgress=>({stage:'welcome',completed:[],scene:'welcome'});
export function observeTutorial(building:Building,management:Management){
 const state=management.tutorial??{stage:'welcome' as const,completed:[]};
 if(state.scene)return;
 if(state.stage!=='welcome'&&state.stage!=='utilities')return;
 if(state.completed.length===utilityTasks.length)return;
 const types=new Set(building.rooms.map(r=>r.type));
 const crew=management.resources?.crew;
 const staffed=(type:string)=>building.rooms.some(r=>r.type===type&&(!crew||crew[resourceKey(r)]?.operator));
 const achieved={
  structure:building.cells.filter(cell=>cell.f===0).length>=2,
  lobby:building.rooms.some(r=>r.f===0&&roomType(r.type)?.kind==='entry'),
  power:types.has('power'),
  water:types.has('water'),
  crew:types.has(OPERATIONS_OFFICE)&&staffed('power')&&staffed('water'),
  operationsOffice:types.has(OPERATIONS_OFFICE),
  technicianWorkshop:types.has(TECHNICIAN_WORKSHOP),
 };
 const additions=utilityTasks.map(task=>task.id).filter(id=>achieved[id]&&!state.completed.includes(id));
 if(additions.length)management.tutorial={...state,completed:[...state.completed,...additions]};
}
export function advanceTutorial(management:Management,expected:unknown,skip=false):Result{
 const current=management.tutorial??readTutorial(undefined);
 if(current.stage==='done')return {ok:true};
 if(current.scene)return {ok:false,reason:'Lanjutkan dari dialog tutorial.'};
 if(current.stage!==expected)return {ok:false,reason:'Tahap panduan sudah berubah.'};
 if(!skip&&current.stage==='utilities'&&!basicUtilitiesDone(current.completed)){
  return {ok:false,reason:'Selesaikan daftar utilitas atau pilih Lewati tahap.'};
 }
 const next=tutorialStages[tutorialStages.indexOf(current.stage)+1]??'done';
 management.tutorial={...current,stage:next};
 return {ok:true};
}

type StoryContext={permit:BuildingPermit;building:Building;management:Management;economy:Economy;
 snapshot:ReturnType<typeof simulate>;now:number};
export function storyUnit({permit,building,snapshot}:StoryContext){
 const rooms=building.rooms.filter(room=>permitForUnit(room.type)===permit&&
  (permit==='housing'?roomType(room.type)?.kind==='housing':!!merchandise(room.type)));
 return rooms.find(room=>snapshot.rooms.get(resourceKey(room))?.active)??rooms[0];
}

export function readyTutorialScene(scene:TutorialScene,context:StoryContext){
 const {building,management,economy,permit,snapshot,now}=context;
 const rooms=building.rooms;
 const isActive=(room:typeof rooms[number])=>snapshot.rooms.get(resourceKey(room))?.active===true;
 switch(scene){
  case 'land':return building.land>=tutorialLandWidth(permit);
  case 'structure':return building.cells.filter(cell=>cell.f===0&&cell.x<tutorialLandWidth(permit)).length>=tutorialLandWidth(permit);
  case 'lobby':return rooms.some(room=>room.f===0&&roomType(room.type)?.kind==='entry'&&isActive(room));
  case 'office':return rooms.some(room=>room.type===OPERATIONS_OFFICE&&isActive(room));
  case 'power':case 'water':return rooms.some(room=>room.type===scene);
  case 'crew':return ['power','water'].every(type=>rooms.some(room=>room.type===type&&isActive(room)&&
   (!management.resources||management.resources.crew[resourceKey(room)]?.operator)));
  case 'unit':case 'stock':{
   const unit=storyUnit(context);
   return !!unit&&isActive(unit);
  }
  case 'contract':return !!economy.housingWelcomeOfferIssued||visibleHousingApplications(economy,now).some(offer=>snapshot.rooms.get(offer.lease.home)?.active)
   ||!!economy.people?.residents.length||(economy.report?.population??0)>0;
  default:return true;
 }
}

export function advanceTutorialScene(context:StoryContext,expected:unknown):Result{
 const current=context.management.tutorial;
 const story=tutorialStory(context.permit);
 if(!current?.scene||current.scene!==expected||!story.includes(current.scene))return {ok:false,reason:'Adegan tutorial sudah berubah.'};
 if(!readyTutorialScene(current.scene,context))return {ok:false,reason:'Selesaikan langkah di panel tutorial terlebih dahulu.'};
 const scene=story[story.indexOf(current.scene)+1];
 context.management.tutorial=scene?{...current,scene}:{stage:'district',completed:current.completed};
 return {ok:true};
}

export function dismissTutorial(management:Management){
 management.tutorial={stage:'done',completed:management.tutorial?.completed??[]};
}
