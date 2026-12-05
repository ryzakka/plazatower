# Plaza Tower — Tower Renaissance

Patch kumulatif berdasarkan Competitive Season. Ekstrak ke proyek yang telah memiliki fondasi web/aset awal. Cadangkan folder proyek terlebih dahulu. Tidak berisi node_modules, .env atau kredensial.

## Fitur
- Bangun → Struktur → aktifkan kotak “Seret untuk membangun beberapa blok satu lantai”. Seret horizontal pada satu lantai (boleh dari kanan ke kiri), lepas untuk membuka konfirmasi biaya total dan jumlah pekerja. Seluruh blok harus kosong, berada dalam lahan dan mempunyai penyangga selesai. Tidak ada pembelian otomatis, pembangunan bertingkat tanpa penyangga, ataupun antrean. Matikan opsi untuk kembali menggeser kamera dengan satu jari. Dua jari membatalkan seleksi dan kembali ke gestur kamera.
- Server startBatch memvalidasi keseluruhan rentang, pekerja dan biaya persis sebelum mengubah saldo/proyek. Semua proyek mulai bersamaan; jika ada yang tidak valid, semuanya ditolak. Pekerja lokal digunakan dahulu, internasional hanya untuk kekurangan (online). Mode uji lokal tidak memakai pekerja internasional. Biaya dan durasi mengikuti aturan existing per blok.
- Konstruksi menampilkan persentase dan waktu tersisa pada gedung; tekstur papan/terpal mengikuti fase pekerjaan. Sprite pekerja generik bersifat dekoratif, tanpa tambahan pekerja ekonomi.
- NPC staf visual pada usaha aktif dengan staf menurut laporan terakhir (maksimal 20 representasi); NPC dapat menuju fasilitas relaksasi aktif pada siang hari. Sprite asli tetap digunakan. Tidak ada antrean, simulasi staf individual, atau perubahan transaksi/kapasitas. Animasi lift, eskalator dan efek peningkatan lama dipertahankan.
- Tombol ⋯ → pemeriksaan Laba ruangan dan Keterisian / permintaan. Laba = pendapatan dikurangi biaya langsung ruangan pada laporan harian terakhir, sebelum biaya bersama dan pajak. Keterisian = penghuni/kapasitas hunian, pekerja/tempat kerja untuk kantor, transaksi/kapasitas harian usaha. Tanda ? berarti belum ada data; warna sesuai nilai. Menu pemeriksaan menutup otomatis sesudah memilih mode.
- Nama lantai yang sudah dibuat di Kelola terlihat di Peta lantai. Detail ruangan mempunyai tombol menuju lokasi ruangan.
- Tidak mengubah aset gambar, kompetisi, kurs, saldo awal atau formula ekonomi.

## Instalasi
Hentikan Vite, cadangkan proyek, ekstrak patch ke root proyek. Jalankan:
```
npm run check:assets
npm test
npm run build
node supabase/setup/sync-core.mjs
npx supabase functions deploy plaza-world --no-verify-jwt --use-api
npm run dev
```
Gunakan backend dari patch ini untuk startBatch. Tidak ada SQL baru. Pengaturan autentikasi server sendiri tetap dipertahankan oleh fungsi yang sudah ada; perintah deploy sama seperti versi sebelumnya. Jangan memasukkan service role key atau rahasia server ke frontend. Refresh Ctrl+F5.

## Validasi dan batasan
997 baris OK/PASS tes model (28 baru). Pemeriksaan TypeScript menggunakan deklarasi stub Phaser/Supabase; 454 referensi aset ditemukan pada gabungan fondasi dan patch. Uji DOM Chromium pada 1280×800, 390×844, 844×390, 320×640 memakai stub Phaser dan simulasi server, memanggil handler dialog secara langsung, menguji konfirmasi dan komit batch serta pilihan pemeriksaan. Belum menguji drag fisik, animasi renderer Phaser asli, perangkat ponsel fisik, maupun Supabase produksi. Build Vite asli berhenti karena vite/client tidak terpasang pada lingkungan pengemasan. Uji di komputer proyek sebelum publikasi. Uji seret horizontal pada lantai dengan penyangga lengkap, periksa biaya sebelum konfirmasi dan proyek setelah refresh; lalu uji rentang tidak valid, pinch dan pembatalan. Tidak ada data pengguna yang diubah di server dari lingkungan pengemasan ini.
