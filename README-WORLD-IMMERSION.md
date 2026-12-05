# Plaza Tower — World Immersion

Patch kumulatif di atas Building Architecture / Open View. Ekstrak ke root proyek yang sudah memiliki aset fondasi, bukan direktori baru. Tidak menghapus atau mengganti gambar interior, NPC, transportasi maupun ikon/logo lama. Seluruh 10 aset distrik kiriman pengguna disalin byte-for-byte ke `public/assets/immersion/` dengan nama konsisten.

## Instalasi
1. Hentikan Vite (Ctrl+C), cadangkan proyek.
2. Ekstrak ZIP ke root proyek, izinkan penimpaan berkas.
3. `npm run check:assets`
4. `npm run build`
5. `npm run dev`, lalu Ctrl+F5 pada browser.

Tidak ada perubahan backend atau migrasi; bila backend Complete Balance & Release sudah aktif tidak perlu SQL maupun deploy ulang. Patch tetap menyertakan kode kumulatif backend lama tanpa perubahan. Jangan menghapus public/assets asli.

## Implementasi
- Gedung: tekstur langit/awan, latar gunung dan pepohonan berbeda per distrik, paralaks horizontal, tint waktu, rumput, paving dan tanah basement. Pool sprite memperbarui hanya tile terlihat. Arsitektur bersama memperoleh detail jendela sisi, lis, tanaman atap dan bendera pada atap tertinggi, tanpa mengubah grid.
- Distrik: tekstur yang sama, lahan kosong, lampu, kendaraan dekoratif, trotoar dan jalan. Pengunjung visual tetap mengikuti mekanisme lama. Lanskap/skyline jauh adalah dekorasi, bukan jumlah gedung pemain.
- Globe: susunan portrait dan landscape tersendiri, lima pulau dengan lingkungan berbeda, logo resmi, skyline kecil dari data publik bangunan aktif, penanda proyek selesai. Profil publik dan aturan privasi lama tetap berlaku.
- Identitas distrik: ikon kecil HUD, profil akun, bendera gedung; logo lengkap dalam pemilihan distrik dan Globe. Aturan join tetap dari server.
- Transisi: zoom/fade singkat antartampilan, bukan satu kamera fisik 3D; menghormati prefers-reduced-motion. Tidak mengubah navigasi/panel Open View.
- Mobil dan ornamen visual tidak menciptakan transaksi/populasi baru. Lingkungan tekstur prosedural masih merupakan tahap awal, bukan aset gambar konsep. Koleksi avatar dan latar profil belum ada pada berkas input yang diperiksa, sehingga pilihan avatar personal belum diterapkan. Tidak ada pengubahan aset lama.

## Pengujian
- npm test: berhasil, 801 baris hasil OK/PASS (jumlah baris, bukan hitungan assertion unik).
- check:assets: 275 katalog, 414 referensi, 0 hilang/kosong dengan aset fondasi.
- TypeScript frontend: berhasil dengan stub Phaser/Supabase.
- Chromium fixture: 1280x800 dan 390x844, sepuluh lahan, gambar distrik, lima logo globe, pemilihan Cakrawala. Data simulasi, Phaser dan Supabase stub. Tidak memvalidasi renderer Phaser sungguhan.
- Build Vite penuh terhalang: dependency vite/client tidak tersedia di lingkungan ini. Jalankan npm run build pada proyek asli. Pengujian langsung Phaser, gestur dan Supabase belum dilakukan.
