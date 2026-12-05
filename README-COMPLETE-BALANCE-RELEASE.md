# Plaza Tower — Complete Balance & Release (release candidate)

Patch kumulatif atas Complete Experience. Ini kandidat beta, bukan rilis produksi yang sudah terverifikasi. Aset fondasi 01A tetap wajib ada pada proyek. Jangan hapus `.env.local`, `public/assets`, database atau simpanan lama.

## Isi patch
- Jaringan akses lift/eskalator menggunakan penelusuran inkremental selama alokasi listrik; urutan alokasi, rute dan kapasitas tetap. Kasus kebutuhan kebersihan/keamanan nol tidak lagi terkena penalti palsu.
- Validasi koordinat sebelum iterasi tapak konstruksi, termasuk bilangan ekstrem dan ID ruangan tidak dikenal. JSON rusak mendapat respons 400.
- Kuota transfer musiman dipertahankan pada akun ketika mengundurkan diri/keanggotaan berakhir, agar reset gedung tidak mengisi ulang kuota. Penghasilan acuan dan kuota musim dipertahankan, bukan saldo, riset, gedung atau pencapaian. Catatan akun baru menggunakan properti opsional di JSON yang sama; tidak ada migrasi SQL baru. Kuota yang sudah disalahgunakan sebelum patch tidak dapat direkonstruksi.
- Catatan ID tindakan lintas reset selama jendela retry terbatas (24 jam sejak aktivitas ledger terakhir, 128 ID per akun), mengurangi risiko tindakan lama diterapkan ulang. Klien masih meminta ID baru untuk klik baru; ini bukan jaminan exactly-once terhadap klik ulang manual.
- Skrip pengujian model dan simulasi, audit SQL read-only, header keamanan dasar Cloudflare Pages, serta panduan rilis.

