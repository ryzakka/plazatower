# Pengaturan Plaza Tower di Supabase

## Pasang setelah PR digabung

1. Jalankan [migrasi pengaturan](supabase/migrations/202612080001_game_settings.sql) pada proyek Supabase yang menjalankan Plaza Tower. Gunakan jalur migrasi proyek yang biasa Anda pakai. Jika sebelumnya memasang migrasi lewat dashboard, jalankan isi berkas ini sekali di **SQL Editor**.
2. Dari checkout `main` terbaru, sinkronkan model dan deploy Edge Function. Ganti `PROJECT_REF` dengan ID proyek Supabase yang sama.

   ```sh
   node supabase/setup/sync-core.mjs
   npx supabase functions deploy plaza-world --project-ref PROJECT_REF --no-verify-jwt --use-api
   ```

3. Muat ulang gim dan masuk ke mode online. Permintaan pertama yang lolos autentikasi mengisi ketiga tabel dari konfigurasi Edge Function yang sudah terpasang. Buka **Table Editor** dan periksa nilai serta status tiap distrik sebelum melakukan perubahan pertama. Simpan variabel lama sampai hasilnya sudah sesuai.

Tabel yang sudah terisi menjadi sumber konfigurasi untuk Edge Function. Pengubahan pengaturan operasional berikutnya cukup dilakukan di **Table Editor**.

## Tabel yang dapat diedit

| Tabel | Baris | Pengaturan |
|---|---|---|
| `game_settings` | `id = 1` | Chat aktif, mode `review` atau `direct`, mobilitas, kepadatan NPC, masa simpan mobilitas, rantai pasok, penjualan langsung, dan pengalaman pelanggan. |
| `economy_settings` | `id = 1` | Daya beli, biaya konstruksi, biaya operasional, kapasitas layanan, pertumbuhan penduduk, dan pajak. |
| `district_settings` | Satu per distrik | Centang `registration_open` untuk membuka pendaftaran. Nama distrik membantu menemukan baris yang sesuai. |

- Nilai pengali ekonomi memakai `1` untuk 100%. Misalnya `construction_cost = 0.8` berarti 80% dari biaya dasar. `tax_rate = 0.10` berarti pajak 10%, sedangkan `population_growth = 0.14` berarti laju 14%. Database memeriksa rentang angkanya.
- Perubahan pendaftaran dibaca pada permintaan berikutnya. Pemain dapat memilih distrik yang terbuka dan masih punya lahan. Penutupan pendaftaran berlaku untuk pemain baru.
- Pajak, pertumbuhan, dan parameter simulasi harian memakai nilai yang tersedia untuk hari virtual yang baru. Hari yang sedang berjalan diselesaikan dengan kebijakannya sendiri. Biaya konstruksi berlaku pada penawaran proyek baru setelah server membaca pengaturan.
- `PLAZA_MODERATOR_SECRET`, `PLAZA_CRON_SECRET`, kredensial pembayaran, dan secret bawaan Supabase dikelola melalui **Secrets**. Chat publik tetap memerlukan kredensial moderator.

Supabase Table Editor memberi administrator akses edit. Pemain menerima informasi yang diperlukan melalui Edge Function, termasuk status pendaftaran dan aturan ekonomi aktif.
