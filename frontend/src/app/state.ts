import { createContext, useContext } from 'react';
import type { Data, User, Stock, Warehouse } from '../lib/model';
import type { Dashboard } from '../lib/api';
export const groups = [
  ['products', 'cats', 'vendors', 'clients'],
  ['wh', 'zones', 'bins'],
  ['stock', 'ledger', 'batch', 'transfer', 'count', 'adjust', 'damage'],
  ['po', 'receive', 'qc', 'put'],
  ['so', 'pick', 'pack', 'ship'],
  ['returns', 'retin', 'retout'],
  ['users', 'roles', 'approval', 'audit'],
];
export const labels: Record<string, string> = {
  dash: 'Ringkasan',
  products: 'Produk',
  cats: 'Kategori & satuan',
  vendors: 'Pemasok',
  clients: 'Pelanggan',
  wh: 'Daftar gudang',
  zones: 'Zona & rak',
  bins: 'Lokasi penyimpanan',
  stock: 'Ringkasan stok',
  ledger: 'Kartu stok',
  batch: 'Batch & kedaluwarsa',
  transfer: 'Transfer',
  count: 'Stok opname',
  adjust: 'Penyesuaian',
  damage: 'Barang rusak',
  po: 'Pesanan pembelian',
  receive: 'Penerimaan',
  qc: 'Pemeriksaan kualitas',
  put: 'Penempatan',
  so: 'Pesanan penjualan',
  pick: 'Pengambilan',
  pack: 'Pengemasan',
  ship: 'Pengiriman',
  returns: 'Semua retur',
  retin: 'Dari pelanggan',
  retout: 'Ke pemasok',
  users: 'Pengguna',
  roles: 'Hak akses',
  approval: 'Persetujuan',
  audit: 'Log aktivitas',
  notif: 'Notifikasi',
  tasks: 'Tugas',
  settings: 'Pengaturan',
  report: 'Laporan',
  detail: 'Detail produk',
  edit: 'Formulir produk',
  newpo: 'Buat pesanan pembelian',
  newso: 'Buat pesanan penjualan',
  incoming: 'Barang masuk',
  outgoing: 'Barang keluar',
  review: 'Tinjau penyesuaian',
  mobile: 'Tugas saya',
};
const parent: Record<string, string> = {
  detail: 'products',
  edit: 'products',
  newpo: 'po',
  received: 'po',
  newso: 'so',
  sent: 'so',
  review: 'approval',
  approved: 'approval',
  moved: 'stock',
  receipt: 'ledger',
};
export const group = (page: string) => groups.find((g) => g.includes(parent[page] || page)) || [];
export const current = (page: string) => parent[page] || page;
export const mobile = ['mobile', 'scan', 'wrong', 'barcode', 'qty', 'done'];
export function go(page: string) {
  location.hash = page;
}
export type Prefs = { stock: boolean; expiry: number; notify: boolean; home: number };
export type State = {
  data: Data;
  local: boolean;
  user: User;
  warehouse: Warehouse;
  w: number;
  rows: Stock[];
  page: string;
  id: string;
  param: string;
  dash?: Dashboard;
  manager: boolean;
  admin: boolean;
  allowed: (p: string) => boolean;
  switchWarehouse: (w: number, target?: string) => void;
  refresh: () => Promise<void>;
  save: (fn: (data: Data) => void) => void;
  toast: (message: string) => void;
  leave: () => void;
  alerts: Alert[];
  markRead: () => void;
  unread: number;
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
};
export type Alert = { title: string; hint: string; page: string; icon: string; tone: string };
export const Context = createContext<State | null>(null);
export function useApp() {
  return useContext(Context)!;
}
export function allowedPage(page: string, local: boolean, user: User) {
  if (
    !local &&
    [
      'vendors',
      'clients',
      'zones',
      'bins',
      'batch',
      'po',
      'so',
      'returns',
      'tasks',
      'approval',
      'review',
      'approved',
      'newpo',
      'newso',
      'receive',
      'qc',
      'put',
      'pick',
      'pack',
      'ship',
      'retin',
      'retout',
      ...mobile,
    ].includes(page)
  )
    return false;
  if (local && ['incoming', 'outgoing', 'damage'].includes(page)) return false;
  if (user.role !== 'ADMIN' && page === 'users') return false;
  return (
    user.role !== 'STAFF' ||
    !['audit', 'approval', 'review', 'approved', 'count', 'adjust', 'damage', 'edit'].includes(page)
  );
}
export function csv(title: string, rows: (number | string)[][]) {
  const data = rows
    .map((r) =>
      r
        .map((value) => {
          let s = String(value);
          if (typeof value === 'string' && /^\s*[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(','),
    )
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + data], { type: 'text/csv;charset=utf-8' }));
  a.download = 'StockFlow-' + title + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
