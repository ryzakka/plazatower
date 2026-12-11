# Ikon aksi Plaza Tower

Audit menu dan panel pada `main` versi `5f58a47` setelah PR #133. Tabel ini memetakan tindakan berulang ke satu simbol dengan arti yang sama di seluruh gim. Ikon baru tersedia sebagai PNG RGBA 32 × 32 px dan terdaftar di [katalog antarmuka](../../../src/ui-icon-catalog.ts). Pratinjau diperiksa pada latar terang dan gelap, termasuk ukuran tampil 20 px.

## Aset baru

| Aset | Kunci katalog | Arti dan tempat pakai |
| --- | --- | --- |
| [Kebijakan](kebijakan.png) | `policy` | Aturan gedung, agensi, stok, atau perawatan. Papan aturan membedakannya dari roda gigi Pengaturan pemain. |
| [Jadwal operasional](jadwal-operasional.png) | `operatingSchedule` | Atur jam gerai atau gedung. Kalender dan jam menunjukkan jadwal, sementara ikon jam lama tetap menunjukkan waktu berjalan atau sisa waktu. |
| [Stok rak](stok-rak.png) | `shelfStock` | Barang yang siap dijual di unit. Pakai di Gerai, Detail Unit, Stok Toko, dan diagnosis. Gudang memakai bentuk bangunan dan keranjang mewakili pesanan. |
| [Atur harga](atur-harga.png) | `setPrice` | Harga jual per unit usaha. Gunakan bersama nilai aktif jika tersedia. Dompet memiliki fungsi sendiri. |
| [Atur sewa](atur-sewa.png) | `setRent` | Tarif standar hunian dan tarif khusus unit. Tag berkunci membedakannya dari harga jual dan surat kontrak. |
| [Pesan stok](pesan-stok.png) | `orderStock` | Memulai pesanan atau membuka keranjang dari stok gerai, gudang, dan dock. Simbol tambah berada di atas kardus. |
| [Paket lobi](paket-lobi.png) | `lobbyParcel` | Rute yang masuk langsung ke rak kedai. Gunakan pada pilihan pengiriman, status kedai, dan Kiriman. Truk tetap menunjukkan pengiriman lewat dock. |
| [Tugaskan petugas](tugaskan-petugas.png) | `assignStaff` | Penempatan operator, pemilihan pegawai, dan penugasan yang setara. Ikon papan lowongan tetap untuk perekrutan. |
| [Cari](cari.png) | `search` | Kolom pencarian toko, stok, katalog, penghuni, kandidat, dan gedung. |
| [Saring](saring.png) | `filter` | Membuka filter katalog atau laporan. Nilai filter aktif tetap terlihat, misalnya **2 blok** atau **Dalam perjalanan**. |
| [Transfer lokal](transfer-lokal.png) | `localTransfer` | Kirim uang lokal ke tetangga dari Dompet atau kartu tetangga. Satu arah, dengan ikon mata uang atau jumlah tetap ditampilkan pada formulir. |
| [Kunjungi gedung](kunjungi-gedung.png) | `visitTower` | Masuk ke gedung pemain lain dari Distrik, Dunia, atau daftar tetangga. Ikon pusatkan tetap untuk menggeser kamera pada peta yang sedang dilihat. |

## Aset yang siap dipakai ulang

| Keperluan | Aset |
| --- | --- |
| Lihat toko sendiri, sorot unit, lihat rute di peta | `locate` untuk semua aksi yang menggeser kamera. Detail unit yang membuka panel memerlukan judul atau label aksesibel yang menyebut tujuannya. |
| Pantau kiriman truk, buka dock, dan buka gudang | `truck`, `dock`, dan `warehouse`. Setiap ikon menunjukkan tujuan yang berbeda. |
| Lowongan, daftar pegawai, dan kontrak masuk | `openings`, `operator`, dan `lease`. Profil terbuka dari avatar atau nama orang. |
| Promo, lisensi, dan riset | Ikon obral dan tahap lisensi dari [katalog aktivitas](../../../src/activity-icons.ts), serta `research`. |
| Buka dan tutup unit, siaga, perbaikan, upgrade | `openDoor`, `closedDoor`, `standby`, `technician`, dan `upgrade`. Cantumkan nilai kondisi, biaya, atau level ketika berpengaruh pada keputusan. |
| Tambah/kurangi barang serta pindahkan atau hapus | Gambar **tambah** dan **kurang** di [paket aksi](../paket_ui_apartemen_36/aksi), `move` untuk pindah, dan gambar sampah sesuai lingkup. Pakai dialog konfirmasi untuk membuang persediaan. |
| Kembali, tutup, panduan, ulang, batalkan | `back`, `close`, `guide`, `refresh`, dan `cancel`. Gunakan satu tombol kembali pada panel yang dibuka dari panel lain. |
| Terima, lewati, tolak, simpan, beli, tanda tangan, bongkar | `accept`, `skip`, `reject`, `read` sebagai tanda centang untuk simpan, `buy`, `sign`, dan `demolish`. Label tindakan tetap terlihat pada keputusan transaksi atau perubahan yang berisiko. |

