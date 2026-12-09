# Fasad Modular

Katalog berisi 42 sprite PNG RGBA. Lihat [menara kaca dan apartemen bata](pratinjau.png), [empat susunan koleksi Tropis, Klasik, Industrial, dan Art Deco](pratinjau-koleksi-02.png), serta [manifest aset](manifest.json).

| Jenis | Jumlah | Ukuran dalam petak |
| --- | ---: | --- |
| Bahan dinding | 8 | 1 × 1 |
| Panel kaca | 9 | 1 × 1, 2 × 1, 1 × 2, 3 × 1, 2 × 2 |
| Lis antarlantai | 7 | 1 × 1, 2 × 1, 3 × 1 |
| Kanopi | 6 | 2 × 1 |
| Lampu | 6 | 1 × 1 |
| Balkon tanaman | 6 | 1 × 1, 2 × 1 |

Setiap petak berukuran **128 × 128 piksel**. Ukuran ditulis lebar × tinggi. Tepi transparan sudah berada di dalam kanvas setiap sprite. Simpan batas kanvas saat menyusun aset. Gunakan `nearest` jika ukuran sprite perlu diubah di layar.

`cells` mencatat ukuran petak dan `anchor` menunjukkan posisi seni di dalam kanvas. Letakkan bahan di seluruh petak, kaca pada bukaan di lapisan fasad, lis di garis bawah lantai, kanopi di bagian atas petak, lampu di tengah, serta balkon di sisi bawah. Letakkan ornamen di atas bahan atau panel yang dipilih. Kaca memakai alpha parsial di bagian dalam bingkainya.

Harga di Toko Kustomisasi memakai mata uang Lokal. Bahan dinding dibuka sekali dan dapat dipakai ulang. Panel kaca serta ornamen dibeli per keping dan kembali ke koleksi saat dilepas.
