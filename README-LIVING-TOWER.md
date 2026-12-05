# Plaza Tower — Living Tower
Patch kumulatif atas Living World. Pasang di root proyek lama; jangan menghapus aset fondasi, package.json, node_modules, .env.local, simpanan atau database. Cadangkan proyek terlebih dahulu.

1. Hentikan Vite dengan Ctrl+C. Ekstrak ZIP dan ganti berkas yang sama.
2. `npm run build`
3. `npm run dev`
4. Ctrl+F5 di browser.
Tidak perlu SQL/deploy Edge Function apabila backend Feature Completion AKBAR sudah terpasang. Tidak ada perubahan pada folder supabase, model ekonomi, atau format simpanan. Jika backend masih lebih lama, ikuti README-FEATURE-AKBAR.md.

## Perubahan
- NPC representatif memiliki durasi perjalanan berbeda (jalan kaki, tangga, eskalator, lift), berhenti di tujuan, dan kembali. Sebagian perjalanan berasal dari hunian terisi. Rute mengikuti akses aktif dan jam operasi; perubahan jam/struktur/laporan dapat merencanakan ulang NPC. Tidak ada antrean atau simulasi individu permanen. Render maksimal 40 NPC.
- Lift: gunakan enam frame pintu asli. Sumber dan tujuan membuka secara terpisah, sprite NPC tersembunyi ketika dalam perjalanan poros. Gerakan visual bukan simulasi kapasitas lift.
- Eskalator: gambar asli tetap statis; garis kecil bergerak di sepanjang jalur untuk menyiratkan gerak, bukan spritesheet anak tangga animasi penuh. Berhenti bila tidak aktif atau layer disembunyikan. Tangga dan eskalator tetap layer depan; tidak ada perubahan validasi pembangunan.
- NPC memiliki label tujuan serta ikon asli HUD (belanja, kesehatan, kerja, pulang, rekreasi). Ini label aktivitas representatif, bukan kebutuhan individual yang disimulasikan.
- Cahaya hangat lembut pada interior aktif di malam hari. Uap untuk usaha makanan aktif, percikan air dan kilau relaksasi. Aset partikel koin_lokal, level_up, pop_interaksi, uap ditambahkan. Efek sekali tampil untuk kenaikan bintang, ruangan selesai, dan pendapatan kotor laporan ekonomi baru, bukan tambahan saldo per NPC. Tidak dipicu pada pemuatan pertama. Maksimal 24 efek peristiwa dan 36 efek ambien. Pengurangan gerakan OS menonaktifkan sebagian besar animasi.
- Menu: Musik latar aktif/mati dan efek suara aktif/mati terpisah. Musik instrumental sederhana dibuat dengan Web Audio menggunakan melodi orisinal; tidak memerlukan file audio. Default mati untuk pengguna baru; preferensi lokal, perlu interaksi pengguna, berhenti saat tab disembunyikan. Bukan rekaman musik yang disediakan pengguna.

## Pemeriksaan
- Seluruh berkas tests/*.test.ts dikompilasi dan dijalankan dengan Node; 448 baris pemeriksaan OK tercatat, termasuk 16 pemeriksaan baru tower-motion. Jumlah tersebut menghitung baris OK, bukan jumlah total assertion dari seluruh suite.
- TypeScript frontend lulus dengan stub Phaser/Supabase. Referensi 19 aset terkait dan dimensi frame yang relevan diperiksa dari ZIP fondasi.
- Folder supabase identik byte-per-byte dengan Living World.
- Build Vite dengan dependensi asli, animasi aktual dalam Phaser, audio aktual, perangkat ponsel, dan Supabase langsung belum diuji. Tidak mengklaim siap produksi.
- Belum mencakup profil ekonomi individual lengkap 275 pilihan, moderasi, dan kurs setiap saat. Parameter ekonomi tidak diubah pada patch visual ini.
