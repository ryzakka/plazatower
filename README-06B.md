# Plaza Tower 06B — Layer transportasi dan UI dunia

Patch kumulatif kode 06 + perbaikan 06B. Ekstrak ke root proyek yang sudah memakai Paket 06, bukan subfolder. Cadangkan proyek dan data Supabase sebelum memperbarui. Jangan hapus `public/assets`, `.env.local`, atau database. Tidak ada migrasi SQL baru: data tetap memakai `building.rooms`, tetapi okupansi dan reservasi proyek dibedakan menurut layer. Simpanan lama tetap terbaca; tidak ada pemotongan saldo ulang atau reset bangunan.

## Pasang (PowerShell)

1. Hentikan Vite (Ctrl+C), ekstrak ZIP, izinkan overwrite.
2. `npm run build`
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` (proyek yang sama; fungsi memvalidasi token pengguna di kode backend seperti 06).
5. `npm run dev` lalu Ctrl+F5 pada browser. Jangan gunakan frontend lama dengan backend baru untuk pengujian overlap. Jika CLI belum terhubung, jalankan `npx supabase login` dan `npx supabase link --project-ref <project-ref>` terlebih dahulu. Cron tidak berubah.

## Perubahan model

- Tangga 2×2 dan eskalator 3×2 tetap mensyaratkan struktur penuh di kedua lantai. Tapak ini tidak memesan slot ruangan. Lift tetap memesan satu slot utama. Biaya, jumlah pekerja, dan durasi tetap dihitung dari tapak seperti sebelumnya.
- Segmen boleh berbagi lantai pertemuan dengan segmen di atas/bawah. Arah bebas; dua tapak depan yang beririsan pada bentang antarlantai yang sama ditolak. Reservasi proyek lokal dan online mengikuti aturan yang sama. Data tetap di array rooms untuk kompatibilitas; pengelompokan lapisan ditentukan oleh jenis.
- Akses dan NPC menggunakan titik pendaratan kiri/kanan sesuai arah. Eskalator dan lift tetap memerlukan listrik. Rendering transport di atas semua interior, NPC di depan. Visual distrik juga menggambar transport setelah interior.
- Tombol Tangga tampil/sembunyi menyembunyikan visual tangga dan eskalator saja; tidak mengubah akses ekonomi atau operasi. Pilih: Ruangan memilih interior (termasuk lift); Pilih: Transport memilih segmen depan. Jika beberapa segmen berbagi lantai, gunakan daftar di bar informasi bawah untuk memilih segmen yang benar. Pada mode Bongkar, pilih target, lalu tekan Bongkar dan konfirmasi. Tidak ada pembongkaran struktur.
- HUD mengambang, action rail kanan desktop / bar bawah potret, panel katalog horizontal bawah (hanya muncul saat Bangun), bar konteks, bracket seleksi, grid lembut khusus mode pembangunan. Panel detail dan dialog memakai tema krem/emas agar sesuai aset asli.

## Uji singkat

- Bangun struktur 2 kolom di tiga lantai. Pasang tangga kanan pada lantai bawah, lalu kanan di lantai tengah. Ulangi dengan arah kiri untuk zig-zag. Kedua pola harus dapat dibangun. Isi sel belakang dengan hunian/usaha.
- Dengan dua segmen di lantai tengah, pilih Transport, klik area, pilih segmen dari daftar. Bongkar hanya satu segmen. Ruangan dan segmen lain tidak terhapus. Ulangi online.
- Periksa mode Lihat (grid hilang), Bangun (grid muncul), pilihan ruangan dan tombol sembunyikan tangga, layar sempit, dan kunjungan tetangga.

## Status dan batasan

382 pemeriksaan model (baris OK), termasuk 54 pemeriksaan transport-layer tambahan. TypeScript UI diperiksa dengan stub Phaser/Supabase, bukan dependensi asli. Build Vite penuh, visual di browser nyata, deployment dan pengujian langsung Supabase belum dilakukan di lingkungan ini. UI memakai aset yang sudah ada, tidak menyalin UI Mega Mall Story. Tampilan dapat disesuaikan lagi berdasarkan screenshot runtime. Validasi bentang depan sengaja konservatif: dua segmen yang tapak horizontalnya beririsan dalam bentang lantai yang sama ditolak. Tidak ada migrasi atau deploy otomatis ke akun pengguna.
