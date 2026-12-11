import {gameIcon} from './building-ui';
import {localMoney,setMoneyText} from './currency-ui';
import {npcBackgroundPosition} from './npc';
import {PERSON_ROLES,type PeopleOnTower,type PersonCard,type PersonRole} from './tower-people-details';
import './visitor-inspection.css';

const roles=Object.keys(PERSON_ROLES) as PersonRole[];
const patienceLevel=(value:number)=>value>.66?3:value>.33?2:value>0?1:0;

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,classes?:string){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 if(classes)el.className=classes;
 return el;
}

function meter(label:string,value:number,description:string,danger=false){
 const cell=node('li',undefined,'visitor-meter');
 const bar=node('meter');
 bar.min=0;bar.max=3;bar.value=value;
 bar.setAttribute('aria-label',label);
 bar.setAttribute('aria-valuetext',description);
 bar.dataset.danger=String(danger);
 cell.append(node('strong',label),node('span',description),bar);
 return cell;
}

function avatar(card:PersonCard){
 const face=node('span',undefined,'visitor-inspect-avatar');
 face.style.backgroundPosition=npcBackgroundPosition(card.character,'front',48);
 face.setAttribute('aria-hidden','true');
 return face;
}

function buyerDetail(details:NonNullable<PersonCard['purchase']>,open:boolean){
 const section=node('details',undefined,'visitor-extra');
 const meters=node('ul',undefined,'visitor-meters');
 if(details.knownNeeds){
  meters.append(meter('Energi',details.energy?1:3,details.energy?'Butuh istirahat':'Tidak mendesak',!!details.energy),
   meter('Kebutuhan toilet',details.toilet?3:1,details.toilet?'Perlu toilet':'Rendah',!!details.toilet));
 }
 if(details.patience!==undefined){
  const level=patienceLevel(details.patience);
  meters.append(meter('Kesabaran',level,['Habis','Hampir habis','Mulai menipis','Cukup'][level],level<=1));
 }
 if(meters.childElementCount)section.append(meters);
 if(details.cash!==undefined&&details.reserve!==undefined){
  const budget=node('dl',undefined,'visitor-inspect-budget');
  for(const [label,value] of [['Tunai dibawa',details.cash],['Cadangan untuk ditarik',details.reserve],['Sisa anggaran',details.cash+details.reserve]] as const){
   const row=node('div'),amount=node('dd');
   setMoneyText(amount,localMoney(value));
   row.append(node('dt',label),amount);
   budget.append(row);
  }
  section.append(budget);
 }
 if(!section.childElementCount)return;
 section.prepend(node('summary','Kebutuhan dan anggaran'));
 section.open=open;
 return section;
}

