import {immersionPath} from './immersion';
export function districtImage(kind:'icon'|'logo',index:number){const img=document.createElement('img');img.src=import.meta.env.BASE_URL+'assets/'+immersionPath(kind,index);img.alt='';img.decoding='async';img.className=`district-${kind}-image`;return img;}
