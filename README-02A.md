# Plaza Tower 02A — Konstruksi dan saldo lokal
Patch kumulatif kode untuk proyek 01C (juga menyertakan katalog dan model 01C). Ekstrak langsung ke folder proyek yang sama. Jangan hapus public/assets, package.json, node_modules, atau .env. Hentikan Vite, jalankan npm run build lalu npm run dev. Tidak ada dependensi baru.

## Mekanisme
- Modal awal uji: 100.000 L, 6 blok, gedung kosong. Gedung lokal 01B/01C yang valid dimigrasi tanpa biaya retrospektif; simpanan lama tidak ditimpa. Simpanan baru memakai kunci plazatower.02a.local.v2. Reset uji menghapus progres 02A dan mengembalikan modal uji.
- Struktur permanen, harus memiliki penopang selesai. Ruangan memerlukan seluruh struktur selesai; reservasi proyek mencegah tumpang tindih. Proyek tidak mengaktifkan ruang/akses sampai selesai. Pembangunan paralel tanpa antrean, pembayaran di awal, pembatalan tanpa refund dan pekerja dilepas.
- 10 pekerja lokal untuk simulasi satu pemain; maksimal 2 pekerja per blok tapak, termasuk dua lantai untuk tangga/eskalator. Masukkan jumlah pekerja; jumlah dibatasi oleh ukuran proyek, tercantum di dialog. Pekerja lebih banyak mempercepat pembangunan tetapi lebih mahal. Biaya dan durasi ditampilkan sebelum konfirmasi.
- Pembelian beberapa blok lahan sekaligus. Harga blok 7–13 linear (2.000–8.000 L); 14–20 eksponensial (faktor 1,5). Pembelian lahan tidak membangun struktur.
- Proyek memakai waktu selesai absolut; jika halaman ditutup, penyelesaian dihitung ketika dibuka kembali. Bukan proses server yang berjalan selama offline.
- Semua nilai ekonomi awal sementara terdapat dalam src/construction.ts. Belum ada pemasukan, penduduk, upah operasi, pajak, penelitian, Mata Uang Global, pekerja internasional, atau Supabase. Karena belum ada pemasukan, saldo uji dapat habis; Reset uji tersedia, menghapus gedung dan proyek 02A setelah konfirmasi.
- Simulasi lokal ini bukan aman untuk multiplayer: jam perangkat dan localStorage dapat diubah; jangan deploy sebagai ekonomi produksi. Hindari membuka beberapa tab sekaligus. Pool pekerja distrik dan transaksi otoritatif akan dipindahkan ke server.

## Pengujian
TypeScript strict untuk model pembangunan/katalog/konstruksi dan kedua berkas pengujian berhasil dikompilasi dan dijalankan dengan Node. Pemeriksaan sintaks main.ts serta ID HTML lulus. Build Vite/Phaser dengan dependensi aktual dan tampilan browser belum diuji di lingkungan ini. Jalankan npm run build di VS Code.
