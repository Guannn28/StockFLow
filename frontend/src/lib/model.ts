export type Role = 'ADMIN' | 'MANAGER' | 'STAFF';
export const roles = { ADMIN: 'Admin gudang', MANAGER: 'Manajer', STAFF: 'Staf gudang' };
export type User = { id: number; name: string; email: string; role: Role; active: boolean };
export type Warehouse = { id: number; name: string; code: string; active: boolean };
export type Category = { id: number; name: string };
export type Product = {
  id: number;
  name: string;
  sku: string;
  categoryId: number;
  unit: string;
  active: boolean;
  barcode?: string;
  pack?: number;
  vendor?: string;
};
export type Partner = {
  id: number;
  name: string;
  contact: string;
  phone: string;
  city: string;
  active: boolean;
};
export type Balance = { productId: number; warehouseId: number; quantity: number; minimum: number };
export type Lot = {
  productId: number;
  warehouseId: number;
  bin: string;
  batch: string;
  expiry: string;
  quantity: number;
  held: number;
  blocked: number;
};
export type Move = {
  warehouseId: number;
  balanceBefore: number;
  delta: number;
  balanceAfter: number;
  bin?: string;
};
export const types = {
  RECEIPT: 'Barang masuk',
  ISSUE: 'Barang keluar',
  TRANSFER: 'Transfer stok',
  COUNT: 'Stok opname',
  DAMAGE: 'Barang rusak',
  ADJUSTMENT: 'Penyesuaian stok',
};
export type Kind = keyof typeof types;
export type Tx = {
  id: number;
  type: Kind;
  productId: number;
  warehouseId: number;
  destinationId?: number;
  quantity: number;
  reference: string;
  originalId?: number;
  notes?: string;
  expectedQuantity?: number;
};
export type Receipt = Tx & {
  actor: string;
  actorId: number;
  createdAt: string;
  movements: Move[];
  correctionIds?: number[];
  batch?: string;
  doc?: string;
  party?: string;
  tracking?: string;
};
export type Audit = {
  id: number;
  actor: string;
  createdAt: string;
  action: string;
  before: unknown;
  after: unknown;
  reference?: string;
  productId?: number;
  warehouseId?: number;
  stockWarehouseId?: number;
  stockProductId?: number;
  categoryId?: number;
  userId?: number;
};
export const stages = {
  receive: 'Penerimaan',
  qc: 'Pemeriksaan kualitas',
  put: 'Penempatan',
  pick: 'Pengambilan',
  pack: 'Pengemasan',
  ship: 'Pengiriman',
  received: 'Diterima',
  sent: 'Terkirim',
  cancel: 'Dibatalkan',
};
export type Stage = keyof typeof stages;
export type Order = {
  code: string;
  inbound: boolean;
  productId: number;
  warehouseId: number;
  partner: string;
  date: string;
  stage: Stage;
  quantity: number;
  batch: string;
  bin: string;
  details: Record<string, string>;
  receiptId?: number;
};
export type Adjustment = {
  code: string;
  productId: number;
  warehouseId: number;
  bin: string;
  batch: string;
  expected: number;
  delta: number;
  reason: string;
  actor: string;
  status: 'Menunggu' | 'Ditolak' | 'Disetujui';
  date: string;
  source: string;
  note?: string;
  receiptId?: number;
};
export type Data = {
  users: User[];
  categories: Category[];
  products: Product[];
  warehouses: Warehouse[];
  vendors: Partner[];
  clients: Partner[];
  stocks: Balance[];
  lots: Lot[];
  receipts: Receipt[];
  audit: Audit[];
  orders: Order[];
  adjustments: Adjustment[];
};
export const number = (n: number) => n.toLocaleString('id-ID');
export const signed = (n: number) => (n > 0 ? '+' : '') + number(n);
export const pad = (n: number) => String(n).padStart(2, '0');
export const day = (time: Date | string = new Date()) =>
  new Date(+new Date(time) + 7 * 3600000).toISOString().slice(0, 10);
export const offset = (n = 0) => day(new Date(Date.now() + 86400000 * n));
export const date = (s: string, long = false) =>
  new Date(s).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: long ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
    ...(long ? { weekday: 'long' } : {}),
  });
export const clock = (s: string) =>
  new Date(s).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
export const money = (n: number) => 'Rp' + number(n);
export const doc = (r: Receipt) => r.doc || '#' + r.id;
export const nextId = (items: { id: number }[]) => items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
export const ref = (prefix: string, n: number) =>
  prefix + '-' + day().slice(5).replace('-', '') + '-' + pad(n);
export const active = (x: { active: boolean }) => x.active;
export const free = (l: Lot) => l.quantity - l.held - l.blocked;
export const sum = <T>(list: T[], fn: (x: T) => number) => list.reduce((total, x) => total + fn(x), 0);
export function inventory(data: Data, w: number, local: boolean) {
  const lots = data.lots.filter((l) => l.warehouseId === w);
  const rows = new Map(data.stocks.filter((s) => s.warehouseId === w).map((s) => [s.productId, s]));
  return data.products.filter(active).map((p) => {
    const places = lots
      .filter((l) => l.productId === p.id && l.quantity > 0)
      .sort((a, b) => a.expiry.localeCompare(b.expiry));
    const row = rows.get(p.id),
      minimum = row?.minimum || 0;
    const held = sum(places, (l) => l.held),
      blocked = sum(places, (l) => l.blocked);
    const physical = local ? sum(places, (l) => l.quantity) : row?.quantity || 0;
    const available = physical - held - blocked;
    return {
      ...p,
      places,
      physical,
      available,
      held,
      blocked,
      minimum,
      status: !available
        ? 'Habis'
        : (local ? available < minimum : available <= minimum)
          ? 'Menipis'
          : 'Tersedia',
    };
  });
}
export type Stock = ReturnType<typeof inventory>[number];
export function totals(rows: Stock[]) {
  return {
    physical: sum(rows, (x) => x.physical),
    available: sum(rows, (x) => x.available),
    held: sum(rows, (x) => x.held),
    blocked: sum(rows, (x) => x.blocked),
  };
}
export const accountName = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();
export const locations = Array.from(
  { length: 1200 },
  (_, i) => 'ABC'[Math.floor(i / 400)] + '-' + pad(1 + Math.floor((i % 400) / 40)) + '-' + pad(1 + (i % 40)),
);
export const capacity = 480;
export const daysLeft = (expiry: string) => Math.round((Date.parse(expiry) - Date.parse(day())) / 86400000);
export function zones(data: Data, id: number) {
  const bins = new Set(data.lots.filter((l) => l.warehouseId === id && l.quantity).map((l) => l.bin));
  return ['Rak utama', 'Cadangan', 'Barang curah'].map((name, i) => {
    const code = 'ABC'[i],
      used = [...bins].filter((b) => b.startsWith(code + '-')).length;
    return { name, code, used, pct: Math.round(used / 4) };
  });
}
export function log(
  data: Data,
  user: User,
  action: string,
  reference: string,
  before: unknown,
  after: unknown,
  w?: number,
) {
  data.audit.unshift({
    id: nextId(data.audit),
    actor: user.name,
    createdAt: new Date().toISOString(),
    action,
    reference,
    before,
    after,
    warehouseId: w,
  });
}
