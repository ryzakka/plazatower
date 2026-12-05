# Plaza Tower — District Living Streets

Patch incremental di atas **Economic Rebalance + District Admission Control**. Ekstrak ke root proyek yang sama. Tidak menyertakan aset baru, kredensial, `.env.local`, atau perubahan database SQL. Memakai `public/assets/plaza05/npc-atlas.png` yang sudah ada.

## Apa yang berubah
- Hapus animasi perjalanan distrik lama yang menentukan tujuan secara bergiliran.
- Setelah settlement harian, catat kunjungan belanja berdasarkan penjualan aktual per kategori, serta penempatan tenaga kerja aktual. Jumlah dan nilai transaksi tujuan persis sama dengan model ekonomi. Asal kunjungan diatribusikan secara proporsional dari anggaran kelas penduduk gedung dan populasi untuk pekerjaan; bukan pelacakan orang unik atau saldo individual. Angka kunjungan kerja adalah penempatan kerja, bukan transaksi pembelian. Omzet bukan laba. Tiap pasangan gedung dan kategori punya satu contoh ruangan tujuan; bukan klaim seluruh kunjungan pergi ke ruangan tersebut.
- NPC representatif berangkat dari lobi dan masuk di lobi tetangga, menghilang saat aktivitas, lalu berjalan pulang. Jam operasional memengaruhi jadwal visual. Penempatan kerja dianimasikan sekitar jam buka/tutup. Ini replay representatif dari hari virtual terakhir, bukan transaksi real-time dan tidak menghasilkan uang tambahan. Jika contoh ruangan tujuan sudah ditutup/dibongkar, rute historis tetap tercatat namun tidak dianimasikan. Gedung tanpa lobi aktif tidak diberi animasi perjalanan.
- Normal, Arus NPC (jumlah aktivitas), Arus ekonomi (omzet), histori 1–7 hari virtual, statistik masuk/keluar/internal, klik karakter atau rute, info asal/tujuan dan contoh ruangan, ikuti rute di kamera distrik, tombol Lihat tujuan membuka detail gedung yang sudah ada. Belum ada animasi interior tetangga yang melanjutkan perjalanan individual; pelacakan berhenti pada lobi. Tidak mengubah mekanik pilihan usaha berdasarkan jarak.
- Maksimum 40 sprite visual (default hingga 24) dengan satu loop animasi, tanpa sinkronisasi posisi NPC melalui jaringan. Mode reduced motion menampilkan posisi representatif statis. Angka arus historis hanya mencakup gedung aktif di distrik sendiri; akun yang masuk kembali tidak mewarisi riwayat lama dari gedung sebelumnya. Data mulai tersedia setelah settlement berikutnya; tidak membuat data hari lalu secara fiktif.

## Pasang
1. Cadangkan proyek dan database. Pastikan Economic Rebalance dan District Admission telah terpasang.
2. Ekstrak zip, timpa berkas dengan path yang sama. Jalankan `npm test`, `npm run build` di lokal. Jangan deploy jika build gagal.
3. `node supabase/setup/sync-core.mjs`
4. Deploy Edge Function `plaza-world` dengan konfigurasi JWT yang sama seperti versi berjalan. Backend ini melakukan verifikasi JWT dan email melalui `admin.auth.getUser`. Untuk proyek yang sebelumnya sudah memakai `--no-verify-jwt`, pertahankan perintah deployment sebelumnya; jangan menonaktifkan validasi autentikasi aplikasi.
5. Push frontend ke GitHub, Cloudflare Pages build dan deploy otomatis. Cek satu hari virtual berikutnya dan buka Distrik.

## Supabase Edge Functions Secrets (opsional)
`PLAZA_MOBILITY_ENABLED=true` (default true; false menghentikan perekaman baru dan menyembunyikan data mobilitas).
`PLAZA_NPC_DENSITY=1.0` (0–2, default 1; nol tidak menampilkan sprite, overlay/statistik masih tersedia).
`PLAZA_MOBILITY_HISTORY_DAYS=7` (1–7 hari virtual; 1 hari virtual = 10 menit nyata, sehingga 7 = 70 menit). Invalid atau kosong memakai nilai default. Perubahan tidak memerlukan migrasi SQL atau build frontend berikutnya. Pertahankan pengaturan chat, ekonomi, dan distrik yang ada.

## Verifikasi
- Uji model mencakup konservasi transaksi, nilai penjualan dan pekerjaan, tidak mengubah hasil ekonomi, histori terbatasi, privasi antardistrik, dan feature flag.
- TypeScript strict untuk graf modul worldview lulus dengan deklarasi Vite env minimal. Build penuh belum diuji karena `vite/client` tidak tersedia di lingkungan pengemasan; percobaan Chromium lokal terblokir kebijakan jaringan lingkungan. Uji visual dan produksi tetap diperlukan.
- Di distrik uji yang punya beberapa gedung aktif, hunian dan usaha beroperasi: buka Normal, klik NPC, cek asal/tujuan, coba Ikuti NPC dan Lihat tujuan, lalu Arus NPC/Arus ekonomi dan sejarah. Uji ponsel/desktop dan jam buka/tutup. Jika belum ada data, tunggu settlement 10 menit berikutnya. Perjalanan antargedung tidak tampil saat tidak ada transaksi/pekerjaan lintas gedung yang tercatat, atau tujuan/lobi sudah tidak aktif.
