# Plaza Tower — Final Release Candidate
Patch kumulatif Premium II. Kandidat beta tertutup, bukan rilis produksi terverifikasi. Ekstrak ke root proyek yang memiliki aset fondasi 01A; jangan hapus konfigurasi dan data lama.

## Perubahan
- Notifikasi akun privat di JSON server: konstruksi selesai/gagal, riset selesai, transfer masuk/keluar, kontribusi, proyek distrik selesai, dormansi/kebangkrutan, dan hasil moderasi. Maksimal 60 catatan per akun selama 30 hari. Status baca disimpan server; klik blok dan pesan UI bukan notifikasi server. Riwayat baru saja, tidak mengarang aktivitas lama. Mode lokal tetap menggunakan catatan sesi. Peringatan utilitas tetap kondisi saat ini, bukan notifikasi permanen.
- Kontributor proyek: daftar nama gedung, avatar, dan jumlah G per proyek. Hanya kontribusi setelah patch dicatat; dana proyek lama tetap utuh. Riwayat kontribusi tetap ada setelah reset, manfaat proyek tidak berubah. Tidak membuka saldo atau email.
- Percakapan publik distrik/global: menu Pusat → Percakapan, avatar, filter lingkup, bisukan, blokir lintas distrik, lapor dengan kategori. Tidak ada pesan privat. Pesan harus disetujui manusia sebelum terlihat publik. Antrean maksimum 100 pesan dunia, 3 per pengirim, 15 detik antar pengajuan, kedaluwarsa 24 jam. Maksimal 5 laporan/akun/jam dan 500 laporan belum selesai. Pesan dilaporkan segera disembunyikan untuk pelapor; moderator dapat menghapus secara global atau menutup laporan. Penyaringan dasar kontak/tautan bukan jaminan keselamatan. Pesan lama yang lolos pemeriksaan dasar dipindahkan ke antrean terbatas, bukan otomatis dipublikasikan. Pesan yang tidak lolos atau melebihi kapasitas tidak dipertahankan.
- Chat default OFF dan hanya aktif apabila PLAZA_CHAT_ENABLED=true serta secret moderator terpisah tersedia. Tidak ada keputusan otomatis berdasarkan laporan; moderator wajib menilai teks, nama tampilan, konteks, dan kontak terselubung. Jangan aktifkan sebelum ada moderator bertanggung jawab dan aturan komunitas. Belum ada sistem ban/suspensi, panel admin grafis, atau penjaminan keselamatan lengkap.
- Snapshot tanpa perubahan tidak menulis ulang row database. Heartbeat snapshot dibatasi sekali per menit per akun; status dorman dapat bergeser kurang dari satu menit. CAS masih menjaga mutasi; belum ada benchmark beban jaringan. Tidak mengubah ekonomi, avatar, geometri gedung, ataupun Open View.

## Pemasangan
1. Ctrl+C di Vite. Cadangkan proyek, ekstrak ZIP ke root yang sama, jangan timpa `.env.local` dengan rahasia lain.
2. `npm run check:assets`, `npm test`, `npm run build` (jika dependensi belum ada: `npm install`).
3. `node supabase/setup/sync-core.mjs`.
4. Pastikan CLI tertaut ke proyek benar. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`. Fungsi memvalidasi JWT pengguna sendiri lewat auth.getUser; Cron dan moderator mempunyai secret terpisah. Jangan menaruh secret server di VITE_*.
5. `npm run dev`, Ctrl+F5. Tidak ada migrasi SQL baru, tetapi migrasi dunia dan sinyal lama harus sudah terpasang.

## Moderasi (opsional, JANGAN diaktifkan dulu tanpa staf)
Gunakan rahasia acak minimal 32 karakter yang berbeda dari secret Cron. Simpan hanya di Edge Functions Secrets sebagai `PLAZA_MODERATOR_SECRET`. Di terminal moderator tepercaya, tetapkan variabel lingkungan `PLAZA_MODERATOR_URL` (Project URL HTTPS) dan `PLAZA_MODERATOR_SECRET` secara privat. Jangan masukkan ke Git, `.env.local` frontend, screenshot, atau log. Jalankan `node scripts/moderate.mjs moderationQueue` untuk melihat antrean/laporan. Gunakan `node scripts/moderate.mjs approveChat ID`, `rejectChat ID`, `removeChat ID`, atau `dismissReport ID` setelah peninjauan. Output berisi teks dan ID yang sensitif, jangan sebarkan. Uji dulu pada staging. Fitur ini memerlukan operator manusia; untuk mematikan pengiriman/publikasi ubah `PLAZA_CHAT_ENABLED` menjadi false. Tidak ada fitur DM.

## Pemeriksaan Cron dan Realtime
Gunakan `supabase/setup/check-release.sql` secara read-only. Pastikan world tidak dapat dibaca/ditulis client dan Realtime hanya menerbitkan metadata sinyal. Jika Cron belum ada, ikuti README-COMPLETE-BALANCE-RELEASE.md dan dokumentasi https://supabase.com/docs/guides/functions/schedule-functions. Jangan buat Cron duplikat. Tes dua browser: transfer dan pembangunan, lalu tutup semua browser dan periksa siklus hari virtual berjalan melalui Cron. Uji HTTP invokasi sukses, bukan hanya status SQL job.

## Cloudflare Pages
Gunakan GitHub dan Pages dengan framework preset None, build `npm run build`, output `dist`, root repo, Node 22 (`.node-version` sudah tersedia). Variabel build hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. Jangan commit `.env.local`, secret, atau node_modules. Pastikan aset fondasi ikut Git dan tidak melewati batas ukuran file hosting. Atur Supabase Auth Site URL dan Redirect URLs ke URL staging/produksi yang benar; uji registrasi dan konfirmasi email. Panduan: https://developers.cloudflare.com/pages/configuration/build-configuration/ .

## Batasan rilis
Model diuji secara offline; tidak ada deployment terhadap Supabase atau Cloudflare pengguna. Pengujian TypeScript dengan stub bukan pengujian runtime asli. Audit keamanan ini bukan pentest. Penyalahgunaan banyak akun dan farming modal awal belum diselesaikan; aturan ekonomi tidak diubah. Tes beban 50 akun, validasi SQL/RLS live, Cron, Realtime, login email, perangkat fisik, serta moderasi aktual wajib sebelum publikasi. Cadangkan database sebelum deployment; uji staging terlebih dahulu.

## Verifikasi pengemasan
- `npm test`: berhasil; 880 baris OK/PASS termasuk 39 pemeriksaan baru Final Release. Baris log tidak selalu sama dengan jumlah assertion unik.
- Pemeriksaan aset dengan fondasi lengkap: 275 ruangan, 454 referensi, 0 hilang. Aset visual pada patch identik dengan Premium II.
- TypeScript frontend lulus dengan stub. `npm run build` gagal pada TS2688 `vite/client` yang belum terinstal di lingkungan ini; jalankan build asli di VS Code.
- Chromium fixture 1280×800, 390×844, 844×390: notifikasi masuk, tandai baca pada model server, percakapan disetujui, kirim ke antrean tanpa tampil publik, daftar kontributor, tanpa error JS. Server dan Phaser stub; bukan tes jaringan atau browser runtime produksi.

Catatan Global Rivalry: opsi mode chat langsung dan daftar pesan terbaru untuk moderator tersedia pada patch berikutnya; baca README-GLOBAL-RIVALRY.md.
