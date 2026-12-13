// Indices are the district IDs in saved worlds and the online protocol.
export const DISTRICT_CURRENCIES=[
 {art:'arunika',name:'Sora',code:'SRA'},
 {art:'embun',name:'Nira',code:'NRA'},
 {art:'nirmala',name:'Astra',code:'AST'},
 {art:'savana',name:'Kala',code:'KLA'},
 {art:'cakrawala',name:'Loka',code:'LKA'},
 {art:'pendar',name:'Suluh',code:'SLH'},
] as const;
export const LOCAL_CURRENCY={art:null,name:'Lokal',code:'L'} as const;
export const GLOBAL_CURRENCY={art:'global',name:'Global',code:'G'} as const;
export type Currency=typeof DISTRICT_CURRENCIES[number]|typeof LOCAL_CURRENCY|typeof GLOBAL_CURRENCY;
export function districtCurrency(district?:number|null):Currency{
 return district==null?LOCAL_CURRENCY:DISTRICT_CURRENCIES[district]??LOCAL_CURRENCY;
}
export function formatCurrency(value:number,currency:Currency){
 return `${currency.code} ${value.toLocaleString('id-ID')}`;
}

export const BASE_EXCHANGE_RATE=1500;
const RATE_SCALE=BASE_EXCHANGE_RATE/100;
export const isLegacyRate=(rate:number)=>Number.isSafeInteger(rate)&&rate>=50&&rate<=120;
export const normalizeExchangeRate=(rate:number)=>isLegacyRate(rate)?rate*RATE_SCALE:rate;
export function indexedExchangeRate(strength:number,base=BASE_EXCHANGE_RATE){
 return Math.round(base/100*(120-70*Math.max(0,Math.min(1,strength))));
}
export function validExchangeRate(rate:number,base=BASE_EXCHANGE_RATE){
 return Number.isSafeInteger(rate)&&rate>=indexedExchangeRate(1,base)&&rate<=indexedExchangeRate(0,base);
}
