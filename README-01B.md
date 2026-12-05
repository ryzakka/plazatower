# Plaza Tower — 01B | Uji pembangunan lokal

Ini **patch** untuk paket 01A, bukan proyek baru. Jangan menghapus `public/assets`, `package.json`, `node_modules`, atau `.env` dari proyek 01A.

1. Hentikan Vite (`Ctrl+C`). Cadangkan `index.html` dan `src` lama jika perlu.
2. Ekstrak isi ZIP ke root proyek (lokasi `package.json`). Izinkan penggantian `index.html`, `src/main.ts`, dan `src/style.css`. `src/catalog.ts`, `src/building.ts`, `tests/` dan README ini adalah baru.
3. Jalankan `npm run build` untuk memeriksa TypeScript dan build, lalu `npm run dev`. Buka URL terminal.

## Uji
- Awal: 6 blok lebar lahan kosong. Mode Struktur, klik beberapa sel L1.
- Pilih Ruangan > Lobi masuk, pasang pada dua blok struktur L1. Pilih hunian, toko, atau lift.
- Bangun lantai atas pada blok yang sudah memiliki penopang. Sambungan lift sejajar di dua lantai memberi akses vertikal. Ruangan tanpa akses terlihat lebih gelap. Blok struktur kosong ikut menjadi jalur horizontal.
- Basement B1 sampai B5: hanya utilitas dan akses. Dalam uji ini, basement dibangun dari atas ke bawah di bawah struktur yang sudah ada; aturan penggalian ini masih dapat ditinjau.
- Seret layar untuk menggeser kamera; gunakan roda mouse atau tombol +/− untuk zoom. Tombol L1 mengembalikan kamera, ↑/↓ menggeser satu lantai.
- Mode Bongkar hanya menghapus isi ruangan, bukan struktur. Perluas +1 membuka satu blok lahan di kanan. Refresh untuk memeriksa simpanan lokal.

## Batas lingkup
Mode sandbox **lokal** tanpa biaya dan tanpa durasi konstruksi, belum menggunakan Supabase, identitas pemain, pekerja, riset, transaksi, NPC, tangga/eskalator, atau multiplayer. Aset yang dipakai merupakan 14 contoh jenis ruangan dan satu struktur asli. Lobi dua blok digunakan sebagai representasi pintu masuk sementara. Lift hanya disimulasikan untuk akses, belum dianimasikan. Tidak ada simulasi konsumsi utilitas. Penyimpanan localStorage hanya untuk pengujian; bukan progres produksi. Jangan masukkan data sensitif atau secret key.

Model struktur, katalog, dan renderer dipisahkan agar dapat disambungkan dengan server pada tahap berikutnya. Angka ekonomi belum dipilih. Semua aset tetap ada di folder 01A dan tidak digandakan.

## Pengujian model (opsional)
`npx tsc --target ES2022 --module commonjs --outDir .test-build src/building.ts src/catalog.ts tests/building.test.ts`
Buat `.test-build/package.json` berisi `{"type":"commonjs"}`, lalu jalankan `node .test-build/tests/building.test.js`. Hapus folder `.test-build` setelahnya.
