# Plaza Tower — Paket 04: dunia online (beta)

Patch kumulatif untuk proyek web Plaza Tower (aset dan `package.json` dari 01A tetap digunakan). Tidak menyertakan aset ulang. Mode lokal 03 tetap tersedia dan progres lokal tidak diimpor ke server. Simpan cadangan folder sebelum memasang.

## 1. Uji frontend lokal

Ekstrak ke root proyek, ganti berkas yang sama. Jalankan `npm run build`, lalu `npm run dev`. Tombol **Dunia online** membuka panel online. Tanpa konfigurasi Supabase, mode lokal tetap berjalan.

## 2. Konfigurasi Supabase (Windows PowerShell)

Gunakan proyek Supabase Plaza Tower yang sudah Anda miliki. Pastikan Auth → Providers → Email aktif dan Confirm email diaktifkan. Tambahkan URL aplikasi lokal dan produksi pada Auth → URL Configuration sesuai kebutuhan. Jangan menyalin token CLI, service role key, secret key, kata sandi database, atau secret cron ke frontend, chat, Git, atau screenshot.

Buat `.env.local` di root proyek (pastikan tidak terlacak Git):

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Hanya URL dan publishable key yang digunakan di peramban. Jika proyek masih memakai anon key lama, nilai anon key juga dapat digunakan. Mulai ulang Vite setelah perubahan env. Untuk Cloudflare Pages, atur kedua variabel VITE_ sebagai variabel build.

### Database

Di Supabase Dashboard → SQL Editor, buka isi `supabase/migrations/202612050001_world.sql`, jalankan sekali. Tabel `plaza_world_v1` menyimpan state server dan revision. RLS aktif, anon/authenticated tidak mempunyai akses tabel, tidak ada policy publik. Jangan menonaktifkan RLS. Migrasi idempoten, tidak menghapus data.

### Edge Function

