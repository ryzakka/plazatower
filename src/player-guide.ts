import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,type RoomType} from './catalog';
import {transitDescription,facility} from './facilities';
import {roomProfile} from './room-profile';
import {BURNER,DEPOT,ELECTRICAL,merchandise,RECYCLER} from './resources';

export const GUIDE_TOPICS = {
 start: {
  title:'Urutan membangun gedung pertama',
  steps:[
   'Buka Bangun → Fasilitas → Struktur. Bangun petak lantai yang dibutuhkan, lalu tunggu sampai selesai.',
   'Buka Bangun → Fasilitas → Fasilitas umum untuk menempatkan lobi di L1. Pilih Akses untuk menambah tangga atau lift agar penghuni dan petugas bisa lewat.',
   'Bangun Kantor Operasional, genset, dan pompa. Buka Kelola, lalu tempatkan operator pada genset dan pompa.',
   'Bangun Bengkel Teknisi dari Bangun → Fasilitas → Operasional & utilitas untuk mengirim teknisi saat ada perbaikan.',
   'Bangun hunian untuk menarik penghuni. Tambahkan toko sesuai permintaan di Pasar, lalu cek hasil dan biaya setelah satu hari virtual.',
   'Ketuk amplop di unit hunian atau buka Notifikasi → Kontrak masuk. Penghuni masuk pada pergantian hari virtual. Setelah 4 hari nyata, kontrak dapat diperpanjang otomatis.',
   'Buka Layanan Distrik → Bursa Kerja. Menara Mall menerbitkan lowongan, dan Menara Hunian dapat mengajukan penghuni atau membantu mereka mengikuti pelatihan.',
  ],
 },
 build: {
  title:'Cara kerja konstruksi',
  steps:[
   'Struktur adalah petak lantai permanen. Lantai atas membutuhkan penopang di bawah, sedangkan basement digali dari tingkat terdekat ke permukaan.',
   'Di Bangun → Fasilitas, pilih kategori ruangan. Saring berdasarkan ukuran blok dan status terbuka, lalu pilih ruangan dan ketuk petak yang sudah selesai.',
   'Ketuk Halte Kota atau Terminal Kecil yang terkunci di sayap kiri untuk melihat harga dan membukanya. Setelah level 3, Terminal Kecil bisa diperluas dari Detail. Loket Tiket Stasiun dibangun di L1 dan terhubung ke Stasiun Induk.',
   'Di Gedung sendiri, ketuk tombol mengambang Kaca L1 untuk berganti antara trotoar berkaca dan potongan gedung yang menampilkan rubanah.',
   'Cek biaya dan durasi saat konfirmasi. Biaya dibayar saat proyek dimulai. Anda bisa memulai proyek lain di petak yang masih tersedia.',
   'Tarik pegangan di bagian atas panel Bangun untuk memberi lebih banyak ruang pada daftar ruangan. Ketuk Proyek di bagian atas panel Bangun untuk melihat progres.',
  ],
 },
 utilities: {
  title:'Kenapa ruangan belum beroperasi?',
  steps:[
   'Ketuk ruangan → Detail untuk membaca statusnya. Cek jalur dari lobi terlebih dulu. Lift dan eskalator membutuhkan listrik.',
   'Pilih fungsi jalur saat membangun atau lewat Detail. Jalur Umum menghubungkan toko dan hunian ke lobi. Jalur Servis khusus petugas operasional. Perubahan fungsi lift berlaku untuk satu rangkaian yang tersambung.',
   'Kantor Operasional menyediakan 2 slot operator per level aktif. Tempatkan operator di genset dan pompa lewat Kantor Operasional. Pompa juga membutuhkan listrik.',
   'Kapasitas adalah pasokan yang tersedia. Permintaan adalah kebutuhan ruangan yang terjangkau. Jika listrik atau air kurang, lihat prioritas distribusi di Kelola dan kapasitas fasilitas aktif.',
   'Ruang Kelistrikan aktif menambah daya genset sebesar 15%, 17%, atau 19% sesuai level. Gedung memakai bonus dari ruang aktif dengan level tertinggi.',
   'Genset, pompa, lift, dan eskalator bisa aus. Buka Kelola → Perawatan untuk menugaskan teknisi atau mengaktifkan perbaikan otomatis saat kondisi 80% atau lebih rendah.',
   'Bengkel Teknisi menyediakan 1 teknisi per level aktif. Buka bengkel untuk melihat pekerjaan tim dan mendahulukan unit dalam antrean otomatis.',
   'Pos keamanan dan kebersihan otomatis melayani lantai yang terjangkau. Di Kelola, pilih Lantai khusus untuk memusatkan satu pos pada lantai atau rentang tertentu.',
  ],
 },
 stock: {
  title:'Mengisi stok toko yang habis',
  steps:[
   'Stok harian gerai terisi otomatis saat hari virtual berganti. Saat habis, gerai mengambil cadangan yang cocok dari gudang aktif. Gerai tutup jika keduanya kosong.',
   'Pesan stok manual dari rincian toko atau Katalog Pemasok. Aktifkan loading dock di L1 dan cek slot truk serta ruang gudang. Satu truk reguler bisa mengangkut hingga 20 unit.',
   'Pemesanan otomatis memerlukan manajer dengan kemampuan pemesanan stok aktif. Atur ambang dan anggaran di Kebijakan. Pesanan otomatis memakai jalur kiriman yang sama dengan pesanan manual.',
   'Pantau truk di Inventaris → Kiriman atau rincian loading dock. Barang bisa dipakai toko yang cocok begitu dibongkar ke gudang aktif. Stok yang sudah tersimpan tetap bisa dipakai saat dock nonaktif.',
  ],
 },
 waste: {
  title:'Mengumpulkan dan mengolah sampah',
  steps:[
   'Layanan dasar menangani beban sampah ringan. Untuk lantai yang lebih ramai, tugaskan petugas kebersihan dan sediakan depo aktif untuk menampung hasil pengumpulan.',
   'Jadwalkan truk di Kelola → Operasional → Pengelolaan → Sampah atau nyalakan panggilan otomatis di Kelola → Kebijakan → Sampah & kebersihan. Insinerator dan pusat daur ulang mengolah sampah saat aktif.',
   'Jual hasil daur ulang dari depo. Hasil daur ulang juga bisa mengurangi biaya perbaikan saat depo aktif.',
  ],
 },
 economy: {
  title:'Membaca pasar dan hasil usaha',
  steps:[
   'Hunian menarik penghuni secara bertahap. Penghuni menyewa, bekerja, dan membeli kebutuhan. Di dunia online, pasar dan pekerjaan dibagi dalam satu distrik.',
   'Bandingkan permintaan dengan kapasitas di Ekonomi → Pasar. Permintaan tinggi dengan penjualan rendah bisa terjadi karena akses, listrik, air, stok, tenaga kerja, atau persaingan.',
   'Di Detail ruangan, cek status, kenyamanan, sewa atau harga, dan laporan transaksi. Relaksasi membantu ruangan di sekitarnya. Tema lantai memberi bonus pada kategori yang dominan.',
   'Buka Ekonomi → Keuangan setelah pergantian hari. Laba bersih adalah pendapatan setelah biaya dan pajak. Satu hari virtual biasanya berlangsung lima menit nyata.',
   'Gunakan mata uang lokal untuk operasi, konstruksi, dan urun daya distrik. Global (G) dipakai untuk pasar global dan percepatan riset. Buka Ekonomi → Dompet → Bursa untuk membandingkan kurs distrik atau menukar saldo lokal distrik sendiri dengan G. Biaya penukaran 7% per arah.',
   'Saldo negatif menghambat pembangunan. Pulihkan dalam 24 jam nyata untuk menghindari kebangkrutan.',
  ],
 },
 world: {
  title:'Distrik, penelitian, dan progres',
  steps:[
   'Gedung saya membuka gedungmu. Distrik saya membuka peta distrik tempatmu bermain. Di Dunia, pilih distrik lain untuk melihat ringkasan, pemain, atau persaingan.',
   'Pilih Kunjungi distrik untuk membuka petanya. Pilih Kunjungi pada gedung pemain untuk melihat ruangannya. Gunakan Kembali ke nama distrik untuk meneruskan jelajah dari tempat semula.',
   'Buka Toko → Pasar Riset untuk meningkatkan teknologi atau membuka ruangan. Buka Layanan Distrik → Proyek distrik untuk menyumbang ke proyek bersama.',
   'Food Court 3 blok terbuka setelah dua jenis gerai kuliner bertransaksi dalam satu hari virtual atau melalui riset Mall. Minimarket 2 blok terbuka saat Menara Hunian mencapai 10 penghuni.',
   'Simpanan online tersimpan di server. Simpanan uji lokal berada di browser. Buka ikon notifikasi di bilah atas untuk melihat peringatan gedungmu.',
   'Gedung online menjadi dorman setelah tujuh hari tanpa aktivitas. Jika distrik masih memiliki slot, kamu dapat mengaktifkannya kembali dalam tiga hari setelah itu.',
  ],
 },
 controls: {
  title:'Kontrol dan navigasi',
  steps:[
   'Seret untuk menggeser kamera. Cubit untuk zoom di ponsel atau gunakan tombol + dan −. Tombol L1 kembali ke dasar.',
   'Buka Lantai untuk langsung menuju tingkat tertentu. Dalam mode Lihat, ketuk ruangan dan buka Detail untuk memeriksa status dan fungsinya.',
   'Ketika tangga menutupi ruangan, gunakan pengaturan layer untuk menyembunyikan tampilan tangga. Pilih lapis transportasi untuk memeriksa segmennya. Alat bongkar ada di Bangun → Fasilitas → Bongkar.',
  ],
 },
} as const;

