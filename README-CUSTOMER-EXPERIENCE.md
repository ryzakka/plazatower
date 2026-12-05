# Plaza Tower — Customer Experience

Patch kumulatif penerus Live Sales & Daily Recap; berisi juga Daily Stock, Faster Days, Supply Chain, Quick Demolition. Dasar pemasangan: Open Tower & Quick Price yang sudah terpasang (serta District Living Streets, Economic Rebalance, District Admission dan First Journey). Jangan menimpa proyek dengan patch yang lebih lama sesudah memasang ini. Cadangkan proyek dan database dahulu.

## Sistem pelayanan
- Satu hari virtual tetap 5 menit. Penjualan toko/jasa non-kantor berasal dari kuota permintaan kolektif distrik yang direncanakan pada pembukaan hari; kedatangan dijadwalkan dalam batch 4 detik nyata selama jam operasional. Antrean FIFO, pelayanan dan penyelesaian memakai waktu server, bukan klik atau sprite lokal. Jumlah uang dan stok berubah hanya setelah pelayanan berhasil selesai. Kantor tetap memakai model penerimaan Live Sales sebelumnya.
- Durasi dasar: ATM/vending 2 detik, roti/minimarket 3, pakaian/apotek 4, kafe/laundry/jasa 5, restoran 8, salon/klinik 10, bioskop 20. Bintang lebih tinggi dapat memperpendek durasi (minimum 1 detik); jumlah slot simultan ditentukan oleh lebar, bintang dan jumlah pekerja yang dialokasikan saat awal hari. Toko otomatis tidak perlu pegawai. Toko berpegawai tanpa pekerja tidak dapat melayani. Waktu bioskop di sini adalah waktu pelayanan, bukan durasi film atau simulasi okupansi kursi.
- Antrean di dalam ruangan 2 pelanggan per blok; dapat meluber ke blok struktur kosong yang terhubung di lantai sama (hingga 4 blok, 2 pelanggan per blok). Pelanggan menunggu maksimum 12 detik (20 untuk bioskop/klinik). Jika batas antrean, kesabaran, stok, penutupan atau layanan tidak tersedia, pelanggan pergi tanpa membayar. Kepadatan koridor dan pelanggan gagal dapat menurunkan kepuasan gedung pada akhir hari (maksimum 8 poin). Belum menghambat perjalanan lift atau pejalan kaki lain secara fisik. Ruang kosong yang sama berpotensi dipakai oleh antrean beberapa toko; visual membatasi tumpang tindih, bukan reservasi koridor global.
- Pengalihan alternatif hanya satu kali dan hanya ke toko/jasa satu kategori permintaan dan harga satuan sama, yang terbuka, aktif, punya kapasitas harian dan antrean tersisa. Pengalihan diproses saat sinkronisasi server pada hari aktif, bukan jadwal rute individu; untuk menjaga anggaran, kelas pelanggan dan harga tetap sama. Tidak menambah permintaan atau kredit dari transaksi gagal. Jika tidak ada alternatif, pelanggan pergi. Karena sinkronisasi, peluang pengalihan bisa berbeda sesuai waktu permintaan server. Hari yang terlewat tanpa jurnal aktif memakai model catch-up harian sebelumnya; tidak membuat ulang riwayat antrean.
- Harga, kuota, jumlah pekerja, durasi dan batas layanan serta kapasitas antrean ditentukan di awal hari. Perubahan tata letak/bintang/pegawai berlaku pada rencana hari selanjutnya; toko yang nonaktif atau dihapus tidak menyelesaikan pesanan lama. Stok cadangan gudang tetap dipakai ketika stok langsung tidak cukup. Pajak, sewa, biaya dan popup rekap tetap pada penutupan hari; tidak membayar pendapatan dua kali.

## Tampilan
- Antrean dan pelayanan tampil menggunakan atlas NPC yang sudah ada, dengan label antrean, kapasitas pelayanan, bar progres dan penanda koridor. Maksimum 96 sprite antrean per gedung; angka tidak dibatasi oleh jumlah sprite yang ditampilkan. Posisi individu dalam ruangan dan pergerakan jalan masih representatif. Animasi koin per toko muncul untuk transaksi selesai sejak snapshot sebelumnya (dapat menggabungkan beberapa transaksi).
- Bilah ruangan menampilkan stok, jumlah antrean dan slot pelayanan, di samping Detail, Atur harga/sewa, Hancurkan. Detail menunjukkan datang, dilayani, pergi, dialihkan, keberhasilan, waktu pelayanan dan riwayat terakhir jika belum ada jurnal baru. Mode tetangga menerima ringkasan antrean publik saja, tanpa saldo/jurnal pribadi dan tetap hanya-lihat.
- Online memakai polling Live Sales 10 detik ketika halaman aktif, selain sinyal Realtime/Cron. Antrean singkat dapat berlalu di antara snapshot; animasi bukan jaminan bahwa setiap transaksi individual terlihat tepat pada detiknya. Tidak ada tambahan polling posisi NPC. Uji performa beta sebelum mempercepat polling.

## Pengaturan Supabase
`PLAZA_CUSTOMER_EXPERIENCE=true` (default bila secret belum diatur). `false` menghentikan pembukaan jurnal antrean baru; jurnal hari yang sedang berjalan tetap ditutup dengan benar, kemudian Live Sales lama kembali. `PLAZA_LIVE_SALES` dan `PLAZA_SUPPLY_ENABLED` tetap berlaku. Tidak ada SQL baru. Uji lokal menggunakan antrean ketika Live Sales aktif.

## Pemasangan
1. Ekstrak ZIP ke root proyek. Simpan .env.local dan secrets sebelumnya. Jangan ekstrak patch lama sesudahnya.
2. `npm test` lalu `npm run build`. Jika gagal, jangan deploy sampai diperbaiki.
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` (konfigurasi lama; validasi sesi/token dan secret Cron/moderator tetap di backend).
5. `git add . && git commit -m "feat: customer experience and queues" && git push origin main`
6. Pastikan build Cloudflare berhasil, kemudian refresh. Hari berjalan dari versi sebelumnya tetap diselesaikan dengan Live Sales lama, antrean muncul pada hari virtual berikutnya. Tidak perlu reset data atau SQL.

## Verifikasi
- Coba toko fisik kecil dengan pekerja dan stok; periksa saldo hanya bertambah setelah pelayanan, stok berkurang bersamaan, dan rekap tidak menggandakan pemasukan. Uji toko tanpa pegawai, toko kehabisan stok, gudang aktif, toko dihancurkan, dua toko sejenis dengan harga sama, serta dua akun di distrik sama.
- Bandingkan toko kecil/besar, kosongkan beberapa blok koridor di samping toko, perhatikan antrean dan kepuasan. Pastikan pengunjung hanya melihat data publik.
- `npm test`: 1233 baris OK/PASS termasuk 26 pemeriksaan Customer Queue. Pemeriksaan sintaks TS berkas baru/berubah lulus. `npm run build` dicoba dan gagal TS2688 karena dependensi vite/client tidak tersedia di lingkungan pengemasan; pengujian visual Phaser/ponsel dan deployment produksi belum dilakukan. Pengujian beban 50 pemain untuk model antrean baru juga belum dilakukan.
