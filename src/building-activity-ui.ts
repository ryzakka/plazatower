import type {ActivityGroup,BuildingActivity} from './building-activities';
import {GAME_ICONS} from './ui-icon-catalog';
import {gameIcon} from './building-ui';
import {shopButton,shopNode} from './storefront-ui';
import './building-activity.css';

const groupNames={licenses:'Lisensi jenama',effects:'Efek gedung',research:'Riset gedung'};
const emptyLabels={licenses:'Belum ada lisensi yang berjalan.',effects:'Belum ada efek yang berjalan.',research:'Belum ada riset yang berjalan.'};
const actionNames={license:'Lihat kontrak',effect:'Lihat efek',repair:'Lihat perbaikan',shipment:'Pantau kiriman',research:'Lihat riset'};
const activityControlIcons={
 inspect:GAME_ICONS.unitDetails,
 overdue:'paket_ui_apartemen_jilid5/ikon/peringatan.png',
 waiting:GAME_ICONS.remainingTime,
};
const dateFormat=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'});

function remaining(at:number,now:number){
 const seconds=Math.max(0,Math.ceil((at-now)/1000));
 if(seconds>=86_400)return `${Math.floor(seconds/86_400)} hr ${Math.floor(seconds/3600)%24} j`;
 if(seconds>=3600)return `${Math.floor(seconds/3600)} j ${Math.floor(seconds/60)%60} m`;
 if(seconds>=60)return `${Math.floor(seconds/60)} m ${seconds%60} dtk`;
 return `${seconds} dtk`;
}

function copy(node:HTMLElement,value:string){
 if(node.textContent!==value)node.textContent=value;
}

function icon(image:HTMLImageElement,path:string){
 const url=import.meta.env.BASE_URL+'assets/'+path;
 if(image.getAttribute('src')!==url)image.src=url;
}

