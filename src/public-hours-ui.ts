import {buildingOpenAt,clockHour,hoursLabel,openingWindows,publicHourAt,type PublicBuildingHours} from './building-hours';
import {gameIcon} from './building-ui';
import './public-hours-ui.css';

export function describePublicHours(clock:PublicBuildingHours|undefined,now:number){
 const hour=clock&&publicHourAt(clock,now);
 if(!clock||hour===undefined)return {state:'unknown',label:'Jadwal belum tersedia'};
 const {hours}=clock;
 if(hours.hours===24)return {state:'open',label:'Buka 24 jam'};
 const schedule=hoursLabel(hours);
 if(!hours.hours)return {state:'closed',label:'Tutup untuk umum',schedule};
 const open=buildingOpenAt(hours,hour);
 const windows=openingWindows(hours);
 const edge=open?windows.find(([start,end])=>hour>=start&&hour<end)?.[1]:windows.find(([start])=>start>hour)?.[0];
 // An overnight schedule may change on the next virtual day.
 const next=edge===undefined||edge===24&&hours.start+hours.hours>24?undefined
  :(open?'Tutup pukul ':'Buka pukul ')+clockHour(edge);
 return {state:open?'open':'closed',label:open?'Buka untuk umum':'Tutup untuk umum',next,schedule};
}

export function publicHoursBadge(){
 const badge=document.createElement('span');
 badge.className='public-hours';
 const status=document.createElement('span');
 status.className='public-hours-status';
 const label=document.createElement('span');
 label.className='public-hours-label';
 status.append(gameIcon('clock'),label);
 const next=document.createElement('small');
 next.className='public-hours-next';
 next.hidden=true;
 badge.append(status,next);
 return badge;
}

export function updatePublicHoursBadge(badge:HTMLElement,clock:PublicBuildingHours|undefined,now:number){
 const status=describePublicHours(clock,now);
 const label=badge.querySelector('.public-hours-label')!,next=badge.querySelector('small')!;
 if(badge.dataset.state!==status.state)badge.dataset.state=status.state;
 if(label.textContent!==status.label)label.textContent=status.label;
 if(next.textContent!==(status.next??''))next.textContent=status.next??'';
 next.hidden=!status.next;
 badge.title=status.schedule??status.label;
 return status.state;
}
