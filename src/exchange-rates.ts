import {normalizeExchangeRate,validExchangeRate,type Currency} from './currency';
import type {Projection} from './world';

type PublishedRates=Pick<Projection,'me'|'rate'|'competition'>&Partial<Pick<Projection,'baseExchangeRate'>>;

/** The rate is expressed in local units per 1 Global. */
export function publishedDistrictRate(view:PublishedRates,district:number){
 const published=district===view.me?.district
  ?view.rate
  :view.competition?.skyline.find(entry=>entry.district===district)?.rate;
 if(published===undefined)return undefined;
 const rate=view.baseExchangeRate===undefined?normalizeExchangeRate(published):published;
 return validExchangeRate(rate,view.baseExchangeRate)?rate:undefined;
}

/** Compare two published rates through Global before transaction fees and rounding. */
export function indicativeExchange(amount:number,sourceRate:number|undefined,targetRate:number|undefined){
 if(!Number.isFinite(amount)||amount<=0||!sourceRate||sourceRate<=0||!targetRate||targetRate<=0||!Number.isFinite(sourceRate)||!Number.isFinite(targetRate))return undefined;
 const result=amount/sourceRate*targetRate;
 return Number.isFinite(result)?result:undefined;
}

const quoteNumber=new Intl.NumberFormat('id-ID',{maximumFractionDigits:6});
export function formatIndicativeCurrency(value:number,currency:Currency){
 const smallest=0.000001;
 return `${value>0&&value<smallest?'< ':''}${quoteNumber.format(value>0&&value<smallest?smallest:value)} ${currency.code}`;
}