export function mountBuildingActivity(root:HTMLElement,dialog:HTMLDialogElement,open:(item:BuildingActivity)=>void){
 const close=dialog.querySelector<HTMLButtonElement>('[data-activity-close]')!;
 const list=dialog.querySelector<HTMLElement>('[data-activity-list]')!;
 const tabs=dialog.querySelectorAll<HTMLButtonElement>('[data-activity-group]');
 const rows=new Map<string,ReturnType<typeof card>>();
 let selected:ActivityGroup='licenses',current:readonly BuildingActivity[]=[],now=0,order='';

 function selectGroup(group:ActivityGroup){
  selected=group;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.activityGroup===group));
  updateList();
  list.scrollTop=0;
 }
 for(const tab of tabs)tab.onclick=()=>selectGroup(tab.dataset.activityGroup as ActivityGroup);

 const chips=(Object.keys(groupNames) as ActivityGroup[]).map(group=>{
  const button=shopButton('',()=>{
   dialog.showModal();
   selectGroup(group);
  },'activity-chip');
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-controls',dialog.id);
  const image=shopNode('img'),clock=shopNode('span',undefined,'activity-clock'),count=shopNode('span',undefined,'activity-count');
  const deadlineIcon=shopNode('img',undefined,'activity-deadline-icon');
  deadlineIcon.alt='';
  deadlineIcon.hidden=true;
  const meter=shopNode('progress',undefined,'activity-chip-meter');
  meter.setAttribute('aria-hidden','true');
  image.alt='';
  clock.id='activity-clock-'+group;
  button.setAttribute('aria-describedby',clock.id);
  button.append(image,clock,deadlineIcon,count,meter);
  root.append(button);
  return {group,button,image,clock,deadlineIcon,count,meter};
 });

 close.onclick=()=>dialog.close();

 function card(item:BuildingActivity){
  const node=shopNode('article',undefined,'activity-card');
  const image=shopNode('img',undefined,'activity-art');image.alt='';icon(image,item.icon);
  const body=shopNode('div',undefined,'activity-card-body');
  const status=shopNode('span',undefined,'activity-state');
  const detail=shopNode('small',undefined,'activity-secondary');
  const countdown=shopNode('strong',undefined,'activity-countdown panel-icon-text');
  const time=shopNode('span');
  countdown.append(gameIcon('remainingTime'),time);
  const exact=shopNode('time',undefined,'activity-secondary');
  const meterRow=shopNode('div',undefined,'activity-meter');
  const meter=shopNode('progress'),meterCaption=shopNode('small');
  meterRow.append(meterCaption,meter);
  const name=shopNode('strong',item.name,'activity-name');
  name.id='activity-name-'+item.id;
  const actionName=actionNames[item.destination.kind];
  const inspect=shopButton('',()=>{
   dialog.close();
   open(item);
  },'secondary activity-action');
  inspect.setAttribute('aria-label',actionName);
  inspect.setAttribute('aria-describedby',name.id);
  inspect.title=actionName;
  const inspectIcon=shopNode('img');
  inspectIcon.alt='';
  icon(inspectIcon,activityControlIcons.inspect);
  inspect.append(inspectIcon);
  body.append(name,status,detail,countdown,exact,meterRow);
  node.append(image,body,inspect);
  return {node,image,status,detail,time,exact,meterRow,meter,meterCaption,inspect};
 }

 function updateList(){
  const entries=current.filter(item=>item.group===selected);
  const signature=JSON.stringify([selected,...entries.map(item=>item.id)]);
  if(signature!==order){
   order=signature;
   const focused=[...rows].find(([,row])=>row.inspect===document.activeElement)?.[0];
   const nextRows=entries.map(item=>{
    const existing=rows.get(item.id);
    return [item.id,existing??card(item)] as const;
   });
   rows.clear();
   for(const [id,row] of nextRows)rows.set(id,row);
   list.replaceChildren(...(entries.length?nextRows.map(([,row])=>row.node):
    [shopNode('p',emptyLabels[selected],'activity-empty')]));
   if(focused)(rows.get(focused)?.inspect??close).focus({preventScroll:true});
  }
  for(const item of entries){
   const row=rows.get(item.id)!;
   const {at,label,reached,exact}=item.deadline;
   icon(row.image,item.icon);
   row.node.classList.toggle('activity-card-urgent',!!item.urgent);
   copy(row.status,item.status);
   row.detail.hidden=!item.detail;copy(row.detail,item.detail??'');
   copy(row.time,at>now?`${label} · ${remaining(at,now)}`:reached);
   row.exact.hidden=!exact;
   if(exact){
    row.exact.dateTime=new Date(at).toISOString();
    copy(row.exact,dateFormat.format(at));
   }
   row.meterRow.hidden=!item.progress;
   if(item.progress){
    const {value,max,label}=item.progress;
    row.meter.max=max;
    row.meter.value=Math.min(max,value);
    row.meter.setAttribute('aria-label',label);
    copy(row.meterCaption,label);
   }
  }
 }

 return (items:readonly BuildingActivity[],at:number)=>{
  current=items;now=at;
  root.hidden=!items.length;
  for(const chip of chips){
   const entries=items.filter(item=>item.group===chip.group),first=entries[0];
   chip.button.hidden=!first;
   if(!first)continue;
   const due=first.deadline.at<=now;
   icon(chip.image,first.icon);
   copy(chip.clock,due?first.deadline.reached:remaining(first.deadline.at,now));
   chip.clock.classList.toggle('activity-clock-icon-label',due);
   chip.deadlineIcon.hidden=!due;
   if(due)icon(chip.deadlineIcon,first.urgent?activityControlIcons.overdue:activityControlIcons.waiting);
   copy(chip.count,String(entries.length));
   chip.count.hidden=entries.length<2;
   chip.meter.hidden=!first.progress;
   if(first.progress){
    chip.meter.max=first.progress.max;
    chip.meter.value=Math.min(first.progress.max,first.progress.value);
   }
   const label=`${groupNames[chip.group]} · ${entries.length}`;
   if(chip.button.getAttribute('aria-label')!==label)chip.button.setAttribute('aria-label',label);
   chip.button.title=`${first.name} · ${due?first.deadline.reached:first.status}`;
   chip.button.classList.toggle('activity-chip-urgent',!!first.urgent);
  }
  if(dialog.open)updateList();
 };
}
