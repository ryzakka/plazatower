import {formatCurrency,type Currency} from './currency';
import {currencyIcon,moneyIcon,ownCurrency} from './currency-ui';

const packages=[
 {coins:1000,rupiah:3000},
 {coins:2000,rupiah:5000},
 {coins:5000,rupiah:8000},
 {coins:10000,rupiah:12500},
 {coins:50000,rupiah:50000},
 {coins:500000,rupiah:250000},
] as const;
const rupiah=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
const money=(value:number)=>rupiah.format(value);
function element<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string,className?:string){
 const node=document.createElement(tag);
 if(label)node.textContent=label;
 if(className)node.className=className;
 return node;
}
function packageArt(currency:Currency,index:number){
 return currency.art&&index>0?moneyIcon(`currency/top-up/${currency.art}/${index+1}.png`,'top-up-art'):currencyIcon(currency);
}
function shine(currency:Currency){
 const sprite=element('span',undefined,'top-up-shine');
 sprite.setAttribute('aria-hidden','true');
 if(!currency.art||matchMedia('(prefers-reduced-motion: reduce)').matches)return sprite;
 sprite.style.backgroundImage=`url("${import.meta.env.BASE_URL}assets/currency/animation/${currency.art}-shine.png")`;
 sprite.animate(Array.from({length:12},(_,i)=>({backgroundPosition:`${-38*(i%4)}px ${-38*Math.floor(i/4)}px`})),{duration:1000,easing:'steps(1,end)'});
 return sprite;
}
export function renderTopUp(root:HTMLElement,balance:number,selectedAmount:number|undefined){
 const currency=ownCurrency();
 const page=element('section',undefined,'top-up');
 const status=element('header',undefined,'top-up-status');
 const heading=element('h3',undefined,'currency-exchange-heading');
 heading.append(moneyIcon('currency/finance/bank.png'),`Isi saldo ${currency.name}`);
 const wallet=element('strong',formatCurrency(balance,currency));
 const balanceLabel=element('p');
 balanceLabel.append(currencyIcon(currency),'Saldo saat ini ',wallet);
 status.append(heading,balanceLabel,element('p','Katalog pratinjau · pembayaran belum tersedia.','top-up-note'));
 const list=element('fieldset',undefined,'top-up-packages');
 list.append(element('legend','Pilih paket mata uang lokal'));
 const cards=element('div',undefined,'top-up-grid');
 const selection=element('section',undefined,'top-up-selection');
 const selected=element('strong');
 selected.setAttribute('aria-live','polite');
 const button=element('button','Pembayaran belum tersedia');
 button.type='button';button.disabled=true;
 const summaryArt=element('span',undefined,'top-up-selection-art');
 summaryArt.append(moneyIcon('currency/finance/vault.png'));
 selection.append(summaryArt,selected,button);
 packages.forEach(({coins,rupiah},index)=>{
  const card=element('label',undefined,'top-up-package');
  const radio=element('input');
  radio.type='radio';radio.name='topUpAmount';radio.value=String(coins);
  const image=packageArt(currency,index);image.classList.add('top-up-art');image.width=48;image.height=48;
  const select=(animate:boolean)=>{
   selected.textContent=`${formatCurrency(coins,currency)} · ${money(rupiah)}`;
   summaryArt.replaceChildren(moneyIcon('currency/finance/vault.png'));
   if(animate)summaryArt.append(shine(currency));
  };
  radio.checked=coins===(selectedAmount??packages[0].coins);
  radio.onchange=()=>select(true);
  if(radio.checked)select(false);
  card.append(radio,image,element('strong',formatCurrency(coins,currency)),element('span',money(rupiah)));
  cards.append(card);
 });
 list.append(cards);
 page.append(status,list,selection);
 root.append(page);
}
