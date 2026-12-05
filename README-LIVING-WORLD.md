# Plaza Tower — Living World (patch kumulatif)

Dasar: PlazaTower-Feature-Completion-AKBAR.zip. Memuat seluruh patch sebelumnya; tidak memuat ulang aset fondasi, package.json atau node_modules. Jangan hapus folder public/assets atau .env.local.

## Pemasangan
1. Hentikan Vite (Ctrl+C) dan cadangkan proyek.
2. Ekstrak patch ke root proyek Plaza Tower yang sudah berjalan, ganti berkas yang sama.
3. Jalankan `npm run build`, lalu `npm run dev`.
4. Muat ulang peramban (Ctrl+F5).

Jika backend Feature Completion AKBAR sudah di-deploy serta migrasi sebelumnya sudah dipasang, patch ini tidak membutuhkan SQL tambahan atau deploy ulang Edge Function. Jika backend masih versi lama, ikuti README-FEATURE-AKBAR.md untuk sinkronisasi backend yang tertunda. Jangan reset gedung atau database. Berkas backend disertakan dalam ZIP kumulatif tetapi tidak dimodifikasi dari AKBAR.

## Fitur
- Globe 2D dengan lima pulau fiktif, ikon pin asli, pemilihan distrik, skyline proporsional terhadap tinggi dan lebar gedung aktif, statistik publik dan proyek selesai. Hanya distrik sendiri yang bisa dibuka dari Globe. Tidak ada perubahan data yang dikirim server.
- Distrik: 10 slot berurutan, aset interior asli, gedung nonaktif, label dan tombol kunjungan, zoom 60–160%, tombol menuju gedung sendiri, serta alun-alun proyek terpisah dari lahan pemain. Visual pohon, bangku, lampu dan bunga mengikuti tahap kosmetik. Taman, monumen, pustaka memiliki visual prosedural pixel-style berdasarkan status pendanaan/pembangunan/selesai.
- NPC asli berjalan di trotoar berdasarkan posisi akses masuk gedung. Tetap representasi visual, bukan simulasi identitas permanen.
- Kompetisi dipindahkan ke panel lipat agar pemandangan menjadi fokus. Pilihan distrik dan posisi gulir dipertahankan saat refresh.
- Aset UI tambahan dari Jilid 4: panji_apartemen, pusatkan, globe, pin_emas, pin_merah, pin_ungu, piala, distrik. Sebagian sudah dipakai pada paket lama; bukan klaim delapan aset unik baru. Tidak ada gambar landmark asli yang ditemukan di koleksi fondasi; ilustrasi landmark dibuat melalui Canvas 2D, tidak menggantikan aset asli interior.

## Pengujian
- Semua berkas model `.test.ts` dikompilasi dengan TypeScript dan dijalankan di Node; semua lulus, termasuk 13 pemeriksaan baru world-art.
- TypeScript frontend diperiksa menggunakan stub Phaser dan Supabase (bukan build dependensi asli).
- Komponen worldview dan world-art diuji secara terisolasi di Chromium dengan fixture lokal (1280×800, 390×844), aset interior asli, dan beberapa ikon asli. 10 plot, 3 proyek, kunjungan, 5 pin, pembatasan tombol kunjungan, retensi pemilihan, viewport ponsel, dan kembali ke distrik diuji tanpa exception JS. Screenshot fixture bukan data akun nyata atau tampilan Vite lengkap.
- Build Vite lengkap, backend langsung, keamanan produksi, Cron, serta pengujian beban belum diuji. Tidak mengubah data Supabase.

## Keputusan sementara
Lokasi pulau, gaya landmark, stage kosmetik, dan layout alun-alun adalah usulan visual implementasi. Tidak memberikan bonus ekonomi baru. Skyline latar dekoratif bukan gedung milik anggota. Musik latar, animasi eskalator lanjutan, moderasi, profil individual lengkap, dan keseimbangan ekonomi masih perlu dikerjakan.
