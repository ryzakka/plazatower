// Indices are the district IDs in saved worlds and the online protocol.
const districtCurrencies=[
 {art:'arunika',name:'Sora',code:'SRA'},
 {art:'embun',name:'Nira',code:'NRA'},
 {art:'nirmala',name:'Astra',code:'AST'},
 {art:'savana',name:'Kala',code:'KLA'},
 {art:'cakrawala',name:'Loka',code:'LKA'},
] as const;
export const LOCAL_CURRENCY={art:null,name:'Lokal',code:'L'} as const;
export const GLOBAL_CURRENCY={art:'global',name:'Global',code:'G'} as const;
export type Currency=typeof districtCurrencies[number]|typeof LOCAL_CURRENCY|typeof GLOBAL_CURRENCY;
export function districtCurrency(district?:number|null):Currency{
 return district==null?LOCAL_CURRENCY:districtCurrencies[district]??LOCAL_CURRENCY;
}
export function formatCurrency(value:number,currency:Currency){
 return `${currency.code} ${value.toLocaleString('id-ID')}`;
}
