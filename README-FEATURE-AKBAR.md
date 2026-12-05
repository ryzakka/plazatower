# Plaza Tower — Feature Completion AKBAR

Patch kumulatif dari Feature Completion 01. Memerlukan fondasi 01A dan semua aset asli (folder public/assets). Tidak menghapus data, tidak mengubah nama ID ruangan, tidak memerlukan SQL baru apabila konfigurasi dunia dan sinyal Realtime dari paket sebelumnya sudah dipasang. Cadangkan proyek dan data server sebelum menerapkan perubahan.

## Isi
- 33 referensi gambar UI baru dari Jilid 3–5: bingkai dialog, judul, tab, kartu katalog, navigasi Gedung/Distrik/Globe, dompet, medali peringkat. Lihat AUDIT-ASET-AKBAR.md. File ini adalah audit referensi statis. Gambar asli tidak disertakan ulang.
- Panel Penelitian di Online: pencarian, keluarga usaha, status siap/terkunci/selesai, biaya, prasyarat, indikator 5 level teknologi dan ekonomi, riset aktif, penyelesaian G. Untuk ruangan non-starter 3–4 blok, tambahkan prasyarat satu ruangan lebih kecil dari keluarga operasional yang sama bila tersedia. Prasyarat selalu menuju ukuran lebih kecil (tidak melingkar). Riset lama dan pekerjaan riset yang sudah dimulai tidak dibatalkan. Aturan starter lama selain koreksi kategori tetap sama. Parameter keseimbangan awal.
- Katalog pembangunan online menunjukkan ruangan terkunci dan mengarahkan ke menu Online. Mode uji lokal tetap bebas seperti sebelumnya.
- Penyesuaian individual untuk 33 ID usaha (ROOM_OVERRIDES), di atas 21 profil keluarga sebelumnya. Belum seluruh 275 pilihan dituning manual. Ruang kelistrikan kini memasok daya; toilet, ruang tunggu, taman dalam menjadi fasilitas relaksasi non-pendapatan. ID aset tidak berubah; efek berlaku pada settlement berikutnya. Harga lama tetap dibatasi oleh harga minimum/maksimum baru ketika dibaca.
- Gedung dorman/bangkrut tampil sebagai siluet di slot yang belum digunakan lagi dalam distrik sendiri. Siluet tidak memuat identitas, saldo, interior, atau data privat; tidak ikut skyline global, populasi aktif, atau peringkat. Siluet hilang ketika data lama dihapus atau slot diisi pemain aktif. Belum arsip permanen setelah pengunduran diri.
- Proyek kolektif memiliki indikator pendanaan serta ilustrasi mini CSS taman, monumen, dan pustaka setelah selesai. Ini kartu visual, belum aset landmark besar di jalan distrik.
- NPC jalan distrik mengikuti posisi visual gedung asal dan tujuan yang memiliki akses masuk serta aktivitas; masih representasi visual, bukan simulasi perjalanan individu server. Mendukung prefers-reduced-motion.
- Medali visual peringkat 1–3, UI dunia dan navigasi dengan aset asli. Globe tetap 2D dan tidak menunjukkan interior distrik luar.
- Efek suara antarmuka asli sintetis sederhana (Web Audio), default mati, dapat diaktifkan melalui Menu. Tidak ada musik latar baru dan tidak ada file audio pihak ketiga.

## Instalasi
1. Hentikan Vite (Ctrl+C). Cadangkan folder dan data Supabase. Ekstrak ZIP ke root plazatower, izinkan penggantian. Jangan hapus .env.local, package.json, node_modules, atau public/assets.
2. `npm run build` — berhenti jika gagal.
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` — backend perlu diperbarui karena perubahan riset, kategori ruangan, ekonomi dan proyeksi publik. Fungsi tetap melakukan validasi token secara internal. Tidak perlu SQL tambahan jika migrasi sebelumnya sudah aktif.
5. `npm run dev`, buka localhost, Ctrl+F5.

## Uji
- Buka menu Online → Penelitian, cari ruangan 3/4 blok. Cek biaya, syarat, status, riset aktif, dan kartu terkunci di katalog. Selesaikan riset dan cek katalog kembali.
- Bangun atau lihat ruang kelistrikan, toilet, ruang tunggu, taman dalam: fungsi bukan toko. Lihat 33 profil terpilih (mis. restoran cepat saji/sushi, ATM, laundry, klinik) pada detail setelah settlement.
- Periksa dialog, HUD, katalog, tiga tombol skala, peringkat, kartu proyek. Uji desktop dan potret.
- Aktifkan/matikan suara lewat Menu; tidak ada autoplay.
- Uji perjalanan representatif antar gedung dan siluet dorman/bangkrut di akun uji. Jangan sengaja mereset akun utama.

Pengujian: 487 baris pemeriksaan model OK; pemeriksaan TypeScript semua file frontend memakai stub Phaser/Supabase karena dependensi asli tidak tersedia di lingkungan pengujian; semua 33 path UI terverifikasi. Belum diuji build Vite asli, tampilan browser, deployment Supabase, Cron, Realtime, atau beban 50 pemain. Chat tetap dinonaktifkan secara default; tidak ada aktivasi otomatis. Kurs masih diperbarui pada settlement, belum realtime penuh. Animasi eskalator, musik, landmark dunia penuh, moderasi dan penyeimbangan lengkap masih perlu pengerjaan. Tidak menyatakan siap rilis.
