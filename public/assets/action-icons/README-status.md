# Ikon status dan tindak lanjut Plaza Tower

Paket kedua memuat 12 ikon pixel art PNG transparan 32 × 32 px. Aset terdaftar di [katalog antarmuka](../../../src/ui-icon-catalog.ts) dan diperiksa pada ukuran tampil 20 px.

| Aset | Kunci katalog | Pemakaian |
| --- | --- | --- |
| [Rincian unit](rincian-unit.png) | `unitDetails` | Buka rincian dari kartu unit, gerai, atau hunian. Gunakan nama unit di label aksesibel. |
| [Sisa waktu](sisa-waktu.png) | `remainingTime` | Tampilkan di samping hitung mundur konstruksi, riset, promosi, atau kiriman. Cantumkan satuan waktu. |
| [Kiriman tiba](kiriman-tiba.png) | `shipmentArrived` | Kiriman sudah mencapai lokasi. Jika belum diterima, tampilkan penyebab seperti menunggu ruang rak atau dock aktif. |
| [Antrean perbaikan](antrean-perbaikan.png) | `repairQueue` | Perawatan yang sedang menunggu teknisi. Tampilkan posisi antrean atau kondisi unit. |
| [Pemesanan otomatis](pemesanan-otomatis.png) | `autoRestock` | Aturan pengadaan ulang otomatis di Kebijakan Mal. Nilai aktif dan syarat manajer tetap terlihat. |
| [Target impas](target-impas.png) | `breakEven` | Target pada Rekap dan Statistik. Tampilkan jumlah penghuni atau nilai yang dibutuhkan jika data tersedia. |
| [Laba operasi](laba-operasi.png) | `operatingProfit` | Nilai operasional positif pada Rekap. Pasangkan dengan nilai dan periode. |
| [Rugi operasi](rugi-operasi.png) | `operatingLoss` | Nilai operasional negatif pada Rekap. Bentuk garis turun tetap bisa dikenali tanpa warna. |
| [Tunggakan sewa](tunggakan-sewa.png) | `rentArrears` | Status tunggakan pada penghuni atau tindakan lanjut di Rekap. Tampilkan jumlah atau hari tenggang. |
| [Lamaran masuk](lamaran-masuk.png) | `incomingJobApplication` | Lamaran yang masuk ke gerai di Bursa Kerja. Tampilkan hitungan dan arahkan ke lowongan terkait. |
| [Posisi kosong](posisi-kosong.png) | `vacantPosition` | Jumlah posisi belum terisi pada gerai atau Bursa Kerja. |
| [Tenggat kontrak](tenggat-kontrak.png) | `leaseDeadline` | Sisa waktu kontrak atau penawaran Hunian. Tampilkan hari virtual atau durasi yang tersisa. |

Angka dan label aksesibel tetap memberikan konteks pada ikon. Aset untuk laba, rugi, dan impas mengikuti angka periode yang dipilih. Ikon kiriman tiba mengikuti waktu kedatangan, sedangkan jumlah di rak mengikuti penerimaan barang.