## Hasil telaah per halaman

| Halaman | Yang bisa disingkat | Yang perlu terlihat |
| --- | --- | --- |
| **HUD, kamera, dan peta lantai** | Ikon zoom, lapisan, sorot, dan pilihan tampilan. Gunakan satu tempat untuk jam dan notifikasi. | Nama skala **Gedung / Distrik / Dunia**, jam virtual, saldo, lantai terpilih, dan jumlah yang belum dibaca. |
| **Bangun dan konstruksi** | Ikon bagi pencarian, saring, penggeser tampilan, putar/pindah, kembali, dan panduan. Angka ukuran di filter dapat menggantikan label panjang yang diulang pada kartu. | **Fasilitas / Lahan / Eksterior**, nama unit, prasyarat, biaya, durasi dan luas. **Mulai konstruksi** dan **Bongkar** tetap berlabel saat konfirmasi. |
| **Koleksi fasad dan papan iklan** | Pakai ulang ikon pasang, pilih lapisan, sorot gedung, urungkan, dan kembali. Ringkas instruksi yang sudah terlihat di diagram posisi. | Model, jumlah petak, posisi, dan dampak mengganti bahan lama. |
| **Kelola → Ringkasan dan Operasional** | Pintasan Listrik, Air, Sampah, Perawatan, dan Rekap bisa tampil sebagai ikon dengan nilai/status. Pengaturan kebijakan memiliki ikon papan aturan yang sama di setiap pintasan. | Peringatan per unit dan kekurangan kapasitas dalam angka. Satu tindakan berlabel ketika pemain perlu menanganinya. |
| **Kelola → Gerai dan detail gerai** | **Lihat toko**, **Stok gerai**, **Atur harga**, **Jadwal gerai**, **Kebijakan agensi**, dan **Buka lowongan** memakai deret ikon. Buang pengulangan “gerai/toko” pada label yang sudah berada di kartu unit. | Nama dan lokasi kedai, harga aktif, jam, stok siap jual, serta satu tindakan prioritas seperti **Pesan stok**. [Gerai](../../../src/people-ui.ts) |
| **Kelola → Hunian dan profil penghuni** | Ikon sewa, kenyamanan ♥, kapasitas, lokasi, dan karier. Gabungkan label berulang saat tarif jenis dan tarif khusus unit sudah terlihat dalam satu kartu. | Kelas penghuni, tarif, durasi dan tenggat kontrak, serta alasan ketidakpuasan yang tercatat. Pertahankan **Terima kontrak** dan **Lewati**. [Hunian](../../../src/housing-policy-ui.ts) |
| **Kelola → Perawatan dan Kebijakan** | Sorot unit, cari teknisi, atur otomatis, dan buka aturan melalui ikon. Ringkas deret “Simpan pembagian”, “Simpan Wi-Fi”, dan “Simpan aturan unit” menjadi **Simpan** dalam lingkup formulir. | Unit dan lantai terdampak, kondisi, penyebab, biaya, estimasi, nilai aktif, dan hari mulai berlaku. [Perawatan](../../../src/maintenance-ui.ts) · [Kebijakan Mal](../../../src/mall-policy-ui.ts) |
| **Inventaris → Stok, Gudang, Item, dan Cetak Biru** | Pisahkan ikon rak, gudang, barang dan keranjang. Gunakan ikon untuk cari, saring, pindah, lihat kebijakan, dan buka rincian. | Jumlah tersedia, kapasitas, unit atau SKU yang dipilih, dan syarat pemakaian item. [Inventaris](../../../src/inventory-ui.ts) |
| **Kiriman dan Katalog Pemasok** | Gunakan ikon truk dan Paket Lobi untuk rute, ikon tambah/kurang di keranjang, serta ikon untuk lacak dan kembali. Satukan pintasan pemesanan dan kebijakan yang tampil berulang dalam satu layar. | Tujuan, status, ETA, kuantitas, biaya, saldo kurang, dan **Konfirmasi pesanan**. [Pemasok dan kiriman](../../../src/resources-ui.ts) · [Keranjang](../../../src/supplier-cart-ui.ts) |
| **Toko → Riset, Lisensi, Manajer, Efek, Kustomisasi, dan Paket** | Satukan bentuk pencarian, filter, beli, klaim, dan tautan ke penempatan. Gunakan ilustrasi aset untuk kategori dan tahap lisensi/efek. | Nama penawaran, perbedaan lengkap bila diminta, harga, prasyarat, tenggat, serta status sudah dimiliki. [Riset](../../../src/research-ui.ts) · [Manajer](../../../src/manager-catalog-ui.ts) |
| **Ekonomi dan Dompet** | Ikon berbeda untuk saldo, transfer lokal, tukar mata uang, dan laporan. Label seperti “Lihat laporan laba-rugi” bisa dipendekkan saat sudah berada di kartu keuangan. | Jenis mata uang, kurs, saldo, penerima, biaya, dan jumlah bersih sebelum konfirmasi. [Dompet](../../../src/currency-exchange-ui.ts) |
| **Rekap, Statistik, dan Pasar Distrik** | Gunakan ikon untuk rute cepat menuju unit, stok, pegawai, laporan, dan grafik. Tampilkan satu tindakan utama berlabel, dengan pintasan tambahan memakai ikon yang sama di halaman tujuan. | Periode hari, apa yang diukur, dan penyebab dengan angka. Bedakan saldo dan laba operasional, serta kunjungan, pembeli, dan transaksi. [Rekap](../../../src/tower-daily-ui.ts) · [Statistik](../../../src/statistics-ui.ts) |
| **Distrik, Dunia, Tetangga, dan Bursa Kerja** | Pakai ikon kunjungan, pusatkan peta, transfer lokal, papan lowongan, dan penugasan secara konsisten. Buka ringkasan profil lewat nama atau potret. | Nama gedung/distrik, jabatan, gaji, status lowongan, tenggat, dan konteks izin kunjungan. Tindakan **Blokir**, **Terima pelamar**, dan kontribusi tetap jelas. [Tetangga](../../../src/district-neighbors-ui.ts) · [Peta](../../../src/worldview.ts) |
| **Notifikasi, Chat, dan aktivitas berjalan** | Satukan ikon kategori dan latar status. Pakai satu tombol tandai baca, panah ke pesan terbaru dengan hitungan, serta ikon riset/efek/lisensi pada progres. | Isi pesan, penyebab peringatan, waktu kejadian, progres/durasi, dan tindakan utama bila tersedia. **Bisukan**, **Blokir**, dan lapor tetap berlabel di menu tindakan. |
| **Beranda, Profil, Pengaturan, Panduan, dan tutorial RPG** | Gunakan ikon audio, kembali, tutup, panduan, dan tindakan profil yang sudah umum. Ringkas penjelasan mekanik di dialog sesuai langkah saat ini. | Masuk/daftar, pilih izin, nama pemain, instruksi pertama, **Lewati tutorial**, dan surat yang perlu disepakati. |

## Cara menggunakan ikon saat merapikan panel

- Gunakan ikon saja untuk pintasan berulang yang konteksnya jelas. Beri `aria-label` spesifik, judul bantu, fokus keyboard yang terlihat, dan area sentuh minimal 44 × 44 px. Gambar di dalam tombol bersifat dekoratif.
- Untuk aksi yang perlu angka, tampilkan ikon bersama nilai seperti **11.00–19.00**, **4 unit**, **12 SRA**, atau **Lv. 2 · 800 SRA**.
- Pertahankan kata kerja pada tindakan utama, persetujuan, dan transaksi. Setiap pintasan langsung membuka objek yang dimaksud dan kembali ke konteks asal.
