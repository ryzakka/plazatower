import {BASE_EXCHANGE_RATE,districtCurrency,formatCurrency,GLOBAL_CURRENCY,type Currency} from './currency';
import {conversionImage,currencyIcon,moneyIcon,ownCurrency,setMoneyText} from './currency-ui';
import {exchangeQuote,type Direction,type Economy} from './economy';
import {formatIndicativeCurrency,indicativeExchange,publishedDistrictRate} from './exchange-rates';
import {DISTRICTS,type Projection} from './world';
import {gameIcon} from './building-ui';

function node<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string,className?:string){
 const element=document.createElement(tag);
 if(label)setMoneyText(element,label);
 if(className)element.className=className;
 return element;
}

function heading(label:string,icon:string){
 const title=node('h3',undefined,'currency-exchange-heading');
 title.append(moneyIcon(icon),label);
 return title;
}

function wallet(currency:Currency,kind:'local'|'global'){
 const card=node('section',undefined,'currency-wallet '+kind);
 const label=node('small');
 label.textContent=currency.name;
 const balance=node('strong');
 const use=kind==='local'?'Konstruksi, operasional, dan urun daya distrik sendiri.':'Bursa Manajer, Pasar Paket, lisensi jenama, dan percepatan riset online.';
 card.append(label,balance,node('p',use,'currency-wallet-use'));
 return {card,balance};
}

function wallets(){
 const group=node('div',undefined,'currency-wallets');
 const currency=ownCurrency(),local=wallet(currency,'local'),global=wallet(GLOBAL_CURRENCY,'global');
 group.append(local.card,global.card);
 const update=(localBalance:number,globalBalance:number)=>{
  setMoneyText(local.balance,formatCurrency(localBalance,currency));
  setMoneyText(global.balance,formatCurrency(globalBalance,GLOBAL_CURRENCY));
 };
 return {group,update};
}

export function renderWallet(root:HTMLElement,localBalance:number,globalBalance:number,actions:{
 exchange:()=>void;transfer:()=>void;topUp:()=>void;transferStatus:string;
}){
 const balances=wallets();
 balances.update(localBalance,globalBalance);
 const buttons=node('div',undefined,'wallet-actions');
 for(const [id,label,description,activate] of [
  ['exchange','Bursa mata uang','Lihat kurs distrik dan tukar saldo Lokal ↔ Global',actions.exchange],
  ['transfer','Transfer Lokal',actions.transferStatus,actions.transfer],
  ['topUp','Top Up Premium','Pratinjau paket Koin Premium',actions.topUp],
 ] as const){
  const control=node('button');
  control.type='button';
  control.dataset.walletAction=id;
  const heading=node('strong',label,'panel-icon-text');
  if(id==='transfer')heading.prepend(gameIcon('localTransfer'));
  control.append(heading,node('small',description));
  control.onclick=activate;
  buttons.append(control);
 }
 root.replaceChildren(balances.group,buttons);
}

function rateFactors(){
 const factors=node('details',undefined,'currency-rate-index');
 const summary=node('summary');
 summary.append(moneyIcon('currency/exchange/timbangan_kurs.png'),'Faktor kurs distrik saya');
 const list=node('dl');
 const values=[
  ['productivity','Produktivitas',35],
  ['fulfillment','Pemenuhan kebutuhan primer',25],
  ['assets','Blok produktif aktif secara manual',20],
  ['stability','Stabilitas saldo dan laba',15],
  ['population','Populasi',5],
 ] as const;
 const rows=values.map(([key,label,weight])=>{
  const score=node('dd');
  list.append(node('dt',`${label} (${weight}%)`),score);
  return {key,score};
 });
 factors.append(summary,list);
 return {factors,update(index?:Projection['rateIndex']){
  factors.hidden=!index;
  if(index)for(const {key,score} of rows)score.textContent=`${Math.round(index[key]*100)}%`;
 }};
}

function labeled<T extends HTMLElement>(title:string,field:T){
 const label=node('label');
 field.setAttribute('aria-label',title);
 label.append(node('span',title),field);
 return label;
}

const districtPairs=DISTRICTS.map((district,id)=>({id,name:district.name,currency:districtCurrency(id)}));
const comparisonCurrencies=[GLOBAL_CURRENCY,...districtPairs.map(pair=>pair.currency)];

export type ComparisonDraft={amount:string;from:string;to:string};