export function mountVisitorInspection(dialog:HTMLDialogElement,getPeople:()=>PeopleOnTower){
 const title=dialog.querySelector<HTMLHeadingElement>('h2')!;
 const content=dialog.querySelector<HTMLElement>('.visitor-inspect-body')!;
 const close=dialog.querySelector<HTMLButtonElement>('[data-inspection-close]')!;
 const back=dialog.querySelector<HTMLButtonElement>('[data-inspection-back]')!;
 let selected:{id:string;scope:string}|undefined;
 let role:PersonRole='buyer';
 let last:PersonCard|undefined;
 let signature='',lastRefresh=0;

 function inspect(card:PersonCard,scope:string){
  selected={id:card.id,scope};
  role=card.role;
  last=card;
  render();
  content.scrollTop=0;
  title.focus({preventScroll:true});
 }

 function render(){
  const {scope,cards}=getPeople();
  const current=selected?.scope===scope?cards.find(card=>card.id===selected?.id):undefined;
  if(current)last=current;
  const patience=last?.purchase?.patience;
  const visibleCards=cards.filter(card=>card.role===role);
  const next=JSON.stringify(selected?[selected,last&&{...last,purchase:last.purchase&&{
   ...last.purchase,patience:patience===undefined?undefined:patienceLevel(patience),
  }},!!current]:[role,visibleCards.map(({id,name,character,activity,place})=>[id,name,character,activity,place])]);
  if(next===signature)return;
  signature=next;
  title.textContent=selected&&last?PERSON_ROLES[last.role].label:'Orang di gedung';
  back.hidden=!selected;
  const previousScroll=content.scrollTop;
  const focused=content.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset:undefined;
  const summaryFocused=!!content.querySelector('summary:focus');
  const extraOpen=!!content.querySelector<HTMLDetailsElement>('.visitor-extra[open]');
  content.replaceChildren();
  if(!selected){
   const filters=node('div',undefined,'visitor-filters');
   filters.setAttribute('role','group');filters.setAttribute('aria-label','Peran');
   for(const key of roles){
    const definition=PERSON_ROLES[key];
    const button=node('button');
    button.type='button';button.dataset.personRole=key;
    button.setAttribute('aria-pressed',String(key===role));
    button.append(gameIcon(definition.icon),node('span',definition.label));
    button.onclick=()=>{role=key;render();content.scrollTop=0;};
    filters.append(button);
   }
   const list=node('ul',undefined,'visitor-inspect-list');
   for(const card of visibleCards){
    const button=node('button',undefined,'visitor-choice secondary');
    button.type='button';button.dataset.personChoice=card.id;
    const name=node('span');
    name.append(node('strong',card.name),node('small',card.activity));
    if(card.place)name.append(node('small',card.place,'visitor-inspect-muted'));
    button.append(avatar(card),name);
    button.onclick=()=>inspect(card,scope);
    const item=node('li');
    item.append(button);list.append(item);
   }
   content.append(filters,visibleCards.length?list:node('p','Belum ada yang terlihat.','visitor-inspect-muted'));
   if(focused?.personChoice||focused?.personRole){
    const replacement=[...content.querySelectorAll<HTMLButtonElement>('button')].find(button=>
     focused.personChoice?button.dataset.personChoice===focused.personChoice:button.dataset.personRole===focused.personRole);
    (replacement??title).focus({preventScroll:true});
   }
  }else if(last){
   const identity=node('section',undefined,'visitor-inspect-identity');
   const info=node('div');
   info.append(node('h3',last.name),node('p',last.activity));
   if(last.place){
    const location=node('p',undefined,'visitor-place');
    location.append(gameIcon('locate'),node('span',(last.headingTo?'Tujuan · ':'Lokasi · ')+last.place));
    info.append(location);
   }
   if(last.purchase?.shop&&last.place!==last.purchase.shop){
    info.append(node('small','Tujuan belanja · '+last.purchase.shop));
   }
   identity.append(avatar(last),info);
   content.append(identity);
   if(!current)content.append(node('p','Aktivitas terakhir yang terlihat.','visitor-inspect-muted'));
   if(last.purchase){
    const details=buyerDetail(last.purchase,extraOpen);
    if(details){
     content.append(details);
     if(summaryFocused)details.querySelector('summary')?.focus({preventScroll:true});
    }
   }
  }else content.append(node('p','Orang ini sudah meninggalkan tampilan.','visitor-inspect-muted'));
  content.scrollTop=previousScroll;
 }

 close.onclick=()=>dialog.close();
 back.onclick=()=>{selected=undefined;last=undefined;render();content.scrollTop=0;title.focus({preventScroll:true});};
 return {
  open(card?:PersonCard){
   if(dialog.open)return;
   const {scope,cards}=getPeople();
   if(card){
    selected={id:card.id,scope};
    role=card.role;
   }else{
    selected=undefined;
    role=roles.find(key=>cards.some(person=>person.role===key))??'buyer';
   }
   last=card;
   signature='';
   render();
   content.scrollTop=0;
   dialog.showModal();
   title.focus({preventScroll:true});
  },
  update(){
   const now=performance.now();
   if(!dialog.open||now-lastRefresh<250)return;
   lastRefresh=now;
   render();
  },
  close(){if(dialog.open)dialog.close();},
 };
}