export type GuideTopic=keyof typeof GUIDE_TOPICS;

const roomEffects:Readonly<Record<string,string>>={
 entry:'Menghubungkan ruang dan lorong gedung ke pintu masuk. Bangun lobi di L1.',
 power:'Memasok listrik ke gedung. Setelah selesai, tempatkan operator di Kelola → Operasional → Utilitas → Listrik.',
 [ELECTRICAL]:'Memperkuat daya genset yang beroperasi. Gedung memakai bonus dari Ruang Kelistrikan aktif dengan level tertinggi.',
 [OPERATIONS_OFFICE]:'Pantau listrik, air, lift, dan eskalator. Tambah operator dan dahulukan genset atau pompa saat slot terbatas.',
 [TECHNICIAN_WORKSHOP]:'Tambah teknisi dan dahulukan unit dalam antrean otomatis. Pekerjaan oleh tim bengkel selesai lebih cepat.',
 water:'Memasok air. Pompa memerlukan operator dan pasokan listrik dari genset.',
 clean:'Melayani kebersihan dan mengumpulkan sampah pada lantai yang ditugaskan di Kelola.',
 security:'Melayani keamanan pada lantai yang ditugaskan di Kelola.',
 [DEPOT]:'Menampung sampah yang dikumpulkan petugas. Jadwalkan truk atau jual hasil daur ulang dari Kelola.',
 [BURNER]:'Membakar sampah yang ditampung depo aktif.',
 [RECYCLER]:'Mengolah sampah dari depo menjadi bahan yang bisa dijual atau digunakan untuk perbaikan.',
 stairs:'Menyambungkan dua lantai. Ketuk petak pada lantai bawah untuk memasang tangga.',
 escalator:'Menyambungkan dua lantai saat mendapat listrik. Ketuk petak di lantai bawah.',
 lift:'Menyambungkan segmen lift yang sejajar pada kolom yang sama. Lift membutuhkan listrik.',
 housing:'Menambah kapasitas penghuni dan menghasilkan sewa. Penghuni masuk bertahap ketika hunian punya akses, listrik, dan air.',
 relaxation:'Menambah kenyamanan ruangan dalam jangkauannya. Ruangan yang lebih dekat mendapat pengaruh lebih besar.',
};

