import {NATIONAL_RESTAURANTS,NIGHT_CAFE,licensedStoreIds} from './specialty-stores.ts';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,type RoomType} from './catalog.ts';
import {FACILITY_CATEGORIES,classifyFacility} from './facility-category.ts';

type FacilityCategory=keyof typeof FACILITY_CATEGORIES;
interface CatalogSection { id:string; name:string; roomIds:readonly string[]; }
interface CatalogGroup { id:string; name:string; sections:readonly CatalogSection[]; }

// Catalog navigation only. Floor themes, research and market rules use their own classifications.
export const FACILITY_CATALOG_GROUPS:Readonly<Record<FacilityCategory,readonly CatalogGroup[]>>={
 housing:[
  {id:'residence',name:'Hunian berdasarkan tipe',sections:[
   {id:'simple',name:'Hunian sederhana',roomIds:['home1']},
   {id:'compact',name:'Kos & kapsul',roomIds:['home_kos','home_kapsul','home3_kos','home3_kapsul']},
   {id:'middle',name:'Hunian menengah',roomIds:['home_menengah']},
   {id:'studio',name:'Apartemen studio',roomIds:['home2']},
   {id:'themed',name:'Apartemen tematik',roomIds:[
    'home2_ringkas','home2_feminin','home2_maskulin','home2_tradisional','home2_gothic','home2_pasangan',
    'home4_jepang','home4_tiongkok','home4_indonesia','home4_thailand','home4_arab',
   ]},
   {id:'family',name:'Apartemen keluarga',roomIds:['home3','toko4_apartemen_keluarga']},
   {id:'private',name:'Kamar privat & mewah',roomIds:['home3_privat','home3_mewah','home4_eksklusif','home4_bangsawan','home4_kos_privat']},
  ]},
 ],
 business:[
  {id:'food',name:'Kuliner',sections:[
   {id:'national-cuisine',name:'Restoran spesialisasi negara',roomIds:NATIONAL_RESTAURANTS.map(room=>room.id)},
   {id:'fast-food',name:'Restoran cepat saji',roomIds:['toko2_restoran_cepat_saji']},
   {id:'family-dining',name:'Restoran keluarga',roomIds:['restaurant','toko3_restoran_keluarga','toko4_restoran_keluarga']},
   {id:'food-court',name:'Prasmanan & food court',roomIds:[
    'toko2_restoran_prasmanan','toko3_food_court','toko4_food_court',
   ]},
   {id:'japanese-food',name:'Ramen & sushi',roomIds:[
    'toko2_restoran_ramen','toko2_restoran_sushi','toko3_restoran_ramen','toko3_restoran_sushi',
    'toko4_restoran_ramen','toko4_restoran_sushi',
   ]},
   {id:'cafes',name:'Kedai & minuman',roomIds:[
    'drink','toko1_kios_kopi','toko2_kedai_jus','toko2_kedai_kopi',
    'toko2_kedai_teh','toko3_kedai_kopi','toko3_kafe_ringan',NIGHT_CAFE.id,
   ]},
   {id:'bakeries',name:'Roti, kue & jajanan',roomIds:[
    'toko1_kios_donat','toko1_kios_jajanan','toko1_kios_kue','toko1_kios_roti',
    'toko2_toko_donat','toko2_toko_kue','toko2_toko_roti','toko2_toko_roti_asin',
    'toko3_kafe_dan_bakeri','toko3_toko_roti_dan_kue',
   ]},
   {id:'desserts',name:'Es krim & hidangan manis',roomIds:[
    'toko1_kedai_es_krim','toko2_kedai_waffle','toko2_toko_cokelat','toko2_toko_es_krim',
   ]},
  ]},
  {id:'groceries',name:'Pangan & kebutuhan harian',sections:[
   {id:'produce',name:'Buah & sayur segar',roomIds:[
    'toko1_kios_buah','toko1_kios_sayuran','toko2_toko_buah','toko2_toko_sayur',
   ]},
   {id:'meat-fish',name:'Daging & ikan',roomIds:['toko1_kios_daging','toko2_toko_daging','toko2_toko_ikan']},
   {id:'ingredients',name:'Bahan mentah & bumbu',roomIds:['toko2_toko_rempah','toko2_toko_teh']},
   {id:'frozen',name:'Makanan beku',roomIds:['toko2_toko_beku']},
   {id:'general-grocery',name:'Kelontong & supermarket',roomIds:[
    'grocery','supermarket','toko1_kios_umum','toko2_minimarket',
    'toko2_toko_kelontong','toko3_supermarket',
   ]},
   {id:'vending',name:'Mesin penjual otomatis',roomIds:['toko1_mesin_penjual_otomatis','toko2_vending','toko4_kompleks_vending']},
  ]},
  {id:'retail',name:'Belanja & gaya hidup',sections:[
   {id:'brand-fashion',name:'Butik fesyen berlisensi',roomIds:licensedStoreIds('fashion')},
   {id:'brand-sports',name:'Toko olahraga berlisensi',roomIds:licensedStoreIds('sports')},
   {id:'clothes',name:'Pakaian, kain & alas kaki',roomIds:[
    'toko2_toko_batik','toko2_toko_kain','toko2_toko_pakaian','toko2_toko_sepatu',
    'toko3_toko_pakaian','toko3_toko_sepatu','toko4_toko_batik','toko4_toko_kain',
    'toko4_toko_pakaian','toko4_toko_sepatu',
   ]},
   {id:'accessories',name:'Aksesori, tas & perhiasan',roomIds:[
    'toko1_kios_aksesori','toko1_kios_jam_tangan','toko1_kios_kacamata','toko2_toko_aksesori',
    'toko2_toko_jam_tangan','toko2_toko_kacamata','toko2_toko_perhiasan','toko2_toko_tas',
    'toko3_toko_aksesori','toko4_toko_perhiasan','toko4_toko_tas',
   ]},
   {id:'cosmetics',name:'Kosmetik & parfum',roomIds:[
    'toko1_kios_kosmetik','toko1_kios_parfum','toko2_toko_kosmetik','toko2_toko_parfum',
    'toko3_toko_kosmetik','toko4_toko_kosmetik','toko4_toko_parfum',
   ]},
   {id:'books',name:'Buku & alat tulis',roomIds:[
    'toko1_kios_alat_tulis','toko1_kios_buku','toko1_kios_komik','toko1_kios_koran',
    'toko2_toko_alat_tulis','toko2_toko_buku','toko2_toko_komik','toko3_toko_buku',
    'toko3_toko_buku_dan_alat_tulis',
   ]},
   {id:'hobby-retail',name:'Gim, mainan & koleksi',roomIds:[
    'toko1_kios_gim','toko1_kios_mainan','toko2_toko_gim','toko2_toko_hobi',
    'toko2_toko_koleksi','toko2_toko_mainan','toko3_toko_mainan','toko3_toko_mainan_dan_hobi',
    'toko4_toko_hobi_dan_koleksi','toko4_toko_mainan',
   ]},
   {id:'music-retail',name:'Alat musik',roomIds:['toko2_toko_musik','toko3_toko_alat_musik','toko4_toko_alat_musik']},
   {id:'gifts',name:'Hadiah & kerajinan',roomIds:[
    'toko2_toko_hadiah','toko2_toko_kerajinan','toko2_toko_keramik','toko4_toko_keramik',
   ]},
   {id:'flowers',name:'Bunga & tanaman',roomIds:[
    'toko1_kios_bunga','toko2_toko_bunga','toko2_toko_tanaman','toko3_toko_bunga',
    'toko3_toko_tanaman',
   ]},
   {id:'home-retail',name:'Furnitur & toserba',roomIds:[
    'toko3_department_store','toko4_department_store','toko4_toko_furnitur',
   ]},
   {id:'pets',name:'Hewan peliharaan',roomIds:['toko3_toko_hewan_peliharaan','toko4_toko_hewan_peliharaan']},
  ]},
  {id:'tech',name:'Teknologi',sections:[
   {id:'electronics',name:'Komputer & elektronik',roomIds:[
    'toko2_toko_elektronik','toko2_toko_komputer','toko3_toko_elektronik','toko4_toko_elektronik',...licensedStoreIds('computers'),
   ]},
   {id:'mobile',name:'Ponsel & aksesori',roomIds:['toko1_kios_aksesori_ponsel','toko1_kios_ponsel','toko2_toko_ponsel']},
   {id:'camera',name:'Kamera',roomIds:['toko2_toko_kamera']},
  ]},
  {id:'leisure',name:'Hiburan, olahraga & edukasi',sections:[
   {id:'arcade',name:'Pusat gim & arkade',roomIds:[
    'toko1_mesin_capit_boneka','toko2_arena_arkade','toko3_arena_arkade','toko4_arena_arkade',
   ]},
   {id:'cinema',name:'Bioskop',roomIds:['toko2_bioskop','toko4_bioskop']},
   {id:'karaoke',name:'Karaoke',roomIds:['toko2_karaoke','toko3_karaoke','toko4_karaoke']},
   {id:'fitness',name:'Pusat kebugaran',roomIds:['toko2_pusat_kebugaran','toko3_pusat_kebugaran','toko4_pusat_kebugaran']},
   {id:'library',name:'Perpustakaan',roomIds:['toko2_perpustakaan','toko3_perpustakaan','toko4_perpustakaan']},
  ]},
  {id:'health',name:'Kesehatan & perawatan',sections:[
   {id:'pharmacy',name:'Apotek',roomIds:['pharmacy','toko2_apotek','toko3_apotek','toko4_apotek_besar']},
   {id:'clinic',name:'Klinik umum & rumah sakit',roomIds:[
    'toko1_klinik_mini','toko2_klinik','toko3_klinik_umum','toko3_rumah_sakit_mini',
    'toko4_klinik_dan_apotek',
   ]},
   {id:'dentist',name:'Klinik gigi',roomIds:['toko1_klinik_gigi_mini','toko2_klinik_gigi','toko3_klinik_gigi']},
   {id:'vet',name:'Klinik hewan',roomIds:[
    'toko1_klinik_hewan_mini','toko2_klinik_hewan','toko3_klinik_hewan','toko4_klinik_hewan',
   ]},
   {id:'salon',name:'Salon & barbershop',roomIds:[
    'toko1_barbershop_mini','toko1_salon_mini','toko2_barbershop','toko2_salon_rambut',
    'toko3_barbershop',
   ]},
   {id:'spa',name:'Spa & salon spa',roomIds:['toko2_spa','toko3_salon_dan_spa']},
  ]},
  {id:'finance',name:'Perbankan',sections:[
   {id:'atm',name:'ATM',roomIds:['toko1_atm','toko2_atm_premium']},
   {id:'bank',name:'Bank & loket',roomIds:['toko1_loket_bank','toko2_bank','toko3_bank','toko4_bank_dan_layanan']},
  ]},
  {id:'services',name:'Jasa & layanan',sections:[
   {id:'repair',name:'Reparasi',roomIds:['toko1_jasa_reparasi','toko2_jasa_reparasi']},
   {id:'post',name:'Pos & logistik',roomIds:[
    'toko2_kantor_pos','toko3_kantor_pos_dan_logistik','toko4_kantor_pos_dan_logistik',
   ]},
   {id:'travel',name:'Tiket & perjalanan',roomIds:['toko1_kios_tiket','toko2_kios_tiket','toko3_travel_dan_tour']},
   {id:'photo',name:'Studio foto',roomIds:['toko2_studio_foto','toko3_studio_foto','toko4_studio_foto']},
   {id:'laundry',name:'Laundry',roomIds:['toko1_laundry_mini','toko2_laundry','toko3_laundry','toko4_laundry_plus']},
   {id:'public-service',name:'Layanan warga',roomIds:['toko3_pusat_layanan_warga','toko4_pusat_layanan_publik']},
  ]},
 ],
 public:[
  {id:'visitors',name:'Layanan pengunjung',sections:[
   {id:'lobby',name:'Lobi & pintu masuk',roomIds:['entry','toko3_lobi_apartemen','toko4_lobi_apartemen']},
   {id:'information',name:'Pusat informasi',roomIds:['toko1_loket_informasi','toko2_informasi','relax1_pusat_informasi','relax3_informasi_saran']},
   {id:'toilet',name:'Toilet & sanitasi',roomIds:['toko1_toilet','relax1_toilet','relax1_kamar_mandi','relax2_toilet_pria','relax2_toilet_wanita']},
  ]},
 ],
 relaxation:[
  {id:'rest',name:'Istirahat',sections:[
   {id:'seating',name:'Tempat duduk & ruang tunggu',roomIds:[
    'toko2_ruang_tunggu','relax1_ruang_tunggu','relax1_sudut_kursi_santai','relax1_sudut_sofa',
    'relax2_lounge_sofa','relax2_ruang_tunggu_modern','relax3_ruang_santai_sofa','relax3_ruang_tunggu_klasik',
    'relax4_ruang_tunggu_luas',
   ]},
   {id:'lounge',name:'Lounge',roomIds:[
    'relax1_lounge','relax2_lounge_vip','relax3_lounge_lengkung_bunga','relax4_lounge_eksekutif',
    'relax4_lounge_keluarga','relax4_lounge_taman_kaca','relax4_ruang_view',
   ]},
   {id:'reading',name:'Ruang baca',roomIds:[
    'relax1_ruang_baca','relax1_sudut_baca','relax2_lounge_perpustakaan','relax3_ruang_baca_santai',
    'relax4_ruang_baca_luas','relax3_pojok_baca','relax4_perpustakaan_kompleks',
   ]},
   {id:'meditation',name:'Yoga & meditasi',roomIds:[
    'relax1_ruang_relaksasi','relax1_yoga_dan_meditasi','relax2_ruang_meditasi_zen','relax3_ruang_relaksasi_jepang','relax3_pojok_merenung',
   ]},
  ]},
  {id:'nature',name:'Relaksasi alam',sections:[
   {id:'gardens',name:'Taman & tanaman',roomIds:[
    'toko2_taman_dalam','relax1_kebun_hidroponik','relax1_sudut_tanaman','relax1_taman_indoor',
   ]},
   {id:'water-features',name:'Air mancur & air terjun',roomIds:['relax1_air_mancur_ornamental','relax2_taman_air_terjun']},
  ]},
  {id:'body',name:'Perawatan tubuh',sections:[
   {id:'massage-seats',name:'Kursi pijat',roomIds:['relax1_kursi_pijat','relax2_relaksasi_kursi_pijat']},
   {id:'massage',name:'Spa & pijat',roomIds:['relax1_spa_dan_pijat','relax4_spa_dan_pijat']},
   {id:'baths',name:'Sauna & kolam hangat',roomIds:['relax1_kolam_air_hangat','relax1_sauna','relax2_kolam_hangat']},
  ]},
  {id:'activities',name:'Aktivitas & ruang bersama',sections:[
   {id:'game-room',name:'Ruang gim & hobi',roomIds:['relax1_ruang_gim','relax1_ruang_hobi']},
   {id:'media-room',name:'Film & karaoke',roomIds:['relax1_bioskop_mini','relax1_karaoke_mini']},
   {id:'art-room',name:'Seni, musik & observasi',roomIds:['relax1_observatorium','relax1_ruang_musik','relax1_ruang_seni']},
   {id:'exercise',name:'Ruang olahraga',roomIds:['relax1_gym_mini','relax2_gym','relax3_fasilitas_senam','relax4_kompleks_gym']},
   {id:'events',name:'Acara & ruang serbaguna',roomIds:['relax1_ruang_event','relax1_ruang_serbaguna']},
   {id:'work',name:'Ruang kerja & rapat',roomIds:['relax1_ruang_kerja_bersama','relax1_ruang_rapat','relax3_pojok_studi','relax4_ruang_kerja']},
  ]},
  {id:'amenities',name:'Penunjang kenyamanan',sections:[
   {id:'drinks',name:'Minuman & tempat minum',roomIds:[
    'relax1_sudut_air_minum','relax1_vending','relax2_ruang_minuman','relax3_ruang_teh_dan_kopi',
   ]},
   {id:'visitor-health',name:'Klinik & apotek penunjang',roomIds:['relax1_apotek_mini','relax1_klinik_mini']},
   {id:'personal-services',name:'Ruang ganti, loker & laundry',roomIds:[
    'relax1_loker_penyimpanan','relax1_ruang_ganti','relax1_ruang_laundry','relax3_konter_penitipan',
   ]},
   {id:'family-worship',name:'Keluarga & ibadah',roomIds:['relax1_musala','relax1_ruang_ibu_dan_anak']},
  ]},
 ],
 operations:[
  {id:'utilities',name:'Utilitas',sections:[
   {id:'power',name:'Listrik',roomIds:['power','toko1_ruang_kelistrikan']},
   {id:'water',name:'Air',roomIds:['water']},
  ]},
  {id:'building-services',name:'Layanan gedung',sections:[
   {id:'staff',name:'Pos petugas',roomIds:[OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP]},
   {id:'cleaning',name:'Petugas kebersihan',roomIds:['clean']},
   {id:'security',name:'Keamanan',roomIds:['security']},
  ]},
  {id:'waste',name:'Pengelolaan sampah',sections:[
   {id:'collection',name:'Pengumpulan sampah',roomIds:['util_depo_sampah']},
   {id:'incineration',name:'Insinerasi',roomIds:['util_incinerator']},
   {id:'recycling',name:'Daur ulang',roomIds:['util_pusat_daur_ulang']},
  ]},
  {id:'logistics',name:'Logistik gedung',sections:[
   {id:'storage',name:'Gudang',roomIds:['toko1_gudang','toko2_gudang','toko4_gudang_besar']},
   {id:'loading',name:'Bongkar muat',roomIds:['util_loading_dock']},
  ]},
 ],
 access:[
  {id:'floors',name:'Akses antarlantai',sections:[
   {id:'lift',name:'Lift',roomIds:['lift']},
   {id:'stairs',name:'Tangga',roomIds:['stairs_kanan','stairs_kiri']},
   {id:'escalator',name:'Eskalator',roomIds:['escalator_kanan','escalator_kiri']},
  ]},
 ],
 transport:[
  {id:'district',name:'Akses kawasan',sections:[
   {id:'stop',name:'Halte',roomIds:['util_halte_kota']},
   {id:'station',name:'Stasiun',roomIds:['util_stasiun_kota']},
   {id:'terminal',name:'Terminal',roomIds:['util_terminal_besar','util_terminal_kecil']},
  ]},
 ],
};

interface CatalogPlacement {
 category:FacilityCategory;
 group?:CatalogGroup;
 section?:CatalogSection;
}

const catalogPlacementById=new Map<string,CatalogPlacement>();
for(const category of Object.keys(FACILITY_CATALOG_GROUPS) as FacilityCategory[]){
 for(const group of FACILITY_CATALOG_GROUPS[category]){
  for(const section of group.sections){
   for(const id of section.roomIds)catalogPlacementById.set(id,{category,group,section});
  }
 }
}

export function facilityCatalogPlacement(room:RoomType):CatalogPlacement{
 return catalogPlacementById.get(room.id)??{category:classifyFacility(room).category};
}

export function facilityCatalogPath({category,group,section}:CatalogPlacement):string[]{
 const path:string[]=[FACILITY_CATEGORIES[category]];
 if(group&&FACILITY_CATALOG_GROUPS[category].length>1)path.push(group.name);
 if(section)path.push(section.name);
 return path;
}
