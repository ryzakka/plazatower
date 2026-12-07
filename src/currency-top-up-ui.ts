import {moneyIcon} from './currency-ui';

const packages=[
 {coins:1000,rupiah:3000,art:'currency/premium/tier-1.webp'},
 {coins:2000,rupiah:5000,art:'currency/premium/tier-2.webp'},
 {coins:5000,rupiah:8000,art:'currency/premium/tier-3.webp'},
 {coins:10000,rupiah:12500,art:'currency/premium/tier-4.webp'},
 {coins:50000,rupiah:50000,art:'currency/premium/tier-5.webp'},
 {coins:500000,rupiah:250000,art:'currency/premium/tier-6.webp'},
] as const;
const rupiah=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
const amount=new Intl.NumberFormat('id-ID');

function element<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string,className?:string){
 const node=document.createElement(tag);
 if(label)node.textContent=label;
 if(className)node.className=className;
 return node;
}

function coinArt(path:string,className:string,size:number){
 const image=moneyIcon(path,className);
 image.width=size;
 image.height=size;
 return image;
}

export function renderTopUp(root:HTMLElement,footer:HTMLElement,selectedAmount:number|undefined){
 const page=element('section',undefined,'top-up');
 const list=element('fieldset',undefined,'top-up-packages');
 list.append(element('legend','Pilih paket Koin Premium'));
 const cards=element('div',undefined,'top-up-grid');
 const selection=element('div',undefined,'top-up-selection');
 const selected=element('strong');
 selected.setAttribute('aria-live','polite');
 const button=element('button','Pembayaran belum tersedia');
 button.type='button';
 button.disabled=true;
 const summaryArt=element('span',undefined,'top-up-selection-art');
 const summary=element('p',undefined,'top-up-summary');
 summary.append(summaryArt,selected);
 selection.append(summary,button);

 const initial=packages.find(pack=>pack.coins===selectedAmount)??packages[0];
 for(const pack of packages){
  const quantity=`${amount.format(pack.coins)} Koin Premium`;
  const price=rupiah.format(pack.rupiah);
  const card=element('label',undefined,'top-up-package');
  const radio=element('input');
  radio.type='radio';
  radio.name='topUpAmount';
  radio.value=String(pack.coins);
  function select(){
   selected.textContent=`${quantity} · ${price}`;
   summaryArt.replaceChildren(coinArt(pack.art,'top-up-summary-coin',32));
  }
  radio.checked=pack===initial;
  radio.onchange=select;
  if(radio.checked)select();
  card.append(radio,coinArt(pack.art,'top-up-art',68),element('strong',quantity),element('span',price));
  cards.append(card);
 }
 list.append(cards);
 page.append(list);
 footer.replaceChildren(selection);
 root.append(page);
}
