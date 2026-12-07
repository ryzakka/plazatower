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
 node.title=currency.name;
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
