# Plaza Tower — Complete Facilities & Multiplayer Controls

Patch kumulatif dari Complete Mechanics. Gunakan pada folder proyek yang telah memiliki Paket 01A beserta seluruh aset aslinya. Tidak mengandung .env.local, key, atau data pemain. Cadangkan proyek dan simpanan database terlebih dahulu.

## Pemasangan
1. Hentikan Vite, ekstrak patch ke root proyek, izinkan penggantian berkas.
2. `npm run build`
3. `node supabase/setup/sync-core.mjs`
4. `npx supabase functions deploy plaza-world --no-verify-jwt --use-api`
5. `npm run dev` dan Ctrl+F5 pada browser.

Tidak ada migrasi SQL baru apabila migrasi sebelumnya sudah terpasang. Backend berubah: deploy ulang diperlukan. Properti opsional blocks pada JSON world lama dimigrasikan secara malas ketika dibutuhkan. Tidak ada reset gedung. Harga proyek lama dipertahankan, dengan decoder lokal menerima quote lama dan baru. Saldo dan ekonomi harian mengikuti formula baru setelah deploy. Aktifkan Cron sesuai dokumentasi Paket 04/06 AKBAR jika belum. Jangan aktifkan PLAZA_CHAT_ENABLED sebelum kebijakan moderasi dan pengujian keselamatan siap.

## Fasilitas pendukung
| ID | Fungsi | Unit bintang 1 | Biaya tetap L/hari | Listrik dasar | Air dasar |
|---|---|---:|---:|---:|---:|
| toko1_gudang | Gudang | 4 | 8 | 1 | 0 |
| toko2_gudang | Gudang | 10 | 16 | 2 | 0 |
| util_loading_dock | Distribusi | 16 | 18 | 3 | 0 |
| util_halte_kota | Kenyamanan akses | 2 | 8 | 1 | 0 |
| util_stasiun_kota | Kenyamanan akses | 5 | 24 | 4 | 1 |
| util_terminal_kecil | Kenyamanan akses | 3 | 14 | 2 | 1 |
| util_terminal_besar | Kenyamanan akses | 6 | 30 | 5 | 1 |

Gudang: potongan biaya variabel usaha barang hingga 8%, proporsional terhadap rasio unit penyimpanan dengan jumlah blok usaha barang aktif. Loading dock: hingga 4% tambahan. Total maksimal 12%; tidak ada simulasi persediaan, pembelian barang, kasir atau pengiriman individu. Usaha jasa tidak menerima potongan. Angkutan: bonus kenyamanan maksimum 8 poin, kenyamanan total dibatasi 100; tidak ada populasi eksternal, armada, lalu lintas kendaraan atau tiket. Fasilitas harus aktif dan terhubung utilitas serta akses. Unit dukungan naik 1,5x dan 2x pada bintang 2/3 (pembulatan). Biaya tetap tidak naik dengan bintang. Biaya utilitas aktual terpisah. Loading dock dan fasilitas angkutan baru hanya dapat dibangun di L1. Fasilitas lama di lantai lain dipertahankan, tetapi tidak aktif. Proyek lama tetap bisa selesai.

Kapasitas ruang kelistrikan kecil, depo sampah, incinerator, dan pusat daur ulang mempunyai pengali berbeda; genset/pompa tetap memakai kapasitas sebelumnya. Relaksasi tidak berubah: 5% per blok, bintang hanya memengaruhi radius, cap 30%.

## Harga konstruksi
Usaha dengan ukuran sama kini bisa mempunyai harga material dan durasi berbeda berdasarkan kebutuhan staf, air, listrik, dan segmen. Fasilitas pendukung juga memiliki pengali. Ini rancangan angka beta, bukan hasil kalibrasi jangka panjang. Biaya proyek yang sudah dimulai tidak berubah. Struktur, lift, tangga, eskalator tetap memakai tarif sebelumnya.

## Aset dan antarmuka
Kelola menampilkan ringkasan fasilitas. Lihat > Detail menampilkan fungsi, unit, dan biaya tetap fasilitas. Katalog memberi penanda khusus L1. Menu > Tampilan transportasi mengganti klasik/batu/prioritas. 12 tekstur standar asli tambahan, termasuk seluruh enam frame lift prioritas, telah diverifikasi jalurnya dalam paket 01A. Tampilan ini lokal pada perangkat, bukan varian ruangan yang dibeli, bukan upgrade dan tidak menambah efek ekonomi. Koleksi lencana menggunakan ikon dan bingkai HUD asli; hadiah tetap diklaim manual dan tidak bertambah.

## Kontrol multiplayer
Online > Distrik dan tetangga memiliki tombol blokir. Daftar pemain diblokir berisi opsi buka blokir. Server menyaring percakapan dan menolak transfer langsung kedua arah, tidak menghilangkan statistik publik distrik, persaingan, atau alokasi ekonomi bersama. Daftar blokir privat dan melekat pada akun, bukan gedung. Percakapan publik tetap nonaktif secara default; panel moderasi, peninjauan laporan dan pengujian penyalahgunaan belum lengkap.

## Validasi
650 baris OK dari seluruh suite model, 55 di antaranya fasilitas baru. TypeScript frontend diperiksa menggunakan deklarasi stub Phaser dan Supabase. Tidak melakukan build Vite asli, uji visual, atau pengujian Supabase produksi. Tidak mengubah proyek cloud. Pemanfaatan aset: 12 tekstur transportasi, 2 bingkai lencana, serta ikon HUD yang sudah tersedia. Pengujian peramban dan keseimbangan masih diperlukan.
