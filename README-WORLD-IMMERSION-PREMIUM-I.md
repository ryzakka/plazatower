# Plaza Tower — World Immersion Premium I
Patch kumulatif berbasis World Immersion Plus. Ekstrak ke proyek Plaza Tower yang sudah memiliki aset fondasi. Jangan menghapus folder aset asli atau mereset database.

## Player Identity
- 10 avatar dan 10 latar WebP asli disertakan tanpa perubahan; 20 salinan tampilan 384px dibuat terpisah untuk mengurangi memori gambar. 100 kombinasi gratis, kosmetik, dan dapat diganti.
- Ketuk avatar pada HUD setelah login, atau tombol Ubah foto profil pemain pada Akun Online. Pilih karakter, pilih latar, kemudian simpan. Server memvalidasi ID melalui daftar izin; tidak menerima URL/foto pribadi. Pengguna lama mendapat tampilan bawaan arsitek pria + latar 01 bila belum memilih. Foto profil dapat diubah sebelum bergabung. Data terpisah dari gedung, tetap ada setelah resign, dormansi, atau kebangkrutan.
- Avatar tampil pada tetangga, plot distrik, kunjungan, papan peringkat pemain dan pratinjau penerima transfer. Profil publik ringkas dibuka melalui avatar tetangga atau papan peringkat. Nama yang ditampilkan masih nama gedung; tidak menambah nama akun baru. Saldo, email dan data privat tidak dikirim ke profil publik. Daftar pilihan profil keseluruhan tidak dikirim ke klien. Riwayat kontribusi individual dan avatar chat belum diintegrasikan; chat tetap mengikuti konfigurasi lama.
- `World.playerProfiles` merupakan properti JSON opsional dengan kunci ID akun yang berasal dari autentikasi server. Tidak mengubah skema tabel. Akun lama, progres, saldo, dan bangunan dipertahankan.

## Premium Architecture dan Environment
- Detail sambungan batu, kapitel, lis atap dan aksen emas pada dinding terbuka; geometri tetap mengikuti kontur modular yang sama di Gedung dan Distrik.
- 16 tekstur lingkungan prosedural diperbarui (lima far, grove, grass, dan paving). Dimensi sama, lima tema tetap kosmetik. Aset interior, logo distrik, portrait sumber dan latar asli tidak berubah. `scripts/premium-environment.py` disertakan sebagai sumber tekstur; tidak perlu dijalankan untuk pemasangan.
- Antarmuka Open View dipertahankan; editor profil satu dialog dengan pratinjau dan dua tab. Tidak ada panel permanen baru.

## Instalasi
1. Hentikan Vite, cadangkan proyek, ekstrak ZIP ke root proyek dan izinkan penggantian berkas.
2. `npm run check:assets`
3. `npm run build`
4. `node supabase/setup/sync-core.mjs`
5. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`
6. `npm run dev`; Ctrl+F5; login dan uji perubahan profil. Flag no-verify-jwt mempertahankan konfigurasi paket sebelumnya; autentikasi JWT tetap dilakukan oleh Edge Function melalui auth.getUser. Tidak menjalankan SQL baru.

## Verifikasi
- `npm test` keluar dengan kode 0; 13 pemeriksaan profil baru berhasil, 774 baris OK/PASS pada rangkaian tes (bukan jumlah assertion unik).
- `npm run check:assets`: 454 referensi, 0 hilang, dengan aset fondasi terpasang.
- TypeScript frontend lulus dengan stub Phaser/Supabase.
- Chromium fixture 1280x800, 390x844, 844x390: login simulasi, memilih avatar dan latar, menyimpan melalui model server simulasi, HUD berubah, dan distrik menampilkan avatar. Tidak ada kesalahan halaman yang tertangkap. Tidak menguji server produksi atau Phaser aktual.
- Build lengkap belum dapat diuji karena tipe vite/client tidak terpasang di lingkungan pengemasan. Deploy belum dilakukan. Visual masih prosedural, belum identik dengan mockup artistik. Atmosfer dan globe premium merupakan tahap berikutnya.
