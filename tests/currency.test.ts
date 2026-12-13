import {districtCurrency,formatCurrency,GLOBAL_CURRENCY} from '../src/currency';
import {command,createWorld,DISTRICTS,projection} from '../src/world';
import {formatIndicativeCurrency,indicativeExchange,publishedDistrictRate} from '../src/exchange-rates';

const expected:Record<string,string>={
 Arunika:'Sora SRA',Embun:'Nira NRA',Savana:'Kala KLA',Nirmala:'Astra AST',Cakrawala:'Loka LKA',Pendar:'Suluh SLH',
};
for(const [id,district] of DISTRICTS.entries()){
 const currency=districtCurrency(id);
 if(`${currency.name} ${currency.code}`!==expected[district.name]||currency.art!==district.name.toLowerCase())
  throw Error(`Wrong currency identity for ${district.name}`);
 if(formatCurrency(12345,currency)!==`${currency.code} 12.345`)
  throw Error(`Wrong amount format for ${district.name}`);
}
if(formatCurrency(100,districtCurrency())!=='L 100'||formatCurrency(100,GLOBAL_CURRENCY)!=='G 100')
 throw Error('Offline or global currency changed');
console.log('District currency identity and denomination checks passed');

const fixture=createWorld(100_000);
if(!command(fixture,'owner',{action:'join',district:0,slot:0,name:'Gedung Bursa',color:'#b57c78',emblem:'☀'},100_000).ok)
 throw Error('Unable to build the exchange rate fixture');
const {me,rate,competition}=projection(fixture,'owner',100_000);
const rates={me,rate,competition};
rates.rate=1200;
const foreign=rates.competition?.skyline.find(entry=>entry.district===1);
if(!foreign)throw Error('Foreign currency missing from fixture');
foreign.rate=100;
if(publishedDistrictRate(rates,0)!==1200||publishedDistrictRate(rates,1)!==1500)
 throw Error('Own rate should use the current quote and legacy foreign rates should be normalized');
foreign.rate=-1;
if(publishedDistrictRate(rates,1)!==undefined||publishedDistrictRate(rates,99)!==undefined)
 throw Error('Invalid or missing rates should be unavailable');
if(indicativeExchange(1200,1200,1500)!==1500||indicativeExchange(1200,1200,1)!==1||indicativeExchange(1,1,1500)!==1500)
 throw Error('Local and global rate comparisons disagree');
if(indicativeExchange(100,undefined,1500)!==undefined||indicativeExchange(100,1200,-1500)!==undefined)
 throw Error('Comparisons should require two valid rates');
if(formatIndicativeCurrency(0.0000001,GLOBAL_CURRENCY)!=='< 0,000001 G')
 throw Error('Small indicative rates should remain distinguishable from zero');
console.log('Indicative currency comparison checks passed');
