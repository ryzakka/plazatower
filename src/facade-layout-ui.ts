import {floorName,type Building} from './building';
import {roomType} from './catalog';
import {automaticFacadeOpenings,facadeLayoutOnBuilding,OPENING_ACCENTS,readFacadeLayout,validateFacadeLayout,
 type FacadeFloor,type FacadeLayout,type FacadeOpening} from './facade-layout';

export function mountFacadeLayout(building:()=>Building,editable:()=>boolean,changed:()=>void){
 const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const floor=$<HTMLSelectElement>('facadeLayoutFloor'),copyTarget=$<HTMLSelectElement>('facadeCopyTarget');
 const start=$<HTMLInputElement>('facadeOpeningStart'),width=$<HTMLInputElement>('facadeOpeningWidth');
 const accent=$<HTMLSelectElement>('facadeOpeningAccent'),grid=$('facadeLayoutGrid'),status=$('facadeLayoutStatus');
 const add=$<HTMLButtonElement>('facadeAddWindow'),lobby=$<HTMLButtonElement>('facadeAddLobby');
 const blank=$<HTMLButtonElement>('facadeBlankWall'),restore=$<HTMLButtonElement>('facadeRestoreFloor');
 const copy=$<HTMLButtonElement>('facadeCopyWindows'),remove=$<HTMLButtonElement>('facadeRemoveWindow');
 accent.append(...Object.entries(OPENING_ACCENTS).map(([id,label])=>new Option(label,id)));

 let layout:FacadeLayout=[],selected:number|undefined,preferred:number|undefined;
 let floorList='';
 let pointer:{id:number;clientX:number;opening:FacadeOpening;edge:string;scroll:number;step:number}|undefined;
 const scroll=grid.parentElement!;
 const f=()=>Number(floor.value);
 const row=(level=f())=>layout.find(item=>item.f===level);
 const tallWindows=()=>row(0)?.openings.filter(opening=>opening.tall)??[];
 const reserved=(x:number,level:number)=>level===1&&tallWindows().some(opening=>x>=opening.x&&x<opening.x+opening.width);
 const windows=(level=f())=>row(level)?.openings??automaticFacadeOpenings(building(),level)
  .filter(opening=>!Array.from({length:opening.width},(_,i)=>i+opening.x).some(x=>reserved(x,level)));
 const selection=()=>windows().find(opening=>opening.x===selected);

 function updateFloors(){
  const levels=[...new Set(building().cells.filter(cell=>cell.f>=0).map(cell=>cell.f))].sort((a,b)=>a-b);
  const signature=levels.join(',');
  if(signature!==floorList||!floor.options.length){
   const previous=floor.value;
   floorList=signature;
   floor.replaceChildren(...levels.map(level=>new Option(floorName(level),String(level))));
   if(levels.includes(Number(previous)))floor.value=previous||'0';
  }
  const target=copyTarget.value,others=levels.filter(level=>level!==f());
  if(copyTarget.options.length!==others.length||others.some((level,i)=>copyTarget.options[i]?.value!==String(level))){
   copyTarget.replaceChildren(...others.map(level=>new Option(floorName(level),String(level))));
   if(target&&others.includes(Number(target)))copyTarget.value=target;
  }
  return levels.length>0;
 }

 function refresh(){
  const hasFloors=updateFloors(),enabled=editable()&&hasFloors,level=f(),current=selection(),b=building();
  const openings=hasFloors?windows():[];
  const columns=b.land;
  grid.style.setProperty('--facade-columns',String(columns));
  const cells=new Set(b.cells.filter(cell=>cell.f===level).map(cell=>cell.x));
  const slots=Array.from({length:columns},(_,x)=>{
   const cell=document.createElement('button');
   cell.type='button';
   cell.className='facade-grid-cell';
   cell.style.gridColumn=String(x+1);
   cell.textContent=String(x+1);
   cell.disabled=!enabled||!cells.has(x)||reserved(x,level);
   cell.setAttribute('aria-label','Petak '+(x+1)+(reserved(x,level)?', bagian lobi dua lantai':''));
   cell.onclick=()=>{preferred=x;selected=undefined;refresh();add.focus();};
   return cell;
  });
  const chips=openings.map(opening=>{
   const chip=document.createElement('button');
   chip.type='button';
   chip.className='facade-window-chip';
   chip.dataset.opening=String(opening.x);
   chip.dataset.span=String(opening.width);
   chip.style.gridColumn=(opening.x+1)+' / span '+opening.width;
   chip.setAttribute('aria-pressed',String(opening.x===selected));
   chip.setAttribute('aria-label',(opening.tall?'Lobi':'Jendela')+' petak '+(opening.x+1)+', '+opening.width+' blok');
   chip.disabled=!enabled;
   const label=document.createElement('span');
   label.className='facade-window-label';
   label.textContent=opening.tall?'Lobi':'▥';
   label.setAttribute('aria-hidden','true');
   chip.append(label);
   for(const edge of ['left','right']){
    const grip=document.createElement('span');
    grip.className='facade-window-edge';
    grip.dataset.drag=edge;
    grip.textContent='·';
    grip.setAttribute('aria-hidden','true');
    chip.append(grip);
   }
   chip.onclick=()=>{selected=opening.x;refresh();start.focus();};
   return chip;
  });
  grid.replaceChildren(...slots,...chips);
  floor.disabled=!enabled;
  add.disabled=!enabled;
  lobby.hidden=level!==0;
  lobby.disabled=!enabled;
  blank.disabled=!enabled||(!!row()&&!openings.length);
  restore.disabled=!enabled||!row();
  copy.disabled=!enabled||!copyTarget.options.length;
  copyTarget.disabled=copy.disabled;
  $('facadeOpeningControls').hidden=!current;
  for(const control of [start,width,accent,remove])control.disabled=!enabled||!current;
  start.max=width.max=String(columns);
  if(current){
   start.value=String(current.x+1);
   width.value=String(current.width);
   accent.value=current.accent;
  }
 }

 function withFloor(next:FacadeFloor){
  return [...layout.filter(item=>item.f!==next.f),next];
 }
 function apply(next:FacadeLayout,active?:number,message='',quiet=false){
  const check=validateFacadeLayout(building(),next);
  if(!check.ok){
   if(!quiet){status.textContent=check.reason;refresh();}
   return false;
  }
  layout=readFacadeLayout(next)!;
  selected=active;
  status.textContent=message;
  refresh();
  changed();
  return true;
 }
 function editWindow(old:FacadeOpening,next:FacadeOpening,quiet=false){
  const openings=windows().map(opening=>opening.x===old.x?next:opening);
  return apply(withFloor({f:f(),openings}),next.x,'',quiet);
 }
 function pickFloor(){
  selected=preferred=undefined;
  status.textContent='';
  refresh();
 }
 floor.onchange=pickFloor;
 add.onclick=()=>{
  const level=f(),b=building(),existing=windows();
  const available=b.cells.filter(cell=>cell.f===level).map(cell=>cell.x).sort((a,b)=>a-b);
  const candidates=preferred===undefined?available:[preferred,...available.filter(x=>x!==preferred)];
  for(const x of candidates){
   const opening:FacadeOpening={x,width:1,accent:'package'};
   if(apply(withFloor({f:level,openings:[...existing,opening]}),x,'',true)){
    start.focus();
    return;
   }
  }
  status.textContent='Belum ada petak kosong untuk bukaan. Geser atau persempit jendela yang ada.';
 };
 lobby.onclick=()=>{
  const b=building(),existing=windows(0);
  for(const room of b.rooms){
   const type=roomType(room.type);
   if(room.f!==0||type?.kind!=='entry')continue;
   const opening:FacadeOpening={x:room.x,width:type.width,accent:'package',tall:true};
   if(apply(withFloor({f:0,openings:[...existing,opening]}),opening.x,'Lobi dua lantai ditambahkan.',true)){
    start.focus();
    return;
   }
  }
  status.textContent='Lobi perlu petak yang dibangun di atas pintu masuk. Kosongkan bukaan yang bertumpuk di lantai dua.';
 };
 blank.onclick=()=>apply(withFloor({f:f(),openings:[]}),undefined,'Bidang tembok diterapkan. Pintu masuk tetap terlihat.');
 restore.onclick=()=>apply(layout.filter(item=>item.f!==f()),undefined,'Pola otomatis dipulihkan.');
 copy.onclick=()=>{
  const target=Number(copyTarget.value),lobbies=target===0?tallWindows():[];
  const openings=[...lobbies,...windows().filter(opening=>!opening.tall).map(opening=>({...opening}))];
  apply(withFloor({f:target,openings}),selected,'Jendela disalin ke '+floorName(target)+'.');
 };
 remove.onclick=()=>apply(withFloor({f:f(),openings:windows().filter(opening=>opening.x!==selected)}),undefined,'Bukaan dihapus.');

 function syncSelection(){
  const current=selection();
  if(current)editWindow(current,{...current,x:start.valueAsNumber-1,width:width.valueAsNumber,accent:accent.value as FacadeOpening['accent']});
 }
 start.onchange=width.onchange=accent.onchange=syncSelection;
 grid.onpointerdown=event=>{
  const target=event.target as HTMLElement,chip=target.closest<HTMLButtonElement>('[data-opening]');
  if(!chip||!editable()||event.button!==0)return;
  const opening=windows().find(item=>item.x===Number(chip.dataset.opening));
  if(!opening)return;
  selected=opening.x;
  pointer={id:event.pointerId,clientX:event.clientX,opening,edge:target.closest<HTMLElement>('[data-drag]')?.dataset.drag??'move',
   scroll:scroll.scrollLeft,step:grid.getBoundingClientRect().width/building().land};
  grid.setPointerCapture(event.pointerId);
  event.preventDefault();
  refresh();
 };
 grid.onpointermove=event=>{
  if(!pointer||pointer.id!==event.pointerId)return;
  const {opening,edge,clientX,step}=pointer;
  const delta=Math.round((event.clientX-clientX+scroll.scrollLeft-pointer.scroll)/step);
  const next={...opening,x:opening.x+(edge==='right'?0:delta),width:opening.width+(edge==='move'?0:edge==='left'?-delta:delta)};
  const current=selection();
  if(current&&(next.x!==current.x||next.width!==current.width))editWindow(current,next,true);
 };
 grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=()=>{pointer=undefined;};

 return {
  reset(saved:FacadeLayout|undefined){
   layout=facadeLayoutOnBuilding(building(),saved??[]);
   selected=preferred=undefined;
   status.textContent='';
   refresh();
  },
  refresh,
  value:()=>layout,
 };
}