function comparisonForm(ownDistrict?:number,saved?:ComparisonDraft){
 const panel=node('section',undefined,'currency-comparison');
 panel.append(node('h4','Bandingkan mata uang'));
 const form=node('form',undefined,'currency-comparison-form');
 const amount=node('input');
 amount.type='number';
 amount.min='0';
 amount.step='any';
 amount.inputMode='decimal';
 amount.value=saved?.amount??'1000';
 amount.name='comparisonAmount';
 const source=node('select'),target=node('select');
 for(const currency of comparisonCurrencies){
  const label=`${currency.code} · ${currency.name}`;
  source.add(new Option(label,currency.code));
  target.add(new Option(label,currency.code));
 }
 source.name='comparisonSource';target.name='comparisonTarget';
 source.value=saved?.from??(districtPairs[ownDistrict??0]??districtPairs[0]).currency.code;
 target.value=saved?.to??GLOBAL_CURRENCY.code;
 const swap=node('button','⇄','secondary');
 swap.type='button';
 swap.setAttribute('aria-label','Balik mata uang pembanding');
 const result=node('output',undefined,'currency-comparison-result');
 result.setAttribute('aria-live','polite');
 let rates=new Map<string,number>();
 function update(){
  const from=comparisonCurrencies.find(currency=>currency.code===source.value)!;
  const to=comparisonCurrencies.find(currency=>currency.code===target.value)!;
  const amountValue=amount.valueAsNumber;
  const converted=indicativeExchange(amountValue,rates.get(from.code),rates.get(to.code));
  const text=converted!==undefined
   ?`${formatIndicativeCurrency(amountValue,from)} ≈ ${formatIndicativeCurrency(converted,to)}`
   :!Number.isFinite(amountValue)||amountValue<=0?'Masukkan nominal di atas nol.':'Kurs pasangan ini belum tersedia.';
  setMoneyText(result,text);
 }
 swap.onclick=()=>{[source.value,target.value]=[target.value,source.value];update();};
 form.oninput=update;
 form.onchange=update;
 form.onsubmit=event=>event.preventDefault();
 form.append(labeled('Nominal pembanding',amount),labeled('Dari',source),swap,labeled('Ke',target),result);
 panel.append(form);
 return {panel,update(next:Map<string,number>){rates=next;update();}};
}

function rateBoard(initialView?:Projection,saved?:ComparisonDraft){
 const panel=node('section',undefined,'currency-rates');
 const note=node('p',undefined,'currency-rate-note');
 const table=node('table',undefined,'currency-rate-table');
 const caption=node('caption','Kurs acuan terhadap Global (G)');
 table.append(caption);
 const head=table.createTHead().insertRow();
 for(const label of ['Mata uang distrik','1 G → Lokal','100 Lokal → G']){
  const column=node('th',label);
  column.scope='col';
  head.append(column);
 }
 const body=table.createTBody();
 const rows=districtPairs.map(({id,name,currency})=>{
  const row=body.insertRow();
  const nameCell=node('th');
  nameCell.scope='row';
  const identity=node('span',undefined,'currency-rate-name');
  const details=node('span',`${currency.code} · ${currency.name}`);
  details.append(node('small',name));
  const own=node('small','Distrik saya','currency-rate-own');
  own.hidden=true;
  details.append(own);
  identity.append(currencyIcon(currency),details);
  nameCell.append(identity);
  row.append(nameCell);
  return {id,currency,row,own,direct:row.insertCell(),inverse:row.insertCell()};
 });
 const comparison=comparisonForm(initialView?.me?.district,saved);
 const factors=rateFactors();
 panel.append(heading('Kurs distrik','currency/exchange/rates.png'),note,table,comparison.panel,factors.factors);
 let signature:string|undefined;
 return {panel,update(view?:Projection){
  const published=rows.map(({id})=>view?publishedDistrictRate(view,id):BASE_EXCHANGE_RATE);
  const base=view?.baseExchangeRate??BASE_EXCHANGE_RATE;
  const next=JSON.stringify([Boolean(view),view?.me?.district,base,published,view?.rateIndex]);
  if(signature===next)return;
  signature=next;
  note.textContent=view
   ?`Kurs dasar 1 G = ${base.toLocaleString('id-ID')} unit lokal. Kurs distrik mengikuti indeks ekonominya. Perbandingan dihitung sebelum biaya dan pembulatan.`
   :`Mode uji memakai kurs dasar 1 G = ${BASE_EXCHANGE_RATE.toLocaleString('id-ID')} unit per distrik untuk perbandingan.`;
  const rates=new Map<string,number>([[GLOBAL_CURRENCY.code,1]]);
  for(const [index,{id,currency,row,own,direct,inverse}] of rows.entries()){
   const rate=published[index];
   const mine=id===view?.me?.district;
   own.hidden=!mine;
   row.classList.toggle('currency-rate-current',mine);
   setMoneyText(direct,rate===undefined?'—':formatIndicativeCurrency(rate,currency));
   setMoneyText(inverse,rate===undefined?'—':formatIndicativeCurrency(100/rate,GLOBAL_CURRENCY));
   if(rate!==undefined)rates.set(currency.code,rate);
  }
  comparison.update(rates);
  factors.update(view?.rateIndex);
 }};
}

type ExchangeState={economy:Economy;localBalance:number;view?:Projection;disabled:boolean};

type ExchangeOptions=ExchangeState&{
 topUp:()=>void;
 previousAmount?:string;
 previousDirection?:string;
 previousComparison?:ComparisonDraft;
 convert:(direction:Direction,amount:number,expectedRate:number,expectedOutput:number)=>Promise<string|void>;
};

