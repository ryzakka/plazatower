import {CATALOG,roomType} from '../src/catalog';
import {classifyFacility,FACILITY_CATEGORIES,facilityCategoryName} from '../src/facility-category';
import {theme} from '../src/management';
import {CITY_STOP,BUS_TERMINAL,TICKET_OFFICE} from '../src/facilities';

for(const [id,category,sub] of [
 ['entry','public',undefined],['home1','housing',undefined],['drink','business','food'],
 ['pharmacy','business','health'],['toko1_toilet','public',undefined],
 ['toko1_loket_informasi','public',undefined],['toko2_taman_dalam','relaxation',undefined],
 ['lift','access',undefined],['stairs_kanan','access',undefined],['escalator_kanan','access',undefined],
 [CITY_STOP,'transport',undefined],[BUS_TERMINAL,'transport',undefined],[TICKET_OFFICE,'transport',undefined],
 ['power','operations','power'],['water','operations','water'],['clean','operations','clean'],
 ['security','operations','security'],['toko1_gudang','operations','logistics'],
] as const){
 const t=roomType(id)!;
 const value=classifyFacility(t);
 if(value.category!==category||value.subcategory!==sub)throw Error(`Unexpected category for ${id}: ${JSON.stringify(value)}`);
 if(category==='business'&&!facilityCategoryName(t).endsWith(theme(t)))throw Error('Catalogue and floor theme differ');
}
for(const t of CATALOG)if(!(classifyFacility(t).category in FACILITY_CATEGORIES))throw Error('Missing category for '+t.id);
console.log('Facility categories match catalogue and floor themes');
