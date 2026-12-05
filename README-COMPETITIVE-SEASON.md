# Plaza Tower — Competitive Season

Patch kumulatif berbasis Competitive World, untuk ditimpa pada proyek yang sudah memiliki aset fondasi 01A. Jangan menghapus folder proyek. Backup kode dan data server terlebih dahulu.

## Fitur
- Akses hasil musim dari tombol **Hasil musim & arsip** pada Globe atau bagian Kompetisi & papan peringkat. Dialog menampilkan musim aktif, podium distrik, gedung terbaik, penghargaan pertumbuhan kategori, dan pilihan musim arsip.
- Peringkat memakai skor pertumbuhan musim yang sudah ada; tidak mengubah rumus ekonomi. Hanya pertumbuhan positif yang diberi penghargaan. Seri berbagi posisi (1,1,3); podium bisa memiliki lebih dari tiga peserta apabila seri. Distrik tanpa anggota aktif tidak mendapat penghargaan. Kategori memakai kenaikan nilai asli, bukan skor gabungan. Foto profil pemenang diarsipkan saat penutupan; bukan foto akun saat ini.
- Penutupan musim menunggu semua distrik mencapai batas waktu musim yang sama. Konstruksi, proyek, penelitian, dan siklus ekonomi yang jatuh tempo sampai batas tersebut diselesaikan sebelum pengambilan hasil. Maksimal dua irisan catch-up per permintaan; tindakan pemain ditunda selama pending, sama dengan aturan backend sebelumnya. Notifikasi penutupan/pembukaan diberikan sekali pada akun aktif.
- Piala pada plot gedung juara dan panji pada alun-alun distrik juara berlaku untuk musim terakhir. Penanda gedung ditentukan di server, tidak hanya berdasarkan nama. Identitas internal pemenang tidak ditambahkan ke arsip publik. Piala tidak membawa bonus uang atau fasilitas.
- Detail 24 musim terakhir disimpan; ringkasan juara yang masih ada dipertahankan seterusnya. Catatan lama yang hanya memiliki juara tidak diberi podium palsu. Data yang sebelumnya sudah terhapus tidak dapat dipulihkan. Bila pengukuran dimulai di tengah musim, tanggal baseline diperlihatkan.
- Tidak mengubah aset gambar, sistem foto profil, atau mekanisme utama. Musim tetap 7 hari nyata dan penomoran lama tetap dipakai.

## Instalasi
1. Hentikan Vite (Ctrl+C), backup, ekstrak ZIP di root proyek, timpa berkas.
2. `npm run check:assets`
3. `npm test`
4. `npm run build`
5. `node supabase/setup/sync-core.mjs`
6. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`
7. `npm run dev`, lalu Ctrl+F5.

Backend wajib diperbarui. Tidak ada SQL tambahan: data baru bersifat opsional pada JSON dunia yang sudah digunakan. Cron harus aktif agar musim berjalan tanpa pemain online. Tidak perlu reset dunia.

## Verifikasi
Model npm test berhasil; TypeScript strict untuk worldview dan komponen dialog menggunakan deklarasi ImportMeta minimal; 454 referensi aset lengkap dengan paket fondasi. Fixture Chromium dengan stub Phaser/Supabase dan 50 pemain simulasi berhasil pada 1280x800, 390x844, 844x390, dan 320x640 (buka/tutup dialog, pilih arsip lama/baru, kategori, batas horizontal). Build Vite asli masih gagal karena tipe vite/client tidak tersedia. Belum diuji dengan Supabase produksi atau Phaser asli. Piala di dunia berupa penanda visual pada plot distrik, bukan perubahan sprite interior. Tidak ada cutscene otomatis atau animasi upacara tersendiri.