export function roomEffect(t:RoomType){
 const support=facility(t);
 if(support?.kind==='storage')return 'Menyimpan barang yang dibeli lewat loading dock. Gudang aktif mengisi rak toko yang membutuhkan barang yang cocok.';
 if(support?.kind==='loading')return 'Menerima kiriman dari Katalog Pemasok. Bangun di L1 dan siapkan ruang kosong di gudang aktif.';
 const transit=transitDescription(t.id);
 if(transit)return transit;
 if(t.kind==='business'){
  const items=merchandise(t.id)?.products;
  if(items)return `Menjual barang sesuai permintaan dan stok. Contoh pasokan untuk usaha ini: ${items.map(item=>item.label.toLowerCase()).join(', ')}.`;
  return roomProfile(t).office?'Menyediakan pekerjaan dan menghasilkan pendapatan saat posisi terisi.':'Melayani permintaan pelanggan. Pendapatan bergantung pada akses, utilitas, pekerja, serta layanan yang terjual.';
 }
 return roomEffects[t.id]??roomEffects[t.kind]??(t.kind==='utility'?'Fasilitas pendukung. Cek kebutuhan dan statusnya di Detail ruangan.':'');
}

export function openGuide(topic?:GuideTopic){
 const dialog=document.getElementById('guideDialog') as HTMLDialogElement;
 if(topic){
  for(const section of dialog.querySelectorAll<HTMLDetailsElement>('[data-guide-topic]')){
   section.open=section.dataset.guideTopic===topic;
  }
 }
 if(!dialog.open)dialog.showModal();
 if(topic)dialog.querySelector(`[data-guide-topic="${topic}"] summary`)?.scrollIntoView({block:'start'});
}

export function renderPlayerGuide(root:HTMLElement){
 root.replaceChildren();
 for(const [id,topic] of Object.entries(GUIDE_TOPICS)){
  const section=document.createElement('details');
  section.dataset.guideTopic=id;
  section.open=id==='start';
  const heading=document.createElement('summary');
  heading.textContent=topic.title;
  const list=document.createElement('ol');
  for(const step of topic.steps){
   const item=document.createElement('li');
   item.textContent=step;
   list.append(item);
  }
  section.append(heading,list);
  root.append(section);
 }
}
