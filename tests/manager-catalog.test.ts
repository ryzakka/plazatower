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

import {roomType} from '../src/catalog';
import {managerMultiplier} from '../src/manager-catalog';
import {command,createWorld} from '../src/world';
const world=createWorld(1000);
check(command(world,'manager-owner',{action:'join',district:0,slot:0,name:'Gedung Manajer',color:'#b57c78',emblem:'☀'},1000).ok,'manager fixture joins');
const owner=world.members[0];
const request=(op:Record<string,unknown>)=>command(world,owner.id,op,1200);
owner.economy.global=100;
const hire={action:'hireManager',id:'dimas-mahendra',expectedGlobal:15};
check(!request({...hire,expectedGlobal:1}).ok&&owner.economy.global===100,'server rejects tampered price');
check(request(hire).ok&&Number(owner.economy.global)===85,'server charges G once and records recruitment');
check(!request(hire).ok&&Number(owner.economy.global)===85,'duplicate manager recruitment cannot debit again');
check(!request({action:'assignManager',id:'sari-purnama'}).ok,'unhired managers cannot be assigned');
check(request({action:'assignManager',id:hire.id}).ok,'owner can assign the hired manager');
check(managerMultiplier(owner.management.managers,'sales',roomType('toko2_restoran_cepat_saji')!)===1.12
 &&managerMultiplier(owner.management.managers,'sales',roomType('restaurant')!)===1,'manager applies only to its exact target');
check(request({action:'hireManager',id:'intan-wibowo',expectedGlobal:14}).ok&&request({action:'assignManager',id:'intan-wibowo'}).ok
 &&owner.management.managers?.active==='intan-wibowo'&&owner.management.managers?.hired.length===2,'assignment replaces the active role and keeps both hires');
check(request({action:'assignManager',id:null}).ok&&!owner.management.managers?.active,'owner can end assignment');
