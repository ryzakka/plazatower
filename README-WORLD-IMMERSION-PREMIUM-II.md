# Plaza Tower — World Immersion Premium II
Patch kumulatif dari Premium I; ekstrak ke root proyek yang memiliki paket fondasi. Pertahankan seluruh aset asli dan database.

## Living Atmosphere
- `src/atmosphere.ts` menyatukan palet visual Gedung/Distrik, interpolasi 24 jam (pagi, siang, senja, malam), posisi matahari/bulan, tint tekstur, intensitas cahaya lampu dan awan. Waktu virtual dan aturan buka/tutup usaha tidak diubah. CSS variabel disegarkan dari jam ekonomi tanpa membangun ulang seluruh tampilan. Efek pencahayaan sederhana, bukan simulasi bayangan fisik.
- Visual ruangan tertutup/nonaktif tetap diredupkan. Lampu dekoratif tidak menggunakan utilitas atau memengaruhi ekonomi.
## Premium Globe
- Lima tekstur pulau 288x240 dibuat ulang secara prosedural: pantai bertingkat, air dangkal, pegunungan, sungai/danau, vegetasi, lahan plaza. Palet dan geografi berbeda tetapi tidak memberikan keunggulan ekonomi. Logo asli tetap identik. Ocean Canvas mendapat gradasi radial dan riak, efek kilau CSS dapat berhenti dengan reduced motion. Peta tidak menampilkan lokasi nyata.
- Miniatur hanya dari gedung aktif, jarak antargedung, tinggi relatif yang dibatasi; distrik kosong tidak memiliki gedung rekaan pada pulau. Landmark hanya bila selesai dari data publik. Profil wilayah lainnya tidak mengungkap interior.
## Living District dan Seamless World 2.0
- Tombol Alun-alun melompat ke tiga proyek bersama; penanda juara musim terakhir berdasarkan data yang tersedia. Tampilan landmark tetap memakai renderer tahap proyek yang ada, diperbesar, belum aset landmark baru.
- Saat pertama masuk distrik, pusatkan pada gedung sendiri. Pindah ke globe dan kembali mempertahankan posisi scroll distrik; kembali ke Gedung mempertahankan kamera sebelumnya, tombol L1/home masih tersedia. Zoom distrik mempertahankan perkiraan pusat viewport. Transisi zoom/fade 420ms, mengikuti prefers-reduced-motion; bukan satu kamera kontinu.
- Open View dan foto profil Premium I dipertahankan. Tidak ada fitur ekonomi baru, penambahan profil NPC, atau perubahan data server.
## Pemasangan
1. Hentikan Vite (Ctrl+C), cadangkan proyek, ekstrak ZIP ke root dan izinkan penggantian.
2. `npm run check:assets`
3. `npm run build`
4. `npm run dev`; Ctrl+F5.
Jika backend Premium I SUDAH terpasang, tidak perlu deploy atau SQL. Jika belum memasang Premium I, lakukan `node supabase/setup/sync-core.mjs` dan `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` sebelum menguji profil online; server tetap memvalidasi token via auth.getUser. Tidak perlu migrasi SQL.
## Verifikasi dan batasan
- npm test berhasil, 786 baris OK/PASS; 12 pemeriksaan baru atmosfer/komposisi/miniatur. Angka adalah baris log, bukan jumlah assertion unik.
- TypeScript frontend lulus dengan stub Phaser/Supabase. Build penuh gagal pada tipe `vite/client` yang belum terpasang di lingkungan ini. Belum menguji rendering Phaser asli atau Supabase produksi.
- 454 referensi aset diperiksa dengan paket fondasi lengkap, 0 hilang. 20 berkas backend, 40 berkas profil (sumber dan versi tampilan), 10 logo/ikon distrik sama byte dengan Premium I.
- Chromium fixture (model server simulasi dan stub Phaser) pada 1280x800, 390x844, 844x390: pilihan lima wilayah, atmosfer siang/malam, akses plaza, pemulihan scroll distrik, tombol Gedung saya dan kembali ke Gedung berhasil. Tangkapan layar adalah fixture, bukan data akun asli. Pulau dan lingkungan tetap prosedural; belum identik dengan konsep pixel art artistik. Transisi visual masih antar-renderer.
