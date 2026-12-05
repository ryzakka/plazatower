# Plaza Tower — Title Screen

Patch kumulatif dari Economic Depth & District Life. Ekstrak di atas proyek Plaza Tower yang sudah berisi paket fondasi; jangan menghapus `public/assets`, `.env.local` atau data simpanan.

## Beranda
- Layar pembuka penuh setiap membuka/memuat ulang permainan. Logo asli dan aset latar profil `avatarbg-02.webp` dipakai tanpa mengubah gambar. Desktop memakai komposisi dua kolom; potret memakai susunan vertikal; landscape pendek memakai komposisi ringkas. Tidak ada panel yang membungkus keseluruhan beranda.
- Mulai Gim memeriksa sesi dan snapshot server. Jika belum masuk, tampilkan formulir login. Akun tanpa gedung diarahkan ke pemilihan distrik/lahan/identitas yang sudah tersedia; akun dorman atau bangkrut tetap melalui alur pemulihan sebelumnya. Renderer Phaser baru dibuat setelah akses permainan berhasil atau mode lokal dipilih secara eksplisit.
- Masuk dan Daftar mempunyai formulir terpisah, dengan validasi email, kata sandi minimal delapan karakter, autocomplete yang sesuai, dan penguncian pengiriman ganda. Jika konfirmasi email diperlukan, alur kembali ke formulir Masuk dengan email terisi; kata sandi tidak disalin. Sesudah login terpisah dan proses masuk distrik selesai, beranda tetap terbuka sampai Mulai Gim dipilih. Jika login dimulai melalui Mulai Gim, gim langsung dibuka setelah status gedung aktif diterima.
- Akun tersambung: tombol Daftar disembunyikan, Masuk berubah menjadi Akun untuk mengakses pengaturan akun yang sudah ada. Akun lama tidak dipaksa mendaftar atau memilih distrik kembali. Tidak ada perubahan pada Auth Supabase, redirect email, atau server.
- Opsi memuat pengaturan efek suara, musik, gaya transportasi, serta akses mode uji lokal. Pengaturan tersimpan dengan kunci lokal sebelumnya. Mode lokal terpisah dari dunia online. Jika beralih dari mode online, halaman dimuat ulang dengan penanda satu kali untuk mode lokal; sesi akun tetap disimpan oleh Supabase.
- Panduan tetap halaman baca dan mendapat satu bagian mengenai persaingan usaha. Tentang memuat deskripsi permainan, teknologi, dan keterangan proyek independen. Nama pengembang dan tautan resmi belum diberikan; isi bagian `homeAboutDialog` di `index.html` jika sudah ditentukan.
- Menu ketika bermain membuka beranda. Tombol Kembali ke permainan hanya muncul setelah pemain memasuki gim pada sesi halaman tersebut, mempertahankan kamera dan renderer. Escape tidak dapat melewati beranda sebelum gim dimulai.

## Pemasangan
1. Hentikan Vite, cadangkan folder proyek, ekstrak patch ke folder yang sama.
2. `npm run check:assets`
3. `npm run build`
4. `npm run dev`, lalu muat ulang peramban.

Tidak ada perubahan pada `supabase/` maupun aset gambar. Tidak perlu SQL atau deploy ulang Edge Function jika backend Economic Depth sudah terpasang. Jika belum, ikuti README-ECONOMIC-DEPTH.md untuk deployment backend paket sebelumnya. Jangan reset gedung atau menghapus data browser.

## Pengujian
- `npm test`: 1.031 baris OK/PASS.
- Pemeriksaan TypeScript dengan deklarasi stub: lulus. Build Vite asli belum dapat dijalankan di lingkungan pengemasan karena tipe `vite/client` dan dependensi runtime asli belum terpasang.
- Pemeriksaan aset dengan folder fondasi: 454 referensi, tidak ada yang hilang.
- Chromium dengan stub Phaser dan Supabase serta model dunia simulasi: 1280×800, 390×844, 844×390, 320×640. Uji menu, audio toggle, panduan, tentang, formulir daftar, alur konfirmasi simulasi, login, start, kembali ke permainan, akun baru memilih distrik, akun tersambung langsung mulai, mode lokal eksplisit, dan renderer baru dimulai setelah start.
- Email konfirmasi nyata, Supabase produksi, build Vite dan loading Phaser aktual tetap perlu diuji di lingkungan proyek asli.
