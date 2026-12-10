import {gameIcon,type GameIcon} from './building-ui';
import './unit-diagnosis.css';

export const UNIT_ISSUES={
 repair:{label:'Unit rusak',icon:'technician'},
 access:{label:'Akses terputus',icon:'access'},
 stock:{label:'Stok habis',icon:'stock'},
 queue:{label:'Antrean penuh',icon:'operator'},
} as const satisfies Record<string,{label:string;icon:GameIcon}>;

export type IssueKind=keyof typeof UNIT_ISSUES;
export type UnitIssue={kind:IssueKind;detail:string;note?:string;actions:{label:string;run:()=>void}[]};
type Marker={key:string;name:string;x:number;y:number;issues:IssueKind[]};

export function mountUnitMarkers(layer:HTMLElement,open:(key:string)=>void){
 const buttons=new Map<string,HTMLButtonElement>();
 let markers:Marker[]=[];
 let view:number[]=[];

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
   const icon=document.createElement('span');
   icon.className='unit-marker-icon';
   icon.append(gameIcon(UNIT_ISSUES[primary].icon));
   button.replaceChildren(icon);
   if(issues.length>1){
    const count=document.createElement('span');
    count.className='unit-marker-count';
    count.setAttribute('aria-hidden','true');
    count.textContent=String(issues.length);
    icon.append(count);
   }
  }
  view=[];
 }

 function place(camera:{scrollX:number;scrollY:number;width:number;height:number;zoom:number},cell:number){
  const {scrollX,scrollY,width,height,zoom}=camera;
  if(!markers.length||view[0]===scrollX&&view[1]===scrollY&&view[2]===width&&view[3]===height&&view[4]===zoom)return;
  view=[scrollX,scrollY,width,height,zoom];
  const centerX=width/2,centerY=height/2;
  const size=Math.min(44,Math.max(24,Math.floor(cell*zoom)));
  layer.style.setProperty('--unit-marker-size',size+'px');
  layer.classList.toggle('unit-markers-compact',size<34);
  for(const marker of markers){
   const button=buttons.get(marker.key)!;
   const x=centerX+(marker.x-scrollX-centerX)*zoom,y=centerY+(marker.y-scrollY-centerY)*zoom;
   button.hidden=x<0||x>width||y<0||y>height;
   if(!button.hidden)button.style.transform=`translate3d(${Math.round(x-size/2)}px,${Math.round(y-size/2)}px,0)`;
  }
 }
 return {update,place};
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
   const {label,icon}=UNIT_ISSUES[issue.kind];
   const card=document.createElement('section');
   card.className='unit-diagnosis-card';
   card.dataset.kind=issue.kind;
   const heading=document.createElement('h3');
   heading.append(gameIcon(icon),label);
   const detail=document.createElement('p');
   detail.textContent=issue.detail;
   card.append(heading,detail);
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
