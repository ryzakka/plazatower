# District Admission Control

Untuk versi dengan tabel konfigurasi, gunakan [panduan Pengaturan Plaza Tower](README-SETTINGS.md). Panduan di bawah ini berlaku untuk versi lama.

Patch kecil untuk First Journey. Ekstrak di root proyek. Empat berkas kode dan satu tes baru. Tidak mengubah aset, chat, ekonomi, atau struktur database.

1. Supabase > Edge Functions > Secrets: tambahkan PLAZA_OPEN_DISTRICTS dengan nilai `arunika` (contoh).
2. Jalankan npm test dan npm run build.
3. Jalankan node supabase/setup/sync-core.mjs lalu npx supabase functions deploy plaza-world --no-verify-jwt --use-api.
4. Git add berkas patch, commit, dan push ke main untuk frontend Cloudflare.

Nilai: `arunika`, `arunika,embun`, atau daftar nama dari Arunika, Embun, Nirmala, Savana, Cakrawala (tidak peka kapital). `all` atau secret tidak ada membuka semua; `none` menutup semua. Nilai kosong atau salah eja menutup semua untuk mencegah pendaftaran tak disengaja. Setelah backend baru terpasang, perubahan secret tidak memerlukan deploy ulang; segarkan permainan untuk melihat proyeksi terbaru. Pemerataan hanya di antara distrik terbuka dan kapasitas 10 tetap berlaku. Distrik penuh tidak membuka distrik lain otomatis. Anggota lama tetap dapat bermain dan pemain dorman dapat memulihkan gedung di distrik asal jika slot tersedia. Validasi bergabung di server, bukan hanya tombol UI. Tidak perlu SQL atau reset. Pengujian model 1057 baris OK/PASS, 26 pemeriksaan khusus. Build penuh perlu diuji lokal karena dependensi vite/client tidak tersedia di lingkungan pengemasan. Tidak ada perubahan langsung pada GitHub/Supabase/Cloudflare.
