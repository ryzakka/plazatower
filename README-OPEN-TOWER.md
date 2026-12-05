# Open Tower — Neighbor Visit & Quick Price

Patch lanjutan District Living Streets. Ekstrak ke root proyek setelah patch tersebut. Tidak ada perubahan SQL atau reset. Jangan mengganti `.env.local` atau menaruh secret server pada frontend.

## Perubahan
- Dari tampilan Distrik, pilih gedung tetangga atau Lihat tujuan di panel mobilitas: masuk ke renderer Phaser utama, bukan dialog preview lama.
- Mode kunjungan memakai salinan data visual publik, dengan HUD kunjungan terpisah. Kamera, lantai basement, interior, NPC representatif, transportasi, pencahayaan, dan progres konstruksi memakai renderer yang sama. Data diperbarui pada snapshot server. Jika tetangga tidak lagi tersedia, keluar ke distrik. Kembali ke gedung saya memusatkan kamera ke L1.
- NPC interior menggunakan angka aktivitas, penghuni, dan pekerja laporan terakhir; belum merupakan NPC individu yang persisten atau kelanjutan identitas NPC dari jalan.
- Data konstruksi publik dibatasi ID, target, waktu mulai/selesai. Tidak ada saldo, biaya pembangunan, atau konfigurasi manajemen privat tambahan. Harga publik dan statistik yang telah tersedia tetap terlihat. Mode visitor tidak menyimpan data kunjungan sebagai gedung pemilik.
- Ketuk toko sendiri pada mode lihat: Detail dan Atur harga; hunian: Atur sewa. Dialog pendek menampilkan harga sekarang, dasar, batas, dan Simpan. Validasi harga terbaru serta operasi price server yang sudah ada dipakai. Harga tetangga hanya dapat dibaca.
- Backend lama tetap bisa menampilkan geometri tetapi pekerja dan proyek konstruksi tetangga baru tampil setelah backend diperbarui.

## Pemasangan
1. Ekstrak ke root (file `index.html`, `src`, `tests`, `supabase`).
2. `npm test` dan `npm run build`.
3. `node supabase/setup/sync-core.mjs`
4. Deploy Edge Function `plaza-world` dengan pengaturan deployment proyek yang telah digunakan, termasuk autentikasi aplikasi di fungsi.
5. `git add . && git commit -m "feat: open tower visit and quick price" && git push origin main`

## Checklist manual
- Dua akun aktif dalam distrik yang sama, pilih gedung tetangga. Cek pan, pinch/zoom, peta lantai, basement, NPC, lift, tangga, dan progress bangun.
- Ketuk ruang tetangga; hanya Detail publik, tanpa harga edit, bongkar, atau pengelolaan. Kembali ke distrik, lalu gedung sendiri. Pastikan saldo dan gedung tidak berubah hanya karena kunjungan.
- Ketuk toko/hunian sendiri, Atur harga/sewa, uji harga batas minimum/maksimum dan harga tidak valid, klik Simpan. Cek tampilan, snapshot, dan server. Tes mode lokal serta ponsel potret dan desktop.
- Tutup/dorman gedung tetangga pada lingkungan uji; cek perpindahan keluar dari mode kunjungan pada snapshot berikutnya.

## Verifikasi pengemasan
`npm test` menghasilkan 1.147 baris OK/PASS (termasuk 11 pemeriksaan visitor). Pemeriksaan TypeScript dengan deklarasi sementara untuk dependensi eksternal lulus, bukan build produksi penuh. Build penuh gagal pada `vite/client` yang belum tersedia di lingkungan pengemasan. Tidak ada browser runtime test atau deployment produksi.
