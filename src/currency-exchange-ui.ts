import {BASE_EXCHANGE_RATE,districtCurrency,formatCurrency,GLOBAL_CURRENCY,type Currency} from './currency';
import {conversionImage,currencyIcon,moneyIcon,ownCurrency,setMoneyText} from './currency-ui';
import {exchangeQuote,type Direction,type Economy} from './economy';
import type {Projection} from './world';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string,className?:string){
 const element=document.createElement(tag);
 if(label)setMoneyText(element,label);
 if(className)element.className=className;
 return element;
}

function wallet(currency:Currency,value:number,kind:'local'|'global'){
 const card=node('section',undefined,'currency-wallet '+kind);
 const label=node('small');
 label.append(currencyIcon(currency),currency.name);
 const amount=node('strong');amount.textContent=formatCurrency(value,currency);
 card.append(label,amount);
 return card;
}

function wallets(localBalance:number,globalBalance:number){
 const cards=node('div',undefined,'currency-wallets');
 cards.append(wallet(ownCurrency(),localBalance,'local'),wallet(GLOBAL_CURRENCY,globalBalance,'global'));
 return cards;
}

export function renderWallet(root:HTMLElement,localBalance:number,globalBalance:number,actions:{
 exchange:()=>void;transfer:()=>void;topUp:()=>void;transferStatus:string;
}){
 const buttons=node('div',undefined,'wallet-actions');
 for(const [id,label,description,activate] of [
  ['exchange','Bursa mata uang','Konversi saldo lokal dan Global',actions.exchange],
  ['transfer','Transfer Lokal',actions.transferStatus,actions.transfer],
  ['topUp','Top Up Premium','Pratinjau paket Koin Premium',actions.topUp],
 ] as const){
  const control=node('button');
  control.type='button';
  control.dataset.walletAction=id;
  control.append(node('strong',label),node('small',description));
  control.onclick=activate;
  buttons.append(control);
 }
 root.replaceChildren(wallets(localBalance,globalBalance),buttons);
}

function rateBoard(view:Projection){
 const rates=node('section',undefined,'currency-rates');
 const heading=node('h3',undefined,'currency-exchange-heading');
 heading.append(moneyIcon('currency/exchange/rates.png'),'Kurs antar distrik');
 rates.append(heading,node('p',`Kurs dasar 1 G = ${BASE_EXCHANGE_RATE.toLocaleString('id-ID')} unit lokal. Kurs distrik aktif mengikuti hasil ekonomi harian.`,'currency-rate-note'));
 for(const district of view.districts){
  const currency=districtCurrency(district.id);
  const rate=district.id===view.me?.district?view.rate:view.competition?.skyline.find(x=>x.district===district.id)?.rate;
  const line=node('div',undefined,'currency-rate-row');
  const name=node('div',undefined,'currency-rate-name');
  const details=node('div',district.name);
  details.append(node('small',`${currency.name} · ${currency.code}`));
  name.append(currencyIcon(currency),details);
  const amount=node('strong');amount.textContent=rate===undefined?'—':`1 G = ${formatCurrency(rate,currency)}`;
  line.append(name,amount);
  rates.append(line);
 }
 return rates;
}

function rateFactors(index:NonNullable<Projection['rateIndex']>){
 const factors=node('details',undefined,'currency-rate-index');
 const summary=node('summary');
 summary.append(moneyIcon('currency/exchange/timbangan_kurs.png'),'Komponen indeks kurs distrik');
 factors.append(summary);
 const list=node('dl');
 for(const [label,value,weight] of [
  ['Produktivitas',index.productivity,35],
  ['Pemenuhan kebutuhan primer',index.fulfillment,25],
  ['Blok produktif aktif secara manual',index.assets,20],
  ['Stabilitas saldo dan laba',index.stability,15],
  ['Populasi',index.population,5],
 ] as const)list.append(node('dt',`${label} · bobot ${weight}%`),node('dd',`${Math.round(value*100)}%`));
 factors.append(list);
 return factors;
}

