# Plaza Tower — Economic Rebalance

Untuk versi dengan tabel konfigurasi, gunakan [panduan Pengaturan Plaza Tower](README-SETTINGS.md). Panduan di bawah ini berlaku untuk versi lama.

Patch incremental untuk First Journey + District Admission. Cadangkan proyek terlebih dahulu, ekstrak ke root yang sama. Jangan hapus aset atau .env.local yang sudah ada. Patch juga menyertakan first-journey.ts dari District Admission agar UI penerimaan distrik tetap serasi dengan server.

## Instalasi sekali saja

```powershell
npm test
npm run build
node supabase/setup/sync-core.mjs
npx supabase functions deploy plaza-world --no-verify-jwt --use-api
```
Setelah berhasil, `git add .`, `git commit -m "feat: configurable economic balance"`, `git push origin main`. Tunggu deployment Cloudflare Pages berhasil sebelum mengaktifkan diskon konstruksi agar estimasi frontend dan server cocok. Jangan commit kredensial. Tidak perlu SQL. Jangan reset dunia.

## Supabase → Edge Functions → Secrets

Tambahkan masing-masing nama dan nilai sebagai enam secret terpisah (bukan satu secret). Angka menggunakan titik desimal, bukan koma atau persen.

| Nama | Usulan awal | Default lama | Rentang |
|---|---:|---:|---:|
| PLAZA_PURCHASING_POWER | 1.5 | 1 | 0.5–3 |
| PLAZA_CONSTRUCTION_COST | 0.8 | 1 | 0.5–2 |
| PLAZA_OPERATING_COST | 0.85 | 1 | 0.5–2 |
| PLAZA_SERVICE_CAPACITY | 1.25 | 1 | 0.5–2 |
| PLAZA_POPULATION_GROWTH | 0.25 | 0.14 | 0.01–0.5 |
| PLAZA_TAX_RATE | 0.10 | 0.10 | 0–0.3 |

Nilai hilang, kosong, atau tidak valid kembali ke default lama per pengaturan. Nilai desimal harus lengkap (0.8, bukan .8). Keenam angka merupakan konfigurasi publik permainan; tidak ada kredensial yang ikut diproyeksikan. Pengaturan berlaku seragam untuk semua distrik online. Mode uji lokal tetap menggunakan aturan standar lama.

Setelah pemasangan pertama, tidak perlu git push/build/deploy ulang setiap kali mengganti nilai. Server membaca secret dan menerapkan setelah penyelesaian backlog dengan kebijakan sebelumnya, saat permintaan atau Cron berikutnya berhasil memproses dunia. Pendapatan memakai kebijakan yang aktif pada penutupan hari virtual berikutnya. Perubahan tidak menghitung ulang laporan yang sudah ditutup. Perubahan selama server tidak berjalan tidak memiliki riwayat waktu efektif tersendiri. Frontend memperoleh konfigurasi melalui snapshot; segarkan jika perlu. Pasar → Profil & statistik menampilkan aturan aktif. Harga katalog/konfirmasi/rentang mengikuti faktor server; harga konfirmasi yang sudah berubah ditolak.

- Daya beli mengalikan anggaran dasar penduduk sebelum sewa dan tetap tunduk pada permintaan, kapasitas, pekerjaan, harga, serta alokasi pasar.
- Konstruksi mengalikan biaya material dan pekerja lokal baru, dibulatkan per komponen. Tidak mengubah harga lahan, riset, upgrade, biaya pekerja internasional dalam G, atau proyek yang sudah dibayar.
- Operasional mengalikan biaya ruangan, fasilitas, utilitas, dan relaksasi. Laporan harian mencatat tarif pajak yang digunakan.
- Kapasitas pelayanan mengalikan kapasitas usaha transaksi, bukan kapasitas hunian, pekerjaan kantor, atau penyedia utilitas.
- Pertumbuhan populasi mengubah batas kedatangan per hari; target hunian tetap ditentukan daya tarik dan kepuasan. Bukan bonus penghuni otomatis.
- Pajak hanya pada laba positif. Durasi hari tetap 600.000 ms. Tidak mengubah uang awal, saldo, aturan kompetisi, harga jual, atau kurs secara langsung.

## Pengujian lokal
1113 baris OK/PASS, termasuk uji konfigurasi, harga tunggal/massal, penolakan harga lama, penyelesaian proyek setelah penggantian kebijakan, akuntansi, serta simulasi 50 pemain selama 144 hari virtual menggunakan konfigurasi usulan. Pada contoh gedung campuran, akumulasi laba selama 35 hari setelah hari awal: L 13.784 → L 15.322 (+11,16%). Tidak menjamin hasil serupa di produksi atau pertumbuhan dua kali lipat. Pemeriksaan 454 referensi aset lulus setelah fondasi dilengkapi. Build Vite asli terhalang tipe vite/client yang tidak tersedia di lingkungan pengemasan; belum diuji dengan Supabase/Cloudflare produksi. Tidak ada deployment dilakukan oleh asisten.
