# Plaza Tower — Feature Completion 01

Patch kumulatif dari Beta Stabilitas 01. Tidak menghapus aset, tidak mereset database, tidak mengganti format simpanan. Profil ekonomi baru berlaku pada settlement berikutnya. Harga lama disesuaikan dengan batas baru saat dibaca; saldo tidak dikurangi secara retroaktif. Biaya/durasi konstruksi sengaja tidak diubah agar proyek aktif dari versi lama tetap sah. Cadangkan proyek dan data server sebelum memasang; perubahan ekonomi memengaruhi hasil hari-hari berikutnya.

## Isi
- Audit `AUDIT-ASET.md`: inventaris 1.329 gambar asli, referensi terpetakan lama/baru dan yang belum terpetakan langsung. Ini audit statis, bukan pengukuran pemakaian runtime; file resolusi ganda, template, referensi dan frame sumber bukan otomatis aset terbuang.
- 21 profil operasional berbasis keluarga usaha, ukuran dan segmen. Perbedaan harga dasar, jam buka, tenaga kerja, kapasitas, biaya langsung, beban listrik dan air. ATM/vending tidak memakai pekerja tetap. Belum berupa 275 profil yang dituning manual; variasi dalam keluarga masih berbagi rumus. Utilitas non-usaha dan relaksasi mempertahankan fungsi sebelumnya.
- Kenyamanan jalur akses: tangga −5, eskalator −2, lift 0 per perpindahan lantai, pilih jalur aktif dengan pengurangan terkecil, maksimal −30 poin. Tidak ada simulasi antrean. Nilai awal sementara.
- Riwayat margin langsung per ruangan (7 hari virtual terakhir, mulai dari settlement baru, tidak merekonstruksi hari lama). Bukan laba bersih setelah utilitas/pajak. Data ini privat, tidak dimasukkan ke tampilan tetangga.
- Prasyarat riset tambahan untuk kategori mewah (Ekonomi II), ukuran besar tetap menggunakan Teknologi. Ruangan yang sudah dibangun tidak dibatalkan, riset yang sudah dibayar tetap berjalan. Riset lainnya belum berupa pohon penuh.
- Arsip 24 musim terakhir yang tercatat sejak pembaruan (penghargaan sebelumnya jika tersedia dipertahankan). Musim yang terlewat tidak direkonstruksi; bukan arsip historis penuh.
- 15 referensi gambar tambahan: variasi lantai kosong, perancah/papan/terpal proyek, penanda seleksi/validasi, partikel konstruksi/aktivitas, ikon tombol. Efek kegiatan bersifat representatif, bukan transaksi baru. Maksimum 36 efek aktif, mengikuti prefers-reduced-motion. Varian lantai dan tahap proyek otomatis, tanpa pembelian dekorasi tambahan. Tampilan proyek diperbarui saat dunia digambar ulang.

## Instalasi
1. Hentikan Vite, cadangkan folder proyek dan data Supabase, ekstrak ZIP ke root Plaza Tower yang sama. Pertahankan public/assets asli, .env.local, node_modules dan package.json.
2. `npm run build` (berhenti bila gagal).
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api` (backend paket AKBAR telah dipasang; bila belum ikuti README-04/06-AKBAR).
5. `npm run dev`, Ctrl+F5. Tidak ada migrasi SQL baru. Jika frontend dan backend berbeda versi, hasil estimasi ekonomi dapat berbeda.

## Uji
Coba ATM, restoran, laundry, bioskop: lihat detail profil dan utilitas; bandingkan akses tangga/lift; setelah hari virtual selesai lihat riwayat margin. Coba proyek struktur dan ruangan, lihat perancah/terpal, pilihan dan efek. Pastikan tangga layer depan tetap memungkinkan ruang di belakangnya. Periksa musim di layar peringkat. Jalankan `node tests/run-models.mjs` jika TypeScript lokal terpasang. Seluruh 12 file pengujian model pada paket ini berjalan dalam container; 357 baris pemeriksaan OK. Frontend diperiksa dengan stub tipe Phaser/Supabase, bukan build Vite asli; belum uji browser, deployment Supabase, Cron atau beban. Belum menyelesaikan landmark, aset UI jilid 3–4 secara menyeluruh, audio, animasi eskalator, moderasi, kurs instan, dan penyeimbangan seluruh ruangan. Tidak ada deployment otomatis.
