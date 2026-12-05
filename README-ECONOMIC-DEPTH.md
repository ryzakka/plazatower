# Plaza Tower — Economic Depth & District Life

Patch kumulatif berbasis Tower Renaissance. Ekstrak ke proyek lama setelah membuat cadangan; tidak perlu reset. Tidak menyertakan ulang seluruh aset fondasi. Semua aset gambar yang ada di patch sebelumnya dipertahankan.

## Cara pakai
- Pasar → Persaingan, atau Distrik → Pasar distrik. Dari informasi ruangan usaha (selain kantor), tombol Lihat persaingan kategori ini membuka kategori terkait.
- Tujuh kategori menggunakan laporan penutupan hari virtual terakhir, bukan transaksi real-time. Pangsa = transaksi gedung / transaksi distrik dalam kategori × 100; total nol menghasilkan tanda —. Peringkat seri berbagi posisi. Pembanding rival menggunakan pesaing dengan transaksi terbesar di kategori, selain gedung sendiri.
- Indeks harga = 100 × rata-rata tertimbang kapasitas dari harga terpasang / harga dasar masing-masing jenis. Ini bukan harga nominal tunggal dan bukan pendapatan. Kategori kantor dikecualikan karena pendapatannya menggunakan sewa pekerjaan, bukan pembelian warga.
- Kekurangan kapasitas = max(0, permintaan − kapasitas); permintaan belum terpenuhi = max(0, permintaan − terjual); kapasitas tak terpakai = max(0, kapasitas − terjual). Peluang pasar bukan jaminan keuntungan. Kelas pelanggan dihitung dari transaksi aktual selama penutupan hari.
- Kehidupan distrik menunjukkan penghuni, pekerjaan yang terisi, dan transaksi masing-masing anggota aktif. Tidak mengklaim pelacakan rute/asal pengunjung per individu; ekonomi menggabungkan anggaran warga per kelas di distrik.

## Model & kompatibilitas
Pembelian tetap mematuhi anggaran kelas, kapasitas, prioritas primer, harga, kualitas, kenyamanan, sinergi, segmen, dan produktivitas. Pembagian kuota transaksi sekarang membagikan bagian bulat terlebih dahulu dan menggunakan sisa pecahan, dengan rotasi prioritas jika sama berdasarkan hari/kategori/kelas. Hasil transaksi dan laba dapat berubah; tarif dasar, pajak, waktu virtual, dan biaya konversi tidak diubah. Data partisipasi per kategori dicatat pada laporan harian masing-masing gedung. Proyeksi server hanya menampilkan laporan anggota aktif distrik sendiri pada waktu penutupan yang sama, tanpa saldo, laba, pengeluaran, atau pendapatan per pesaing. Bila data lama belum lengkap atau pemain keluar setelah laporan, pangsa tetap memakai penyebut distrik asli. Data lama tidak direkonstruksi; tunggu penutupan hari setelah backend baru terpasang.

## Pemasangan (PowerShell, folder proyek)
1. Hentikan Vite dan cadangkan proyek. Ekstrak ZIP dengan mengganti berkas lama.
2. `npm run check:assets`
3. `npm test`
4. `npm run test:balance`
5. `npm run build`
6. `node supabase/setup/sync-core.mjs`
7. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`
8. `npm run dev`, Ctrl+F5.
Backend wajib diperbarui; migrasi SQL baru tidak diperlukan (laporan tambahan berada dalam JSON dunia). Jangan menghapus database atau konfigurasi lokal. Jangan membuka gateway tanpa validasi token dalam fungsi; patch mempertahankan pemeriksaan otorisasi yang sudah ada.

## Verifikasi
- 1.031 baris OK/PASS dari npm test (34 baris baru dibanding baseline 997); test baru mencakup harga, kuota, konsistensi pangsa, kelas, privasi, laporan lama, dan penutupan usaha.
- npm run test:balance: simulasi lima skenario hingga 1.008 hari virtual dan dunia 50 pemain selama 144 hari virtual berhasil. Dalam skenario dunia 50 pemain: 0 bangkrut. Bukan jaminan keseimbangan produksi.
- TypeScript dengan deklarasi stub Phaser/Supabase: lulus. Build Vite asli belum berhasil karena tipe vite/client tidak terpasang di lingkungan pengemasan.
- Chromium dengan server/model simulasi dan stub Phaser/Supabase: lulus 1280×800, 390×844, 844×390, 320×640 untuk panel persaingan, pemilihan kategori, daftar 10 anggota, profil publik dan pemeriksaan lebar. Tombol pintasan distrik/ruangan telah dihubungkan tetapi belum diuji dengan renderer Phaser aktual.
- Pemeriksaan 454 referensi aset terhadap gabungan aset fondasi dan patch sebelumnya: lengkap.
- Supabase produksi, interaksi multiplayer nyata, Cron dan rendering Phaser penuh belum diuji/deploy.
