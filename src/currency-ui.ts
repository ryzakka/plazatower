import {districtCurrency,formatCurrency,GLOBAL_CURRENCY,LOCAL_CURRENCY,type Currency} from './currency';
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
export function setHudMoney(node:HTMLElement,value:number,currency:Currency){
 node.textContent=formatCurrency(value,currency);
 node.title=node.id==='cashStat'?currency.name+' · Top Up':currency.name;
 if(node.id==='cashStat')node.setAttribute('aria-label',node.textContent+' · Buka Top Up');
 node.style.setProperty('--wallet-coin',`url("${assets+currencyArt(currency)}")`);
}
export function conversionImage(currency:Currency,direction:'LG'|'GL'){
 return currency.art&&currency!==GLOBAL_CURRENCY
  ?`${assets}currency/exchange/${currency.art}-${direction.toLowerCase()}.png`
  :`${assets}currency/exchange/exchange.png`;
}
export function saleIndicator(node:HTMLElement,value:number){
 const currency=ownCurrency();
 const text=document.createTextNode(`+${formatCurrency(value,currency)} · Penjualan`);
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

// Keep the denomination readable and use its matching coin in mixed amounts and visitor views.
const currencyCodes=new Map([LOCAL_CURRENCY,GLOBAL_CURRENCY,...Array.from({length:5},(_,id)=>districtCurrency(id))].map(currency=>[currency.code,currency] as const));
const codes=[...currencyCodes.keys()].join('|');
const amountPattern=new RegExp(`\\b(${codes})\\s+[−-]?\\d[\\d.,]*|[−-]?\\d[\\d.,]*\\s+(${codes})\\b`,'gu');
export function setMoneyText(node:HTMLElement,value:string){
 if(node instanceof HTMLOptionElement||node instanceof HTMLInputElement){node.textContent=value;return;}
 const pieces:(string|HTMLElement)[]=[];
 let end=0;
 for(const match of value.matchAll(amountPattern)){
  const at=match.index;
  const currency=currencyCodes.get((match[1]??match[2]) as Currency['code']);
  if(!currency)continue;
  const amount=document.createElement('span');
  amount.className='money-amount';
  amount.append(currencyIcon(currency),match[0]);
  pieces.push(value.slice(end,at),amount);
  end=at+match[0].length;
 }
 if(!pieces.length){node.textContent=value;return;}
 node.replaceChildren(...pieces,value.slice(end));
}
