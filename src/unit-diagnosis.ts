import type {GameIcon} from './building-ui';
import {bubbleIconImage,bubbleImage} from './status-bubbles';
import {isBubbleEvent,type BubbleIcon} from './status-bubble-assets';
import type {IssueKind} from './unit-bubble-status';
import {repairProgress,repairTimer} from './staff-rooms-ui';
import './unit-diagnosis.css';

export const UNIT_ISSUES={
 repair:{label:'Unit rusak',icon:'technician',sprite:'unit-rusak'},
 access:{label:'Akses terputus',icon:'access',sprite:'akses-terputus'},
 stock:{label:'Stok habis',icon:'stock',sprite:'stok-habis'},
 queue:{label:'Antrean penuh',icon:'operator',sprite:'antrean-penuh'},
 power:{label:'Listrik kurang',icon:'power',sprite:'listrik-kurang'},
 water:{label:'Air kurang',icon:'water',sprite:'air-kurang'},
 hours:{label:'Tutup sesuai jadwal',icon:'closedDoor',sprite:'tutup-sesuai-jadwal'},
 technician:{label:'Bantuan teknisi',icon:'technician',sprite:'bantuan-teknisi'},
 operator:{label:'Operator dibutuhkan',icon:'operator',sprite:'operator-dibutuhkan'},
 security:{label:'Jangkauan satpam',icon:'security',sprite:'jangkauan-satpam'},
 clean:{label:'Jangkauan kebersihan',icon:'clean',sprite:'jangkauan-kebersihan'},
 waste:{label:'Periksa depo sampah',icon:'waste',sprite:'sampah-penuh'},
 shipment:{label:'Stok dalam perjalanan',icon:'truck',sprite:'stok-dalam-perjalanan'},
 unload:{label:'Bongkar muatan',icon:'dock',sprite:'bongkar-muatan'},
 renewed:{label:'Sewa diperpanjang',icon:'lease',sprite:'sewa-diperpanjang'},
 departed:{label:'Penghuni pindah',icon:'relocation',sprite:'penghuni-pindah'},
 contract:{label:'Kontrak masuk',icon:'lease',sprite:'kontrak-masuk'},
 vacant:{label:'Belum ada penghuni',icon:'housing',sprite:'hunian-kosong'},
 disabled:{label:'Dinonaktifkan',icon:'settings',sprite:'dinonaktifkan'},
 inactive:{label:'Nonaktif',icon:'access',sprite:'nonaktif'},
} as const satisfies Record<IssueKind,{label:string;icon:GameIcon;sprite:BubbleIcon}>;

export type UnitIssue={heading?:string;kind:IssueKind;detail:string;note?:string;repair?:{started?:number;ends:number};actions:{label:string;run:()=>void}[]};
type Marker={key:string;name:string;x:number;y:number;issues:IssueKind[]};

