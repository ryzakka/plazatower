import type {RoomType} from './catalog.ts';
import type {Resident} from './people.ts';
import {roomProfile} from './room-profile.ts';

export const PROFESSIONS={retail:'Perdagangan',food:'Kuliner',service:'Layanan',office:'Administrasi'} as const;
export type Profession=keyof typeof PROFESSIONS;
export type Career={profession?:Profession;outside?:number;training?:{profession:Profession;endsAt:number}};
export const isProfession=(value:unknown):value is Profession=>typeof value==='string'&&Object.hasOwn(PROFESSIONS,value);
export function jobProfession(type:RoomType):Profession{
 const profile=roomProfile(type);
 if(profile.office)return 'office';
 if(profile.group==='food')return 'food';
 if(['daily','shopping','luxury'].includes(profile.group))return 'retail';
 return 'service';
}
export function professionOf(person:Resident):Profession{
 return person.career?.profession??(person.life?.profile==='worker'?'office':person.life?.profile==='family'?'service':'retail');
}
export const trainingCost=(profession:Profession)=>({retail:330,food:288,service:342,office:384})[profession];
export function validCareer(career:Career){
 return !!career&&typeof career==='object'&&(career.profession===undefined||isProfession(career.profession))&&
  (career.outside===undefined||Number.isSafeInteger(career.outside)&&career.outside>=0&&career.outside<=100)&&
  (career.training===undefined||!!career.training&&isProfession(career.training.profession)&&Number.isSafeInteger(career.training.endsAt)&&career.training.endsAt>0);
}