Di terminal VS Code, dari root proyek:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase functions deploy plaza-world --no-verify-jwt
```

Ganti `<project-ref>` dengan ID proyek, tanpa tanda kurung sudut. CLI login dilakukan sendiri melalui browser. Flag `--no-verify-jwt` hanya mematikan pemeriksaan JWT lama di gateway; fungsi memverifikasi JWT pengguna melalui `admin.auth.getUser(token)` dan menolak email belum terkonfirmasi. Service role key dibaca dari environment Edge Function, tidak pernah dikirim ke browser. Jika file core diubah, jalankan `node supabase/setup/sync-core.mjs` sebelum deploy.

### Cron (wajib untuk ekonomi saat semua pemain offline)

1. Aktifkan `pg_cron` dan `pg_net` melalui Extensions bila belum aktif. Gunakan Dashboard Vault untuk penyimpanan rahasia.
2. Buat secret acak minimal 32 karakter dengan PowerShell: `[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')`. Simpan nilai yang sama di Edge Functions → Secrets dengan nama `PLAZA_CRON_SECRET` dan Vault dengan nama `plaza_cron_secret`. Jangan memasukkan secret ke file proyek.
3. Simpan URL Supabase (tanpa trailing slash) di Vault dengan nama `plaza_url`.
4. Jalankan SQL dari `supabase/setup/cron.sql` melalui SQL Editor. Cron memanggil Edge Function setiap menit memakai header secret khusus. Cek Cron Jobs dan Edge Function logs; hasil POST seharusnya 200. Jika gateway meminta apikey, gunakan key server melalui Vault dan header apikey sesuai dokumentasi Supabase, jangan taruh key di SQL yang disimpan ke Git.
5. Simulasi menutup hari setiap 600.000 ms. Jika cron mati, request pengguna melakukan catch-up terbatas 24 hari virtual per distrik per panggilan; request berikutnya meneruskan. Selama backlog belum selesai tindakan ditolak sementara supaya tidak mengubah sejarah. Jadwal dan waktu di server, bukan waktu browser. Proyek selesai sesuai waktu server, disinkron saat polling.

### Izin Menara dan penempatan kembali

Deploy ulang `plaza-world` untuk memberlakukan izin menara. Tanggal berlaku dicatat ketika fungsi yang diperbarui pertama menyimpan dunia. Izin dan data ganti rugi memakai state dunia yang sudah ada. Bagian ini tidak membutuhkan migrasi SQL.

- Pemain baru memilih distrik terbuka dan mengambil izin Menara Mall atau Menara Hunian sebelum memilih lahan.
- Gedung lama dengan satu fungsi mendapat izin sesuai unit yang sudah ada. Gedung yang baru memiliki fasilitas umum dapat memilih izin tanpa membongkar bangunan.
- Pemilik gedung campuran menerima surat distrik. Konfirmasi pengosongan melepaskan lahan dan kontrak jenama serta mencatat ganti rugi satu kali. Ganti rugi aset terbangun memakai biaya dasar. Proyek konstruksi aktif memakai jumlah lokal yang dicatat pada proyek. Saldo tersimpan selama pemain memilih izin dan lahan kosong di distrik asal.
- Stok yang dipindahkan muncul di **Inventaris → Stok** dan masuk secara otomatis saat gudang aktif memiliki kapasitas. Ringkasan gedung dan penilaiannya tersedia di arsip akun.

## 3. Pengujian dua akun

- Masuk dengan email terkonfirmasi. Pilih distrik terbuka, izin menara, lahan kosong, nama unik global, warna, dan lambang. Akun baru mulai dengan 100.000 dalam mata uang distrik, 0 G, dan lahan 6 blok tanpa struktur. Uji nama duplikat, refresh, dan masuk dari browser lain.
- Buat dua akun uji di distrik terbuka yang sama. Uji kuota dan saldo transfer Lokal di distrik. Transfer Global antar pemain tidak tersedia.
- Bangun hunian di satu gedung dan usaha di gedung lain, pastikan akses serta utilitas. Setelah hari virtual selesai, lihat laporan pasar bersama. Ekonomi online mengalokasikan tenaga kerja dan permintaan satu kali untuk seluruh distrik, sementara utilitas dan pembukuan tetap per gedung.
- Uji pembangunan paralel, biaya dan konfirmasi pekerja internasional, penyelesaian saat tutup browser, konversi, penelitian, dan pendanaan proyek. Uji pesan publik, bisukan dan laporan. Jangan gunakan informasi pribadi dalam chat.
- Cek RLS: dari klien anon/authenticated, akses tabel langsung harus ditolak. API Edge Function harus menolak JWT kosong/salah dan perintah tick tanpa secret. Buka dua browser dengan akun yang sama dan coba dua tindakan bersamaan; revision compare-and-swap mencegah lost update.

## 4. Cakupan, asumsi, dan batas beta

- Lima distrik bernama sementara Arunika, Embun, Nirmala, Savana, Cakrawala. Maks 10 anggota aktif/distrik, lahan pilih sendiri; identitas immutable. Bankrut melepas slot; dorman setelah 7 hari tanpa aktivitas, dapat pulih hingga hari ke-10 jika distrik masih punya slot; slot lama boleh diganti bila ditempati. Jika proyek sebelumnya memakai pekerja, reservasi pekerja ikut pulih; dapat sementara melampaui pool, sehingga tidak ada pekerja lokal tersedia untuk proyek baru. Logout/mode lokal tidak menghapus gedung. Pengunduran diri menghapus progres secara permanen.
- Server menyimpan data di satu row dengan revision CAS, memverifikasi aksi menggunakan model yang sama dengan klien dan tidak menerima upload saldo/state. Ini desain beta untuk 50 pemain, belum diuji beban; polling 15 detik dan cron, bukan subscription Supabase Realtime. Perlu optimasi snapshot, rate limits, dan pembagian storage sebelum produksi. Penyimpanan chat/report dibatasi (300 pesan/500 laporan); moderator harus mengakses laporan secara privat melalui server/dashboard, belum tersedia panel moderator, blokir akun, filter otomatis, atau alat banding. Chat publik dapat dinonaktifkan sebelum rilis jika moderasi belum siap.
- Kurs dihitung tiap penutupan hari (belum langsung setiap perubahan), 7% fee. Kuota transfer 50.000 + 5% pendapatan kotor musim sebelumnya, maks 500.000 L, musim 7 hari UTC epoch. Angka belum final. Pekerja lokal 10 + 4 per 100 penduduk distrik, pekerja internasional untuk kekurangan saja, 3 G per pekerja, produktivitas 150%. Harga dan durasi sementara. Saldo defisit tidak dapat memulai konstruksi/riset/upgrade/transfer. Perintah konversi tetap manual.
- Riset: satu aktif, room unlock untuk usaha nonprimer; seluruh hunian, utilitas, akses dan relaksasi sementara starter. Ruangan lebar 3–4 nonstarter memerlukan teknologi level 1–2. Teknologi mengurangi durasi konstruksi 5%/level, ekonomi mengurangi biaya langsung usaha 3%/level, 5 level masing-masing. Selesaikan dengan G berdasarkan sisa waktu. Proyek bersama 3 contoh; dana G kolektif, mulai otomatis jika target tercapai, bonus kualitas usaha +2% per proyek selesai untuk semua anggota, termasuk anggota baru. Nama, efek, biaya, kategori dan prasyarat belum final.
- Laporan pasar milik pemain menyajikan total distrik, bukan saldo atau laba pemain lain. Proyeksi tetangga menampilkan identitas, lahan, tinggi, jumlah ruangan dan populasi. Belum ada visual distrik, inspeksi layout tetangga, globe, NPC animasi, ranking atau sistem pencapaian; itu masuk paket 05–06. Gedung bangkrut tidak ditampilkan pada daftar tetangga aktif; representasi gedung terbengkalai visual belum tersedia.
- Tidak ada migrasi progres lokal ke online demi kesetaraan. Folder aset asli dipertahankan. Model TypeScript strict dan 261 pemeriksaan model lulus; UI dicek dengan stub Phaser/Supabase, referensi ID HTML dicek. Tidak ada uji build Vite aktual, database live, Edge Function deployed, cron, perangkat atau koneksi jaringan di lingkungan ini. Jangan membuka produksi sebelum pengujian integrasi dan keamanan. Jika jaringan putus, periksa saldo dan proyek server sebelum mengulang aksi, karena tindakan mungkin telah berhasil.

Dokumentasi resmi: https://supabase.com/docs/guides/functions/deploy ; https://supabase.com/docs/guides/functions/auth ; https://supabase.com/docs/guides/functions/schedule-functions
