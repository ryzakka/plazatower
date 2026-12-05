# Plaza Tower — Complete Interface

Patch kumulatif berdasarkan Complete Facilities & Multiplayer. Ekstrak ke root proyek yang sudah memiliki dependensi dan seluruh aset fondasi; jangan menghapus `public/assets`, `node_modules`, `.env.local`, atau progres. Patch bukan proyek mandiri.

## Pemasangan
1. Hentikan Vite (`Ctrl+C`), cadangkan proyek, ekstrak ZIP dan izinkan penggantian.
2. `npm run build`
3. `npm run dev`
4. Muat ulang browser dengan Ctrl+F5.

Tidak ada perubahan berkas backend maupun migrasi dibanding Complete Facilities. Jika backend itu belum dipasang, ikuti README-COMPLETE-FACILITIES.md terlebih dahulu (`node supabase/setup/sync-core.mjs`, kemudian `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`). Migrasi sebelumnya tetap diperlukan jika belum dipasang. Jangan reset database.

## Antarmuka
- Pusat kendali dengan 10 akses berikon: penelitian, proyek distrik, bursa, profil & statistik, pasar, transfer, tetangga, notifikasi, manajemen, dan akun online.
- Halaman layanan tersendiri dengan tab penelitian, proyek, tetangga & keamanan, transfer. Akun online tetap menangani autentikasi, identitas, status keanggotaan dan sesi. Memilih layanan online saat belum masuk akan membawa pemain ke login, kemudian layanan yang dipilih setelah akun aktif.
- Pasar, Bursa dan Profil & Statistik berada dalam tiga tampilan terpisah, menggunakan perhitungan ekonomi yang sama. Tombol kembali membuka Pusat kendali. Konversi mengirim kutipan yang dilihat pemain untuk validasi server.
- Riset mempertahankan pencarian dan filter saat penyegaran manual. Panel layanan menampilkan waktu data terakhir; gunakan Segarkan untuk menghindari perubahan formulir oleh polling. Tidak ada sistem riset offline baru.
- Pusat notifikasi menyajikan status utilitas, konstruksi, saldo negatif dan aktivitas yang diterima sesi. Maksimum 40 catatan lokal sementara; tandai dibaca, hilang saat reload, dipisahkan antara mode lokal dan akun aktif. Bukan inbox server, bukan chat, bukan riwayat offline.
- Katalog dapat memfilter hanya ruangan yang tersedia; kategori operasional ditampilkan. Klik kartu terkunci untuk masuk ke penelitian.
- Layar utama, form masuk, tata letak desktop/potret, dan tombol kembali menggunakan gambar UI asli. Tidak ada perubahan terhadap aturan permainan.

## Pengujian
- 718 baris pemeriksaan model (OK/PASS) dari seluruh test suite sebelumnya lulus.
- TypeScript strict dengan stub Phaser/Supabase lulus. Build Vite dengan dependensi sebenarnya belum dilakukan.
- 28 referensi aset dari HTML/CSS baru dan ikon terpilih diverifikasi dalam ZIP dasar/kumulatif.
- Uji Chromium terisolasi pada 1280×800 dan 390×844 dengan Phaser stub dan backend fixture yang menjalankan model dunia. Alur Pusat, Bursa, Statistik, Pasar, login simulasi, riset, filter tersimpan, proyek, transfer, tetangga, notifikasi dan filter katalog berhasil tanpa exception. Bukan uji autentikasi atau multiplayer produksi; dunia Phaser tidak dirender dalam fixture.
- Semua berkas dalam supabase/ identik byte-per-byte dengan paket Complete Facilities.
- Percakapan publik tetap dinonaktifkan secara default. Moderasi penuh, uji keamanan, Cron/Reatime produksi, balancing jangka panjang, build dan uji beban masih harus diverifikasi.
