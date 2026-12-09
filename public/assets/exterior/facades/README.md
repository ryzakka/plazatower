# Sampel Fasad Modular

Paket ini berisi 18 sprite PNG RGBA untuk dinding dan ornamen di luar bangunan. Lihat [dua contoh susunan fasad](pratinjau.png) dan [manifest aset](manifest.json).

| Jenis | Jumlah | Ukuran dalam petak |
| --- | ---: | --- |
| Bahan dinding | 4 | 1 × 1 |
| Panel kaca | 5 | 1 × 1, 2 × 1, 1 × 2 |
| Lis antarlantai | 3 | 1 × 1, 2 × 1 |
| Kanopi | 2 | 2 × 1 |
| Lampu | 2 | 1 × 1 |
| Balkon tanaman | 2 | 1 × 1, 2 × 1 |

Setiap petak berukuran **128 × 128 piksel**. Ukuran ditulis lebar × tinggi. Tepi transparan sudah berada di dalam kanvas setiap sprite. Simpan batas kanvas saat menyusun aset. Gunakan `nearest` jika ukuran sprite perlu diubah di layar.

`cells` mencatat ukuran petak dan `anchor` menunjukkan posisi seni di dalam kanvas. Letakkan bahan di seluruh petak, kaca pada bukaan di lapisan fasad, lis di garis bawah lantai, kanopi di bagian atas petak, lampu di tengah, serta balkon di sisi bawah. Letakkan ornamen di atas bahan atau panel yang dipilih. Kaca memakai alpha parsial di bagian dalam bingkainya.

Untuk katalog, `currency` memakai `local`. Bahan dinding mengikuti pola buka sekali dan ornamen dihitung per keping. Harga dapat ditentukan setelah sampel tampilan dipilih.
