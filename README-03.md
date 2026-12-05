# Plaza Tower — Paket 03: Simulasi ekonomi lokal

Patch kumulatif kode berbasis 02BC. Tidak membawa ulang aset maupun node_modules. Ekstrak ke root proyek Plaza Tower (folder yang mengandung package.json), izinkan penggantian `src/`, `index.html`, dan `tests/`. Cadangkan proyek sebelum menimpa. Jalankan `npm run build`, kemudian `npm run dev`.

## Cara menguji

1. Gunakan mode **Lihat** dan klik hunian/usaha untuk mengatur harga dan melihat hasil hari terakhir.
2. Gedung memerlukan pintu masuk, listrik, air, dan hunian yang terhubung. Kebersihan dan keamanan meningkatkan kenyamanan. Pastikan ada toko kebutuhan pokok (misal restoran, kelontong, apotek).
3. Setelah 10 menit waktu nyata, buka **Ekonomi & pasar**. Periksa populasi, kelas, kapasitas, pekerjaan, kebutuhan, transaksi, pemasukan, biaya, pajak, dan laba. Penduduk bertambah bertahap.
4. Coba ubah harga, nonaktifkan ruangan, tingkatkan kualitas, dan lihat perubahan pada penutupan hari berikutnya. Laporan adalah hasil hari yang sudah ditutup, bukan prediksi instan.
5. Konversi Lokal → Global atau sebaliknya dari panel ekonomi. Biaya 7% setiap arah, pembulatan ke bawah. Mata uang virtual saja.
6. Jangan sengaja menghabiskan seluruh modal pada gedung utama uji. Jika saldo negatif, pembangunan, perluasan, dan peningkatan diblokir. Defisit berkelanjutan selama 24 jam waktu nyata menghentikan operasi; Reset uji memulai kembali. Gunakan konversi G→L jika punya saldo untuk menyelamatkan gedung.

## Migrasi

Kunci localStorage baru `plazatower.03.local.v4`, dengan pembacaan dari 02BC/02A/01B jika simpanan 03 belum ada. Gedung, proyek aktif, saldo, level, dan pengaturan ruangan lama tetap dibaca. Simpanan lama tidak ditimpa. Ekonomi mulai dari saat migrasi dengan nol G dan nol penduduk; tidak ada penagihan masa lalu. Simpanan lokal bergantung pada origin peramban; gunakan alamat localhost yang sama.

## Implementasi dan keputusan sementara

- Ekonomi kolektif **satu gedung**; belum ada populasi, pekerja konstruksi, pasar, atau kurs bersama distrik. Tidak ada populasi NPC palsu dari gedung lain. Penjatahan pekerjaan memakai kapasitas dan daya tarik. Kantor non-pos/logistik akan menggunakan sewa jika jenis aset terkait tersedia; katalog aktual tidak menambahkan aset kantor baru.
- Tiga kelas, perubahan kelas bertahap berdasarkan kesejahteraan agregat, kebutuhan primer/sekunder/tersier, anggaran per kelas. Harga/kualitas/kelas menentukan pembagian permintaan ke penjual; kapasitas efektif dan anggaran membatasi transaksi. Klasifikasi toko dari nama masih sementara (lihat `profile` di economy.ts), aset multiguna tidak dipecah menjadi beberapa kategori. Jam operasional digunakan sebagai faktor kapasitas dan pemakaian per hari, belum visual jadwal buka/tutup per jam.
- Perhitungan setiap 600.000 ms, berdasarkan waktu nyata lokal. Offline catch-up maksimal 7 hari (1008 hari virtual). Jeda melebihi batas tersebut dilewati dan dicatat; sistem dorman sesuai kesepakatan belum diimplementasikan. Penyelesaian konstruksi diurutkan berdasarkan waktu selesai sebelum penutupan hari yang sama. Belum ada jam server tepercaya atau perlindungan dari pengubahan waktu/localStorage/tab paralel.
- Permintaan utilitas memakai aktivitas ruangan dari laporan sebelumnya. Konsumsi aktual ditagih sampai batas alokasi yang tersedia; kenaikan aktivitas tercermin pada hari berikutnya. Ini pendekatan sementara untuk menghindari iterasi melingkar antara permintaan, kapasitas utilitas, dan aktivitas. Estimasi di panel manajemen berbeda dari tagihan aktual dalam laporan ekonomi. Biaya usaha terdiri dari tetap dan variabel, relaksasi aktif sesuai ukuran, pajak 10% laba operasional positif (pembulatan ke bawah).
- Kurs lokal 50–120 L/G menggunakan indeks ekonomi gedung sebagai proksi distrik; diperbarui harian, bukan langsung antar pemain. Biaya konversi 7%, saldo bulat. Global belum bisa dipakai untuk pekerja internasional, proyek, atau riset; belum ada transfer antar pemain. Nilai awal 100 L/G. Harga, kapasitas, kebutuhan, dan koefisien merupakan parameter balans awal, bukan nilai final yang disepakati.
- Defisit 24 jam berkelanjutan: operasi berhenti dan pekerjaan aktif dihapus tanpa pengembalian biaya. Bangunan uji tetap tampak gelap sampai reset lokal; pemulihan, pelepasan slot, dan reset akun/gedung server belum tersedia. Tidak ada utang/pinjaman.
- Pengujian: model TypeScript strict dikompilasi, 208 pemeriksaan model lulus (55 building, 27 construction, 78 management, 48 economy), serta pemeriksaan ID HTML dan tipe UI dengan stub Phaser sementara. Stub tidak disertakan. Build Phaser/Vite dan tampilan aktual belum diuji karena dependensi runtime tidak ada di lingkungan pemeriksaan.

## Berkas utama

`src/economy.ts` model ekonomi dan saldo, `src/main.ts` integrasi UI/jam lokal, `src/management.ts` beban per ruangan, `src/construction.ts` membaca saldo negatif, `tests/economy.test.ts` pemeriksaan ekonomi. Semua file kode dari 02BC disertakan untuk patch kumulatif. Tidak ada kredensial Supabase pada patch ini.
