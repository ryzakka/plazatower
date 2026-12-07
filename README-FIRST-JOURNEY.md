# Plaza Tower — First Journey

Patch kumulatif berdasarkan Title Screen. Tidak ada perubahan aset sumber, aturan ekonomi, database, atau Edge Function.

## Pemasangan
1. Hentikan Vite (Ctrl+C), cadangkan proyek, ekstrak ZIP ke root proyek yang sudah memiliki aset fondasi Plaza Tower.
2. Jalankan `npm run check:assets`, `npm test`, `npm run build`, lalu `npm run dev`.
3. Muat ulang browser (Ctrl+F5). Backend Economic Depth yang telah dipasang sebelumnya tetap digunakan. Tidak perlu SQL atau deploy fungsi baru.

## Alur pemain baru
- Masuk/Daftar sekarang menjadi layar penuh ketika dibuka dari beranda. Pendaftaran tetap menggunakan konfirmasi email yang diatur di Supabase.
- Pilih distrik dari lima logo resmi. Semua distrik yang pendaftarannya dibuka dan masih memiliki lahan kosong bisa dipilih. Kartu distrik menampilkan mata uang, jumlah lahan terisi, dan status pendaftaran.
- Pilih satu dari sepuluh lahan: lahan terisi tidak dapat dipilih. Tidak ada reservasi sebelum konfirmasi.
- Tentukan nama, warna dan lambang gedung; ada pratinjau. Nama 3–32 karakter dan validasi keunikan tetap dilakukan server. Identitas gedung permanen selama gedung dimiliki.
- Pilih 10 karakter dan 10 latar foto profil; pratinjau dua lapis, bisa kembali tanpa kehilangan pilihan selama proses yang sama. Foto profil tetap dapat diubah setelah masuk.
- Konfirmasi terakhir menyimpan pilihan profil dengan action `playerProfile` yang sudah tersedia, lalu membuat gedung menggunakan `join`. Dua operasi terpisah: jika join gagal, avatar akun mungkin sudah tersimpan tetapi gedung tidak dibuat. Coba lagi atau kembali untuk memilih distrik/lahan yang masih tersedia. Server adalah otoritas akhir.
- Setelah berhasil, pemain baru langsung masuk ke permainan; pemain lama tetap melalui tombol Mulai Gim tanpa mengulang wizard. Mode lokal tidak terpengaruh.
- Layar pemuatan memakai latar asli plaza senja, progres aset Phaser yang sudah ada, dan animasi masuk pendek. Preferensi reduced motion dihormati. Tidak menambahkan progres palsu atau cutscene.

## Pengujian
- 1.031 baris OK/PASS dari `npm test`.
- TypeScript modul onboarding dan online lulus menggunakan deklarasi stub dependensi.
- Chromium dengan server model simulasi dan stub Phaser/Supabase: pendaftaran, konfirmasi email simulasi, login, distrik terkunci, lahan terisi, perubahan warna/lambang, pilihan avatar/latar, kembali tanpa kehilangan nama, konfirmasi join serta masuk ke gim. Empat ukuran: 1280×800, 390×844, 844×390, 320×640. Pemain lama dan mode uji lokal juga diuji.
- Build produksi belum berhasil di lingkungan pengemasan: TS2688, `vite/client` tidak tersedia. Autentikasi Supabase produksi, pengiriman email dan renderer Phaser aktual belum diuji. Screenshot menggunakan data simulasi, bukan data akun pemain.
