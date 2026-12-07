import {MANAGER_CATALOG,MANAGER_FIELDS,managerEffectLabel,managerTargetPath} from '../src/manager-catalog';

function check(value:unknown,label:string){
 if(!value)throw Error(label);
 console.log('OK '+label);
}

check(new Set(MANAGER_CATALOG.map(candidate=>candidate.id)).size===MANAGER_CATALOG.length,'unique manager candidate IDs');
for(const candidate of MANAGER_CATALOG){
 check(Number.isSafeInteger(candidate.costG)&&candidate.costG>0,candidate.name+' has a valid Global fee');
 check(managerTargetPath(candidate.target).every(Boolean)&&managerEffectLabel(candidate.effect).length>0,
  candidate.name+' has a valid catalog target and effect');
}
check(Object.keys(MANAGER_FIELDS).every(field=>MANAGER_CATALOG.some(candidate=>candidate.field===field)),'every field contains candidates');
const targetFor=(id:string)=>managerTargetPath(MANAGER_CATALOG.find(candidate=>candidate.id===id)!.target).join(' › ');
check(targetFor('dimas-mahendra')==='Usaha › Kuliner › Restoran cepat saji','restaurant manager targets the specific catalog section');
check(targetFor('intan-wibowo')==='Operasional › Pengelolaan sampah › Daur ulang','recycling manager targets recycling');
