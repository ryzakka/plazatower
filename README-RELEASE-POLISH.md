# Plaza Tower — Release Polish (beta)

Patch kumulatif di atas Complete Balance & Release. Fokus: kontrol kamera, navigasi lantai, loading dan pemeriksaan aset. Tidak mengubah ekonomi, harga, progres, database, maupun kode Edge Function. Backend Complete Balance & Release harus sudah terpasang agar frontend dan backend tetap seversi. Tidak perlu migrasi atau deploy ulang khusus untuk patch ini.

## Pemasangan
1. Hentikan Vite (Ctrl+C). Cadangkan proyek. Ekstrak ZIP ke root Plaza Tower, izinkan penggantian berkas. Pertahankan `.env.local`, `public/assets` asli, dan simpanan server. Patch bukan proyek standalone: aset fondasi 01A diperlukan.
2. Jika dependensi belum tersedia, `npm install`.
3. `npm run check:assets` — memeriksa jalur katalog, UI statis, dan daftar tekstur dinamis yang ditentukan di skrip. Tidak mengubah file ataupun database. Gagal bila menemukan referensi yang tidak ada/kosong. Bukan pemeriksaan seluruh path dinamis atau validasi dimensi/render.
4. `npm run build`, lalu `npm run dev`. Ctrl+F5 di browser.
5. Uji desktop dan perangkat sentuh sungguhan. `npm test` opsional.

## Perubahan
- Pointer Events untuk mouse, stylus, dan sentuh. Seret satu jari untuk pan, dua jari untuk pan + pinch zoom dengan pusat kedua jari sebagai jangkar. Ketukan ringan masih membuka pilihan blok/konfirmasi; drag, pinch, pembatalan pointer, dan blur tidak dianggap ketukan. Capture pointer menjaga drag ketika pointer keluar kanvas. Pinch hanya mengubah zoom Gedung; perpindahan skala via tombol atau zoom roda/tombol sesuai mekanisme sebelumnya.
- Tombol Lantai di kontrol kamera, ikon asli tambah lantai dari Jilid 5. Peta L50 hingga B5, jumlah blok terbangun per lantai, miniatur blok hijau, label proyek aktif, serta lompat ke lantai mana pun termasuk yang kosong. Peta merepresentasikan snapshot bangunan saat dibuka.
- Loading screen dengan logo dan bingkai aset asli, progres loader Phaser, jumlah serta hingga delapan ID aset yang gagal dimuat, dan tombol lanjut secara terbatas jika ada kegagalan. Progres mengukur pemuatan oleh Phaser, bukan keseluruhan koneksi server. Jika aplikasi gagal sebelum scene dibuat, periksa Console/build; layar ini bukan pemulihan error JavaScript menyeluruh.
- Panduan baca diperbarui untuk kontrol sentuh dan navigasi lantai.

## Hasil pengujian lingkungan pengemasan
- `npm test` dijalankan dengan TypeScript global yang ditautkan sementara sebagai dependensi lokal: exit 0, 711 baris OK (13 baru terkait gesture). Link sementara tidak disertakan dalam ZIP.
- `npm run check:assets` dengan gabungan aset fondasi dan patch: 275 katalog, 376 referensi diperiksa, 0 hilang/kosong. Ini bukan angka jumlah seluruh aset yang dipakai runtime.
- TypeScript frontend lulus menggunakan stub tipe Phaser/Supabase, bukan dependensi asli.
- Chromium, komponen DOM dengan stub Phaser/Supabase: 1280×800, 390×844, 844×390; 55 baris lantai, buka/tutup, pilih L50 dan B5, tanpa pageerror. Tidak menguji pergerakan kamera nyata atau preloader nyata. Server localhost diblokir oleh lingkungan, fixture diuji dengan set_content.
- Instalasi npm offline gagal karena SDK Supabase tidak ada di cache; build Vite dengan dependensi asli tidak dilakukan. Tidak ada tindakan pada Supabase atau Cloudflare live.

## Sebelum rilis beta
Lanjutkan daftar pemeriksaan di README-COMPLETE-BALANCE-RELEASE.md. Prioritas: build asli, uji pinch sungguhan, uji dua akun, Realtime, Cron, dan uji beban staging. Jangan aktifkan chat publik sebelum moderasi siap. Paket ini tidak menambahkan landmark artistik baru atau mengubah tema gedung; fokus pada keterpakaian dan diagnostik, bukan penambahan sistem gameplay baru.
