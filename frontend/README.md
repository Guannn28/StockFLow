# StockFlow · Frontend

Aplikasi React 19, TypeScript, Vite 8, dan Tailwind CSS 4. Antarmuka memakai bahasa Indonesia, waktu Asia/Jakarta, Inter lokal, serta ikon Lucide dari pratinjau WMS.

## Menjalankan di komputer lokal

Gunakan Node.js 24 dan npm dari direktori utama StockFlow. Untuk instalasi baru, jalankan `npm.cmd ci` dan siapkan database sesuai [panduan backend](../backend/README.md). Jalankan API dan frontend dari satu terminal.

```powershell
npm run dev
```

Perintah ini memakai kembali layanan yang sudah aktif. Ctrl+C menghentikan layanan yang dimulai dari terminal tersebut. Untuk menjalankan layanan secara terpisah, gunakan `npm run dev -w backend` atau `npm run dev -w frontend -- --host 127.0.0.1`.

Buka [StockFlow](http://127.0.0.1:5173/). Saat pengembangan, tab baru tanpa sesi membuka ringkasan demo. Menu akun di kanan atas menyediakan **Masuk ke server**. Hasil build production membuka layar masuk dan menyediakan tombol **Buka demo lokal**. Peran, status akun, dan saldo server diperiksa oleh API. Kredensial pengujian mengikuti panduan backend.

## Menemukan kode halaman

Setiap rute punya satu file `*Page.tsx` di `src/features/<fitur>/`. Cari bagian pertama URL setelah `#` di [routes.ts](src/app/routes.ts) untuk menemukan komponennya. Misalnya, `#products` membuka [ProductsPage.tsx](src/features/catalog/ProductsPage.tsx), sedangkan `#detail/1` membuka [ProductDetailPage.tsx](src/features/catalog/ProductDetailPage.tsx) dengan ID produk 1.

Komponen yang dipakai beberapa halaman berada di folder fitur masing-masing. Komponen umum ada di `src/components`. [App.tsx](src/app/App.tsx) menangani sesi, izin, gudang aktif, dan tampilan utama. Halaman masuk dan halaman yang tidak tersedia punya file sendiri.

## Batas penyimpanan

| Mode | Fitur | Penyimpanan |
| --- | --- | --- |
| Server | Login, peran, pengguna, produk, kategori, gudang, saldo, minimum, transaksi masuk dan keluar, transfer antargudang, rusak, opname, koreksi, bukti, riwayat, laporan, dan audit | API Express dan PostgreSQL |
| Demo lokal | Layar WMS lengkap dengan mitra usaha, pesanan, alokasi, QC, penempatan, pengambilan, pengemasan, pengiriman, batch, zona, lokasi, transfer antarrak, retur karantina, tugas, dan persetujuan | localStorage per alamat browser, terpisah dari akun server |

Data demo hanya untuk simulasi. Gunakan data contoh. Data antarperangkat tidak disinkronkan. Setiap pesanan demo memuat satu SKU dan satu lokasi pengambilan. Alokasi memilih batch yang belum kedaluwarsa dengan tanggal paling dekat di antara lokasi yang mencukupi. Kapasitas simulasi per rak terdiri dari 40 lokasi dengan 480 unit per lokasi. Batas minimum demo mengikuti panduan desain. API mengategorikan saldo positif yang sama dengan minimum sebagai menipis.

Pada server, sesi dan permintaan transaksi yang hasilnya belum diketahui disimpan dalam sessionStorage untuk tab tersebut. Jika koneksi terputus saat konfirmasi, gunakan **Periksa status** atau **Kirim ulang** sebelum menutup tab. Admin dapat memilih peran yang sudah ditetapkan server. Matriks izin merupakan tampilan baca. Preferensi notifikasi hanya berlaku di browser.

## Memeriksa alur

- Dari **Persediaan**, buka **Transfer**. Pindahkan 24 bungkus KOP-001 dari B-02-01 ke A-01-03. Periksa dua mutasi di kartu stok dan total gudang yang tetap.
- Dari **Administrasi**, pilih **Persetujuan**. Tinjau selisih dua bungkus KOP-002. Saldo 38 berubah menjadi 36 hanya setelah disetujui.
- Dari **Mode pemindai**, pilih tugas KOP-001. Masukkan A-01-04 lalu ulangi dengan A-01-03. Gunakan KOP-001 atau 8997210000120, batch LT-1108 dan jumlah 24. Selesaikan pengambilan lalu lanjutkan ke meja kemas. Kamera memerlukan izin dan dukungan BarcodeDetector pada konteks aman. Masukan manual dan pemindai yang berfungsi sebagai keyboard dapat digunakan.
- Dari **Laporan**, unduh rekap tujuh hari. Dari **Kartu stok**, unduh mutasi sesuai filter. Pencarian global juga dapat dibuka dengan Ctrl+K.

## Pemeriksaan dan build

```powershell
npm.cmd run lint -w frontend
npm.cmd test -w frontend
npm.cmd run typecheck -w frontend
npm.cmd run build -w frontend
npm.cmd run preview -w frontend -- --host 127.0.0.1 --port 5190
```

Lint menggunakan pemeriksaan TypeScript untuk kode yang tidak terpakai dan cabang switch, serta Prettier untuk format. Saat preview dan API berjalan, uji sambungan tiga akun seed di terminal lain dengan `node --env-file=backend/.env frontend/tests/server-smoke.ts`. Pengujian ini membuat dan menutup sesi sementara serta membaca data gudang tanpa menulis transaksi.

Vite meneruskan `/api` ke `http://127.0.0.1:3000`. Variabel proses `STOCKFLOW_API` dapat menunjuk ke backend lain saat pengembangan. Untuk penyajian hasil build, layani direktori `frontend/dist` dari akar situs dan teruskan `/api` ke Express di origin yang sama. Gunakan HTTPS di luar localhost.

Lisensi Inter ada di `public/Inter-OFL.txt`. Lisensi ikon disertakan di `public/icons.svg`.
