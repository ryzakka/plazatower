# Plaza Tower — Art Direction: Open View

Patch kumulatif dari Art Direction, dapat dipasang langsung di atas Release Polish. Tidak perlu memasang Art Direction lama dahulu. Jangan menghapus folder aset atau `.env.local`.

## Desain
- Dunia gedung tetap memenuhi viewport; HUD satu bilah tipis dengan ikon dan pemisah, tanpa kotak per statistik. Pada ponsel, logo besar disembunyikan dari HUD (tetap di menu), dan bilah statistik dapat digeser horizontal.
- Navigasi tiga skala mengambang tanpa bingkai luar. Tombol `⋯` membuka kontrol tangga, pilihan layer, dan pemeriksaan; ditutup ketika pemain mengetuk dunia atau berpindah skala.
- Satu bilah aksi di bawah, dan kamera berupa deretan kecil terpisah. Pada potret, kamera disusun horizontal. Zoom awal memanfaatkan lebih banyak lebar viewport; cubit dan seret dipertahankan.
- Panel konstruksi hanya tampil ketika dipilih. Tab sederhana, katalog bergambar dengan pemisah, tanpa bingkai berlapis. Pembelian lahan, pekerja, proyek, dan semua mode masih tersedia.
- Distrik dan globe tidak lagi berada di kotak luar dengan margin. Statistik berupa teks sejajar, detail globe satu permukaan, kompetisi tetap tersedia di bagian bawah yang dapat digulir.
- Dialog memakai satu bidang krem dan garis pemisah. Ornamen asli tetap dipakai untuk ikon, logo, serta tombol menu utama. Tidak ada perubahan ekonomi, aturan pembangunan, atau format penyimpanan.

## Instalasi
1. Hentikan Vite (`Ctrl+C`) dan cadangkan proyek.
2. Ekstrak ZIP ke folder proyek yang sama, timpa berkas yang ada.
3. Jalankan `npm run check:assets`, `npm run build`, lalu `npm run dev`.
4. Muat ulang dengan `Ctrl+F5`.

Tidak perlu SQL atau deploy ulang Edge Function bila backend Complete Balance & Release telah terpasang.

## Verifikasi
- 711 pemeriksaan model bertanda OK; 377 referensi aset diperiksa, tidak ada yang hilang.
- TypeScript ketat dengan stub dependensi lulus.
- Fixture Chromium pada 1280×800, 390×844, 844×390: HUD satu baris, kontrol layer buka/tutup, tab konstruksi, 10 lahan distrik, 5 pin globe, menu dan alur online simulasi. Gambar pratinjau menggunakan data contoh. Phaser tidak merender gedung di fixture; build asli dan kontrol pada perangkat fisik serta Supabase belum diuji dalam patch ini.
