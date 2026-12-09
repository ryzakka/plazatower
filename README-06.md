# Plaza Tower — Paket 06 (beta)

Pembaruan kumulatif kode 04–06. Memerlukan folder aset dan dependensi dari Paket 01A. Tidak ada aset lama yang diganti atau data online/lokal yang sengaja dihapus. Versi ini mengakhiri rencana enam paket awal, **bukan rilis produksi yang sudah teruji**.

## 1. Pasang dan jalankan

1. Cadangkan folder Plaza Tower; hentikan Vite dengan Ctrl+C. Ekstrak patch ke root proyek, sejajar `package.json`. Timpa berkas yang sama. Jangan hapus `.env.local`, `public/assets`, `node_modules` atau tabel Supabase.
2. `npm run build` lalu `npm run dev`. Tidak ada paket npm baru. Jika build gagal, jangan deploy; periksa pesan terminal terlebih dahulu.
3. Buka localhost. Menu utama tampil pada awal sesi lokal; pilih Lanjutkan permainan, Dunia Online, atau Panduan baca. Tombol Menu membuka kembali layar awal. Sesi online yang sudah tersimpan langsung memakai sinkronisasi lama.
4. Uji toolbar Bangun/Pasar/Kelola/Prestasi/Online, HUD, katalog, kamera, rotasi/resize layar, dan dialog. Mode potret: panel bangun mula-mula dilipat, toolbar di bawah, HUD dapat digulir secara horizontal. Desktop: panel bangun di kiri, toolbar di bawah. B dan V menjadi pintasan, tombol layar tetap tersedia. Aset asli dipakai untuk tombol menu, logo, HUD, toolbar dan lencana. Warna panel HTML disesuaikan dengan aset. Tidak ada tutorial interaktif atau hadiah tutorial.

## 2. Pembaruan Supabase

Jika Edge Function dari Paket 05 sudah terpasang, **tidak perlu menjalankan migrasi database ulang**. Di terminal dari root proyek:

```powershell
node supabase/setup/sync-core.mjs
npx supabase functions deploy plaza-world --no-verify-jwt --use-api
```

Jika CLI belum login/link, ikuti README-04.md. Fungsi tetap memverifikasi sesi pengguna dengan `admin.auth.getUser` dan cron memakai secret sendiri. Jangan taruh service role atau secret di frontend. Claim online ditangani server, bukan browser. Field pencapaian JSON akan dibuat secara kompatibel saat server memproses state lama. Jika fungsi belum diperbarui, menu baru dapat terlihat tetapi klaim online tidak bekerja.

Cek login, pilihan distrik, reload, lalu klaim pencapaian pada gedung yang memenuhi syarat. Cek ulang saldo dan status klaim dari browser kedua. Jika login gagal, lihat Edge Function Logs dan pastikan fungsi yang baru sudah di-deploy. Jika Cron belum dipasang, ikuti README-04.md bagian Cron; tanpa cron ekonomi seluruh distrik tidak berjalan terjadwal ketika semua pemain offline.

## 3. Pencapaian

Delapan pencapaian awal: 6 struktur, lantai 5, 12 ruangan, 50 penghuni, 5 ruangan bintang tiga, 10.000 L pajak, 5 tingkat/pembukaan penelitian, 500 G kontribusi proyek. Hadiah L/G dan ambang sementara di `src/achievements.ts`. Pencapaian yang telah terdeteksi bersifat permanen untuk kepemilikan gedung tersebut; hadiah harus diklaim manual satu per satu dan tidak dapat diklaim ulang dalam gedung sama. Reset lokal dan mulai ulang online membuang pencapaian beserta progres gedung. Tidak mengubah hasil ekonomi pemain lain secara langsung. Pencapaian riset dan kontribusi memerlukan mode online. Pencapaian sebelum pemasangan hanya bisa dikenali dari keadaan/data yang masih tersedia. Belum ada proteksi menyeluruh terhadap eksploit reset/transfer berulang, karena modal awal dan ekonomi beta memerlukan audit tersendiri.

## 4. Cloudflare Pages (setelah lolos pengujian lokal)

- Gunakan repo GitHub yang berisi proyek pada root. Pastikan `.env.local`, `.env`, `node_modules`, `dist`, token CLI, secret key, service role key, kata sandi, dan secret cron tidak masuk commit. Jangan push sebelum memeriksa `git status` dan `.gitignore`.
- Buat proyek Pages dari Git repo. Build command `npm run build`, output directory `dist`, root directory root repo (kosong/default). Jika diminta preset gunakan None. Tetapkan `NODE_VERSION=22` (gunakan Node 22.12+ atau 24 yang kompatibel; jangan gunakan default lama). Build command memakai TypeScript strict dan Vite.
- Set variabel build `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` sesuai `.env.local` (hanya URL dan publishable key). Jangan isi service role/secret pada variabel VITE_. Deploy ulang jika variabel diubah.
- Setelah mendapat URL Pages, Supabase Auth → URL Configuration: isi Site URL sesuai URL produksi dan tambahkan redirect URL persis untuk localhost yang digunakan saat pengembangan serta URL produksi. Fitur Lupa sandi memakai URL tempat gim dibuka sebagai tujuan tautan email. Tambahkan URL pratinjau secara eksplisit jika ingin menguji pemulihan di sana. Jangan memakai wildcard luas pada produksi. Uji daftar, konfirmasi email, login, keluar, dan reload melalui HTTPS.
- Supabase backend dan Cron harus aktif sendiri. Cloudflare hanya meng-host frontend, bukan menggantikan server ekonomi. Jangan menghapus database/cron ketika deploy frontend. Uji dengan akun testing dan sebelum membuka akses publik.

Dokumentasi: https://developers.cloudflare.com/pages/configuration/build-configuration/ ; https://developers.cloudflare.com/pages/configuration/build-image/ ; https://supabase.com/docs/guides/auth/redirect-urls

## 5. Status beta dan keputusan sementara

- 328 pemeriksaan model lulus (309 sebelumnya + 19 pencapaian/beta). TypeScript strict model dan frontend dengan stub dependensi Phaser/Supabase lulus. Referensi ID HTML dan aset UI diperiksa. Tidak ada pengujian Vite runtime sebenarnya, browser, perangkat fisik, proyek Supabase live, Cron atau beban 50 pemain di lingkungan pengemasan. Uji `npm run build` dengan dependensi asli tetap wajib.
- Optimasi terbatas: teks jam tidak ditulis ulang tiap frame, panel pembangunan lebih ringkas; model storage satu row CAS, polling 15 detik, pemuatan aset dan perhitungan global masih seperti Paket 05. Belum melakukan profiling FPS, memori atau benchmark jaringan. WebSocket Realtime belum diterapkan.
- Percakapan publik sementara ditutup secara default di fungsi Paket 06 sebagai tindakan beta karena moderator, alat blokir akun dan penanganan laporan belum lengkap. Backend lama tidak otomatis berubah sampai deploy ulang. Mekanisme chat distrik/global yang lama dipertahankan dalam kode, tetapi belum layak dibuka untuk publik. 
- Rumus ekonomi, harga, penelitian, proyek, prestasi, nama distrik, peringkat, jam operasi dan parameter visual masih beta. Siklus musim belum direkonstruksi bila cron tertinggal; visual bangunan terbengkalai belum selesai. Uji keamanan/privasi, audit ekonomi, moderasi, reset, lintas perangkat dan load test sebelum rilis. Jangan menyatakan kesiapan produksi berdasarkan jumlah paket atau jumlah tes model saja.
