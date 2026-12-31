# <img src="frontend/public/mark.svg" width="32" height="32" alt=""> StockFlow

StockFlow adalah aplikasi web untuk mengelola persediaan di beberapa gudang. Tim gudang bisa mencatat barang masuk dan keluar, memantau stok minimum, serta menelusuri setiap perubahan saldo lewat kartu stok.

Satu transfer antargudang menghasilkan dua mutasi dengan satu nomor bukti. Jika salah satu mutasi gagal, saldo kedua gudang tetap seperti semula.

**Teknologi** — React 19, TypeScript, Vite, Tailwind CSS 4, Node.js, Express 5, Prisma 8, dan PostgreSQL.

## Instalasi

Gunakan Node.js 24.11 atau lebih baru dalam seri 24 dan npm. Setelah mengunduh atau mengkloning proyek, buka terminal di folder utama StockFlow yang berisi `package-lock.json`.

```powershell
npm.cmd ci
```

Satu perintah ini memasang dependensi frontend dan backend. Di macOS atau Linux, gunakan `npm` sebagai pengganti `npm.cmd`.

## Coba demo tanpa database

```powershell
npm.cmd run dev -w frontend -- --host 127.0.0.1
```

Buka [StockFlow](http://127.0.0.1:5173/) dan pilih **Buka demo lokal** jika muncul halaman login. Simulasi pesanan, rak, dan pemindai hanya tersedia di demo. Datanya tersimpan di browser dan terpisah dari server.

## Jalankan dengan PostgreSQL

### 1. Siapkan database

Aktifkan PostgreSQL. Di pgAdmin, buat role dengan izin login dan kata sandi masing-masing, lalu jadikan role tersebut pemilik database sesuai tabel.

| Database | Pemilik | Kegunaan |
| --- | --- | --- |
| `StockFlow` | `stockflow_app` | Aplikasi |
| `stockflow_test` | `stockflow_test` | Khusus tes backend |

### 2. Atur konfigurasi

Jika `backend/.env` belum ada, salin [backend/.env.example](backend/.env.example) menjadi `backend/.env`.

- Ganti `CHANGE_ME` di `DATABASE_URL` dan `TEST_DATABASE_URL` dengan kata sandi role masing-masing. Alamat bawaan PostgreSQL adalah `127.0.0.1:5432`.
- Isi `DEMO_PASSWORD` dengan kata sandi login aplikasi sepanjang 12–128 karakter. Gunakan kata sandi yang berbeda dari kredensial database.

### 3. Buat tabel dan akun contoh

Jalankan sekali saat instalasi awal.

```powershell
npm.cmd run db:migrate -w backend
npm.cmd run db:verify -w backend
npm.cmd run db:seed -w backend
```

### 4. Jalankan aplikasi

Untuk penggunaan sehari-hari, pastikan PostgreSQL aktif lalu jalankan frontend dan API dari folder utama.

```powershell
npm.cmd run dev
```

Buka [StockFlow](http://127.0.0.1:5173/). Jika demo terbuka, klik menu akun di kanan atas lalu pilih **Masuk ke server**. Cek [status API](http://127.0.0.1:3000/api/health) untuk memastikan koneksi database. Tekan `Ctrl+C` untuk berhenti.

## Akun contoh

| Peran | Email | Hak akses |
| --- | --- | --- |
| Staf | `staff@stockflow.test` | Melihat stok dan riwayat, mencatat barang masuk, keluar, dan transfer |
| Manajer | `manager@stockflow.test` | Akses staf, pengelolaan produk dan kategori, stok minimum, opname, barang rusak, koreksi, dan audit |
| Admin | `admin@stockflow.test` | Akses manajer serta pengelolaan gudang, pengguna, dan peran |

Ketiga akun memakai `DEMO_PASSWORD` saat pertama dibuat. Menjalankan seed ulang tidak mengubah kata sandi akun yang sudah ada.

## Pengujian dan build

Tes backend memerlukan database terpisah dengan nama berakhiran `_test`.

```powershell
npm.cmd run db:migrate:test -w backend
npm.cmd test -w backend
npm.cmd test -w frontend
npm.cmd run build -w backend
npm.cmd run build -w frontend
```

## Dokumentasi

[Panduan pengguna](docs/Panduan-StockFlow.html) · [Frontend](frontend/README.md) · [Backend dan database](backend/README.md) · [Skenario pengujian](docs/testing/penerimaan-api-stockflow.md)
