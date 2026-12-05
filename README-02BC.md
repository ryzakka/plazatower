# Plaza Tower — 02BC: Manajemen Gedung
Patch kumulatif untuk 01A + patch 02A (tidak menyertakan aset atau dependensi). Berhentikan `npm run dev`, ekstrak ke root proyek, timpa file, jalankan `npm run build` dan `npm run dev`.

## Uji cepat
- Gedung dan proyek lama, saldo, serta waktu selesai dimigrasikan dari 02A ke penyimpanan 02BC yang terpisah; penyimpanan lama tidak dihapus. Jika belum pernah memasang 02A, simpanan 01B/01C masih dapat diimpor dengan modal uji awal. Setelah migrasi, perubahan 02BC tidak disalin kembali ke 02A.
- Klik Manajemen gedung untuk kapasitas, kebutuhan, penggunaan, perkiraan biaya, prioritas kategori, aktivitas uji dan tema lantai.
- Mode Lihat, klik ruangan untuk status, upgrade dan aktif/nonaktif. Pintu masuk tidak dapat dimatikan; transportasi tidak mempunyai level.
- Bangun lobi, genset, pompa, ruang kebersihan, ruang keamanan serta hunian/usaha. Matikan genset untuk menguji lift/eskalator dan ruangan yang kehilangan listrik. Kekurangan kebersihan/keamanan hanya menurunkan kenyamanan.
- Upgrade genset dari 1 ke 2 bintang menambah kapasitas 50%, tarif per unit tetap. Upgrade relaksasi menambah radius 2/4/6 blok, bukan besaran bonus dasar. Pengaruh radius terdekat, 100/75/50%, total maksimum 30%. Tema lantai dihitung dari blok ruangan fungsional, bonus hanya untuk kategori dominan di lantai yang sama; seri tidak mendapatkan tema. Nama lantai opsional.

## Batasan dan asumsi versi lokal
- Konsumsi dasar + aktivitas uji (slider global); belum ada populasi, jam operasional, pengunjung atau pendapatan aktual. Estimasi biaya utilitas menurut pemakaian dan relaksasi menurut ukuran **tidak didebet** sampai settlement ekonomi berikutnya, sehingga saldo tidak habis tanpa sistem pendapatan. Upgrade tetap didebet.
- Prioritas listrik infrastruktur transportasi sebelum distribusi hunian/usaha/relaksasi/pendukung; penyedia utilitas menggunakan akses fisik pemeliharaan (tanpa konsumsi utilitas sendiri) untuk menghindari dependensi sirkular. Ini asumsi prototipe, belum aturan final.
- Kapasitas, tarif, biaya upgrade, radius, bonus tema, faktor usaha dan klasifikasi tema sementara di `src/management.ts`. Kategori katalog 01C tetap sementara; penyedia kebersihan tambahan depo, pengolahan, daur ulang. Fasilitas pendukung lain belum punya efek khusus. Faktor kapasitas/kualitas/batas harga/biaya usaha tersedia sebagai data, belum dikaitkan dengan transaksi.
- Simulasi lokal tidak aman untuk ekonomi kompetitif produksi. Tidak ada Supabase atau settlement server di patch ini.
- Pengujian model: kompilasi strict TypeScript dan ketiga suite logika (`building`, `construction`, `management`) lulus 160 pemeriksaan termasuk setup. Paket dependensi Phaser/Vite tidak tersedia di lingkungan pengemasan; build lengkap dan uji peramban belum dilakukan.
