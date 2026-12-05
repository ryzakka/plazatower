# Plaza Tower — Live Sales & Daily Recap

Patch kumulatif pengganti Daily Stock & Faster Days; dasar sebelumnya adalah Open Tower & Quick Price. Tidak perlu memasang Daily Stock atau Supply Chain & Quick Demolition terpisah bila belum dipasang. Simpan cadangan berkas proyek dan database sebelum mengganti berkas.

## Perubahan
- Bilah objek terpilih menampilkan stok langsung di samping Detail, Atur harga/sewa dan Hancurkan. Stok fisik ditampilkan sebagai sisa/jumlah awal dengan cadangan gudang terpisah. Gudang juga menampilkan stok/kapasitas. Toko baru menunggu pasokan hari berikutnya. Layanan murni tidak punya stok fisik.
- Hari virtual tetap 5 menit. Server merencanakan penjualan distrik dengan model permintaan/anggaran kolektif yang sudah ada pada awal hari, kemudian mengeksekusi kuota selama jam buka. Ini bukan transaksi individual yang dipicu sprite NPC. Harga, kuota, alokasi pekerja, dan biaya tetap yang direncanakan menggunakan snapshot awal hari; perubahan harga atau ruangan memengaruhi alokasi berikutnya. Penjualan yang jatuh tempo ketika toko tidak aktif dilewatkan. Toko dihancurkan tidak mewarisi pesanan lama meskipun dibangun ulang di lokasi sama.
- Saldo Lokal dikredit saat penjualan dijalankan, berdasarkan waktu server. Persediaan langsung berkurang, lalu stok cadangan yang dialokasikan dapat digunakan dari gudang aktif. Tidak ada penjualan tambahan melebihi kuota/stock. Peringatan stok habis mengikuti persediaan hari berjalan; laporan lama tetap berlabel H-1 ketika belum ada rencana hari aktif. Cadangan gudang adalah barang titipan, biaya variabel ditagihkan pada penutupan hari.
- Rekap nonmodal menunjukkan omzet, biaya operasional/utilitas, pajak, laba bersih, dan saldo. Sewa masuk ketika hari ditutup, sedangkan omzet toko/jasa sudah masuk saat transaksi dijalankan. Server hanya menambah selisih laba bersih terhadap penerimaan yang telah dibukukan, sehingga tidak ada pembayaran ganda. Untuk beberapa hari offline yang diselesaikan sekaligus, pop-up menampilkan hari terakhir dan jumlah hari yang diselesaikan.
- Online: polling ketika halaman terlihat setiap 10 detik jika Live Sales aktif; sinyal Realtime dan Cron lama tetap dipakai. Perubahan tampak saat server tersinkron, bukan setiap frame. Peningkatan frekuensi permintaan perlu dipantau pada beta banyak pemain. Tidak ada SQL baru.
- Kunjungan tetangga hanya menerima stok publik; jurnal transaksi, saldo dan rekap pribadi tetap di data pemilik.

## Pemasangan
1. Ekstrak ZIP ke root proyek, timpa berkas yang sama. Pertahankan .env.local dan secrets sebelumnya.
2. `npm test`, lalu `npm run build`. Jangan deploy bila build gagal.
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` (konfigurasi yang sama dengan versi sebelumnya; backend tetap memvalidasi sesi pengguna dan secret Cron/moderator).
5. `git add . && git commit -m "feat: live sales and daily recap" && git push origin main`
6. Pastikan Cloudflare build berhasil. Hari yang sedang berjalan saat pembaruan pertama dapat diselesaikan menggunakan metode lama. Hari berikutnya memulai jurnal transaksi baru. Tidak ada reset progres. Hari lampau yang belum memiliki jurnal tetap diselesaikan dengan metode harian lama, bukan dihitung ulang sebagai penjualan intrahari.

Secret opsional `PLAZA_LIVE_SALES=false` menghentikan pembukaan jurnal baru; jurnal yang sudah berjalan diselesaikan terlebih dahulu. Default aktif. `PLAZA_SUPPLY_ENABLED` dan pengaturan ekonomi/distrik lama tetap berlaku. Jika menonaktifkan Live Sales, kembali ke settlement harian dan polling lama setelah masuk ulang.

## Verifikasi manual
- Bangun hunian, utilitas, dan toko barang fisik yang aktif. Tunggu hari berikutnya untuk stok awal. Ketuk toko dan periksa chip stok; perhatikan pengurangan stok serta perubahan L saat jam buka dan ada permintaan.
- Periksa toko kehabisan stok tanpa gudang, kemudian bandingkan toko dengan gudang aktif. Kuota yang habis tidak bisa ditambah hanya dengan reload.
- Ubah harga di tengah hari: harga baru dipakai dalam rencana hari berikutnya. Hancurkan toko dan pastikan penjualan yang belum jatuh tempo tidak dibukukan.
- Lihat popup rekap, cocokkan pendapatan, biaya, pajak, saldo. Segarkan halaman dan pastikan saldo tidak dibukukan ulang. Coba dua browser pada akun yang sama, serta dua gedung berbeda dalam distrik.
- Periksa log Edge Function, waktu respons, pemakaian kuota Supabase, dan performa ponsel. Pengujian model lulus, tetapi build Vite produksi belum dapat diverifikasi di lingkungan pengemasan karena dependensi vite/client tidak tersedia. Belum diuji secara visual atau dideploy ke produksi.
