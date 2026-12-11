import {gameIcon,iconControl,type GameIcon} from './building-ui';
import {setMoneyText} from './currency-ui';
import {leaseSummaryCard,personAvatar,type LeaseSummary} from './people-ui';
import {renderUnitUpgrade,type UnitUpgrade} from './unit-upgrade-ui';

export type UnitMetric={icon:GameIcon;label:string;value:string;money?:boolean};
export type UnitCue={icon:GameIcon;label:string;detail?:string;tone?:'bad'|'warn'};
export type UnitSection={icon:GameIcon;label:string};
export type UnitAction=UnitSection&{run:()=>void};
export type UnitPerson={id:string;name:string;role:string;agency?:boolean;facts:UnitMetric[];lease?:LeaseSummary};
export type UnitRoster={title:string;count:string;people:UnitPerson[];empty:string};
export type UnitSummary={image:string;name:string;location:string;status:UnitCue;issues:UnitCue[];metrics:UnitMetric[];
 roster?:UnitRoster;primary?:UnitAction;details:UnitSection[];visitor?:string;upgrade?:UnitUpgrade&{run:(level:number)=>Promise<void>}};

type Pane='summary'|'issues'|'roster'|'person'|'details';
type Selection={pane:Pane;page:number;person?:string;fromRoster?:boolean;detail?:string};

function node<K extends keyof HTMLElementTagNameMap>(tag:K,className:string,content?:string){
 const result=document.createElement(tag);
 result.className=className;
 if(content)result.textContent=content;
 return result;
}
export function unitButton({icon,label,run}:UnitAction,className=''){
 const button=node('button','unit-button '+className);
 button.type='button';
 button.append(gameIcon(icon),node('span','',label));
 button.onclick=run;
 return button;
}
export function unitCue({icon,label,detail,tone}:UnitCue){
 const cue=node('span','unit-cue'+(tone?' '+tone:''));
 if(detail)cue.title=detail;
 cue.append(gameIcon(icon),node('span','',label));
 return cue;
}
function metrics(values:UnitMetric[]){
 const grid=node('dl','unit-metrics');
 for(const {icon,label,value,money} of values){
  const item=node('div','unit-metric');
  const title=node('dt','',label);
  const amount=node('dd','');
  if(money){setMoneyText(amount,value);amount.prepend(gameIcon(icon));}
  else amount.append(gameIcon(icon),node('span','',value));
  item.append(title,amount);
  grid.append(item);
 }
 return grid;
}
function portrait(person:UnitPerson,open:()=>void,withName=false){
 const button=node('button','unit-portrait');
 button.type='button';
 button.onclick=open;
 button.title=person.name+' · '+person.role;
 button.setAttribute('aria-label',button.title);
 const image=node('span','unit-portrait-art');
 image.append(personAvatar(person.id));
 if(person.agency){
  const badge=node('span','unit-agency');
  badge.append(gameIcon('ledger'));
  image.append(badge);
 }
 button.append(image);
 if(withName)button.append(node('span','unit-portrait-name',person.name));
 return button;
}
const PAGE_SIZE=4;

