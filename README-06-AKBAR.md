# Plaza Tower — 06 AKBAR (beta kumulatif)

Paket ini melanjutkan 06B dan menyatukan pekerjaan prioritas visual, analisis ekonomi, distrik/globe, konektivitas server, dan persiapan pengujian/deployment. Tidak diperlukan reset gedung. Ini belum merupakan rilis produksi dan bukan klaim bahwa semua butir 06C–06G telah selesai.

## 1. Pemasangan lokal (VS Code, PowerShell)

1. Hentikan Vite dengan Ctrl+C. Cadangkan proyek dan data server. Ekstrak patch ke root `plazatower`, bukan subfolder. Izinkan penggantian file, pertahankan `public/assets`, `node_modules`, `.env.local`, `package.json` dan `tsconfig.json` dari fondasi. ZIP ini bukan instalasi mandiri tanpa Paket 01A.
2. `npm run build`
3. `npm run dev` lalu Ctrl+F5. Uji dulu mode lokal. `npm install` hanya diperlukan jika dependensi belum terpasang.
4. Periksa posisi tangga/eskalator, ruangan di belakang tangga, jalur zig-zag dan searah, laporan usaha, kondisi malam, NPC, dan layar sempit. Backend 06B masih kompatibel dengan operasi dasar; pembaruan di bawah ini diperlukan untuk sinyal Realtime.

## 2. Realtime (database tambahan non-destruktif)

Pada Supabase Dashboard proyek yang sama → SQL Editor → New query, salin seluruh isi `supabase/migrations/202612050002_realtime_signal.sql`, kemudian Run. Jangan jalankan skrip reset apa pun. Migrasi ini hanya membuat `plaza_signal_v1` yang berisi satu revision number, memberi akses baca authenticated dan menambah publikasi Realtime. Tabel `plaza_world_v1` tidak dibuka dan tidak ikut dipublikasikan. Tidak ada saldo atau layout di tabel sinyal. Jangan tambahkan tabel world ke Realtime publication.

Hentikan Vite, jalankan:

```powershell
node supabase/setup/sync-core.mjs
npx supabase functions deploy plaza-world --no-verify-jwt --use-api
npm run dev
```

Fungsi tetap melakukan validasi JWT pengguna dan email di dalam kode. Jangan menggunakan service-role/secret key di frontend. Login CLI/link hanya bila belum terhubung. Gunakan proyek yang sama. Setelah update, Ctrl+F5 dan login. `Online` menampilkan mode sinkronisasi. Status kanal tersambung bukan bukti bahwa perubahan tabel sudah diterima; uji perubahan di dua browser. Realtime mengirim sinyal revisi saja, browser mengambil snapshot melalui Edge Function yang memeriksa autentikasi dan proyeksi data. Perubahan tindakan dan Cron memicu sinyal, bukan snapshot, agar tidak terjadi loop. Refresh didebounce; polling 15 detik ketika kanal tidak tersambung, 30 detik sebagai cadangan ketika tersambung. Jika tabel tidak tersedia atau sinyal gagal, snapshot masih dapat digunakan. Metadata jumlah revisi global terbaca anggota terautentikasi. Tidak ada status online publik baru.

## 3. Cron dan ekonomi offline

Jika Cron telah aktif, jangan buat jadwal ganda. Pastikan hanya satu job `plaza-world-minute` tersedia dan aktif. Jika belum, ikuti bagian Cron di README-04.md: Edge Function secret `PLAZA_CRON_SECRET` dan Vault `plaza_cron_secret` harus bernilai sama, Vault `plaza_url` harus benar, lalu jalankan `supabase/setup/cron.sql`. Rahasia tidak boleh dimasukkan ke frontend atau dikirim lewat chat. Periksa hasil eksekusi job dan logs fungsi (HTTP 200) serta bahwa hari ekonomi bergerak tanpa browser terbuka. Cron belum diaktifkan oleh patch ini.

## 4. Cakupan aktual AKBAR

