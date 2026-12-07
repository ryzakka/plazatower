import {CATALOG,roomType} from '../src/catalog';
import {FACILITY_CATALOG_GROUPS,facilityCatalogPath,facilityCatalogPlacement} from '../src/facility-catalog-category';

function equal(actual:unknown,expected:unknown,message:string){
 if(actual!==expected)throw new Error(`${message}: expected ${expected}, got ${actual}`);
}

const categories=Object.values(FACILITY_CATALOG_GROUPS);
const roomIds=categories.flatMap(groups=>groups.flatMap(group=>group.sections.flatMap(section=>section.roomIds)));
equal(new Set(roomIds).size,roomIds.length,'A catalog room has one subcategory');
equal(roomIds.length,CATALOG.length,'Every catalog room is assigned');

for(const id of roomIds)equal(roomType(id)?.id,id,'Every assignment references a catalog room');
for(const groups of categories){
 equal(new Set(groups.map(group=>group.id)).size,groups.length,'Group filter values are unique within their category');
 for(const group of groups){
  equal(new Set(group.sections.map(section=>section.id)).size,group.sections.length,'Subcategory filter values are unique within their group');
 }
}

const examplePaths={
 toko1_atm:'Usaha › Perbankan › ATM',
 toko2_atm_premium:'Usaha › Perbankan › ATM',
 toko1_loket_bank:'Usaha › Perbankan › Bank & loket',
 toko1_toilet:'Fasilitas umum › Toilet & sanitasi',
 relax1_toilet:'Fasilitas umum › Toilet & sanitasi',
 relax1_sudut_kursi_santai:'Taman & relaksasi › Istirahat › Tempat duduk & ruang tunggu',
 relax1_kursi_pijat:'Taman & relaksasi › Perawatan tubuh › Kursi pijat',
 relax1_taman_indoor:'Taman & relaksasi › Relaksasi alam › Taman & tanaman',
 toko2_restoran_cepat_saji:'Usaha › Kuliner › Restoran cepat saji',
 toko2_toko_rempah:'Usaha › Pangan & kebutuhan harian › Bahan mentah & bumbu',
 toko2_toko_komputer:'Usaha › Teknologi › Komputer & elektronik',
 toko2_arena_arkade:'Usaha › Hiburan, olahraga & edukasi › Pusat gim & arkade',
 toko2_toko_gim:'Usaha › Belanja & gaya hidup › Gim, mainan & koleksi',
};
for(const [id,path] of Object.entries(examplePaths)){
 equal(facilityCatalogPath(facilityCatalogPlacement(roomType(id)!)).join(' › '),path,id);
}
