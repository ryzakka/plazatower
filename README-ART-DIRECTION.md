# Plaza Tower — Art Direction

Patch kumulatif berbasis `Release Polish`.

## Acuan visual
Tujuh tangkapan layar runtime pengguna: HUD tersebar, angka pendapatan bertumpuk, globe terpotong, distrik terlalu kecil, notifikasi blok kosong, menu tinggi, dan tab konstruksi yang berubah bentuk. Tidak mengubah ekonomi, aturan konstruksi, slot transportasi, atau data server.

## Perubahan
- HUD plum/emas yang kompak dengan rel statistik yang dapat digulir horizontal; kontrol desktop dan ponsel berbeda.
- Tab pembangunan memakai sembilan-slice (border-image) dari aset asli sehingga ujung dekoratif tidak direntangkan. Judul panel tidak lagi meregang memenuhi layar. Kartu katalog mempertahankan rasio gambar.
- Menu utama menggunakan dua kolom di landscape, satu kolom di potret. Logo dan tombol asli dipertahankan.
- Latar gedung menggunakan gradien waktu, kontur perbukitan, awan berundak, bintang dan tekstur tanah/basement. Dibuat secara prosedural; tidak menambah entitas atau fungsi gameplay.
- Distrik: zoom standar 36 px/blok (sebelumnya 20); rentang 16–60 px/blok. Lahan kosong mengikuti lebar awal enam blok; gulir horizontal tetap tersedia. Latar perbukitan SVG dekoratif baru, komposisi jalan, dan panel lebih ringkas.
- Globe: kontur lima wilayah fiktif dibedakan, tekstur laut, garis grid, gunung, sungai, vegetasi. Skyline memakai bangunan aktif, tanpa siluet bangunan palsu di latar. Skala tinggi pratinjau menyesuaikan wilayah agar gedung kecil terlihat; bandingkan angka lantai untuk ukuran sebenarnya. Tidak mengubah statistik.
- Efek pendapatan dibatasi enam per penutupan hari dan ditampilkan bergiliran, hanya representasi visual; nilai penuh tetap tersedia dalam laporan. Gelembung NPC dibatasi empat dan tidak berdekatan. Klik blok kosong bukan notifikasi; klik area luar lahan saat melihat tidak lagi dianggap gagal. Pesan status hilang otomatis.
- Aset ruangan, spritesheet, ikon dan fungsi utama tetap sama. Tidak ada SQL baru; folder `supabase/` identik dengan Release Polish.

## Pemasangan
1. Hentikan server Vite dengan Ctrl+C dan buat cadangan folder proyek.
2. Ekstrak ZIP ke root proyek Plaza Tower yang sama. Izinkan overwrite berkas. Jangan hapus `.env.local`, `node_modules`, atau `public/assets` yang lama.
3. Jalankan `npm run check:assets`, lalu `npm run build`, lalu `npm run dev`. Jika build gagal, jangan deploy.
4. Refresh browser dengan Ctrl+F5.

Jika backend Complete Balance & Release telah dideploy, tidak perlu deploy ulang Edge Function atau membuka SQL Editor. Patch menyertakan kode backend lama yang identik, agar tetap kumulatif.

## Validasi
- `npm test` lulus; 766 baris bertanda OK dan 13 baris PASS pada keluaran pengujian model.
- `npm run check:assets`: 275 item, 377 referensi, tidak ada berkas hilang/kosong pada gabungan aset fondasi.
- TypeScript ketat dengan deklarasi stub Phaser/Supabase lulus.
- Chromium fixture terisolasi pada 1280x800, 390x844, dan 844x390: tab konstruksi satu baris, 10 lahan, 5 pin, navigasi menu, login simulasi dan perpindahan tampilan berhasil. Data gedung dalam preview adalah contoh, bukan Hanaruka Tower dari server pengguna.
- Backend dibandingkan dengan Release Polish: identik.
- Build Vite dengan dependensi asli, rendering Phaser (langit/tanah/efek NPC), dan koneksi Supabase nyata belum diuji. Preview bukan hasil menjalankan dunia Phaser secara penuh. Detail artistik lingkungan masih bersifat prosedural, belum spritesheet landmark khusus.
