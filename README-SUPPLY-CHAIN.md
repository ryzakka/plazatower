# Diperbarui: baca README-LIVE-SALES.md terlebih dahulu.

# Plaza Tower — Daily Stock & Faster Days + Quick Demolition

**Pengganti penuh patch Supply Chain & Quick Demolition sebelumnya.** Ekstrak ZIP ini saja ke root proyek setelah Open Tower & Quick Price. Tidak perlu memasang ZIP Supply Chain lama dahulu. Jika Anda mempunyai edit lokal yang lebih baru, gabungkan perubahan terlebih dahulu. Cadangkan kode dan database. Tidak ada migrasi SQL atau reset progres.

## Quick Demolition

Fitur sebelumnya tetap disertakan: ketuk ruangan, pilih Detail, Atur harga/Atur sewa jika sesuai, atau Hancurkan. Konfirmasi pembongkaran menyebut ruangan/lokasi, biaya tidak dikembalikan, struktur lantai dipertahankan. Pengunjung gedung tetangga hanya dapat melihat. Gudang yang dihancurkan kehilangan stok titipan.

## Daily Stock

- Semua usaha barang fisik yang didukung katalog (makanan/minuman, kebutuhan harian, apotek, retail, premium, kios/toko buku, gim, mainan, musik, hobi, dan mesin capit boneka) memperoleh stok awal setiap hari virtual. Kantor, ATM, salon, klinik, perpustakaan, arkade, agen perjalanan, dan jasa murni tetap menggunakan batas pelayanan, bukan stok barang.
- Stok awal = 80% kapasitas pelayanan harian yang dihitung dari jenis toko, level, kualitas, tenaga kerja, kenyamanan, jam operasi, dan kebijakan ekonomi (dibulatkan ke atas). Misalnya kapasitas pelayanan 100 transaksi, stok awal 80 unit. Ini adalah parameter desain awal, bukan nilai hasil pengujian pemain.
- Gudang yang aktif dapat memasok cadangan hingga kapasitas layanan toko. Jika stok awal 80, batas layanan 100, dan ada 20 unit cadangan, 100 barang dapat terjual. Jika hanya tersedia 6 unit cadangan, maksimal 86 transaksi; jika tidak ada gudang, maksimal 80. Permintaan dan daya beli tetap membatasi penjualan.
- Stok langsung dipakai dahulu. Cadangan gudang baru dikurangi jika penjualan melewati stok awal. Cadangan dibagi proporsional tanpa duplikasi berdasarkan kategori; stok yang telah dialokasikan tetapi tidak dipakai tetap berada di gudang. Stok toko yang tidak terjual pada hari itu merupakan bagian dari pasokan harian yang diperbarui pada siklus berikutnya, tidak menumpuk gratis. Biaya barang tetap dibebankan saat terjual melalui biaya variabel; tidak ada biaya stok di muka atau pemotongan ganda.
- Gudang 1 blok: 80/120/160 unit untuk bintang 1/2/3. Gudang 2 blok: 200/300/400 unit. Loading dock aktif di lantai dasar: bonus penerimaan 80/120/160 unit per hari virtual. Penerimaan dasar gudang maksimum setengah kapasitas per hari, ditambah kuota loading dock, dibatasi ruang kosong serta kebutuhan cadangan dua hari. Gudang nonaktif tidak memasok. Stok berlebih dikembalikan ke pemasok.
- Detail toko memuat stok awal, barang terjual, isi ulang yang dipakai, sisa stok dan batas pelayanan. Detail gudang dan Kelola memuat stok fisik per kategori dan arus barang. Jika semua pasokan suatu toko habis, renderer utama menampilkan tanda merah `! STOK HABIS H-1` pada toko aktif. Detail gedung tetangga juga dapat menunjukkan tanda publik tersebut, tetapi bukan stok rinci pribadi.
- **Batas versi ini:** ekonomi masih menyelesaikan pasar sekaligus di penutupan hari. Indikator H-1 menunjukkan kehabisan stok dari hari virtual terakhir yang benar-benar dihitung; bukan stok live di tengah hari. Penjualan yang melampaui stok ditolak dalam simulasi harian, dan pasokan diperbarui pada settlement berikutnya. Untuk indikator yang muncul persis saat NPC melakukan transaksi serta refill per jam, dibutuhkan model settlement intrahari; itu belum dibuat. Tidak ada animasi palsu yang dianggap transaksi nyata.
- Secret `PLAZA_SUPPLY_ENABLED` tetap opsional (default true). Nilai false menonaktifkan batas pasokan pada settlement berikutnya dan tidak membuat laporan baru; stok gudang lama tetap disimpan. Mode lokal selalu aktif.

