import type {Building,Result} from './building.ts';
import {readFacadeLayout,validateFacadeLayout,type FacadeLayout} from './facade-layout.ts';

export const FACADE_FINISHES={
 wall:{ivory:'Gading',sage:'Hijau sage',sand:'Pasir hangat'},
 frame:{teak:'Jati',espresso:'Cokelat tua',bottle:'Hijau botol'},
 roof:{terracotta:'Terakota',charcoal:'Arang',moss:'Hijau lumut',straw:'Jerami',navy:'Biru pesisir'},
 roofModel:{joglo:'Joglo bertingkat · Arunika',pelana:'Pelana curam · Embun',limasan:'Limasan lebar · Nirmala',
  menara:'Atap menara · Savana',pesisir:'Pelana ganda · Cakrawala',gergaji:'Gigi gergaji · Pendar',lengkung:'Gabel lengkung',teras:'Teras atap'},
 roofMaterial:{auto:'Mengikuti model',tile:'Genteng',wood:'Sirap kayu',thatch:'Ilalang',metal:'Seng lipat'},
 roofEaves:{compact:'Pendek',standard:'Standar',wide:'Lebar'},
 wallMaterial:{plaster:'Plester halus',stone:'Batu kapur',brick:'Bata ekspos'},
 detail:{pilasters:'Pilar dan lis',balcony:'Balkon tanaman',awning:'Kanopi kain'},
} as const;

type FacadeOptions={ -readonly [K in keyof typeof FACADE_FINISHES]:keyof (typeof FACADE_FINISHES)[K] };
type DetailOption='roofModel'|'roofMaterial'|'roofEaves'|'wallMaterial'|'detail';
export type FacadeFinish=Omit<FacadeOptions,DetailOption>&Partial<Pick<FacadeOptions,DetailOption>>;
export const DEFAULT_FACADE_FINISH:Readonly<FacadeOptions>={
 wall:'ivory',frame:'teak',roof:'terracotta',roofModel:'joglo',roofMaterial:'auto',roofEaves:'standard',wallMaterial:'plaster',detail:'pilasters',
};

function hasFinish<T extends object>(options:T,value:unknown):value is keyof T{
 return typeof value==='string'&&Object.hasOwn(options,value);
}

export function readFacadeFinish(value:unknown):FacadeFinish|undefined{
 if(!value||typeof value!=='object')return;
 const {wall,frame,roof,roofModel,roofMaterial,roofEaves,wallMaterial,detail}=value as Partial<FacadeFinish>;
 const options=FACADE_FINISHES,defaults=DEFAULT_FACADE_FINISH;
 if(!hasFinish(options.wall,wall)||!hasFinish(options.frame,frame)||!hasFinish(options.roof,roof))return;
 if(roofModel!==undefined&&!hasFinish(options.roofModel,roofModel))return;
 if(roofMaterial!==undefined&&!hasFinish(options.roofMaterial,roofMaterial))return;
 if(roofEaves!==undefined&&!hasFinish(options.roofEaves,roofEaves))return;
 if(wallMaterial!==undefined&&!hasFinish(options.wallMaterial,wallMaterial))return;
 if(detail!==undefined&&!hasFinish(options.detail,detail))return;
 // Keep older saves compact and preserve the original three-color shape.
 const finish:FacadeFinish={wall,frame,roof};
 if(roofModel&&roofModel!==defaults.roofModel)finish.roofModel=roofModel;
 if(roofMaterial&&roofMaterial!==defaults.roofMaterial)finish.roofMaterial=roofMaterial;
 if(roofEaves&&roofEaves!==defaults.roofEaves)finish.roofEaves=roofEaves;
 if(wallMaterial&&wallMaterial!==defaults.wallMaterial)finish.wallMaterial=wallMaterial;
 if(detail&&detail!==defaults.detail)finish.detail=detail;
 return finish;
}

export const facadeFinishOptions=(finish:FacadeFinish|undefined):FacadeOptions=>({...DEFAULT_FACADE_FINISH,...finish});
export type FacadePackage={finish:FacadeFinish;layout?:FacadeLayout};

export function readFacadePackage(value:unknown):FacadePackage|undefined{
 if(!value||typeof value!=='object')return;
 const saved=value as {finish?:unknown;layout?:unknown};
 const finish=readFacadeFinish(saved.finish),layout=readFacadeLayout(saved.layout);
 // Old saves used the same field for the package and purchased modules.
 return finish?{finish,...layout?.length&&{layout}}:undefined;
}

export function setFacadeFinish(state:{facade?:FacadePackage},value:unknown,edit?:{building:Building;layout:unknown}):Result{
 const finish=readFacadeFinish(value);
 if(!finish)return {ok:false,reason:'Pilihan fasad tidak valid.'};
 let layout=state.facade?.layout;
 if(edit&&edit.layout!==undefined){
  const check=validateFacadeLayout(edit.building,edit.layout);
  if(!check.ok)return check;
  layout=readFacadeLayout(edit.layout);
 }
 const defaults=DEFAULT_FACADE_FINISH;
 if(finish.wall===defaults.wall&&finish.frame===defaults.frame&&finish.roof===defaults.roof
  &&!finish.roofModel&&!finish.roofMaterial&&!finish.roofEaves&&!finish.wallMaterial&&!finish.detail&&!layout?.length)delete state.facade;
 else state.facade={finish,...layout?.length&&{layout}};
 return {ok:true};
}