## Pasang
1. Ctrl+C pada terminal Vite, cadangkan folder proyek. Ekstrak ZIP ke root proyek yang sama. Jangan menghapus aset atau konfigurasi sendiri.
2. `npm run build` (jika dependensi belum tersedia: `npm install`).
3. `npm test` dan `npm run test:balance` (opsional untuk reproduksi hasil model).
4. `node supabase/setup/sync-core.mjs`
5. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` (project CLI harus sudah tertaut benar; autentikasi pengguna diverifikasi dalam fungsi, Cron memakai secret terpisah).
6. `npm run dev`, Ctrl+F5, uji mode online. Tidak ada SQL migrasi baru; jika migrasi 0001 atau 0002 belum terpasang, ikuti petunjuk paket sebelumnya. Jangan mengulang migrasi untuk mereset data.

## Hasil model
Lihat `BALANCE-RESULTS.json`. Lima skenario ekonomi, hingga 1.008 hari virtual (= 7 hari nyata), dihitung setelah membayar konstruksi tata letak tetap di muka. Tidak ada investasi ulang, perubahan harga, waktu pembangunan yang disimulasikan bersamaan dengan ekonomi, atau keputusan pemain lain selama percobaan. Skenario usaha tanpa populasi berhenti pada kebangkrutan. Skenario 50 pemain menggunakan lima distrik masing-masing 10 anggota, 144 hari virtual, fixture sederhana, tanpa jaringan. Bukan pengujian beban HTTP atau Postgres. Simulasi bukan prakiraan perkembangan akun Anda.

Stress test model sintetis: 1.100 blok, 710 ruangan (termasuk 330 lift). Median tujuh pengulangan setelah pemanasan: 126,75 ms sebelum patch; 8,44 ms sesudah patch pada lingkungan pengujian ini. Akses 1.100 blok dan listrik transport 990 unit pada kedua versi. Bukan FPS atau benchmark peramban. Seluruh skrip unit/model berhasil keluar dengan status nol (698 baris OK; beberapa skrip menggunakan format keluaran lain). Seluruh 275 jalur aset katalog ditemukan di gabungan fondasi dan patch. TypeScript frontend diperiksa dengan stub. Build Vite asli tidak diuji: cache npm tidak berisi SDK Supabase. Parameter harga dan laba tidak diseimbangkan ulang secara sewenang-wenang dari sampel terbatas ini.

## Cron: ekonomi tanpa pemain online
Jika sudah terpasang, jangan buat job baru. Jalankan SELECT dari `supabase/setup/check-release.sql` satu per satu. Cek bahwa tabel dunia privat tidak dapat dibaca/ditulis oleh anon/authenticated, dan hanya tabel sinyal yang dipublikasikan. Cek Cron serta status HTTP invokasi Edge Function. Jika belum ada Cron:
1. Aktifkan `pg_cron`, `pg_net` pada Supabase. Buat rahasia acak panjang (contoh PowerShell: `[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')`). Simpan nilai sama di Edge Functions → Secrets dengan nama `PLAZA_CRON_SECRET` dan di Vault dengan nama `plaza_cron_secret`. Jangan kirim ke chat atau commit.
2. Di Vault, simpan Project URL sebagai `plaza_url` (tanpa slash penutup). Nilai ini bukan kata sandi.
3. Jalankan `supabase/setup/cron.sql` di SQL Editor. Job `plaza-world-minute` memanggil tick setiap menit. Jika gateway meminta API key, gunakan key server tersimpan di Vault sesuai dokumentasi Supabase; jangan masukkan ke frontend. Cek log invokasi HTTP 200, bukan hanya status job SQL. Tutup semua browser uji, lalu cek bahwa laporan hari virtual maju setelah satu batas 10 menit. Jangan mengubah waktu browser untuk menguji server.
4. Panduan resmi: https://supabase.com/docs/guides/functions/schedule-functions dan https://supabase.com/docs/guides/cron/quickstart .

## Checklist sebelum publikasi
- Build dengan dependensi nyata, uji desktop/ponsel, tes satu dan dua akun aktif (saldo, transfer, konstruksi, reset kuota, penelitian, konversi, refresh/reconnect).
- Jalankan SQL diagnostik. Pastikan RLS aktif, world tidak terbuka, signal read-only untuk authenticated. Uji penolakan POST tanpa autentikasi, serta tindakan tanpa izin. Jangan menampilkan secret di screenshot.
- Uji Cron dan Realtime dari dua browser. Uji 50 koneksi nyata di lingkungan staging sebelum membuka kapasitas penuh; simpanan satu row CAS masih berpotensi contention. Jangan memakai data produksi untuk uji destruktif.
- Chat publik tetap nonaktif (`PLAZA_CHAT_ENABLED` tidak diset true). Blokir/bisukan/report dasar bukan pengganti moderasi. Belum ada panel peninjauan moderator lengkap, rate limit global, perlindungan penuh multi-akun dan pemanfaatan modal awal untuk donasi/transfer. Perbaikan kuota hanya mencegah isi ulang dalam akun yang sama dan musim yang sama.
- Periksa ekonomi jangka panjang dengan pemain nyata. Skenario yang menguntungkan belum berarti balance sempurna. Uji perbedaan fasilitas, harga, kepuasan dan distribusi utilitas pada berbagai ukuran gedung.
- Cloudflare Pages: import repo melalui GitHub, preset None, build `npm run build`, output `dist`, root repo, `NODE_VERSION=22`, variabel build `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. Hanya publishable key di frontend. Periksa `git status`, jangan commit `.env.local` atau secret. Aset fondasi harus ikut dalam repositori (perhatikan batas file host). Setelah URL diperoleh, sesuaikan Supabase Auth Site URL dan Redirect URLs untuk domain yang benar. Gunakan URL preview/staging terlebih dahulu. Dokumentasi: https://developers.cloudflare.com/pages/configuration/build-configuration/ .

Tidak ada tindakan terhadap Supabase atau Cloudflare live dari pengemasan ini. SQL diagnostik belum dijalankan terhadap database pengguna. Tidak ada klaim siap rilis sampai pemeriksaan nyata selesai.
