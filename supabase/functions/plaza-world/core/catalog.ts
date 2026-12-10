import {LICENSED_STORES,NATIONAL_RESTAURANTS,NIGHT_CAFE} from './specialty-stores.ts';
export interface RoomType { id: string; name: string; width: number; kind: 'business'|'housing'|'utility'|'entry'|'lift'|'stairs'|'escalator'|'relaxation'; asset: string; height?: 2; direction?: -1|1; }
const one='paket_aset_toko_1_blok_46/128px/';
const two='paket_aset_toko_2_blok_78/256x128/';
const three='paket_aset_toko_3_blok_41/384x128/';
const four='paket_aset_toko_4_blok_36/512x128/';
const utility='paket_utilitas_lantai_dasar_10/256x128/';
export const OPERATIONS_OFFICE='util_kantor_operasional';
export const TECHNICIAN_WORKSHOP='util_bengkel_teknisi';
export const STRUCTURE_ASSET='paket_dasar_lantai_1_blok_22/128x128/kosong_netral.png';
const legacy: RoomType[] = [
 {id:'entry',name:'Lobi masuk',width:2,kind:'entry',asset:two+'lobi_mini.png'},
 {id:'lift',name:'Lift',width:1,kind:'lift',asset:'paket_transportasi_vertikal/standar/lift/biasa/frame/pintu_00.png'},
 {id:'home1',name:'Hunian sederhana',width:1,kind:'housing',asset:one+'hunian_sederhana.png'},
 {id:'home_kos',name:'Rumah kos',width:1,kind:'housing',asset:one+'rumah_kos.png'},
 {id:'home_kapsul',name:'Hunian kapsul',width:1,kind:'housing',asset:one+'hunian_kapsul.png'},
 {id:'home_menengah',name:'Hunian menengah',width:1,kind:'housing',asset:one+'hunian_menengah.png'},
 {id:'drink',name:'Kedai minuman',width:1,kind:'business',asset:one+'kedai_minuman.png'},
 {id:'pharmacy',name:'Apotek mini',width:1,kind:'business',asset:one+'apotek_mini.png'},
 {id:'grocery',name:'Kios kelontong',width:1,kind:'business',asset:one+'kios_kelontong.png'},
 {id:'home2',name:'Apartemen studio',width:2,kind:'housing',asset:two+'apartemen_studio.png'},
 {id:'home2_ringkas',name:'Apartemen serba ringkas',width:2,kind:'housing',asset:two+'apartemen_serba_ringkas.png'},
 {id:'home2_feminin',name:'Apartemen tema feminin',width:2,kind:'housing',asset:two+'apartemen_feminin.png'},
 {id:'home2_maskulin',name:'Apartemen tema maskulin',width:2,kind:'housing',asset:two+'apartemen_maskulin.png'},
 {id:'home2_tradisional',name:'Apartemen tradisional',width:2,kind:'housing',asset:two+'apartemen_tradisional.png'},
 {id:'home2_gothic',name:'Apartemen gothic',width:2,kind:'housing',asset:two+'apartemen_gothic.png'},
 {id:'home2_pasangan',name:'Apartemen pasangan',width:2,kind:'housing',asset:two+'apartemen_pasangan.png'},
 {id:'relax2_toilet_pria',name:'Kamar mandi pria',width:2,kind:'relaxation',asset:two+'kamar_mandi_pria.png'},
 {id:'relax2_toilet_wanita',name:'Kamar mandi wanita',width:2,kind:'relaxation',asset:two+'kamar_mandi_wanita.png'},
 {id:'relax2_gym',name:'Gym',width:2,kind:'relaxation',asset:two+'gym.png'},
 {id:'relax2_kolam_hangat',name:'Kolam hangat',width:2,kind:'relaxation',asset:two+'kolam_hangat.png'},
 {id:'restaurant',name:'Restoran keluarga',width:2,kind:'business',asset:two+'restoran_keluarga.png'},
 {id:'home3',name:'Apartemen keluarga',width:3,kind:'housing',asset:three+'apartemen_keluarga.png'},
 {id:'home3_mewah',name:'Kamar mewah',width:3,kind:'housing',asset:three+'kamar_mewah.png'},
 {id:'home3_privat',name:'Kamar privat',width:3,kind:'housing',asset:three+'kamar_privat.png'},
 {id:'home3_kos',name:'Kamar kost',width:3,kind:'housing',asset:three+'kamar_kost.png'},
 {id:'home3_kapsul',name:'Kamar kapsul',width:3,kind:'housing',asset:three+'kamar_kapsul.png'},
 {id:'relax3_fasilitas_senam',name:'Fasilitas senam',width:3,kind:'relaxation',asset:three+'fasilitas_senam.png'},
 {id:'relax3_pojok_studi',name:'Pojok studi',width:3,kind:'relaxation',asset:three+'pojok_studi.png'},
 {id:'relax3_pojok_merenung',name:'Pojok merenung',width:3,kind:'relaxation',asset:three+'pojok_merenung.png'},
 {id:'relax3_pojok_baca',name:'Pojok baca',width:3,kind:'relaxation',asset:three+'pojok_baca.png'},
 {id:'toko3_kafe_ringan',name:'Kafe ringan',width:3,kind:'business',asset:three+'kafe_ringan.png'},
 {id:'relax3_informasi_saran',name:'Konter kritik dan saran',width:3,kind:'relaxation',asset:three+'konter_kritik_dan_saran.png'},
 {id:'relax3_konter_penitipan',name:'Konter penitipan barang',width:3,kind:'relaxation',asset:three+'konter_penitipan_barang.png'},
 {id:'home4_eksklusif',name:'Kamar eksklusif',width:4,kind:'housing',asset:four+'kamar_eksklusif.png'},
 {id:'home4_bangsawan',name:'Kamar bangsawan',width:4,kind:'housing',asset:four+'kamar_bangsawan.png'},
 {id:'home4_kos_privat',name:'Kamar kos privat mewah',width:4,kind:'housing',asset:four+'kamar_kos_privat_mewah.png'},
 {id:'home4_jepang',name:'Hunian tema Jepang',width:4,kind:'housing',asset:four+'hunian_tema_jepang.png'},
 {id:'home4_tiongkok',name:'Hunian tema Tiongkok',width:4,kind:'housing',asset:four+'hunian_tema_tiongkok.png'},
 {id:'home4_indonesia',name:'Hunian tema Indonesia',width:4,kind:'housing',asset:four+'hunian_tema_indonesia.png'},
 {id:'home4_thailand',name:'Hunian tema Thailand',width:4,kind:'housing',asset:four+'hunian_tema_thailand.png'},
 {id:'home4_arab',name:'Hunian tema Arab',width:4,kind:'housing',asset:four+'hunian_tema_arab.png'},
 {id:'relax4_spa_dan_pijat',name:'Spa dan pijat besar',width:4,kind:'relaxation',asset:four+'spa_dan_pijat_besar.png'},
 {id:'relax4_kompleks_gym',name:'Kompleks gym lengkap',width:4,kind:'relaxation',asset:four+'kompleks_gym.png'},
 {id:'relax4_perpustakaan_kompleks',name:'Kompleks perpustakaan',width:4,kind:'relaxation',asset:four+'kompleks_perpustakaan.png'},
 {id:'relax4_ruang_kerja',name:'Ruang kerja',width:4,kind:'relaxation',asset:four+'ruang_kerja.png'},
 {id:'relax4_ruang_view',name:'Ruang view berjendela lebar',width:4,kind:'relaxation',asset:four+'ruang_view.png'},
 {id:'toko4_kompleks_vending',name:'Kompleks vending',width:4,kind:'business',asset:four+'kompleks_vending.png'},
 {id:'toko4_gudang_besar',name:'Gudang besar',width:4,kind:'utility',asset:four+'gudang_besar.png'},
 {id:'supermarket',name:'Supermarket',width:4,kind:'business',asset:four+'supermarket.png'},
 {id:'power',name:'Ruang genset',width:2,kind:'utility',asset:utility+'ruang_genset.png'},
 {id:'water',name:'Ruang pompa',width:2,kind:'utility',asset:utility+'ruang_pompa.png'},
 {id:OPERATIONS_OFFICE,name:'Kantor Operasional',width:1,kind:'utility',asset:'operations-staff/kantor-operasional.png'},
 {id:TECHNICIAN_WORKSHOP,name:'Bengkel Teknisi',width:2,kind:'utility',asset:'operations-staff/bengkel-teknisi.png'},
 {id:'clean',name:'Ruang kebersihan',width:1,kind:'utility',asset:one+'ruang_kebersihan.png'},
 {id:'security',name:'Ruang keamanan',width:1,kind:'utility',asset:one+'ruang_keamanan.png'},
];
const additional: RoomType[] = [
 {
  "id": "toko1_atm",
  "name": "Atm",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/atm.png"
 },
 {
  "id": "toko1_barbershop_mini",
  "name": "Barbershop mini",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/barbershop_mini.png"
 },
 {
  "id": "toko1_gudang",
  "name": "Gudang",
  "width": 1,
  "kind": "utility",
  "asset": "paket_aset_toko_1_blok_46/128px/gudang.png"
 },
 {
  "id": "toko1_jasa_reparasi",
  "name": "Jasa reparasi",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/jasa_reparasi.png"
 },
 {
  "id": "toko1_kedai_es_krim",
  "name": "Kedai es krim",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kedai_es_krim.png"
 },
 {
  "id": "toko1_kios_aksesori",
  "name": "Kios aksesori",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_aksesori.png"
 },
 {
  "id": "toko1_kios_aksesori_ponsel",
  "name": "Kios aksesori ponsel",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_aksesori_ponsel.png"
 },
 {
  "id": "toko1_kios_alat_tulis",
  "name": "Kios alat tulis",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_alat_tulis.png"
 },
 {
  "id": "toko1_kios_buah",
  "name": "Kios buah",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_buah.png"
 },
 {
  "id": "toko1_kios_buku",
  "name": "Kios buku",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_buku.png"
 },
 {
  "id": "toko1_kios_bunga",
  "name": "Kios bunga",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_bunga.png"
 },
 {
  "id": "toko1_kios_daging",
  "name": "Kios daging",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_daging.png"
 },
 {
  "id": "toko1_kios_donat",
  "name": "Kios donat",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_donat.png"
 },
 {
  "id": "toko1_kios_gim",
  "name": "Kios gim",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_gim.png"
 },
 {
  "id": "toko1_kios_jajanan",
  "name": "Kios jajanan",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_jajanan.png"
 },
 {
  "id": "toko1_kios_jam_tangan",
  "name": "Kios jam tangan",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_jam_tangan.png"
 },
 {
  "id": "toko1_kios_kacamata",
  "name": "Kios kacamata",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_kacamata.png"
 },
 {
  "id": "toko1_kios_komik",
  "name": "Kios komik",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_komik.png"
 },
 {
  "id": "toko1_kios_kopi",
  "name": "Kios kopi",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_kopi.png"
 },
 {
  "id": "toko1_kios_koran",
  "name": "Kios koran",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_koran.png"
 },
 {
  "id": "toko1_kios_kosmetik",
  "name": "Kios kosmetik",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_kosmetik.png"
 },
 {
  "id": "toko1_kios_kue",
  "name": "Kios kue",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_kue.png"
 },
 {
  "id": "toko1_kios_mainan",
  "name": "Kios mainan",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_mainan.png"
 },
 {
  "id": "toko1_kios_parfum",
  "name": "Kios parfum",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_parfum.png"
 },
 {
  "id": "toko1_kios_ponsel",
  "name": "Kios ponsel",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_ponsel.png"
 },
 {
  "id": "toko1_kios_roti",
  "name": "Kios roti",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_roti.png"
 },
 {
  "id": "toko1_kios_sayuran",
  "name": "Kios sayuran",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_sayuran.png"
 },
 {
  "id": "toko1_kios_tiket",
  "name": "Kios tiket",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_tiket.png"
 },
 {
  "id": "toko1_kios_umum",
  "name": "Kios umum",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/kios_umum.png"
 },
 {
  "id": "toko1_klinik_gigi_mini",
  "name": "Klinik gigi mini",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/klinik_gigi_mini.png"
 },
 {
  "id": "toko1_klinik_hewan_mini",
  "name": "Klinik hewan mini",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/klinik_hewan_mini.png"
 },
 {
  "id": "toko1_klinik_mini",
  "name": "Klinik mini",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/klinik_mini.png"
 },
 {
  "id": "toko1_laundry_mini",
  "name": "Laundry mini",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/laundry_mini.png"
 },
 {
  "id": "toko1_loket_bank",
  "name": "Loket bank",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/loket_bank.png"
 },
 {
  "id": "toko1_loket_informasi",
  "name": "Loket informasi",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/loket_informasi.png"
 },
 {
  "id": "toko1_mesin_capit_boneka",
  "name": "Mesin capit boneka",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/mesin_capit_boneka.png"
 },
 {
  "id": "toko1_mesin_penjual_otomatis",
  "name": "Mesin penjual otomatis",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/mesin_penjual_otomatis.png"
 },
 {
  "id": "toko1_ruang_kelistrikan",
  "name": "Ruang kelistrikan",
  "width": 1,
  "kind": "utility",
  "asset": "paket_aset_toko_1_blok_46/128px/ruang_kelistrikan.png"
 },
 {
  "id": "toko1_salon_mini",
  "name": "Salon mini",
  "width": 1,
  "kind": "business",
  "asset": "paket_aset_toko_1_blok_46/128px/salon_mini.png"
 },
 {
  "id": "toko1_toilet",
  "name": "Toilet",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_aset_toko_1_blok_46/128px/toilet.png"
 },
 {
  "id": "toko2_apotek",
  "name": "Apotek",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/apotek.png"
 },
 {
  "id": "toko2_arena_arkade",
  "name": "Arena arkade",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/arena_arkade.png"
 },
 {
  "id": "toko2_atm_premium",
  "name": "Atm premium",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/atm_premium.png"
 },
 {
  "id": "toko2_bank",
  "name": "Bank",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/bank.png"
 },
 {
  "id": "toko2_barbershop",
  "name": "Barbershop",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/barbershop.png"
 },
 {
  "id": "toko2_bioskop",
  "name": "Bioskop",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/bioskop.png"
 },
 {
  "id": "toko2_gudang",
  "name": "Gudang",
  "width": 2,
  "kind": "utility",
  "asset": "paket_aset_toko_2_blok_78/256x128/gudang.png"
 },
 {
  "id": "toko2_informasi",
  "name": "Informasi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/informasi.png"
 },
 {
  "id": "toko2_jasa_reparasi",
  "name": "Jasa reparasi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/jasa_reparasi.png"
 },
 {
  "id": "toko2_kantor_pos",
  "name": "Kantor pos",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/kantor_pos.png"
 },
 {
  "id": "toko2_karaoke",
  "name": "Karaoke",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/karaoke.png"
 },
 {
  "id": "toko2_kedai_jus",
  "name": "Kedai jus",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/kedai_jus.png"
 },
 {
  "id": "toko2_kedai_kopi",
  "name": "Kedai kopi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/kedai_kopi.png"
 },
 {
  "id": "toko2_kedai_teh",
  "name": "Kedai teh",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/kedai_teh.png"
 },
 {
  "id": "toko2_kedai_waffle",
  "name": "Kedai waffle",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/kedai_waffle.png"
 },
 {
  "id": "toko2_kios_tiket",
  "name": "Kios tiket",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/kios_tiket.png"
 },
 {
  "id": "toko2_klinik",
  "name": "Klinik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/klinik.png"
 },
 {
  "id": "toko2_klinik_gigi",
  "name": "Klinik gigi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/klinik_gigi.png"
 },
 {
  "id": "toko2_klinik_hewan",
  "name": "Klinik hewan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/klinik_hewan.png"
 },
 {
  "id": "toko2_laundry",
  "name": "Laundry",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/laundry.png"
 },
 {
  "id": "toko2_minimarket",
  "name": "Minimarket",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/minimarket.png"
 },
 {
  "id": "toko2_perpustakaan",
  "name": "Perpustakaan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/perpustakaan.png"
 },
 {
  "id": "toko2_pusat_kebugaran",
  "name": "Pusat kebugaran",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/pusat_kebugaran.png"
 },
 {
  "id": "toko2_restoran_cepat_saji",
  "name": "Restoran cepat saji",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/restoran_cepat_saji.png"
 },
 {
  "id": "toko2_restoran_prasmanan",
  "name": "Restoran prasmanan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/restoran_prasmanan.png"
 },
 {
  "id": "toko2_restoran_ramen",
  "name": "Restoran ramen",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/restoran_ramen.png"
 },
 {
  "id": "toko2_restoran_sushi",
  "name": "Restoran sushi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/restoran_sushi.png"
 },
 {
  "id": "toko2_ruang_tunggu",
  "name": "Ruang tunggu",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_aset_toko_2_blok_78/256x128/ruang_tunggu.png"
 },
 {
  "id": "toko2_salon_rambut",
  "name": "Salon rambut",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/salon_rambut.png"
 },
 {
  "id": "toko2_spa",
  "name": "Spa",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/spa.png"
 },
 {
  "id": "toko2_studio_foto",
  "name": "Studio foto",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/studio_foto.png"
 },
 {
  "id": "toko2_taman_dalam",
  "name": "Taman dalam",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_aset_toko_2_blok_78/256x128/taman_dalam.png"
 },
 {
  "id": "toko2_toko_aksesori",
  "name": "Toko aksesori",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_aksesori.png"
 },
 {
  "id": "toko2_toko_alat_tulis",
  "name": "Toko alat tulis",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_alat_tulis.png"
 },
 {
  "id": "toko2_toko_batik",
  "name": "Toko batik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_batik.png"
 },
 {
  "id": "toko2_toko_beku",
  "name": "Toko beku",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_beku.png"
 },
 {
  "id": "toko2_toko_buah",
  "name": "Toko buah",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_buah.png"
 },
 {
  "id": "toko2_toko_buku",
  "name": "Toko buku",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_buku.png"
 },
 {
  "id": "toko2_toko_bunga",
  "name": "Toko bunga",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_bunga.png"
 },
 {
  "id": "toko2_toko_cokelat",
  "name": "Toko cokelat",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_cokelat.png"
 },
 {
  "id": "toko2_toko_daging",
  "name": "Toko daging",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_daging.png"
 },
 {
  "id": "toko2_toko_donat",
  "name": "Toko donat",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_donat.png"
 },
 {
  "id": "toko2_toko_elektronik",
  "name": "Toko elektronik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_elektronik.png"
 },
 {
  "id": "toko2_toko_es_krim",
  "name": "Toko es krim",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_es_krim.png"
 },
 {
  "id": "toko2_toko_gim",
  "name": "Toko gim",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_gim.png"
 },
 {
  "id": "toko2_toko_hadiah",
  "name": "Toko hadiah",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_hadiah.png"
 },
 {
  "id": "toko2_toko_hobi",
  "name": "Toko hobi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_hobi.png"
 },
 {
  "id": "toko2_toko_ikan",
  "name": "Toko ikan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_ikan.png"
 },
 {
  "id": "toko2_toko_jam_tangan",
  "name": "Toko jam tangan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_jam_tangan.png"
 },
 {
  "id": "toko2_toko_kacamata",
  "name": "Toko kacamata",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kacamata.png"
 },
 {
  "id": "toko2_toko_kain",
  "name": "Toko kain",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kain.png"
 },
 {
  "id": "toko2_toko_kamera",
  "name": "Toko kamera",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kamera.png"
 },
 {
  "id": "toko2_toko_kelontong",
  "name": "Toko kelontong",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kelontong.png"
 },
 {
  "id": "toko2_toko_kerajinan",
  "name": "Toko kerajinan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kerajinan.png"
 },
 {
  "id": "toko2_toko_keramik",
  "name": "Toko keramik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_keramik.png"
 },
 {
  "id": "toko2_toko_koleksi",
  "name": "Toko koleksi",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_koleksi.png"
 },
 {
  "id": "toko2_toko_komik",
  "name": "Toko komik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_komik.png"
 },
 {
  "id": "toko2_toko_komputer",
  "name": "Toko komputer",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_komputer.png"
 },
 {
  "id": "toko2_toko_kosmetik",
  "name": "Toko kosmetik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kosmetik.png"
 },
 {
  "id": "toko2_toko_kue",
  "name": "Toko kue",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_kue.png"
 },
 {
  "id": "toko2_toko_mainan",
  "name": "Toko mainan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_mainan.png"
 },
 {
  "id": "toko2_toko_musik",
  "name": "Toko musik",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_musik.png"
 },
 {
  "id": "toko2_toko_pakaian",
  "name": "Toko pakaian",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_pakaian.png"
 },
 {
  "id": "toko2_toko_parfum",
  "name": "Toko parfum",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_parfum.png"
 },
 {
  "id": "toko2_toko_perhiasan",
  "name": "Toko perhiasan",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_perhiasan.png"
 },
 {
  "id": "toko2_toko_ponsel",
  "name": "Toko ponsel",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_ponsel.png"
 },
 {
  "id": "toko2_toko_rempah",
  "name": "Toko rempah",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_rempah.png"
 },
 {
  "id": "toko2_toko_roti",
  "name": "Toko roti",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_roti.png"
 },
 {
  "id": "toko2_toko_roti_asin",
  "name": "Toko roti asin",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_roti_asin.png"
 },
 {
  "id": "toko2_toko_sayur",
  "name": "Toko sayur",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_sayur.png"
 },
 {
  "id": "toko2_toko_sepatu",
  "name": "Toko sepatu",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_sepatu.png"
 },
 {
  "id": "toko2_toko_tanaman",
  "name": "Toko tanaman",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_tanaman.png"
 },
 {
  "id": "toko2_toko_tas",
  "name": "Toko tas",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_tas.png"
 },
 {
  "id": "toko2_toko_teh",
  "name": "Toko teh",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/toko_teh.png"
 },
 {
  "id": "toko2_vending",
  "name": "Vending",
  "width": 2,
  "kind": "business",
  "asset": "paket_aset_toko_2_blok_78/256x128/vending.png"
 },
 {
  "id": "toko3_apotek",
  "name": "Apotek",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/apotek.png"
 },
 {
  "id": "toko3_arena_arkade",
  "name": "Arena arkade",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/arena_arkade.png"
 },
 {
  "id": "toko3_bank",
  "name": "Bank",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/bank.png"
 },
 {
  "id": "toko3_barbershop",
  "name": "Barbershop",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/barbershop.png"
 },
 {
  "id": "toko3_department_store",
  "name": "Department store",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/department_store.png"
 },
 {
  "id": "toko3_food_court",
  "name": "Food court",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/food_court.png"
 },
 {
  "id": "toko3_kafe_dan_bakeri",
  "name": "Kafe dan bakeri",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/kafe_dan_bakeri.png"
 },
 {
  "id": "toko3_kantor_pos_dan_logistik",
  "name": "Kantor pos dan logistik",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/kantor_pos_dan_logistik.png"
 },
 {
  "id": "toko3_karaoke",
  "name": "Karaoke",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/karaoke.png"
 },
 {
  "id": "toko3_kedai_kopi",
  "name": "Kedai kopi",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/kedai_kopi.png"
 },
 {
  "id": "toko3_klinik_gigi",
  "name": "Klinik gigi",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/klinik_gigi.png"
 },
 {
  "id": "toko3_klinik_hewan",
  "name": "Klinik hewan",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/klinik_hewan.png"
 },
 {
  "id": "toko3_klinik_umum",
  "name": "Klinik umum",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/klinik_umum.png"
 },
 {
  "id": "toko3_laundry",
  "name": "Laundry",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/laundry.png"
 },
 {
  "id": "toko3_lobi_apartemen",
  "name": "Lobi apartemen",
  "width": 3,
  "kind": "entry",
  "asset": "paket_aset_toko_3_blok_41/384x128/lobi_apartemen.png"
 },
 {
  "id": "toko3_perpustakaan",
  "name": "Perpustakaan",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/perpustakaan.png"
 },
 {
  "id": "toko3_pusat_kebugaran",
  "name": "Pusat kebugaran",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/pusat_kebugaran.png"
 },
 {
  "id": "toko3_pusat_layanan_warga",
  "name": "Pusat layanan warga",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/pusat_layanan_warga.png"
 },
 {
  "id": "toko3_restoran_keluarga",
  "name": "Restoran keluarga",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/restoran_keluarga.png"
 },
 {
  "id": "toko3_restoran_ramen",
  "name": "Restoran ramen",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/restoran_ramen.png"
 },
 {
  "id": "toko3_restoran_sushi",
  "name": "Restoran sushi",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/restoran_sushi.png"
 },
 {
  "id": "toko3_rumah_sakit_mini",
  "name": "Rumah sakit mini",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/rumah_sakit_mini.png"
 },
 {
  "id": "toko3_salon_dan_spa",
  "name": "Salon dan spa",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/salon_dan_spa.png"
 },
 {
  "id": "toko3_studio_foto",
  "name": "Studio foto",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/studio_foto.png"
 },
 {
  "id": "toko3_supermarket",
  "name": "Supermarket",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/supermarket.png"
 },
 {
  "id": "toko3_toko_aksesori",
  "name": "Toko aksesori",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_aksesori.png"
 },
 {
  "id": "toko3_toko_alat_musik",
  "name": "Toko alat musik",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_alat_musik.png"
 },
 {
  "id": "toko3_toko_buku",
  "name": "Toko buku",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_buku.png"
 },
 {
  "id": "toko3_toko_buku_dan_alat_tulis",
  "name": "Toko buku dan alat tulis",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_buku_dan_alat_tulis.png"
 },
 {
  "id": "toko3_toko_bunga",
  "name": "Toko bunga",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_bunga.png"
 },
 {
  "id": "toko3_toko_elektronik",
  "name": "Toko elektronik",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_elektronik.png"
 },
 {
  "id": "toko3_toko_hewan_peliharaan",
  "name": "Toko hewan peliharaan",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_hewan_peliharaan.png"
 },
 {
  "id": "toko3_toko_kosmetik",
  "name": "Toko kosmetik",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_kosmetik.png"
 },
 {
  "id": "toko3_toko_mainan",
  "name": "Toko mainan",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_mainan.png"
 },
 {
  "id": "toko3_toko_mainan_dan_hobi",
  "name": "Toko mainan dan hobi",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_mainan_dan_hobi.png"
 },
 {
  "id": "toko3_toko_pakaian",
  "name": "Toko pakaian",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_pakaian.png"
 },
 {
  "id": "toko3_toko_roti_dan_kue",
  "name": "Toko roti dan kue",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_roti_dan_kue.png"
 },
 {
  "id": "toko3_toko_sepatu",
  "name": "Toko sepatu",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_sepatu.png"
 },
 {
  "id": "toko3_toko_tanaman",
  "name": "Toko tanaman",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/toko_tanaman.png"
 },
 {
  "id": "toko3_travel_dan_tour",
  "name": "Travel dan tour",
  "width": 3,
  "kind": "business",
  "asset": "paket_aset_toko_3_blok_41/384x128/travel_dan_tour.png"
 },
 {
  "id": "toko4_apartemen_keluarga",
  "name": "Apartemen keluarga besar",
  "width": 4,
  "kind": "housing",
  "asset": "paket_aset_toko_4_blok_36/512x128/apartemen_keluarga.png"
 },
 {
  "id": "toko4_apotek_besar",
  "name": "Apotek besar",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/apotek_besar.png"
 },
 {
  "id": "toko4_arena_arkade",
  "name": "Arena arkade",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/arena_arkade.png"
 },
 {
  "id": "toko4_bank_dan_layanan",
  "name": "Bank dan layanan",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/bank_dan_layanan.png"
 },
 {
  "id": "toko4_bioskop",
  "name": "Bioskop",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/bioskop.png"
 },
 {
  "id": "toko4_department_store",
  "name": "Department store",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/department_store.png"
 },
 {
  "id": "toko4_food_court",
  "name": "Food court",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/food_court.png"
 },
 {
  "id": "toko4_kantor_pos_dan_logistik",
  "name": "Kantor pos dan logistik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/kantor_pos_dan_logistik.png"
 },
 {
  "id": "toko4_karaoke",
  "name": "Karaoke",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/karaoke.png"
 },
 {
  "id": "toko4_klinik_dan_apotek",
  "name": "Klinik dan apotek",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/klinik_dan_apotek.png"
 },
 {
  "id": "toko4_klinik_hewan",
  "name": "Klinik hewan",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/klinik_hewan.png"
 },
 {
  "id": "toko4_laundry_plus",
  "name": "Laundry plus",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/laundry_plus.png"
 },
 {
  "id": "toko4_lobi_apartemen",
  "name": "Lobi apartemen",
  "width": 4,
  "kind": "entry",
  "asset": "paket_aset_toko_4_blok_36/512x128/lobi_apartemen.png"
 },
 {
  "id": "toko4_perpustakaan",
  "name": "Perpustakaan",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/perpustakaan.png"
 },
 {
  "id": "toko4_pusat_kebugaran",
  "name": "Pusat kebugaran",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/pusat_kebugaran.png"
 },
 {
  "id": "toko4_pusat_layanan_publik",
  "name": "Pusat layanan publik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/pusat_layanan_publik.png"
 },
 {
  "id": "toko4_restoran_keluarga",
  "name": "Restoran keluarga",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/restoran_keluarga.png"
 },
 {
  "id": "toko4_restoran_ramen",
  "name": "Restoran ramen",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/restoran_ramen.png"
 },
 {
  "id": "toko4_restoran_sushi",
  "name": "Restoran sushi",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/restoran_sushi.png"
 },
 {
  "id": "toko4_studio_foto",
  "name": "Studio foto",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/studio_foto.png"
 },
 {
  "id": "toko4_toko_alat_musik",
  "name": "Toko alat musik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_alat_musik.png"
 },
 {
  "id": "toko4_toko_batik",
  "name": "Toko batik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_batik.png"
 },
 {
  "id": "toko4_toko_elektronik",
  "name": "Toko elektronik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_elektronik.png"
 },
 {
  "id": "toko4_toko_furnitur",
  "name": "Toko furnitur",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_furnitur.png"
 },
 {
  "id": "toko4_toko_hewan_peliharaan",
  "name": "Toko hewan peliharaan",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_hewan_peliharaan.png"
 },
 {
  "id": "toko4_toko_hobi_dan_koleksi",
  "name": "Toko hobi dan koleksi",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_hobi_dan_koleksi.png"
 },
 {
  "id": "toko4_toko_kain",
  "name": "Toko kain",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_kain.png"
 },
 {
  "id": "toko4_toko_keramik",
  "name": "Toko keramik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_keramik.png"
 },
 {
  "id": "toko4_toko_kosmetik",
  "name": "Toko kosmetik",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_kosmetik.png"
 },
 {
  "id": "toko4_toko_mainan",
  "name": "Toko mainan",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_mainan.png"
 },
 {
  "id": "toko4_toko_pakaian",
  "name": "Toko pakaian",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_pakaian.png"
 },
 {
  "id": "toko4_toko_parfum",
  "name": "Toko parfum",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_parfum.png"
 },
 {
  "id": "toko4_toko_perhiasan",
  "name": "Toko perhiasan",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_perhiasan.png"
 },
 {
  "id": "toko4_toko_sepatu",
  "name": "Toko sepatu",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_sepatu.png"
 },
 {
  "id": "toko4_toko_tas",
  "name": "Toko tas",
  "width": 4,
  "kind": "business",
  "asset": "paket_aset_toko_4_blok_36/512x128/toko_tas.png"
 },
 {
  "id": "relax1_air_mancur_ornamental",
  "name": "Air mancur ornamental",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/air_mancur_ornamental.png"
 },
 {
  "id": "relax1_apotek_mini",
  "name": "Apotek mini",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/apotek_mini.png"
 },
 {
  "id": "relax1_bioskop_mini",
  "name": "Bioskop mini",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/bioskop_mini.png"
 },
 {
  "id": "relax1_gym_mini",
  "name": "Gym mini",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/gym_mini.png"
 },
 {
  "id": "relax1_kamar_mandi",
  "name": "Kamar mandi",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/kamar_mandi.png"
 },
 {
  "id": "relax1_karaoke_mini",
  "name": "Karaoke mini",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/karaoke_mini.png"
 },
 {
  "id": "relax1_kebun_hidroponik",
  "name": "Kebun hidroponik",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/kebun_hidroponik.png"
 },
 {
  "id": "relax1_klinik_mini",
  "name": "Klinik mini",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/klinik_mini.png"
 },
 {
  "id": "relax1_kolam_air_hangat",
  "name": "Kolam air hangat",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/kolam_air_hangat.png"
 },
 {
  "id": "relax1_kursi_pijat",
  "name": "Kursi pijat",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/kursi_pijat.png"
 },
 {
  "id": "relax1_loker_penyimpanan",
  "name": "Ruang loker",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_aset_toko_1_blok_46/128px/ruang_loker.png"
 },
 {
  "id": "relax1_lounge",
  "name": "Lounge",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/lounge.png"
 },
 {
  "id": "relax1_musala",
  "name": "Musala",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/musala.png"
 },
 {
  "id": "relax1_observatorium",
  "name": "Observatorium",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/observatorium.png"
 },
 {
  "id": "relax1_pusat_informasi",
  "name": "Pusat informasi",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/pusat_informasi.png"
 },
 {
  "id": "relax1_ruang_baca",
  "name": "Ruang baca",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_baca.png"
 },
 {
  "id": "relax1_ruang_event",
  "name": "Ruang event",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_event.png"
 },
 {
  "id": "relax1_ruang_ganti",
  "name": "Ruang ganti",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_ganti.png"
 },
 {
  "id": "relax1_ruang_gim",
  "name": "Ruang gim",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_gim.png"
 },
 {
  "id": "relax1_ruang_hobi",
  "name": "Ruang hobi",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_hobi.png"
 },
 {
  "id": "relax1_ruang_ibu_dan_anak",
  "name": "Ruang ibu dan anak",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_ibu_dan_anak.png"
 },
 {
  "id": "relax1_ruang_kerja_bersama",
  "name": "Ruang kerja bersama",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_kerja_bersama.png"
 },
 {
  "id": "relax1_ruang_laundry",
  "name": "Ruang laundry",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_laundry.png"
 },
 {
  "id": "relax1_ruang_musik",
  "name": "Ruang musik",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_musik.png"
 },
 {
  "id": "relax1_ruang_rapat",
  "name": "Ruang rapat",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_rapat.png"
 },
 {
  "id": "relax1_ruang_relaksasi",
  "name": "Ruang relaksasi",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_relaksasi.png"
 },
 {
  "id": "relax1_ruang_seni",
  "name": "Ruang seni",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_seni.png"
 },
 {
  "id": "relax1_ruang_serbaguna",
  "name": "Ruang serbaguna",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_serbaguna.png"
 },
 {
  "id": "relax1_ruang_tunggu",
  "name": "Ruang tunggu",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/ruang_tunggu.png"
 },
 {
  "id": "relax1_sauna",
  "name": "Sauna",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/sauna.png"
 },
 {
  "id": "relax1_spa_dan_pijat",
  "name": "Spa dan pijat",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/spa_dan_pijat.png"
 },
 {
  "id": "relax1_sudut_air_minum",
  "name": "Sudut air minum",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/sudut_air_minum.png"
 },
 {
  "id": "relax1_sudut_baca",
  "name": "Sudut baca",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/sudut_baca.png"
 },
 {
  "id": "relax1_sudut_kursi_santai",
  "name": "Sudut kursi santai",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/sudut_kursi_santai.png"
 },
 {
  "id": "relax1_sudut_sofa",
  "name": "Sudut sofa",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/sudut_sofa.png"
 },
 {
  "id": "relax1_sudut_tanaman",
  "name": "Sudut tanaman",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/sudut_tanaman.png"
 },
 {
  "id": "relax1_taman_indoor",
  "name": "Taman indoor",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/taman_indoor.png"
 },
 {
  "id": "relax1_toilet",
  "name": "Toilet",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/toilet.png"
 },
 {
  "id": "relax1_vending",
  "name": "Vending",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/vending.png"
 },
 {
  "id": "relax1_yoga_dan_meditasi",
  "name": "Yoga dan meditasi",
  "width": 1,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/128x128/yoga_dan_meditasi.png"
 },
 {
  "id": "relax2_lounge_perpustakaan",
  "name": "Lounge perpustakaan",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/lounge_perpustakaan.png"
 },
 {
  "id": "relax2_lounge_sofa",
  "name": "Lounge sofa",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/lounge_sofa.png"
 },
 {
  "id": "relax2_lounge_vip",
  "name": "Lounge vip",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/lounge_vip.png"
 },
 {
  "id": "relax2_relaksasi_kursi_pijat",
  "name": "Relaksasi kursi pijat",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/relaksasi_kursi_pijat.png"
 },
 {
  "id": "relax2_ruang_meditasi_zen",
  "name": "Ruang meditasi zen",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/ruang_meditasi_zen.png"
 },
 {
  "id": "relax2_ruang_minuman",
  "name": "Ruang minuman",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/ruang_minuman.png"
 },
 {
  "id": "relax2_ruang_tunggu_modern",
  "name": "Ruang tunggu modern",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/ruang_tunggu_modern.png"
 },
 {
  "id": "relax2_taman_air_terjun",
  "name": "Taman air terjun",
  "width": 2,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/256x128/taman_air_terjun.png"
 },
 {
  "id": "relax3_lounge_lengkung_bunga",
  "name": "Lounge lengkung bunga",
  "width": 3,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/384x128/lounge_lengkung_bunga.png"
 },
 {
  "id": "relax3_ruang_baca_santai",
  "name": "Ruang baca santai",
  "width": 3,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/384x128/ruang_baca_santai.png"
 },
 {
  "id": "relax3_ruang_relaksasi_jepang",
  "name": "Ruang relaksasi jepang",
  "width": 3,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/384x128/ruang_relaksasi_jepang.png"
 },
 {
  "id": "relax3_ruang_santai_sofa",
  "name": "Ruang santai sofa",
  "width": 3,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/384x128/ruang_santai_sofa.png"
 },
 {
  "id": "relax3_ruang_teh_dan_kopi",
  "name": "Ruang teh dan kopi",
  "width": 3,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/384x128/ruang_teh_dan_kopi.png"
 },
 {
  "id": "relax3_ruang_tunggu_klasik",
  "name": "Ruang tunggu klasik",
  "width": 3,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/384x128/ruang_tunggu_klasik.png"
 },
 {
  "id": "relax4_lounge_eksekutif",
  "name": "Lounge eksekutif",
  "width": 4,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/512x128/lounge_eksekutif.png"
 },
 {
  "id": "relax4_lounge_keluarga",
  "name": "Lounge keluarga",
  "width": 4,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/512x128/lounge_keluarga.png"
 },
 {
  "id": "relax4_lounge_taman_kaca",
  "name": "Lounge taman kaca",
  "width": 4,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/512x128/lounge_taman_kaca.png"
 },
 {
  "id": "relax4_ruang_baca_luas",
  "name": "Ruang baca luas",
  "width": 4,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/512x128/ruang_baca_luas.png"
 },
 {
  "id": "relax4_ruang_tunggu_luas",
  "name": "Ruang tunggu luas",
  "width": 4,
  "kind": "relaxation",
  "asset": "paket_ruang_relaksasi_59/512x128/ruang_tunggu_luas.png"
 },
 {
  "id": "util_depo_sampah",
  "name": "Depo sampah",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/depo_sampah.png"
 },
 {
  "id": "util_halte_kota",
  "name": "Halte Kota",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/halte_kota.png"
 },
 {
  "id": "util_incinerator",
  "name": "Incinerator",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/incinerator.png"
 },
 {
  "id": "util_loading_dock",
  "name": "Loading dock",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/loading_dock.png"
 },
 {
  "id": "util_pusat_daur_ulang",
  "name": "Pusat daur ulang",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/pusat_daur_ulang.png"
 },
 {
  "id": "util_stasiun_kota",
  "name": "Loket Tiket Stasiun",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/stasiun_kota.png"
 },
 {
  "id": "util_terminal_besar",
  "name": "Terminal Besar",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/terminal_besar.png"
 },
 {
  "id": "util_terminal_kecil",
  "name": "Terminal Kecil",
  "width": 2,
  "kind": "utility",
  "asset": "paket_utilitas_lantai_dasar_10/256x128/terminal_kecil.png"
 },
 {
  "id": "stairs_kanan",
  "name": "Tangga naik ke kanan",
  "width": 2,
  "kind": "stairs",
  "asset": "paket_transportasi_vertikal/standar/tangga/klasik_kanan.png",
  "height": 2,
  "direction": 1
 },
 {
  "id": "stairs_kiri",
  "name": "Tangga naik ke kiri",
  "width": 2,
  "kind": "stairs",
  "asset": "paket_transportasi_vertikal/standar/tangga/klasik_kiri.png",
  "height": 2,
  "direction": -1
 },
 {
  "id": "escalator_kanan",
  "name": "Eskalator naik ke kanan",
  "width": 3,
  "kind": "escalator",
  "asset": "paket_transportasi_vertikal/standar/eskalator/biasa_kanan.png",
  "height": 2,
  "direction": 1
 },
 {
  "id": "escalator_kiri",
  "name": "Eskalator naik ke kiri",
  "width": 3,
  "kind": "escalator",
  "asset": "paket_transportasi_vertikal/standar/eskalator/biasa_kiri.png",
  "height": 2,
  "direction": -1
 }
];
export const CATALOG: readonly RoomType[] = [...legacy,...additional,...LICENSED_STORES,...NATIONAL_RESTAURANTS,NIGHT_CAFE];
const byId = new Map(CATALOG.map(r=>[r.id,r]));
export function roomType(id:string): RoomType|undefined {return byId.get(id);}
