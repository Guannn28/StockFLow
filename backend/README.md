# Backend StockFlow

Jalankan perintah PowerShell dari folder utama StockFlow. Backend memakai Node.js 24, Express 5, TypeScript, Prisma 8, dan PostgreSQL. Perintah `dev` menjalankan TypeScript langsung. Jalankan ulang setelah mengubah kode.

## Menjalankan di laptop ini

Backend menggunakan layanan Windows `postgresql-x64-19` di `127.0.0.1:5432`. Di pgAdmin, server ini bernama `PosgreSQL 21` dan menjalankan PostgreSQL 19.0. Pertahankan huruf besar dan kecil pada nama `StockFlow`.

| Penggunaan | Database | Role PostgreSQL |
| --- | --- | --- |
| API, migrasi utama, dan data demo | `StockFlow` | `stockflow_app` |
| Migrasi uji dan tes integrasi | `stockflow_test` | `stockflow_test` |

Pastikan layanan berstatus `Running`, lalu jalankan API.

```powershell
Get-Service -Name postgresql-x64-19
npm.cmd run dev -w backend
```

Buka [pemeriksaan koneksi](http://127.0.0.1:3000/api/health). Status `ok` berarti API berhasil membaca tabel `User` melalui Prisma. Untuk memeriksa database tujuan dan kecocokan skema, jalankan `npm.cmd run db:verify -w backend`. Di pgAdmin, buka **StockFlow → Schemas → public → Tables** dan pilih **Refresh** untuk melihat tabel.

Tekan Ctrl+C di terminal API untuk berhenti. Layanan PostgreSQL dapat tetap berjalan. Klaster lama di `backend/.local/pgdata` (port `55432`) dan cadangan konfigurasi `backend/.local/stockflow-55432.env` tidak diperlukan untuk menjalankan API.

## Relasi tabel di skema public

Di pgAdmin, klik kanan skema `public` lalu pilih **ERD For Schema**. Sembilan tabel aplikasi membentuk dua kelompok relasi berikut. Tabel internal Prisma berada di skema `prisma`.

### Saldo dan bukti transaksi

```mermaid
erDiagram
    User ||--o{ Session : "sesi"
    User ||--o{ InventoryTransaction : "pelaksana"
    Category ||--o{ Product : "kategori"
    Product ||--o{ Stock : "produk"
    Warehouse ||--o{ Stock : "gudang"
    Product ||--o{ InventoryTransaction : "satu produk"
    Warehouse ||--o{ InventoryTransaction : "lokasi atau asal"
    Warehouse o|--o{ InventoryTransaction : "tujuan transfer"
    InventoryTransaction o|--o{ InventoryTransaction : "bukti asal koreksi"
    InventoryTransaction ||--|{ StockMovement : "satu atau dua mutasi"
    Stock ||--o{ StockMovement : "riwayat saldo"
```

Nomor bukti adalah `InventoryTransaction.id`. Fungsi PostgreSQL `sf_post_transaction` menerima ID permintaan, ID pengguna aktif, jenis, ID produk, ID gudang, jumlah, dan referensi. Empat argumen opsional berikutnya adalah ID tujuan, saldo saat formulir dibuka, nomor bukti asal, dan catatan. Ambil ID pelaksana dari sesi yang sudah divalidasi server. Gunakan parameter SQL untuk semua nilai.

| Jenis | Nilai jumlah | Syarat tambahan |
| --- | --- | --- |
| `RECEIPT`, `ISSUE` | Jumlah masuk atau keluar yang positif | Produk dan gudang aktif |
| `TRANSFER` | Jumlah positif | Gudang tujuan berbeda. Untuk koreksi, isi bukti asal dan balik arah transfer |
| `DAMAGE` | Jumlah rusak yang positif | Manajer atau admin |
| `COUNT` | Hasil fisik, boleh nol | Manajer atau admin. Saldo yang dikonfirmasi harus sama dengan saldo terkini |
| `ADJUSTMENT` | Selisih bertanda, selain nol | Manajer atau admin. Bukti asal wajib untuk produk dan gudang yang sama |

Fungsi mengembalikan nomor bukti yang sama saat permintaan identik diulang. ID yang sama dengan isi berbeda ditolak. Trigger mengunci saldo berdasarkan urutan ID gudang, mencatat saldo sebelum dan sesudah, lalu menyimpan seluruh perubahan dalam satu transaksi database. Kegagalan di salah satu gudang membatalkan transfer. Hitung jumlah transaksi dari tabel bukti agar transfer hanya dihitung sekali.

### Audit data master

```mermaid
erDiagram
    User ||--o{ AuditLog : "pelaksana"
    User o|--o{ AuditLog : "akun yang diubah"
    Category o|--o{ AuditLog : "kategori"
    Product o|--o{ AuditLog : "produk"
    Warehouse o|--o{ AuditLog : "gudang"
    Stock o|--o{ AuditLog : "batas minimum"
```

Setiap entri audit merujuk satu pelaksana dan tepat satu objek. Untuk pencatatan otomatis, jalankan `SELECT set_config('stockflow.actor_id', $1, true)` dengan ID pengguna dari sesi dalam bentuk teks, di awal transaksi database yang sama dengan perubahan data master. Nilai ini berakhir saat transaksi selesai. Tanpa konteks pelaksana, misalnya saat seed, trigger melewati audit. Perubahan saldo dicatat di `StockMovement`. Audit akun hanya mengizinkan nama, email, status dan peran.

### Memeriksa saldo di Query Tool

Kueri baca ini menampilkan hanya saldo yang berbeda dari jumlah mutasi. Jika hasilnya kosong, semua saldo yang tersimpan cocok.

```sql
SELECT p.sku, w.name AS gudang, s.quantity AS saldo, coalesce(sum(m.delta), 0) AS mutasi
FROM "Stock" s
JOIN "Product" p ON p.id = s."productId"
JOIN "Warehouse" w ON w.id = s."warehouseId"
LEFT JOIN "StockMovement" m ON m."productId" = s."productId" AND m."warehouseId" = s."warehouseId"
GROUP BY p.sku, w.id, w.name, s.quantity
HAVING s.quantity <> coalesce(sum(m.delta), 0);
```

## Akun dan API

Data demo berisi `admin@stockflow.test`, `manager@stockflow.test`, dan `staff@stockflow.test`. Kata sandi awal ketiganya memakai nilai `DEMO_PASSWORD` di `backend/.env`. Seed dapat diulang tanpa mengubah kredensial atau saldo yang sudah ada. Produk KRT-A4 dimulai dengan saldo nol. Batas minimum di Utama 5 rim dan di Cabang 2 rim.

| Metode | Rute | Penggunaan |
| --- | --- | --- |
| GET | `/api/health` | Periksa koneksi ke database |
| POST | `/api/auth/login` | Kirim JSON berisi `email` dan `password`. Respons berisi `token` dan `expiresAt` |
| GET | `/api/auth/me` | Lihat akun dan peran saat ini |
| GET | `/api/stocks` | Lihat 25 pasangan produk dan gudang per halaman, termasuk saldo nol |
| POST | `/api/auth/logout` | Batalkan sesi saat ini |

Tiga rute terakhir memerlukan header `Authorization: Bearer <token>`. Sesi berlaku delapan jam. Daftar stok menerima `q` untuk SKU atau nama, `warehouseId`, `categoryId`, `page` mulai dari 1, dan `status` berupa `Habis`, `Menipis`, atau `Tersedia`. Contoh permintaan dengan sesi aktif adalah `GET /api/stocks?q=KRT-A4&status=Habis&page=1`.

## Instalasi baru

Siapkan dua database PostgreSQL kosong dan dua role login terpisah tanpa hak superuser. Setiap role memerlukan hak `CONNECT` dan `CREATE` di database masing-masing serta `USAGE` dan `CREATE` pada skema `public`. Nama database uji harus berakhiran `_test`.

Salin `backend/.env.example` ke `backend/.env` jika belum ada. Sesuaikan kedua URL, ganti setiap `CHANGE_ME` dengan kata sandi role yang sesuai (gunakan pengodean URL untuk karakter khusus), dan isi `DEMO_PASSWORD` dengan 12–128 karakter acak. Simpan `.env` dan `.local` hanya di laptop ini.

```powershell
npm.cmd ci
npm.cmd run db:migrate -w backend
npm.cmd run db:verify -w backend
npm.cmd run db:seed -w backend
npm.cmd run db:migrate:test -w backend
npm.cmd test -w backend
npm.cmd run build -w backend
npm.cmd start -w backend
```

Skema sumber ada di `backend/prisma/contract.prisma`. Setelah mengubah skema, jalankan `npm.cmd run db:generate -w backend`, lalu buat migrasi dari folder backend dengan `npx.cmd prisma migration plan --name nama_perubahan`. Tinjau migrasi sebelum menerapkannya ke kedua database.
