export const PROJECT_VOTE_MS=300_000;
export const PROJECT_VALUE_SCALE=100;
export const PROJECTS=[
 {id:'park',name:'Taman distrik',target:1200,seconds:1800,description:'+2% kualitas usaha dan +3 poin kepuasan penghuni'},
 {id:'monument',name:'Monumen distrik',target:2500,seconds:3600,description:'+2% kualitas usaha dan prestise distrik'},
 {id:'library',name:'Pustaka & budaya',target:4000,seconds:5400,description:'+2% kualitas usaha dan −10% durasi riset baru'},
] as const;
export type ProjectKind=typeof PROJECTS[number]['id'];
export type Project={id:string;funded:number;ends:number|null;complete:boolean;campaign?:{
 voteEnds:number;votes:Record<string,{variant:string;joinedAt:number}>;variant?:string;fundedLocal:number;
}};
type Variant={id:string;name:string;quality:number;satisfaction:number;research:number};
const design=(id:string,name:string,quality:number,satisfaction:number,research=0):Variant=>({id,name,quality,satisfaction,research});
export const PROJECT_DESIGNS:Record<ProjectKind,readonly Variant[]>={
 park:[
  design('01_taman_klasik','Taman Klasik',2,3),
  design('02_taman_bunga','Taman Bunga',1,5),
  design('03_taman_jepang','Taman Jepang',1,4,3),
  design('04_taman_tropis','Taman Tropis',3,2),
  design('05_taman_air','Taman Air',2,2,4),
 ],
 monument:[
  design('01_alam_hijau','Monumen Alam Hijau',2,2),
  design('02_kebumian','Monumen Kebumian',2,0,4),
  design('03_sang_pendiri','Monumen Sang Pendiri',3,1),
  design('04_tirta','Monumen Tirta',1,4),
  design('05_menara_waktu','Menara Waktu',2,1,2),
 ],
 library:[
  design('01_pustaka_klasik','Pustaka Klasik',2,0,10),
  design('02_balai_distrik','Balai Distrik',3,1,6),
  design('03_observatorium','Observatorium',1,0,15),
  design('04_gedung_budaya','Gedung Budaya',2,3,5),
  design('05_museum_distrik','Museum Distrik',2,2,7),
 ],
};
export const projectDefinition=(kind:unknown)=>PROJECTS.find(p=>p.id===kind);
export const projectDesign=(kind:ProjectKind,id:unknown)=>PROJECT_DESIGNS[kind].find(v=>v.id===id);
export const projectTarget=(kind:ProjectKind)=>projectDefinition(kind)!.target*PROJECT_VALUE_SCALE;
export function describeDesign(variant:Variant){
 return [
  variant.quality&&`+${variant.quality}% kualitas usaha`,
  variant.satisfaction&&`+${variant.satisfaction} poin kepuasan penghuni`,
  variant.research&&`−${variant.research}% durasi riset baru`,
 ].filter(Boolean).join(' · ');
}
export function publicProject(project:Project,viewer?:string){
 const c=project.campaign;
 const tally:Record<string,number>={};
 if(c)for(const vote of Object.values(c.votes))tally[vote.variant]=(tally[vote.variant]??0)+1;
 const {campaign,...state}=project;
 return {...state,variant:c?.variant,voteEnds:c?.voteEnds,fundedLocal:c?.fundedLocal,
  tally,ownVote:viewer&&c&&Object.hasOwn(c.votes,viewer)?c.votes[viewer].variant:undefined};
}
