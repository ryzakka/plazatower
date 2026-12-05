# Plaza Tower — Complete Mechanics

Patch kumulatif di atas Living Tower. Pasang pada root proyek Plaza Tower yang lama, bersama aset fondasi, package.json, node_modules dan .env.local yang sudah ada. Cadangkan folder proyek dan data server terlebih dahulu. Jangan melakukan reset gedung.

## Pemasangan

1. Hentikan Vite (Ctrl+C), ekstrak ZIP dan ganti berkas yang sama.
2. `npm run build`
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`
5. `npm run dev`, lalu Ctrl+F5 di peramban.

Wajib deploy ulang fungsi karena rumus server berubah. Token pengguna tetap diverifikasi di dalam fungsi. Tidak ada migrasi SQL baru; migrasi world dan realtime lama harus sudah terpasang. Frontend baru menyertakan expectedRate dan expectedOutput saat konversi; tab versi lama perlu disegarkan karena server sekarang menolak konversi tanpa kutipan tersebut. Tidak ada perubahan otomatis terhadap server pengguna.

## Profil ruang

- 275 ID katalog memiliki profil data eksplisit (186 usaha, 4 hunian, 62 relaksasi, 15 utilitas, 3 pintu masuk, 2 tangga, 2 eskalator, 1 lift). 275 jalur aset tersedia di ZIP fondasi.
- Tabel `src/room-profile.ts` disusun dari profil lama, aturan semantik berdasarkan jenis produk/jasa, penyesuaian ukuran, dan override terdahulu. Bukan 275 parameter yang dikalibrasi secara manual satu per satu melalui playtest. Variasi serupa boleh memiliki parameter sama. Biaya dan waktu konstruksi belum dibedakan per jenis selain kategori/ukuran, sehingga pekerjaan yang sudah dipesan tidak berubah. Fasilitas pendukung tidak menghasilkan transaksi usaha; sebagian utilitas pendukung (gudang, halte, terminal, loading dock) belum memiliki mekanik spesifik di luar sistem yang ada.
- Kapasitas hunian bintang 1: 10 / 18 / 33 / 48 jiwa untuk hunian sederhana, studio, keluarga tiga blok, keluarga empat blok. Komposisi awal berbeda. Mobilitas kelas mempertimbangkan kepuasan dan penyerapan kerja distrik dari laporan sebelumnya. Angka adalah rancangan keseimbangan sementara. Penghuni lama dipertahankan, tetapi kapasitas dan jumlah penghuni akan disesuaikan oleh siklus ekonomi berikutnya. Harga lama yang berada di luar rentang baru dibatasi ketika digunakan, bukan dihapus.
- Panel informasi ruang menampilkan profil operasional, kapasitas nominal, harga dasar, jam buka, kebutuhan pekerja, listrik/air, biaya tetap dan variabel. Hunian menampilkan komposisi awal.

## Ekonomi bersama

- Mode lokal menggunakan mesin simulasi distrik yang sama dengan satu anggota. Anggaran konsumsi dihitung per kelas setelah sewa, dialokasikan per kelompok dalam setiap tier dengan redistribusi sisa. Kebutuhan primer diprioritaskan; pemenuhan kebutuhan primer memengaruhi plafon belanja sekunder/tersier. Transaksi tidak melampaui kapasitas, permintaan, atau anggaran kelas. Model masih agregat dan tidak melacak rekening individu.
- Laporan ekonomi memperlihatkan populasi, belanja, sisa daya beli setelah sewa, dan persentase pemenuhan primer per kelas (agregat distrik untuk online, bukan saldo privat). Laporan lama tidak memiliki field tambahan; data muncul setelah hari virtual berikutnya.
- Kurs server 50–120 L per G (distrik tanpa blok produktif = 100), diperbarui setelah perubahan relevan serta advanceWorld. Bobot indeks: produktivitas 35%, pemenuhan primer 25%, blok produktif yang tidak dinonaktifkan 20%, stabilitas 15% (saldo nonnegatif dan laba laporan terakhir), populasi 5%. Produktivitas, kebutuhan, dan penghuni menggunakan laporan harian terkonfirmasi; bukan simulasi transaksi setiap detik. Aktif pada komponen aset berarti tidak dimatikan manual, belum tentu memiliki utilitas. Klien memperlihatkan faktor indeks; server menolak kurs/hasil konversi yang sudah berubah, fee tetap 7%. Kurs mode lokal diperbarui saat penutupan hari virtual.
- Manfaat setiap proyek selesai tetap +2% kualitas usaha. Taman juga menambah 3 poin kepuasan penghuni; Pustaka juga mengurangi 10% durasi penelitian baru; Monumen tetap memberi prestise. Semua anggota memperoleh manfaat yang sama. Proyek lama yang sudah selesai memperoleh efek baru. Riset yang sedang berjalan tidak diubah. Harga/durasi riset ruangan baru mengikuti kompleksitas prasyarat; cabang teknologi dan ekonomi tetap maksimal 5 tingkat. Prasyarat lama dan pembukaan terdahulu dipertahankan.

## Pemeriksaan

- 650 baris OK dari seluruh suite model TypeScript yang dikompilasi dan dijalankan di Node. Angka adalah baris pemeriksaan tercatat, bukan ukuran cakupan fitur. Tes tambahan mencakup pemetaan katalog, kelas hunian, kesetaraan mesin lokal/online, konservasi belanja, validasi kurs stale/tampered, perubahan aset langsung, efek proyek, dan ketercapaian semua jalur penelitian yang terkunci.
- TypeScript frontend lulus menggunakan stub dependensi Phaser/Supabase; bukan build Vite asli. Referensi 275 aset katalog diperiksa di ZIP fondasi. Kode backend disinkronkan dari sumber.
- Belum diuji: build Vite dengan dependensi asli, UI dalam peramban, deploy Supabase/Deno, Cron dan pengujian 50 pemain. Percakapan publik tetap default nonaktif; moderasi dan pemblokiran lengkap belum dibuat. Tidak menambah aset visual baru. Penyeimbangan ekonomi per jenis, mekanik utilitas pendukung, arsip kompetisi jangka panjang, dan pengujian keamanan produksi masih perlu dilakukan.
