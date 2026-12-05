# Plaza Tower — 01A / Uji fondasi web
Tahap pertama untuk memvalidasi lingkungan VS Code, npm, Vite, Phaser, TypeScript dan aset asli. Seluruh berkas dalam folder assets pada ZIP sumber dipertahankan di public/assets. Kode Flutter lama tidak disertakan. Tampilan ini adalah pratinjau aset, bukan gameplay final; autentikasi, multiplayer, konstruksi, ekonomi, dan basis data belum diimplementasikan. SDK Supabase disiapkan sebagai dependensi saja, tanpa koneksi aktif. Jangan menaruh service-role key pada frontend.

## Menjalankan
Ekstrak isi ZIP ke folder proyek baru, lalu jalankan `npm install`, diikuti `npm run dev`. Buka alamat Local yang dicetak Vite. Gunakan tombol panah pada pratinjau untuk berganti aset. `npm run build` menghasilkan dist untuk Cloudflare Pages (build command npm run build, output dist). Phaser sengaja menggunakan seri 3.90 untuk fondasi stabil API v3, bukan seri 4.

## Status pengujian
Berkas aset dan integritas ZIP diperiksa pada saat pembuatan. Instalasi npm dan pengujian runtime di komputer pengguna masih diperlukan.
