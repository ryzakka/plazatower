import {roomType,type RoomType} from './catalog';
import {roomProfile} from './room-profile';

export const ARUNIKA_INTERIOR_ASSET='exterior/district/arunika-interiors.webp';
export const PAINTED_STOREFRONTS=[
 'drink','grocery','pharmacy','toko1_kios_buah','toko1_kedai_es_krim','toko1_barbershop_mini',
 'restaurant','toko2_kedai_kopi','toko2_toko_roti','toko2_toko_buku','toko2_toko_pakaian','toko2_laundry',
 'toko3_kafe_dan_bakeri','toko3_supermarket','supermarket',
 'toko1_atm','toko1_jasa_reparasi','toko1_kios_aksesori',
 'toko1_kios_aksesori_ponsel','toko1_kios_alat_tulis','toko1_kios_buku',
 'toko1_kios_bunga','toko1_kios_daging','toko1_kios_donat',
 'toko1_kios_gim','toko1_kios_jajanan','toko1_kios_jam_tangan',
 'toko1_kios_kacamata','toko1_kios_komik','toko1_kios_kopi',
 'toko1_kios_koran','toko1_kios_kosmetik','toko1_kios_kue',
 'toko1_kios_mainan','toko1_kios_parfum','toko1_kios_ponsel',
 'toko1_kios_roti','toko1_kios_sayuran','toko1_kios_tiket',
 'toko1_kios_umum','toko1_klinik_gigi_mini','toko1_klinik_hewan_mini',
 'toko1_klinik_mini','toko1_laundry_mini','toko1_loket_bank',
 'toko1_loket_informasi','toko1_mesin_capit_boneka','toko1_mesin_penjual_otomatis',
 'toko1_salon_mini',
 'toko2_apotek','toko2_arena_arkade','toko2_atm_premium',
 'toko2_bank','toko2_barbershop','toko2_bioskop',
 'toko2_informasi','toko2_jasa_reparasi','toko2_kantor_pos',
 'toko2_karaoke','toko2_kedai_jus','toko2_kedai_teh',
 'toko2_kedai_waffle','toko2_kios_tiket','toko2_klinik',
 'toko2_klinik_gigi','toko2_klinik_hewan','toko2_minimarket',
 'toko2_perpustakaan','toko2_pusat_kebugaran','toko2_restoran_cepat_saji',
 'toko2_restoran_prasmanan','toko2_restoran_ramen','toko2_restoran_sushi',
 'toko2_salon_rambut','toko2_spa','toko2_studio_foto',
 'toko2_toko_aksesori','toko2_toko_alat_tulis','toko2_toko_batik',
 'toko2_toko_beku','toko2_toko_buah','toko2_toko_bunga',
 'toko2_toko_cokelat','toko2_toko_daging','toko2_toko_donat',
 'toko2_toko_elektronik','toko2_toko_es_krim','toko2_toko_gim',
 'toko2_toko_hadiah','toko2_toko_hobi','toko2_toko_ikan',
 'toko2_toko_jam_tangan','toko2_toko_kacamata','toko2_toko_kain',
 'toko2_toko_kamera','toko2_toko_kelontong','toko2_toko_kerajinan',
 'toko2_toko_keramik','toko2_toko_koleksi','toko2_toko_komik',
 'toko2_toko_komputer','toko2_toko_kosmetik','toko2_toko_kue',
 'toko2_toko_mainan','toko2_toko_musik','toko2_toko_parfum',
 'toko2_toko_perhiasan','toko2_toko_ponsel','toko2_toko_rempah',
 'toko2_toko_roti_asin','toko2_toko_sayur','toko2_toko_sepatu',
 'toko2_toko_tanaman','toko2_toko_tas','toko2_toko_teh',
 'toko2_vending','restoran_spesialis_indonesia_kecil','restoran_spesialis_jepang_kecil',
 'restoran_spesialis_prancis_kecil','restoran_spesialis_thailand_kecil','restoran_spesialis_tiongkok_kecil',
 'paket_kedai_tengah_malam',
 'toko3_kafe_ringan','toko3_apotek','toko3_arena_arkade',
 'toko3_bank','toko3_barbershop','toko3_department_store',
 'toko3_food_court','toko3_kantor_pos_dan_logistik','toko3_karaoke',
 'toko3_kedai_kopi','toko3_klinik_gigi','toko3_klinik_hewan',
 'toko3_klinik_umum','toko3_laundry','toko3_perpustakaan',
 'toko3_pusat_kebugaran','toko3_pusat_layanan_warga','toko3_restoran_keluarga',
 'toko3_restoran_ramen','toko3_restoran_sushi','toko3_rumah_sakit_mini',
 'toko3_salon_dan_spa','toko3_studio_foto','toko3_toko_aksesori',
 'toko3_toko_alat_musik','toko3_toko_buku','toko3_toko_buku_dan_alat_tulis',
 'toko3_toko_bunga','toko3_toko_elektronik','toko3_toko_hewan_peliharaan',
 'toko3_toko_kosmetik','toko3_toko_mainan','toko3_toko_mainan_dan_hobi',
 'toko3_toko_pakaian','toko3_toko_roti_dan_kue','toko3_toko_sepatu',
 'toko3_toko_tanaman','toko3_travel_dan_tour',
 'toko4_kompleks_vending','toko4_apotek_besar','toko4_arena_arkade',
 'toko4_bank_dan_layanan','toko4_bioskop','toko4_department_store',
 'toko4_food_court','toko4_kantor_pos_dan_logistik','toko4_karaoke',
 'toko4_klinik_dan_apotek','toko4_klinik_hewan','toko4_laundry_plus',
 'toko4_perpustakaan','toko4_pusat_kebugaran','toko4_pusat_layanan_publik',
 'toko4_restoran_keluarga','toko4_restoran_ramen','toko4_restoran_sushi',
 'toko4_studio_foto','toko4_toko_alat_musik','toko4_toko_batik',
 'toko4_toko_elektronik','toko4_toko_furnitur','toko4_toko_hewan_peliharaan',
 'toko4_toko_hobi_dan_koleksi','toko4_toko_kain','toko4_toko_keramik',
 'toko4_toko_kosmetik','toko4_toko_mainan','toko4_toko_pakaian',
 'toko4_toko_parfum','toko4_toko_perhiasan','toko4_toko_sepatu',
 'toko4_toko_tas','license_asus_rog','license_acer',
 'license_lenovo','license_msi','license_hp',
 'license_dell','license_chanel','license_gucci',
 'license_hm','license_louis_vuitton','license_uniqlo',
 'license_zara','license_adidas','license_asics',
 'license_new_balance','license_nike','license_puma',
 'license_under_armour','restoran_spesialis_indonesia_besar','restoran_spesialis_jepang_besar',
 'restoran_spesialis_prancis_besar','restoran_spesialis_thailand_besar','restoran_spesialis_tiongkok_besar',
] as const;
export const PAINTED_OTHER_UNITS=[
 'entry','toko3_lobi_apartemen','toko4_lobi_apartemen',
 'home1','home_kos','home_kapsul','home_menengah',
 'home2','home2_ringkas','home2_feminin','home2_maskulin','home2_tradisional','home2_gothic','home2_pasangan',
 'home3','home3_mewah','home3_privat','home3_kos','home3_kapsul',
 'home4_eksklusif','home4_bangsawan','home4_kos_privat','home4_jepang','home4_tiongkok',
 'home4_indonesia','home4_thailand','home4_arab','toko4_apartemen_keluarga',
 'lift','stairs_kanan','stairs_kiri','escalator_kanan','escalator_kiri',
 'util_kantor_operasional','clean','security','toko1_gudang','toko1_ruang_kelistrikan',
 'power','water','util_bengkel_teknisi','toko2_gudang','util_depo_sampah','util_halte_kota',
 'util_incinerator','util_loading_dock','util_pusat_daur_ulang','util_stasiun_kota',
 'util_terminal_besar','util_terminal_kecil','toko4_gudang_besar',
 'toko1_toilet','relax1_air_mancur_ornamental','relax1_apotek_mini',
 'relax1_bioskop_mini','relax1_gym_mini','relax1_kamar_mandi',
 'relax1_karaoke_mini','relax1_kebun_hidroponik','relax1_klinik_mini',
 'relax1_kolam_air_hangat','relax1_kursi_pijat','relax1_loker_penyimpanan',
 'relax1_lounge','relax1_musala','relax1_observatorium',
 'relax1_pusat_informasi','relax1_ruang_baca','relax1_ruang_event',
 'relax1_ruang_ganti','relax1_ruang_gim','relax1_ruang_hobi',
 'relax1_ruang_ibu_dan_anak','relax1_ruang_kerja_bersama','relax1_ruang_laundry',
 'relax1_ruang_musik','relax1_ruang_rapat','relax1_ruang_relaksasi',
 'relax1_ruang_seni','relax1_ruang_serbaguna','relax1_ruang_tunggu',
 'relax1_sauna','relax1_spa_dan_pijat','relax1_sudut_air_minum',
 'relax1_sudut_baca','relax1_sudut_kursi_santai','relax1_sudut_sofa',
 'relax1_sudut_tanaman','relax1_taman_indoor','relax1_toilet',
 'relax1_vending','relax1_yoga_dan_meditasi',
 'relax2_toilet_pria','relax2_toilet_wanita','relax2_gym',
 'relax2_kolam_hangat','toko2_ruang_tunggu','toko2_taman_dalam',
 'relax2_lounge_perpustakaan','relax2_lounge_sofa','relax2_lounge_vip',
 'relax2_relaksasi_kursi_pijat','relax2_ruang_meditasi_zen','relax2_ruang_minuman',
 'relax2_ruang_tunggu_modern','relax2_taman_air_terjun',
 'relax3_fasilitas_senam','relax3_pojok_studi','relax3_pojok_merenung',
 'relax3_pojok_baca','relax3_informasi_saran','relax3_konter_penitipan',
 'relax3_lounge_lengkung_bunga','relax3_ruang_baca_santai','relax3_ruang_relaksasi_jepang',
 'relax3_ruang_santai_sofa','relax3_ruang_teh_dan_kopi','relax3_ruang_tunggu_klasik',
 'relax4_spa_dan_pijat','relax4_kompleks_gym','relax4_perpustakaan_kompleks',
 'relax4_ruang_kerja','relax4_ruang_view','relax4_lounge_eksekutif',
 'relax4_lounge_keluarga','relax4_lounge_taman_kaca','relax4_ruang_baca_luas',
 'relax4_ruang_tunggu_luas',
] as const;
const paintedAssets=new Set([...PAINTED_STOREFRONTS,...PAINTED_OTHER_UNITS].map(id=>roomType(id)?.asset));
const width=320,height=144;
const panels={
 office:[0,0],shop:[1,0],home:[0,1],cafe:[1,1],lobby:[0,2],utility:[1,2],
} as const;

function interiorPanel(type:RoomType){
 switch(type.kind){
  case 'entry':case 'relaxation':return panels.lobby;
  case 'housing':return panels.home;
  case 'utility':return panels.utility;
  case 'business':{
   const profile=roomProfile(type);
   if(profile.office||profile.group==='services'||profile.group==='health')return panels.office;
   if(profile.group==='food')return panels.cafe;
   return panels.shop;
  }
 }
}

export function paintIllustratedInterior(ctx:CanvasRenderingContext2D,atlas:HTMLImageElement|undefined,type:RoomType,
 storefront:HTMLImageElement|null|undefined,
 x:number,y:number,w:number,h:number){
 const target=[Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))] as const;
 if(storefront&&paintedAssets.has(type.asset)){
  ctx.drawImage(storefront,...target);
  return true;
 }
 if(!atlas)return false;
 const panel=interiorPanel(type);
 if(!panel)return false;
 const cropWidth=Math.min(width,height*w/h);
 const x0=panel[0]*width+(width-cropWidth)/2,y0=panel[1]*height;
 ctx.drawImage(atlas,x0,y0,cropWidth,height,...target);
 return true;
}
