import {districtCurrency,formatCurrency,GLOBAL_CURRENCY} from '../src/currency';
import {DISTRICTS} from '../src/world';

const expected:Record<string,string>={
 Arunika:'Sora SRA',Embun:'Nira NRA',Savana:'Kala KLA',Nirmala:'Astra AST',Cakrawala:'Loka LKA',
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
