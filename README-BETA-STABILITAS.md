# Plaza Tower — Beta: stabilitas 01

Patch kumulatif berdasarkan 06 AKBAR, bukan paket fondasi baru. Aset asli dan simpanan dipertahankan. Tidak ada perubahan aturan ekonomi, format simpanan, SQL migrasi, atau kode Edge Function dibanding AKBAR. Jika AKBAR sudah terpasang sepenuhnya, tidak perlu redeploy backend untuk patch ini.

## Perubahan
- Countdown dan progress konstruksi memperbarui elemen DOM yang sama. Tombol Batal tidak lagi dibuat ulang setiap detik kecuali daftar proyek atau status kebangkrutan berubah.
- Snapshot berkala tidak lagi mengganti seluruh isi dialog Online ketika status keanggotaan tidak berubah. Draf identitas, transfer dan penelitian tidak dihapus oleh polling; data panel tersebut diperbarui saat dibuka ulang atau ketika menekan Segarkan data. Perubahan status keanggotaan tetap memperbarui dialog.
- Respons HTTP/JSON diperiksa dan pesan gagal menampilkan status HTTP jika tersedia. Fetch mempunyai batas waktu 20 detik; aksi yang hasilnya belum pasti tidak diulang otomatis. Jika koneksi putus saat transaksi, segarkan data dan periksa saldo/proyek sebelum mengulang. Ini bukan jaminan idempotensi lintas reload.
- Aksi yang ditekan selama sinkronisasi tidak lagi ditolak diam-diam. Pengunduran diri yang gagal tidak memuat ulang halaman.

## Pemasangan
1. Hentikan Vite (Ctrl+C), cadangkan folder proyek.
2. Ekstrak ke root proyek yang sama, timpa berkas patch, pertahankan public/assets, .env.local, package.json, tsconfig.json dan node_modules.
3. `npm run build`, lalu `npm run dev`, kemudian Ctrl+F5 di browser.
4. Jika belum memasang backend AKBAR, ikuti README-06-AKBAR.md (migrasi sinyal Realtime dan deploy fungsi); jika sudah, tidak perlu SQL atau deploy ulang.

## Pemeriksaan beta secara berurutan
- Build: pastikan exit code 0. Jangan lanjut deployment bila build gagal.
- Login: masuk, refresh halaman, cek identitas gedung dan saldo tetap sama.
- Konstruksi: pasang tangga/eskalator berurutan, isi ruangan belakangnya, mulai proyek baru, uji tombol Batal hanya pada proyek uji yang siap dibatalkan (biaya tidak kembali).
- Dialog Online: ketik nominal transfer atau nama gedung uji tanpa mengirim; tunggu lebih dari 30 detik dan pastikan isian tetap. Segarkan data secara manual sebelum transaksi. Perubahan status dapat mengganti dialog.
- Koneksi: putuskan jaringan saat tidak melakukan transaksi, cek pesan gagal dan pemulihan. Jangan sengaja memutus jaringan saat transaksi pada data asli.
- Cron: jalankan SQL baca-saja di `supabase/setup/check-beta.sql` per bagian. Jika tabel sinyal atau cron belum ada, selesaikan pemasangan AKBAR. Pastikan hanya satu job aktif, lihat log Edge Function dan uji hari virtual saat semua browser ditutup. Status sukses pada cron hanya membuktikan jadwal berjalan, bukan respons HTTP sukses.
- Dua browser: uji dengan dua akun uji yang sah. Aturan distrik harus tetap berlaku. Periksa transaksi lintas gedung dan Realtime; status kanal tersambung saja belum membuktikan delivery.
- UI: cek layar potret, landscape dan desktop, siang/malam. Catat tangkapan layar dan masalah spesifik.

## Batas verifikasi
Seluruh suite model lama dijalankan ulang, termasuk 396 pemeriksaan yang tercatat pada AKBAR, ditambah 13 pemeriksaan parser/protokol jaringan. TypeScript frontend diperiksa dengan stub Phaser/Supabase. Belum dilakukan build Vite dengan dependensi asli, uji browser, pengujian langsung Supabase, pengujian beban atau deployment Cloudflare. Pengujian DOM dan timeout aktual masih diperlukan. Patch ini tidak mengubah penyeimbangan ekonomi, visual, moderasi atau arsitektur penyimpanan satu row. Jangan membuka rilis publik sebelum uji beta, privasi dan beban selesai.
