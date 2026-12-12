export const FACADE_FINISHES={
 wall:{ivory:'Gading',sage:'Hijau sage',sand:'Pasir hangat'},
 frame:{teak:'Jati',espresso:'Cokelat tua',bottle:'Hijau botol'},
 roof:{terracotta:'Terakota',charcoal:'Arang',moss:'Hijau lumut'},
} as const;

export type FacadeFinish={ [K in keyof typeof FACADE_FINISHES]:keyof (typeof FACADE_FINISHES)[K] };
export const DEFAULT_FACADE_FINISH:Readonly<FacadeFinish>={wall:'ivory',frame:'teak',roof:'terracotta'};

function hasFinish<T extends object>(options:T,value:unknown):value is keyof T{
 return typeof value==='string'&&Object.hasOwn(options,value);
}

export function readFacadeFinish(value:unknown):FacadeFinish|undefined{
 if(!value||typeof value!=='object')return;
 const {wall,frame,roof}=value as Partial<FacadeFinish>;
 if(hasFinish(FACADE_FINISHES.wall,wall)&&hasFinish(FACADE_FINISHES.frame,frame)&&hasFinish(FACADE_FINISHES.roof,roof)){
  return {wall,frame,roof};
 }
}