type ExchangeOptions={
 topUp:()=>void;
 economy:Economy;
 localBalance:number;
 view?:Projection;
 previousAmount?:string;
 previousDirection?:string;
 disabled:boolean;
 convert:(direction:Direction,amount:number,expectedRate:number,expectedOutput:number)=>string|void;
};

export function renderCurrencyExchange(root:HTMLElement,options:ExchangeOptions){
 const {economy,view}=options;
 const local=ownCurrency(),global=GLOBAL_CURRENCY;
 const page=node('div',undefined,'currency-exchange');
 const balances=wallets(options.localBalance,economy.global);
 const topUp=node('button','Lihat Top Up Premium','currency-to-top-up');
 topUp.type='button';topUp.onclick=options.topUp;
 const converter=node('section',undefined,'currency-converter');
 const heading=node('h3',undefined,'currency-exchange-heading');
 heading.append(moneyIcon('currency/finance/calculator.png'),'Konversi mata uang');
 const direction=node('select');
 direction.setAttribute('aria-label','Arah konversi');
 for(const [id,from,to] of [['LG',local,global],['GL',global,local]] as const){
  const option=node('option',`${from.name} (${from.code}) → ${to.name} (${to.code})`);
  option.value=id;direction.append(option);
 }
 direction.value=options.previousDirection==='GL'?'GL':'LG';
 const amount=node('input');
 amount.type='number';amount.min='1';amount.step='1';amount.required=true;
 const defaultAmount=()=>direction.value==='LG'?String(Math.max(1000,Math.ceil(economy.rate*100/93))):'10';
 amount.value=options.previousAmount??defaultAmount();
 const directionVisual=node('div',undefined,'currency-direction-visual');
 const artwork=node('img');
 artwork.alt='';
 const currentRate=node('strong',`1 G = ${formatCurrency(economy.rate,local)}`);
 directionVisual.append(artwork,currentRate);
 const directionLabel=node('label');
 directionLabel.append(node('span','Arah konversi'),direction);
 const amountLabel=node('label');
 const amountTitle=node('span');
 amountLabel.append(amountTitle,amount);
 const quote=node('small');
 quote.setAttribute('aria-live','polite');
 const submit=node('button','Konversi');submit.type='submit';
 const form=node('form',undefined,'exchange-form');
 const updateQuote=()=>{
  const dir=direction.value as Direction,n=Number(amount.value);
  const from=dir==='LG'?local:global,to=dir==='LG'?global:local;
  const output=exchangeQuote(economy,dir,n);
  const valid=output>0&&Number.isSafeInteger(output);
  const affordable=n<=(dir==='LG'?options.localBalance:economy.global);
  artwork.src=conversionImage(local,dir);
  amountTitle.textContent=`Nominal yang ditukar · ${from.code}`;
  const result=valid?`Diterima ${formatCurrency(output,to)}`:'Masukkan nominal yang menghasilkan saldo tujuan.';
  setMoneyText(quote,result+(valid&&!affordable?' · Saldo tidak cukup':''));
  submit.disabled=options.disabled||!valid||!affordable;
 };
 direction.onchange=()=>{amount.value=defaultAmount();updateQuote();};
 amount.oninput=updateQuote;
 form.onsubmit=event=>{
  event.preventDefault();
  if(submit.disabled)return;
  const dir=direction.value as Direction,n=Number(amount.value);
  const result=options.convert(dir,n,economy.rate,exchangeQuote(economy,dir,n));
  if(result)quote.textContent=result;
 };
 form.append(directionLabel,amountLabel,quote,submit);
 const fee=node('p',undefined,'currency-fee');
 fee.append(moneyIcon('currency/exchange/biaya_transaksi.png'),'Biaya 7% setiap arah. Hasil konversi dibulatkan ke bawah.');
 converter.append(heading,directionVisual,form,fee);
 page.append(balances,converter);
 if(view)page.append(rateBoard(view));
 if(view?.rateIndex)page.append(rateFactors(view.rateIndex));
 page.append(topUp);
 root.append(page);
 updateQuote();
}