## Hari virtual lebih cepat

- 1 hari virtual = 5 menit nyata (300000 ms), sebelumnya 10 menit. Siklus waktu, pasar, laporan, pertumbuhan penghuni, pemasukan, biaya harian, dan stok dipercepat bersama. 288 hari virtual per 24 jam nyata bila server mengikuti jadwal. Laba tidak dijamin dua kali karena pengeluaran dan keterbatasan stok ikut berubah.
- Durasi musim 7 hari nyata, tenggat bangkrut 24 jam nyata, dormansi, konstruksi dan penelitian tetap menggunakan durasi nyata yang lama. Tidak ada perubahan nominal saldo, modal awal atau proyek terbayar dari patch ini.
- Data kalender lama diproses sesuai jadwal 10 menit sebelum beralih ke 5 menit; siklus berikutnya tidak dibuat mundur untuk menghindari penggandaan hari offline. Jika ada backlog, server tetap memprosesnya secara terbatas. Tampilan jam dan mobilitas mengikuti jadwal server. Pada transisi, hari terakhir yang sudah dijadwalkan mungkin masih berlangsung sampai 10 menit. Cron satu menit dan sinkronisasi client yang ada tidak diubah.
- Durasi 5 menit ditetapkan di `src/day-clock.ts`, bukan secret. Perubahan ini memerlukan deployment backend dan frontend sekali.

## Instalasi

Setelah menyalin berkas (ganti yang namanya sama), jalankan:

```powershell
npm test
npm run build
node supabase/setup/sync-core.mjs
npx supabase functions deploy plaza-world --no-verify-jwt --use-api
```

Gunakan proyek Supabase yang sama; Edge Function tetap memvalidasi JWT dan verifikasi email melalui kode. Pastikan build dan tes lokal berhasil sebelum deploy. Lalu:

```powershell
git add . && git commit -m "feat: daily store stock and faster days" && git push origin main
```

Jangan sertakan .env.local atau rahasia server ke Git. Cloudflare Pages memakai build Vite yang sudah dikonfigurasi. Tidak perlu SQL baru.

## Verifikasi

- Pada gedung uji dengan permintaan tinggi, cek Detail toko setelah penutupan hari. Tanpa gudang penjualan maksimal stok awal. Tambahkan gudang aktif, cek isi ulang pada laporan berikutnya. Jika persediaan habis, lihat penanda merah H-1. Perhatikan bahwa penanda H-1 tidak menjelaskan stok hari yang sedang berjalan.
- Uji toko buku/mainan, restoran, dan minimarket; uji juga jasa murni yang tidak memiliki stok.
- Periksa kalender, laporan dan pemasukan setelah transisi. Cek mode kunjungan dan Hancurkan, serta tampilan desktop/ponsel.
- Bandingkan pendapatan, biaya dan stok beberapa hari; percepatan hari juga mempercepat rugi bagi gedung defisit. Perhatikan performa Edge Function dan backlog karena jumlah settlement harian naik dua kali.

## Pengujian

`npm test` lulus dalam lingkungan pengemasan; mencakup pengujian stok, konservasi gudang selama 100 hari, reset pasokan harian, batas penjualan, dan migrasi jam tanpa penggandaan hari historis. Pemeriksaan TypeScript dengan deklarasi pengganti runtime juga lulus. Build Vite penuh belum berhasil karena paket `vite/client` tidak tersedia di lingkungan ini; pengujian visual browser dan deployment belum dilakukan. Lakukan tes lokal sebelum publikasi.
