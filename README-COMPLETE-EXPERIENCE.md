# Plaza Tower — Complete Experience

Patch kumulatif berdasarkan Complete Interface. Tidak termasuk ulang seluruh aset fondasi atau dependensi npm. Ekstrak di root proyek yang sama setelah mencadangkan kode. Pertahankan `.env.local`, `public/assets` dan `node_modules`.

## Pemasangan

1. Hentikan Vite dengan Ctrl+C.
2. Ekstrak ZIP ke root proyek, izinkan overwrite.
3. `npm run build`, lalu `npm run dev`. Muat ulang browser dengan Ctrl+F5.
4. Jika Edge Function Complete Facilities sudah dipasang, tidak ada perubahan backend/SQL pada patch ini. Jika belum, ikuti README-COMPLETE-FACILITIES.md terlebih dahulu.

## Mode pemeriksaan

Pilih menu **Pemeriksaan: mati** di sebelah kontrol layer. Tersedia Perlu perhatian, Listrik, Air, Kebersihan, Keamanan, Akses, Produktivitas, Relaksasi, Sinergi lantai. Memilih pemeriksaan mengembalikan mode Lihat dan menutup panel pembangunan; kembali ke pembangunan menutup overlay. Overlay tidak mengubah data maupun biaya.

- Hijau baik, kuning sebagian/kurang, merah masalah, biru penyedia, abu-abu tidak relevan/belum dihitung. Nilai utilitas adalah pemakaian/kebutuhan dari snapshot. Jika listrik atau air mencegah alokasi, kebutuhan utilitas lain juga dapat tidak teralokasi; warna bukan diagnosis sebab tunggal. Ruangan tanpa akses dapat belum mempunyai kebutuhan terhitung.
- Produktivitas memakai laporan hari virtual terakhir; '?' berarti belum ada laporan. Ambang warna <50, 50–79, >=80 adalah pilihan visual, bukan perubahan ekonomi.
- Pilih fasilitas relaksasi aktif melalui layer Ruangan untuk menampilkan sel radius 100%, 75%, 50%. Zona mengikuti jarak pusat sel dan radius bintang saat ini; tidak ada bonus baru. Label tiap ruangan menunjukkan bonus aktual gabungan (maksimal 30%).
- Sinergi menunjukkan bonus aktual tiap ruangan dan tema/persentase dominan di kiri lantai.
- Perlu perhatian menunjukkan ruangan nonaktif, kenyamanan <75%, atau produktivitas laporan terakhir <50%. Klik ruangan untuk membaca alasan. Transportasi depan diberi penanda tersendiri, bukan mewarnai seluruh tapaknya.

## Pratinjau konstruksi

Desktop: pilih Struktur atau Ruangan, arahkan tetikus pada target. Aset asli semi-transparan menunjukkan ukuran dan tapak; hijau/merah menunjukkan hasil validasi lokal. Harga atau alasan penolakan muncul di atas. Untuk online pemeriksaan awal memakai snapshot, termasuk reservasi, prasyarat, pekerja lokal/internasional dan saldo; server tetap berwenang dan dapat menolak harga atau kondisi yang berubah. Klik target valid untuk membuka dialog konfirmasi dengan gambar, ukuran, biaya dan durasi. Pada layar sentuh, ketuk target valid untuk melihat dialog pratinjau/konfirmasi; tidak ada hover wajib. Tidak ada pengurangan saldo sebelum konfirmasi berhasil.

Katalog tetap memiliki pencarian, kategori, ukuran dan filter riset. Kartu lebih lebar untuk aset multi-blok dan gambar memakai contain, tanpa peregangan.

## Pengujian

Seluruh file pengujian model dijalankan dengan TypeScript compiler; 19 pemeriksaan baru inspection.test.ts lulus. Pemeriksaan tipe frontend dilakukan dengan stub Phaser/Supabase. Kontrol HTML diuji di Chromium 1280x800 dan 390x844 dengan fixture dan dependensi stub (sembilan mode, tutup, kembali ke pembangunan, 275 kartu). Render canvas Phaser nyata, asset visual lengkap di browser, build Vite asli, dan koneksi Supabase langsung belum diuji. Tidak ada perubahan pada backend. Tidak ada klaim kesiapan rilis.