export function mountUnitInspector(dialog:HTMLDialogElement,body:HTMLElement,title:HTMLElement,back:HTMLButtonElement){
 let selection:Selection={pane:'summary',page:0};
 let summary:UnitSummary;
 let renderDetails:(section:string)=>void;
 let cached='';
 let detailTabs:HTMLElement|undefined,tabSignature='';
 const focusMain=()=>{
  const target=body.querySelector<HTMLElement>('[data-unit-focus]')??(!back.hidden?back:undefined);
  target?.focus({preventScroll:true});
 };
 function navigate(next:Selection){
  selection=next;
  cached='';
  paint();
  body.scrollTop=0;
  focusMain();
 }
 const jump=(pane:Pane)=>navigate({pane,page:selection.page});
 const openPerson=(person:UnitPerson,fromRoster:boolean)=>navigate({pane:'person',page:selection.page,person:person.id,fromRoster});
 back.onclick=()=>{
  if(selection.pane==='person'&&selection.fromRoster)jump('roster');
  else jump('summary');
 };
 function paint(){
  const {pane}=selection;
  title.textContent=summary.name;
  back.hidden=pane==='summary';
  back.setAttribute('aria-label',pane==='person'&&selection.fromRoster?'Kembali ke daftar orang':'Kembali ke ringkasan unit');
  back.title=back.getAttribute('aria-label')!;
  body.dataset.pane=pane;
  if(pane==='details'){
   const section=summary.details.find(entry=>entry.label===selection.detail)?.label??summary.details[0].label;
   const tabs=summary.details.map(entry=>entry.label).join('|')+'/'+section;
   if(!detailTabs||tabs!==tabSignature){
    tabSignature=tabs;
    detailTabs=node('nav','unit-detail-tabs');
    detailTabs.setAttribute('aria-label','Rincian unit');
    for(const entry of summary.details){
     const button=unitButton({...entry,run:()=>navigate({...selection,detail:entry.label})});
     button.setAttribute('aria-pressed',String(entry.label===section));
     if(entry.label===section)button.dataset.unitFocus='';
     detailTabs.append(button);
    }
   }
   const scroll=body.scrollTop;
   if(body.contains(document.activeElement)&&(document.activeElement instanceof HTMLInputElement||document.activeElement instanceof HTMLSelectElement))return;
   renderDetails(section);
   body.prepend(detailTabs);
   body.scrollTop=scroll;
   return;
  }
  detailTabs=undefined;
  if(pane==='person'&&!summary.roster?.people.some(person=>person.id===selection.person)){
   jump(summary.roster?'roster':'summary');
   return;
  }
  const signature=JSON.stringify([selection,summary]);
  if(cached===signature)return;
  cached=signature;
  body.replaceChildren();
  const {roster}=summary;
  if(pane==='summary'){
   const lead=node('div','unit-summary-lead');
   const image=node('img','unit-scene');
   image.src=summary.image;
   image.alt='';
   const caption=node('div','unit-caption');
   const location=node('span','unit-location',summary.location);
   location.prepend(gameIcon('land'));
   caption.append(location,unitCue(summary.status));
   if(summary.issues.length>1){
    caption.append(unitButton({icon:'brand',label:'+'+(summary.issues.length-1)+' masalah lain',run:()=>jump('issues')},'unit-more'));
   }
   if(summary.visitor)caption.append(node('small','unit-visit-name',summary.visitor+' · Tamu'));
   lead.append(image,caption);
   body.append(lead);
   if(summary.upgrade)body.append(renderUnitUpgrade(summary.upgrade,summary.upgrade.run));
   if(summary.metrics.length)body.append(metrics(summary.metrics));
   if(roster){
    const heading=node('div','unit-roster-heading');
    heading.append(node('h3','',roster.title),node('span','unit-count',roster.count));
    body.append(heading);
    if(roster.people.length){
     const faces=node('div','unit-faces');
     for(const person of roster.people.slice(0,PAGE_SIZE))faces.append(portrait(person,()=>openPerson(person,false)));
     if(roster.people.length>PAGE_SIZE){
      const more=node('button','unit-roster-more','+'+(roster.people.length-PAGE_SIZE));
      more.type='button';
      more.setAttribute('aria-label','Lihat semua '+roster.title.toLowerCase());
      more.onclick=()=>navigate({pane:'roster',page:0});
      faces.append(more);
     }
     body.append(faces);
    }else body.append(node('p','unit-empty',roster.empty));
   }
   const actions=node('div','unit-summary-actions');
   if(summary.primary)actions.append(unitButton({...summary.primary,run:()=>summary.primary?.run()},'unit-primary'));
   const details=iconControl(node('button','unit-button'),'unitDetails','Rincian unit');
   details.type='button';
   details.onclick=()=>navigate({pane:'details',page:0});
   details.dataset.unitFocus='';
   actions.append(details);
   body.append(actions);
  }else if(pane==='issues'){
   const list=node('ul','unit-issue-list');
   list.tabIndex=-1;
   list.dataset.unitFocus='';
   for(const issue of summary.issues){
    const item=node('li','');
    item.append(unitCue(issue));
    if(issue.detail&&issue.detail!==issue.label)item.append(node('p','',issue.detail));
    list.append(item);
   }
   body.append(list);
  }else if(pane==='person'&&roster){
   const person=roster.people.find(entry=>entry.id===selection.person)!;
   const heading=node('div','unit-person-heading');
   const name=node('div','');
   const label=node('h3','',person.name);
   label.tabIndex=-1;
   label.dataset.unitFocus='';
   name.append(label,node('small','',person.role));
   heading.append(personAvatar(person.id),name);
   body.append(heading);
   if(person.lease)body.append(leaseSummaryCard(person.lease));
   if(person.facts.length)body.append(metrics(person.facts));
  }else if(roster){
   const pages=Math.max(1,Math.ceil(roster.people.length/PAGE_SIZE));
   const page=Math.min(selection.page,pages-1);
   const heading=node('div','unit-roster-heading');
   heading.append(node('h3','',roster.title),node('span','unit-count',roster.count));
   const faces=node('div','unit-roster-page');
   for(const person of roster.people.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
    faces.append(portrait(person,()=>openPerson(person,true),true));
   }
   body.append(heading,faces);
   if(!roster.people.length)body.append(node('p','unit-empty',roster.empty));
   if(pages>1){
    const navigation=node('div','unit-pages');
    const previous=iconControl(node('button',''),'back','Halaman sebelumnya');
    const next=iconControl(node('button',''),'forward','Halaman berikutnya');
    previous.type=next.type='button';
    previous.disabled=page===0;
    next.disabled=page===pages-1;
    previous.onclick=()=>navigate({pane:'roster',page:page-1});
    next.onclick=()=>navigate({pane:'roster',page:page+1});
    (next.disabled?previous:next).dataset.unitFocus='';
    navigation.append(previous,node('span','',page+1+' / '+pages),next);
    body.append(navigation);
   }
  }
 }
 return {
  open(model:UnitSummary,details:(section:string)=>void,section?:string){
   summary=model;
   renderDetails=details;
   detailTabs=undefined;
   navigate({pane:section?'details':'summary',page:0,detail:section});
   if(!dialog.open)dialog.showModal();
   focusMain();
  },
  showingSummary(){return dialog.open&&selection.pane!=='details';},
  update(model:UnitSummary,details:(section:string)=>void){
   if(!dialog.open)return;
   summary=model;
   renderDetails=details;
   paint();
  },
 };
}
