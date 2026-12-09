import {districtCurrency,formatCurrency,GLOBAL_CURRENCY,LOCAL_CURRENCY,type Currency} from './currency';
import {BLUEPRINT_FIELDS,LEGENDARY_BLUEPRINT} from './blueprints';
import './currency.css';

const assets=`${import.meta.env.BASE_URL}assets/`;
const fallback='paket_ui_apartemen_jilid2_HUD/ikon/mata_uang_lokal.png';
let ownDistrict:number|undefined;
export function setCurrencyDistrict(district?:number){ownDistrict=district;}
export const ownCurrency=()=>districtCurrency(ownDistrict);
export const localMoney=(value:number)=>formatCurrency(value,ownCurrency());
export const globalMoney=(value:number)=>formatCurrency(value,GLOBAL_CURRENCY);
export const currencyArt=(currency:Currency)=>currency.art?`currency/coin/${currency.art}.png`:fallback;
export function moneyIcon(path:string,className='currency-icon'){
 const img=document.createElement('img');
 img.src=assets+path;img.alt='';img.className=className;return img;
}
export function currencyIcon(currency:Currency){return moneyIcon(currencyArt(currency));}
export function currencyLabel(amount:number|string,currency:Currency){
 const value=typeof amount==='number'?amount.toLocaleString('id-ID'):amount;
 return currency===GLOBAL_CURRENCY?value:`${value} ${currency.code}`;
}

function resourceAmount(value:string,path:string,label:string){
 const amount=document.createElement('span');
 amount.className='money-amount';
 amount.setAttribute('role','img');
 amount.setAttribute('aria-label',label);
 amount.title=label;
 amount.append(moneyIcon(path),value);
 return amount;
}
export function currencyAmount(amount:number|string,currency:Currency){
 const value=typeof amount==='number'?amount.toLocaleString('id-ID'):amount;
 return resourceAmount(currencyLabel(value,currency),currencyArt(currency),`${value} ${currency.name}`);
}
const hudCompactOptions={notation:'compact',maximumSignificantDigits:3,roundingMode:'trunc'} as const;
const hudCompact=new Intl.NumberFormat('id-ID',hudCompactOptions);
export function setHudMoney(node:HTMLElement,value:number,currency:Currency){
 const digits=value.toLocaleString('id-ID');
 const description=`${digits} ${currency.name} · Buka Dompet`;
 if(node.getAttribute('aria-label')===description&&node.firstElementChild)return;
 node.title=description;
 node.setAttribute('aria-label',description);
 const amount=document.createElement('bdi');
 amount.className='hud-currency-amount';
 amount.textContent=digits;
 if(digits.length>6)amount.dataset.width=digits.length>9?'wide':'medium';
 const compact=document.createElement('bdi');
 compact.className='hud-currency-compact';
 compact.textContent=hudCompact.format(value).replace(/\s/g,'');
 node.replaceChildren(currencyIcon(currency),amount,compact);
 if(currency!==GLOBAL_CURRENCY){
  const code=document.createElement('small');
  code.textContent=currency.code;
  node.append(code);
 }
}
export function conversionImage(currency:Currency,direction:'LG'|'GL'){
 return currency.art&&currency!==GLOBAL_CURRENCY
  ?`${assets}currency/exchange/${currency.art}-${direction.toLowerCase()}.png`
  :`${assets}currency/exchange/exchange.png`;
}
export function saleIndicator(node:HTMLElement,value:number){
 const currency=ownCurrency();
 const text=document.createTextNode(`+${currencyLabel(value,currency)} · Penjualan`);
 node.replaceChildren(text);
 if(currency===LOCAL_CURRENCY||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  node.prepend(currencyIcon(currency));return;
 }
 const coin=document.createElement('span');
 coin.className='sale-coin';coin.setAttribute('aria-hidden','true');
 coin.style.backgroundImage=`url("${assets}currency/animation/${currency.art}.png")`;
 node.prepend(coin);
 coin.animate(Array.from({length:12},(_,i)=>({backgroundPosition:`${-22*(i%4)}px ${-22*Math.floor(i/4)}px`})),
  {duration:750,easing:'steps(1,end)',fill:'forwards'});
}

// Formatted amounts can arrive from existing screens and saved server notices.
const currencies=new Map([LOCAL_CURRENCY,GLOBAL_CURRENCY,...Array.from({length:5},(_,id)=>districtCurrency(id))].map(currency=>[currency.code as string,currency]));
const namedArt=new Map([
 ['Koin Premium','currency/premium/tier-1.webp'],
 ...[...Object.values(BLUEPRINT_FIELDS),LEGENDARY_BLUEPRINT].map(field=>[`Cetak Biru ${field.label}`,field.asset] as const),
 ['Cetak Biru bidang','paket_ui_apartemen_jilid5/ikon/cetak_biru.png'],
]);
const codes=[...currencies.keys()].join('|');
const units=[...namedArt.keys(),...currencies.keys(),'uang Lokal'].join('|');
const number='[+−-]?\\d+(?:[.,]\\d+)*(?:[–—]\\d+(?:[.,]\\d+)*)?';
const amountPattern=new RegExp(`(?<![\\p{L}\\d])(?:(?<prefix>${codes})\\s+(?<first>${number})|(?<last>${number})\\s+(?<suffix>${units}))(?![\\p{L}\\d])`,'gu');

export function setMoneyText(node:HTMLElement,value:string){
 if(node instanceof HTMLOptionElement||node instanceof HTMLInputElement){node.textContent=value;return;}
 const pieces:(string|HTMLElement)[]=[];
 let end=0;
 for(const match of value.matchAll(amountPattern)){
  const {prefix,first,last,suffix}=match.groups!;
  const amount=first??last;
  const code=prefix??suffix;
  const currency=code==='uang Lokal'?ownCurrency():currencies.get(code);
  const path=namedArt.get(code);
  if(!currency&&!path)continue;
  pieces.push(value.slice(end,match.index),currency?currencyAmount(amount,currency):resourceAmount(amount,path!,`${amount} ${code}`));
  end=match.index+match[0].length;
 }
 if(pieces.length)node.replaceChildren(...pieces,value.slice(end));
 else node.textContent=value;
}
