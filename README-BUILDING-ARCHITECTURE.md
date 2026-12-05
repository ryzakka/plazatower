# Plaza Tower — Building Architecture
Patch kumulatif berbasis Art Direction Open View.

- `src/building-shell.ts`: renderer kontur arsitektur murni, koordinat tetap 128 px per blok; dinding kiri/kanan hanya pada tepi terbuka, atap per bentang tertinggi, fondasi di bagian bawah yang tidak memiliki struktur lagi, warna basement tersendiri. Tidak menciptakan blok tambahan.
- `src/main.ts`: layer grafis arsitektur di belakang interior/transportasi/NPC. Dihitung ulang saat struktur berubah.
- `src/worldview.ts`: geometri yang sama dalam Canvas2D distrik dan kunjungan gedung; padding kanvas untuk ornamen, koreksi posisi NPC jalan terhadap padding. Label nama/populasi berada pada satu garis dasar lahan.
- `src/open-view.css`: label distrik tanpa bingkai bertumpuk dan baseline lahan konsisten.

Pasang ke root proyek yang sama (backup dahulu); jalankan `npm run check:assets`, `npm run build`, `npm run dev`. Tidak diperlukan SQL atau deploy Edge Function jika backend Complete Balance & Release sudah terpasang. Tidak mengubah save, kapasitas lahan, biaya, ataupun aturan konstruksi.

Pengujian: 14 pemeriksaan geometri baru; seluruh tes model dijalankan, TypeScript frontend dengan stub lulus; fixture Chromium Canvas2D distrik 1280×800 dan 390×844 lulus. Rendering Phaser sebenarnya belum diuji. Pratinjau gedung adalah komposisi aset asli dengan geometri renderer, bukan screenshot runtime. Atap dan dinding dibuat secara prosedural agar beradaptasi dengan kontur; bukan paket tekstur eksterior baru.
