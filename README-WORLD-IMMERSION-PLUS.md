# Plaza Tower — World Immersion Plus

Patch kumulatif World Immersion. Ekstrak ke folder proyek asli yang sudah memiliki koleksi aset fondasi. Berkas gambar lama tidak diganti; 10 logo dan ikon distrik serta tekstur dari World Immersion tetap disertakan. Tidak ada perubahan database, ekonomi, slot, riset, atau backend. Tidak perlu SQL maupun deploy ulang apabila backend Complete Balance & Release sudah terpasang.

## Perubahan
- `architecture-detail.ts`: detail batu, pilar samping, jendela, lis, tanaman, bunga, dan pedimen atap modular pada minimal tiga blok atap kontinu. Dipakai bersama oleh renderer Gedung, Distrik, dan kunjungan. Tidak mengubah ukuran blok atau aturan pembangunan. Elemen dekoratif otomatis dan gratis.
- `landmark-detail.ts`: tiga jenis landmark (taman, monumen, pustaka) dengan detail baru dan variasi aksen warna distrik. Lahan kosong berbeda dari tahap pendanaan dan konstruksi. Landmark selesai hanya digambar berdasarkan status proyek yang sudah selesai. Globe menampilkan miniatur proyek selesai dan pratinjau di profil publik. Tidak mengubah manfaat proyek.
- `entry-motion.ts`: sebagian NPC visual dengan rute valid dari lobi lantai dasar mempunyai fase mendekati/meninggalkan pintu masuk melalui trotoar. NPC yang berangkat dari hunian tidak memperoleh fase luar. Tidak ada perubahan jalur akses atau ekonomi; bukan simulasi individu lintas renderer. Menghormati pengaturan reduced-motion.
- Lampu jalan di sisi luar tapak lantai dasar pada tampilan Gedung.
- Open View tetap dipertahankan.

## Instalasi
Hentikan Vite, cadangkan folder, ekstrak ZIP ke root proyek (izinkan timpa), lalu jalankan `npm run check:assets`, `npm run build`, dan `npm run dev`. Refresh Ctrl+F5. Jika dependensi belum terpasang jalankan `npm install` terlebih dahulu. Jangan menghapus aset fondasi.

## Pengujian
- 816 baris hasil OK/PASS dalam rangkaian tes model, termasuk 15 pemeriksaan tambahan. Ini bukan hitungan assertion unik.
- 414 referensi aset, tidak ada yang hilang atau kosong dengan aset fondasi.
- TypeScript frontend lolos menggunakan stub Phaser dan Supabase.
- Chromium fixture desktop 1280x800 dan potret 390x844: distrik dengan bentuk atap baru, sepuluh lahan, lima logo globe, dan pemilihan Cakrawala. Pratinjau landmark dari renderer Canvas aktual dalam fixture terisolasi.
- Build Vite penuh belum dapat berjalan: tipe `vite/client` tidak tersedia dalam lingkungan ini. Perlu uji build asli, Phaser, animasi NPC, Supabase dan perangkat fisik di komputer pengguna.
- Detail baru digambar dengan kode pixel modular; belum setara tingkat detail mockup. Belum ada pemilihan avatar pribadi maupun kamera kontinu. Tidak ada aset avatar tambahan yang disertakan dalam patch ini.
