import {gameIcon} from './building-ui';
import {localMoney,setMoneyText} from './currency-ui';
import {npcBackgroundPosition} from './npc';
import {residentName} from './people';
import {visitingNpc} from './visitor-walkers';
import './visitor-inspection.css';

export type VisitorCard={
 id:string;shop:string;activity:string;resident?:string;
 energy?:'rest';toilet?:'toilet';knownNeeds:boolean;
 patience?:number;cash?:number;reserve?:number;
};
type Visitors={scope:number|undefined;cards:VisitorCard[]};

export function mountVisitorInspection(dialog:HTMLDialogElement,getVisitors:()=>Visitors){
 const title=dialog.querySelector<HTMLHeadingElement>('h2')!;
 const content=dialog.querySelector<HTMLElement>('.visitor-inspect-body')!;
 const close=dialog.querySelector<HTMLButtonElement>('[data-inspection-close]')!;
 const back=dialog.querySelector<HTMLButtonElement>('[data-inspection-back]')!;
 let selected:{id:string;scope:number|undefined}|undefined;
 let last:VisitorCard|undefined;
 let signature='';
 let lastRefresh=0;
 const patienceLevel=(value:number)=>value>.66?3:value>.33?2:value>0?1:0;
 const displayName=(card:VisitorCard)=>card.resident?residentName(card.resident):'Pengunjung '+(card.id.split('/').at(-1)??'');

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
 function avatar(card:VisitorCard){
  const face=node('span',undefined,'visitor-inspect-avatar');
  face.style.backgroundPosition=npcBackgroundPosition(visitingNpc(card.id,card.resident),'front',48);
  face.setAttribute('aria-hidden','true');
  return face;
 }
 function inspect(id:string,scope:number|undefined){
  selected={id,scope};
  last=undefined;
  render();
 }

 function render(){
  const {scope,cards}=getVisitors();
  const current=selected?.scope===scope?cards.find(card=>card.id===selected?.id):undefined;
  if(current)last=current;
  const activeCard=current??last;
 const band=activeCard?.patience===undefined?undefined:patienceLevel(activeCard.patience);
 const next=JSON.stringify(selected?[selected,activeCard&&{...activeCard,patience:band},!!current]:cards.map(({id,shop,activity})=>[id,shop,activity]));
  if(next===signature)return;
  signature=next;
  title.textContent=selected?'Rincian pengunjung':'Pengunjung gedung';
  back.hidden=!selected;
  const previousScroll=content.scrollTop;
  const focused=content.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.visitorChoice:undefined;
  content.replaceChildren();
  if(!selected){
   const list=node('ul',undefined,'visitor-inspect-list');
   for(const card of cards){
    const button=node('button',undefined,'visitor-choice secondary');
    button.type='button';
    button.dataset.visitorChoice=card.id;
    const name=node('span');
    name.append(node('strong',displayName(card)),node('small',card.shop));
    button.append(avatar(card),name);
    button.onclick=()=>{inspect(card.id,scope);content.scrollTop=0;title.focus();};
    const item=node('li');
    item.append(button);
    list.append(item);
   }
   content.append(cards.length?list:node('p','Belum ada pelanggan aktif yang bisa diperiksa.'));
   if(focused)([...list.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.dataset.visitorChoice===focused)??title).focus({preventScroll:true});
  }else if(last){
   const identity=node('section',undefined,'visitor-inspect-identity');
   const detail=node('div');
   detail.append(node('h3',displayName(last)),node('p',last.activity),node('small','Tujuan belanja · '+last.shop));
   identity.append(avatar(last),detail);
   content.append(identity);
   if(!current)content.append(node('p','Catatan terakhir pengunjung ini.','visitor-inspect-muted'));
   const meters=node('ul',undefined,'visitor-meters');
   if(last.knownNeeds){
    meters.append(meter('Energi',last.energy?1:3,last.energy?'Butuh istirahat':'Tidak mendesak',!!last.energy),
     meter('Kebutuhan toilet',last.toilet?3:1,last.toilet?'Perlu toilet':'Rendah',!!last.toilet));
   }
   if(last.patience!==undefined){
    const level=patienceLevel(last.patience);
    meters.append(meter('Kesabaran',level,['Habis','Hampir habis','Mulai menipis','Cukup'][level],level<=1));
   }
   if(meters.childElementCount)content.append(node('h3','Kebutuhan'),meters);
   if(!last.knownNeeds)content.append(node('p','Kondisi energi dan toilet tersedia saat kebutuhan mulai memengaruhi rute.','visitor-inspect-muted'));
   if(last.cash!==undefined&&last.reserve!==undefined){
    const budget=node('dl',undefined,'visitor-inspect-budget');
    for(const [label,value] of [[last.resident?'Tunai untuk kunjungan':'Tunai dibawa',last.cash],['Cadangan untuk ditarik',last.reserve],['Sisa anggaran',last.cash+last.reserve]] as const){
     const row=node('div');
     const amount=node('dd');
     setMoneyText(amount,localMoney(value));
     row.append(node('dt',label),amount);
     budget.append(row);
    }
    content.append(node('h3','Anggaran kunjungan'),budget);
   }else{
    const pending=node('p','Rincian anggaran belum tersedia untuk perjalanan ini.','visitor-inspect-muted');
    pending.prepend(gameIcon('money'));
    content.append(pending);
   }
  }else content.append(node('p','Pengunjung ini sudah meninggalkan tampilan.'));
  content.scrollTop=previousScroll;
 }

 close.onclick=()=>dialog.close();
 back.onclick=()=>{selected=undefined;last=undefined;render();content.scrollTop=0;title.focus();};
 return {
  open(id?:string){
   if(dialog.open)return;
   selected=id?{id,scope:getVisitors().scope}:undefined;
   last=undefined;
   signature='';
   render();
   content.scrollTop=0;
   dialog.showModal();
   title.focus();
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