export function renderCurrencyExchange(root:HTMLElement,options:ExchangeOptions){
 const local=ownCurrency(),global=GLOBAL_CURRENCY;
 const page=node('div',undefined,'currency-exchange');
 const debtNotice=node('p',undefined,'debt-notice');
 const balances=wallets();
 const board=rateBoard(options.view,options.previousComparison);
 const topUp=node('button','Lihat Top Up Premium','currency-to-top-up');
 topUp.type='button';topUp.onclick=options.topUp;
 const converter=node('section',undefined,'currency-converter');
 const direction=node('select');
 for(const [id,from,to] of [['LG',local,global],['GL',global,local]] as const)
  direction.add(new Option(`${from.name} (${from.code}) → ${to.name} (${to.code})`,id));
 direction.value=options.previousDirection==='GL'?'GL':'LG';
 const amount=node('input');
 amount.type='number';amount.min='1';amount.step='1';amount.required=true;amount.inputMode='numeric';
 let state:ExchangeState=options;
 let pending=false;
 const defaultAmount=()=>direction.value==='LG'?String(Math.ceil(state.economy.rate*100/93)):'1';
 amount.value=options.previousAmount??defaultAmount();

 const currentRate=node('p',undefined,'currency-current-rate');
 const directionArt=node('img');
 directionArt.alt='';
 const rateLabel=node('strong');
 currentRate.append(directionArt,rateLabel);
 const amountTitle=node('span');
 const amountLabel=node('label');
 amountLabel.append(amountTitle,amount);
 const max=node('button','Maksimum','secondary');
 max.type='button';
 const quote=node('output',undefined,'currency-transfer-quote');
 quote.setAttribute('aria-live','polite');
 const feedback=node('p',undefined,'currency-quote-feedback');
 feedback.setAttribute('role','status');
 const submit=node('button','Tukar saldo');submit.type='submit';
 const form=node('form',undefined,'exchange-form');
 const getDirection=():Direction=>direction.value==='GL'?'GL':'LG';
 const sourceCurrency=()=>getDirection()==='LG'?local:global;
 const fromBalance=()=>getDirection()==='LG'?state.localBalance:state.economy.global;

 function updateQuote(){
  const value=amount.valueAsNumber,dir=getDirection();
  const target=dir==='LG'?global:local;
  const output=exchangeQuote(state.economy,dir,value);
  const enough=value<=fromBalance();
  const validAmount=Number.isSafeInteger(value)&&value>0;
  const text=!validAmount?'Masukkan nominal bulat di atas nol.'
   :output<1?'Nominal terlalu kecil atau melebihi batas.'
   :!enough?`Saldo kurang · diterima ${formatCurrency(output,target)}`
   :`Diterima ${formatCurrency(output,target)}`;
  setMoneyText(quote,text);
  const rate=`Kurs acuan 1 G = ${formatCurrency(state.economy.rate,local)}`;
  setMoneyText(rateLabel,rate);
  const art=conversionImage(local,dir);
  if(directionArt.getAttribute('src')!==art)directionArt.src=art;
  setMoneyText(amountTitle,`Nominal · saldo ${formatCurrency(fromBalance(),sourceCurrency())}`);
  direction.disabled=amount.disabled=pending;
  max.disabled=pending||fromBalance()<=0;
  submit.disabled=pending||state.disabled||output<1||!enough;
 }
 direction.onchange=()=>{amount.value=defaultAmount();feedback.textContent='';updateQuote();};
 amount.oninput=()=>{feedback.textContent='';updateQuote();};
 max.onclick=()=>{amount.value=String(fromBalance());feedback.textContent='';updateQuote();};
 form.onsubmit=async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  const dir=getDirection(),value=amount.valueAsNumber,rate=state.economy.rate;
  const output=exchangeQuote(state.economy,dir,value);
  const restoreFocus=form.contains(document.activeElement);
  pending=true;feedback.textContent='';updateQuote();
  try{
   const result=await options.convert(dir,value,rate,output);
   if(result)setMoneyText(feedback,result);
  }finally{
   pending=false;updateQuote();
   if(restoreFocus&&form.isConnected&&document.activeElement===document.body)amount.focus({preventScroll:true});
  }
 };
 form.append(labeled('Arah penukaran',direction),amountLabel,max,quote,submit,feedback);
 const fee=node('p','Biaya 7% sudah diperhitungkan dalam hasil. Saldo yang diterima dibulatkan ke bawah.','currency-fee');
 converter.append(heading('Konversi saldo','currency/finance/calculator.png'),currentRate,form,fee);
 page.append(debtNotice,balances.group,converter,board.panel,topUp);
 root.append(page);

 function update(next:ExchangeState){
  state=next;
  debtNotice.hidden=!next.economy.bankrupt&&next.economy.negativeSince===null;
  const debtText=next.economy.bankrupt?'Gedung bangkrut. Penukaran saldo dihentikan.':'Saldo lokal negatif. Kamu bisa menukar G ke mata uang lokal untuk memulihkannya.';
  if(debtNotice.textContent!==debtText)debtNotice.textContent=debtText;
  balances.update(next.localBalance,next.economy.global);
  board.update(next.view);
  updateQuote();
 }
 update(options);
 return update;
}
