# Plaza Tower — Paket 01C
Patch untuk proyek 01A + 01B. Hentikan server dengan Ctrl+C, ekstrak ke root proyek, timpa file yang sama, jangan hapus public/assets, node_modules, package.json atau .env. Jalankan `npm run build` lalu `npm run dev`. Gunakan origin localhost:5173 yang sama agar penyimpanan lokal 01B tetap terbaca. Tidak perlu npm install ulang bila dependensi masih tersedia.

## Perubahan
- Katalog 275 entri: 201 aset toko/hunian/lobi (termasuk utilitas kecil), 59 relaksasi, 10 utilitas besar, 1 lift, 2 tangga dan 2 eskalator. Aset variasi resolusi tidak digandakan. Pencarian nama, filter kategori dan lebar.
- Tangga menggunakan 2 blok x 2 lantai; eskalator 3 blok x 2 lantai. Klik lantai bawah dan blok paling kiri dari tapak, arah kanan/kiri menentukan koneksi naik. Kedua lantai perlu struktur lengkap dan kosong. Pembongkaran dari salah satu lantai menghapus fasilitas utuh, struktur tetap. Jalur berfungsi dua arah, belum ada animasi atau konsumsi listrik.
- Seluruh jenis lobi pada L1 berfungsi sebagai pintu masuk. Lobi lama 2 blok tetap kompatibel. Ruangan relaksasi belum memiliki bonus ekonomi dan dibatasi di atas tanah pada tahap ini.
- Mode lihat saat membuka gedung yang sudah ada. HUD lebih ringkas, katalog responsif.
- ID lama dan kunci localStorage tidak berubah. Katalog baru dapat dibangun secara bebas dalam mode uji, tanpa riset, biaya, atau durasi.

## Uji
1. Refresh setelah patch, pastikan gedung 01B muncul kembali pada origin yang sama.
2. Pilih Ruangan, cari “restoran”, pilih lebar 3 atau 4. Coba filter relaksasi/utilitas.
3. Buat struktur kosong 2 lantai dan 2 blok untuk tangga, atau 3 blok untuk eskalator. Hubungkan dengan lobi. Pilih arah, klik bagian paling kiri lantai bawah. Cek akses menggunakan mode Lihat; bongkar dari salah satu lantai.
4. Coba layar potret dan tombol zoom. Jangan gunakan Reset uji bila ingin menjaga gedung.

## Batasan
Klasifikasi katalog disusun dari nama dan paket aset, masih sementara (belum klasifikasi ekonomi final). Ukuran tapak tangga dan eskalator mengikuti kanvas aset; reservasi seluruh tapak adalah usulan implementasi uji. Belum ada ekonomi, penelitian, utilitas aktif, NPC, Supabase, atau animasi perjalanan. Ini bukan build produksi. Tes TypeScript untuk model pembangunan dan pemeriksaan 275 jalur gambar berhasil; build Vite/Phaser dan pengujian visual runtime belum dilakukan di lingkungan ini. Tes model dapat dijalankan sebagaimana README-01B.md dengan sumber terbaru.