- 06B dipertahankan: transport layer, overlap antarlantai, lift pada poros khusus, build panel dan seleksi independen.
- Visual: langit dengan matahari/bulan, awan bergerak dan bintang, detail trotoar, ekspresi tujuan NPC berdasarkan kategori ruangan. NPC tetap representasi aktivitas ekonomi; tidak menentukan transaksi. Gerak mengikuti preferensi reduced-motion. Tampilan distrik dan globe diperhalus dengan warna, trotoar, skyline, label proyek yang selesai.
- Ekonomi: peringatan ruangan tidak aktif, tenaga kerja kurang, tingkat penggunaan kapasitas, persaingan pasar, biaya langsung melebihi pendapatan; grafik permintaan/kapasitas/terjual dan tren laba bersih, margin, penyerapan tenaga kerja. Diagnostik bukan peramalan atau jaminan penyebab; laporan adalah hasil hari terakhir. Tidak mengubah parameter harga dan kapasitas 275 aset secara massal. Tidak menambah riwayat setiap ruangan (hanya laporan terakhir dan riwayat gedung yang sudah ada).
- Server: sinyal revision Realtime dengan RLS, polling fallback, tidak ada reset data. Backend tetap satu row CAS; belum load-tested. Chat publik tetap dinonaktifkan secara default, jangan hidupkan sebelum moderasi dan blokir siap.
- Persiapan publikasi: dokumentasi, daftar uji dan petunjuk build. Tidak ada perubahan otomatis pada Supabase atau Cloudflare. Tidak ditemukan aset audio dalam ZIP fondasi; patch ini tidak menambahkan musik/SFX, animasi eskalator baru, atau aset landmark penuh. Penyempurnaan keseimbangan tiap ruangan, moderasi penuh, riwayat musim lengkap, pengujian keamanan/beban dan deployment produksi masih diperlukan.

## 5. Checklist uji beta

- [ ] `npm run build` sukses dengan dependensi asli.
- [ ] Gedung lama tetap utuh, ruangan di belakang tangga dapat dipasang, segmen dapat dipilih dan dibongkar sendiri.
- [ ] Mode potret/landscape: menu dapat diakses, panel tidak menutupi tindakan penting, tampilan malam terbaca, reduced-motion dihormati.
- [ ] Pasar dan analisis ruangan masuk akal setelah satu hari virtual; biaya, pendapatan dan pajak cocok dengan saldo.
- [ ] Dua browser dengan akun uji sah melihat tindakan server tersinkron; coba disconnect/reconnect untuk polling cadangan. Akses tabel `plaza_world_v1` oleh klien anon/authenticated ditolak; tabel sinyal hanya SELECT untuk authenticated.
- [ ] Cron aktif tanpa duplikasi; uji beberapa hari virtual saat semua browser ditutup. Uji dorman dan kebangkrutan di proyek testing, bukan data pemain produksi.
- [ ] Uji konkurensi dan keterlambatan server hingga kapasitas 50 anggota; tinjau keamanan, biaya hosting, anti-eksploitasi, moderasi, dan retensi data sebelum membuka rilis publik.

## 6. Cloudflare Pages (setelah uji beta lulus)

Hubungkan repositori GitHub, root proyek, build `npm run build`, output `dist`, NODE_VERSION=22 (versi minor Node harus memenuhi syarat Vite), serta variabel build `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. Jangan simpan secret server. Atur Site URL dan Redirect URLs di Supabase Auth sesuai domain produksi yang benar. Uji login dan konfirmasi email dari domain tersebut. Verifikasi cron tetap berjalan. Jangan merilis publik jika masih gagal uji privasi, ekonomi atau load. Lihat README-06.md untuk petunjuk tambahan.

## 7. Verifikasi paket

396 pemeriksaan model lulus (382 dari 06B dan 14 diagnostik baru). TypeScript frontend dicek dengan deklarasi stub Phaser/Supabase. Tidak ada pengujian dengan dependensi asli, browser aktual, Supabase langsung, Realtime publication, Cron maupun Cloudflare dalam lingkungan pembuatan. Migrasi SQL perlu dijalankan sendiri dan diverifikasi pada proyek Supabase. File patch ini kompatibel dengan format simpanan yang sama; tidak memotong saldo atau memaksa migrasi simpanan baru.