export function mountUnitMarkers(layer:HTMLElement,open:(key:string)=>void){
 const buttons=new Map<string,HTMLButtonElement>();
 let markers:Marker[]=[];
 let view:number[]=[];
 let targets:{x:number;y:number;size:number}[]=[];

 function update(next:Marker[]){
  markers=next;
  const keys=new Set(next.map(marker=>marker.key));
  for(const [key,button] of buttons){
   if(keys.has(key))continue;
   button.remove();
   buttons.delete(key);
  }
  for(const {key,name,issues} of next){
   let button=buttons.get(key);
   if(!button){
    button=document.createElement('button');
    button.type='button';
    button.className='unit-marker';
    button.dataset.unitMarker=key;
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','unitDiagnosis');
    button.onclick=event=>{if(event.detail===0)open(key);};
    buttons.set(key,button);
    layer.append(button);
   }
   const kinds=issues.join(',');
   if(button.dataset.issues===kinds)continue;
   button.dataset.issues=kinds;
   const [primary]=issues;
   button.dataset.kind=primary;
   const label=`${name} · ${issues.map(kind=>UNIT_ISSUES[kind].label).join(', ')}`;
   button.title=label;
   button.setAttribute('aria-label',label);
   const sprite=UNIT_ISSUES[primary].sprite;
   button.replaceChildren(bubbleImage(sprite,isBubbleEvent(sprite)?'event':'unit'));

  }
  view=[];
 }

 function place(camera:{scrollX:number;scrollY:number;width:number;height:number;zoom:number},cell:number){
  const {scrollX,scrollY,width,height,zoom}=camera;
  if(!markers.length){targets=[];return;}
  if(view[0]===scrollX&&view[1]===scrollY&&view[2]===width&&view[3]===height&&view[4]===zoom)return;
  view=[scrollX,scrollY,width,height,zoom];
  const centerX=width/2,centerY=height/2;
  const size=Math.min(46,Math.max(25,Math.floor(cell*zoom)));
  layer.style.setProperty('--unit-marker-size',size+'px');
  const artSize=Math.max(22,Math.min(34,size-4));
  layer.style.setProperty('--unit-bubble-width',artSize+'px');
  targets=[];

  for(const marker of markers){
   const button=buttons.get(marker.key)!;
   const x=centerX+(marker.x-scrollX-centerX)*zoom,y=centerY+(marker.y-scrollY-centerY)*zoom;
   button.hidden=x<0||x>width||y<0||y>height||targets.some(p=>Math.abs(p.x-x)<size&&Math.abs(p.y-y)<size);
   if(!button.hidden){
    button.style.transform=`translate3d(${Math.round(x-size/2)}px,${Math.round(y-size/2)}px,0)`;
    targets.push({x,y,size:artSize});
   }
  }
 }
 return {update,place,occupied:()=>targets};
}

export function mountUnitDiagnosis(dialog:HTMLDialogElement){
 const title=dialog.querySelector<HTMLHeadingElement>('h2')!;
 const location=dialog.querySelector<HTMLElement>('.unit-diagnosis-location')!;
 const body=dialog.querySelector<HTMLElement>('.unit-diagnosis-body')!;
 const close=dialog.querySelector<HTMLButtonElement>('.unit-diagnosis-close')!;
 let signature='';
 close.onclick=()=>dialog.close();

 function render(room:{name:string;location:string},issues:UnitIssue[]){
  const next=JSON.stringify([room,issues]);
  if(next===signature)return;
  signature=next;
  title.textContent=room.name;
  location.textContent=room.location;
  const focused=body.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.issueAction:undefined;
  const scroll=body.scrollTop;
  body.replaceChildren();
  for(const issue of issues){
   const {label,sprite}=UNIT_ISSUES[issue.kind];
   const card=document.createElement('section');
   card.className='unit-diagnosis-card';
   card.dataset.kind=issue.kind;
   const heading=document.createElement('h3');
   heading.append(bubbleIconImage(sprite),issue.heading??label);
   const detail=document.createElement('p');
   detail.textContent=issue.detail;
   card.append(heading,detail);
   if(issue.repair){
    card.append(repairTimer(issue.repair.ends));
    if(issue.repair.started!==undefined)card.append(repairProgress(issue.repair.started,issue.repair.ends));
   }
   if(issue.note){
    const note=document.createElement('p');
    note.className='unit-diagnosis-note';
    note.textContent=issue.note;
    card.append(note);
   }
   if(issue.actions.length){
    const actions=document.createElement('div');
    actions.className='unit-diagnosis-actions';
    for(const [index,{label,run}] of issue.actions.entries()){
     const button=document.createElement('button');
     button.type='button';
     button.dataset.issueAction=`${issue.kind}-${index}`;
     button.textContent=label;
     button.onclick=run;
     if(index)button.className='secondary';
     actions.append(button);
    }
    card.append(actions);
   }
   body.append(card);
  }
  if(!issues.length){
   const resolved=document.createElement('p');
   resolved.setAttribute('role','status');
   resolved.textContent='Tidak ada peringatan aktif pada unit ini.';
   body.append(resolved);
  }
  body.scrollTop=scroll;
  if(focused)(body.querySelector<HTMLButtonElement>(`[data-issue-action="${focused}"]`)??close).focus({preventScroll:true});
 }
 return {
  render,
  open(){body.scrollTop=0;dialog.showModal();close.focus({preventScroll:true});},
  close:()=>dialog.close(),
 };
}
