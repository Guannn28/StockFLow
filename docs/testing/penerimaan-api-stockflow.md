# Uji penerimaan backend StockFlow

Dari folder utama proyek, jalankan dua perintah berikut. Database di `TEST_DATABASE_URL` harus terpisah dari database aplikasi, bernama dengan akhiran `_test`, dan sudah menerima migrasi yang sama.

```powershell
npm.cmd run build -w backend
npm.cmd test -w backend
```

Tes menjalankan API sendiri pada port lokal yang tersedia. Server pengembangan tidak perlu dimatikan. Gunakan database uji khusus yang tidak sedang dipakai untuk pekerjaan lain. Tes menyimpan data sementara untuk menguji lebih dari satu koneksi, lalu membersihkan data tersebut berdasarkan ID dalam transaksi.

| Acuan PRD | Yang diperiksa |
| --- | --- |
| F01, U01 | Email unik, perubahan peran langsung berlaku, penonaktifan mengakhiri sesi, akun yang diaktifkan lagi harus login ulang |
| F01 | Penolakan pencabutan admin aktif terakhir serta dua permintaan penurunan peran bersamaan |
| F02, U03 | Izin mengelola katalog dan gudang, kode duplikat, SKU dan satuan terkunci, pengarsipan hanya pada saldo nol, bukti lama tetap tersedia |
| F03, F08, U04 | Pada minimum 5, saldo 0, 1, 5, dan 6 menghasilkan status dan jumlah yang konsisten di daftar stok dan dasbor |
| U05–U11 | Nilai tidak valid, saldo bersamaan, pengiriman ulang, transfer, pembatalan saat gagal, opname, dan koreksi |
| F07, F09, U12 | Pencarian bukti berdasarkan tanggal WIB dan SKU, pelaksana dan nilai sebelum serta sesudah perubahan, akses audit |

Jika sudah ada admin aktif lain di database uji, tes tetap memeriksa aturan admin terakhir secara langsung dan memberi catatan bahwa skenario dua admin lewat HTTP tidak dijalankan. Untuk memeriksa kondisi tersebut lewat HTTP, gunakan database uji yang sudah dimigrasi tanpa akun demo.

## Membaca hasil performa

Tes menambahkan 1.000 SKU dan 10.000 transaksi sementara. Setelah login, tes menjalankan 100 pencarian secara berurutan melalui HTTP lokal. Sebanyak 50 pencarian menggunakan SKU di daftar stok, 25 menggunakan SKU di riwayat, dan 25 menggunakan referensi di riwayat. Pengukuran mencakup waktu sampai respons JSON selesai dibaca. Tes memeriksa isi hasil pencarian agar respons kosong yang cepat tidak ikut dihitung sebagai keberhasilan.

Baris hasil menampilkan jumlah pencarian yang selesai dalam 2 detik, P95, dan waktu terlama. P95 adalah durasi pada urutan ke-95 dari 100 pencarian setelah diurutkan dari yang tercepat. Target PRD tercapai jika sedikitnya 95 dari 100 pencarian selesai dalam 2.000 milidetik. Durasi keseluruhan rangkaian tes juga mencakup pembuatan dan pembersihan data.
