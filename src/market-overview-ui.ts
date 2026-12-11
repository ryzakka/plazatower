import {setMoneyText} from './currency-ui';
import {gameIcon,type GameIcon} from './building-ui';
import {GROUPS,LABELS,type Group,type Report} from './economy';

const fmt=(n:number)=>n.toLocaleString('id-ID');
export const categoryIcons:Record<Group,GameIcon>={
 food:'stock',daily:'shelfStock',health:'clean',services:'settings',leisure:'relax',shopping:'business',luxury:'money',
};
function node<K extends keyof HTMLElementTagNameMap>(tag:K,cls?:string,text?:string){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text!==undefined)setMoneyText(el,text);
 return el;
}
export function economyTile(icon:GameIcon,label:string,value:string,note?:string){
 const card=node('article','economy-tile');
 const head=node('div','economy-tile-label');
 head.append(gameIcon(icon),node('span',undefined,label));
 card.append(head,node('strong',undefined,value));
 if(note)card.append(node('small',undefined,note));
 return card;
}
function marketValue(label:string,value:number){
 const block=node('div');
 block.append(node('span',undefined,label),node('strong',undefined,fmt(value)));
 return block;
}

export function renderMarketOverview(root:HTMLElement,report:Report,online:boolean,compare:(group:Group)=>void){
 const market=report.market;
 const groups=[...GROUPS].sort((a,b)=>
  Math.max(0,market[b].demand-market[b].sold)-Math.max(0,market[a].demand-market[a].sold));
 const demand=groups.reduce((n,k)=>n+market[k].demand,0);
 const sold=groups.reduce((n,k)=>n+market[k].sold,0);
 const shortfall=groups.reduce((n,k)=>n+Math.max(0,market[k].demand-market[k].sold),0);
 const hero=node('div','economy-tiles');
 hero.append(economyTile('business','Transaksi terpenuhi',demand?`${Math.min(100,Math.round(sold/demand*100))}%`:'—',`${fmt(sold)} transaksi tercatat`),
  economyTile('stock','Permintaan belum terpenuhi',fmt(shortfall),online?'Total di pasar distrik':'Total di gedung uji'));
 root.append(hero,node('h3','market-section-title','Kebutuhan per kategori'));
 const cards=node('div','market-overview-grid');
 for(const group of groups){
  const {demand,capacity,sold}=market[group];
  const unmet=Math.max(0,demand-sold);
  const card=node('article','market-overview-card');
  const head=node('header');
  const heading=node('h4');
  heading.append(gameIcon(categoryIcons[group]),node('span',undefined,LABELS[group]));
  head.append(heading,node('span',`market-state ${unmet?'market-gap':''}`,unmet?`${fmt(unmet)} belum terpenuhi`:demand?'Terpenuhi':'Belum ada permintaan'));
  const values=node('div','market-values');
  values.append(marketValue('Permintaan',demand),marketValue('Kapasitas',capacity),marketValue('Terjual',sold));
  const progress=node('progress');
  progress.max=Math.max(1,demand);
  progress.value=Math.min(sold,progress.max);
  progress.setAttribute('aria-label',`Permintaan ${LABELS[group]} yang terpenuhi`);
  const button=node('button','secondary','Rincian kategori');
  button.type='button';
  button.setAttribute('aria-label',`Rincian kategori ${LABELS[group]}`);
  button.onclick=()=>compare(group);
  card.append(head,values,progress,button);
  cards.append(card);
 }
 root.append(cards);
}
