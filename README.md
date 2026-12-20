# Dashboard Penjualan UMKM F&B

**Nama:** Muhammad Zaki Fauzan · 
**NIM:** 2311102084

Dashboard satu halaman untuk tugas individu mata kuliah Visualisasi Data Berbasis Web. Tujuannya membandingkan volume penjualan antar kategori produk, melihat perubahan nilai penjualan per bulan, dan mengetahui proporsi tiap kategori.

## Dataset

[Anonymous Transactional Dataset v2](https://data.mendeley.com/datasets/kcgf45y24m/2) berisi catatan penjualan dari sistem kasir tiga gerai milik satu UMKM F&B di Indonesia. Datanya mencakup Januari–September 2025, dengan transaksi pertama pada 2 Januari dan terakhir pada 30 September. DOI dataset adalah [10.17632/kcgf45y24m.2](https://doi.org/10.17632/kcgf45y24m.2).

| CSV sumber | Isi | Struktur setelah konversi JSON |
| --- | --- | --- |
| `Transactions.csv` | 53.820 struk unik | Teks berupa `Outlet`, `Date`, `Time`, `ReceiptNumber`, `Items`, dan `PaymentMethod`. Angka desimal berupa `NetSales` dan `Tax`. Bilangan bulat berupa `TotalAmount`, `TotalItem`, dan `UseLoyaltyCard` (0 atau 1). |
| `Products.csv` | 96 entri katalog | Teks berupa `ProductName`, `Variant`, `Category`, dan `Description`. Bilangan bulat berupa `ProductId` dan `Price`. |

Kedua CSV diperiksa terhadap checksum SHA-256 dari Mendeley. Konversi menghasilkan satu objek JSON untuk setiap baris CSV, dengan semua kolom dan nilai asli. Kolom numerik dikonversi menjadi angka JSON tanpa pembulatan. Tanggal, jam, dan pengenal struk disimpan sebagai teks. Semua sel dan urutan baris hasil konversi diperiksa kembali terhadap CSV.

### Pencocokan produk dan mata uang

Struk tidak memuat `ProductId`. Entri `Items` dipisahkan pada koma dan dicocokkan ke label katalog berupa `ProductName (Variant)` atau `ProductName` untuk varian `-`. Saat pencocokan, kapitalisasi, bentuk Unicode, dan spasi diseragamkan tanpa mengedit JSON. Setiap label katalog unik, dan jumlah nama pada setiap struk sama dengan `TotalItem`. Seluruh 61.973 item cocok dengan katalog, mencakup 94 dari 96 entri.

Artikel pendamping dataset mendokumentasikan nilai transaksi dalam IDR. Dashboard memakai `Intl.NumberFormat` dengan lokal `id-ID`, mata uang `IDR`, dan nol digit desimal. Pada setiap struk, `TotalAmount` sama dengan `NetSales` ditambah `Tax`. [Artikel pendamping dataset](https://pmc.ncbi.nlm.nih.gov/articles/PMC12907624/)

## Visualisasi

| Grafik | Metrik dan perhitungan |
| --- | --- |
| **Bar Chart** | Sumbu X berisi kategori dan sumbu Y berisi jumlah item. Setiap nama pada `Items` dihitung sekali ke kategori yang cocok. Urutan dimulai dari kategori dengan item terbanyak. |
| **Line Chart** | Sumbu X berisi bulan, dari Januari sampai September 2025. Sumbu Y berisi jumlah `TotalAmount` pada bulan tersebut dalam Rupiah, termasuk pajak. Satu struk dihitung sekali. Angka lengkap tersedia dalam tabel di bawah grafik. |
| **Pie Chart** | Bagian setiap kategori dihitung dari jumlah item kategori dibagi seluruh 61.973 item. Legenda memuat jumlah dan persentase tiap kategori. |

`TotalAmount` tersedia pada tingkat struk, termasuk untuk struk dengan beberapa item. Kedua grafik kategori memakai jumlah item karena dataset tidak menyediakan nilai yang dibayar untuk setiap item. Harga katalog `Price` tidak digunakan untuk mendistribusikan pembayaran.

### Hasil pemeriksaan

Total penjualan sembilan bulan adalah **Rp1.315.276.000**. Penjualan bulanan tertinggi tercatat pada Juni 2025 dengan **Rp182.769.000**. Kategori dengan item terbanyak adalah **Coffee** dengan **22.422 item (36,2%)**.

## Tampilan dashboard

### Desktop

![Dashboard penjualan UMKM F&B pada layar desktop](screenshots/desktop.png)

### Smartphone

![Dashboard penjualan UMKM F&B pada layar smartphone](screenshots/smartphone.png)

## Teknologi dan struktur

HTML5, CSS3, JavaScript Vanilla, Fetch API, JSON, dan Chart.js 4.5.1 dari CDN jsDelivr. Proyek berjalan sebagai situs statis.

```text
Visualisasi-Data-Berbasis-Web/
├── index.html
├── style.css
├── script.js
├── data/
│   ├── transactions.json
│   └── products.json
├── screenshots/
│   ├── desktop.png
│   └── smartphone.png
├── README.md
└── .gitignore
```

## Menjalankan secara lokal

1. Dari root proyek, jalankan server lokal dengan Python 3.

   ```sh
   python -m http.server 8000
   ```

2. Buka [http://localhost:8000](http://localhost:8000) di browser. Server HTTP diperlukan agar Fetch API dapat membaca JSON. Akses internet diperlukan untuk memuat Chart.js.

## GitHub dan Vercel

- Repository [jakijek/Visualisasi-Data-Berbasis-Web](https://github.com/jakijek/Visualisasi-Data-Berbasis-Web).
- URL produksi Vercel [Dashboard Penjualan UMKM F&B](https://visualisasi-data-berbasis-web.vercel.app/).

Di Vercel, pilih **Add New → Project**, impor repository GitHub, dan gunakan branch produksi **main**. Gunakan **Other** sebagai Framework Preset, pertahankan Root Directory pada root repository, kosongkan Build Command, dan gunakan **.** untuk Output Directory. Setelah deploy, buka URL produksi dan periksa bahwa kedua berkas JSON di bawah `/data/` dapat dimuat. [Dokumentasi Vercel](https://vercel.com/docs/builds/configure-a-build)

## Atribusi dan lisensi dataset

Engel, Mychael Maoeretz, Ford Lumban Gaol, Aditya Kurniawan, dan Widodo Budiharto (2026). *Anonymous Transactional Dataset*, versi 2. Mendeley Data. [DOI 10.17632/kcgf45y24m.2](https://doi.org/10.17632/kcgf45y24m.2)

Dataset didistribusikan berdasarkan lisensi [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Perubahan yang dilakukan untuk proyek ini adalah konversi CSV ke JSON. Agregasi dan pencocokan label dilakukan di browser.
