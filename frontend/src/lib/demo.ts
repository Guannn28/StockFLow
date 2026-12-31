import {
  day,
  offset,
  locations,
  pad,
  ref,
  free,
  nextId,
  sum,
  log,
  capacity,
  daysLeft,
  type Data,
  type User,
  type Lot,
  type Order,
  type Receipt,
  type Adjustment,
  type Kind,
  type Partner,
} from './model.ts';

export const demoKey = 'stockflow.wms.v2';
export function empty(): Data {
  return {
    users: [],
    products: [],
    categories: [],
    warehouses: [],
    vendors: [],
    clients: [],
    stocks: [],
    lots: [],
    receipts: [],
    audit: [],
    orders: [],
    adjustments: [],
  };
}
function partners(names: string[], prefix: string): Partner[] {
  return names.map((name, i) => ({
    id: i + 1,
    name,
    city: ['Bandung', 'Bekasi', 'Depok', 'Bogor'][i],
    phone: '0812 0000 ' + prefix + pad(i + 1),
    contact: ['Ratna', 'Ari', 'Dina', 'Dewi'][i],
    active: true,
  }));
}
export function seed(): Data {
  const d = empty();
  d.users = ['Ayu Nirmala', 'Sari Putri', 'Bima Putra', 'Rina Dewi', 'Agus Setia'].map((name, i) => ({
    id: i + 1,
    name,
    email: name.split(' ')[0].toLowerCase() + '@example.com',
    active: true,
    role: i === 0 ? 'ADMIN' : i === 1 ? 'MANAGER' : 'STAFF',
  }));
  d.warehouses = ['Jakarta Utara', 'Bandung', 'Bekasi', 'Surabaya', 'Semarang'].map((name, i) => ({
    name,
    id: i + 1,
    code: ['JKT', 'BDG', 'BKS', 'SBY', 'SMG'][i] + '-01',
    active: true,
  }));
  d.vendors = partners(['PT Kopi Lestari', 'CV Sumber Rasa', 'PT Bumi Pangan', 'PT Pangan Jaya'], '01');
  d.clients = partners(['Kedai Senja', 'Kopi Teras', 'Dapur Maya', 'Kafe Pagi'], '02');
  d.categories = ['Kopi', 'Teh', 'Pemanis', 'Susu', 'Cokelat', 'Kemasan'].map((name, i) => ({
    id: i + 1,
    name,
  }));
  const catalog: [string, string, number, string, number, number][] = [
    ['KOP-001', 'Kopi Arabika 250 g', 1, 'bungkus', 24, 100],
    ['KOP-002', 'Kopi Robusta 500 g', 1, 'bungkus', 12, 60],
    ['TEH-001', 'Teh Melati 100 g', 2, 'kotak', 12, 60],
    ['SUS-004', 'Susu Oat 1 L', 4, 'kotak', 12, 80],
    ['GUL-001', 'Gula Aren 500 g', 3, 'bungkus', 10, 100],
    ['COK-002', 'Cokelat Bubuk 250 g', 5, 'bungkus', 20, 80],
    ['TEH-003', 'Teh Hijau 50 g', 2, 'kotak', 12, 100],
    ['KMS-003', 'Tutup Gelas 12 oz', 6, 'pak', 10, 50],
    ['KMS-004', 'Sedotan kertas', 6, 'pak', 10, 25],
    ['GUL-003', 'Sirup Vanila 750 ml', 3, 'botol', 6, 60],
    ['KMS-001', 'Gelas Kertas 12 oz', 6, 'pak', 20, 120],
    ['KMS-002', 'Gelas Kertas 16 oz', 6, 'pak', 20, 120],
    ['SUS-001', 'Susu UHT 1 L', 4, 'kotak', 12, 150],
    ['KOP-004', 'Kopi Blend 1 kg', 1, 'bungkus', 10, 120],
    ['TEH-004', 'Teh Hitam 100 g', 2, 'kotak', 12, 60],
  ];
  d.products = catalog.map(([sku, name, categoryId, unit, pack], i) => ({
    id: i + 1,
    sku,
    name,
    categoryId,
    unit,
    pack,
    active: true,
    barcode: String(8997210000120 + i),
    vendor: d.vendors[i % 4].name,
  }));
  for (const w of d.warehouses)
    catalog.forEach((x, i) =>
      d.stocks.push({ productId: i + 1, warehouseId: w.id, minimum: x[5], quantity: 0 }),
    );
  function lot(
    productId: number,
    bin: string,
    quantity: number,
    batch: string,
    expiry: number,
    held = 0,
    blocked = 0,
    warehouseId = 1,
  ) {
    d.lots.push({ productId, warehouseId, bin, batch, expiry: offset(expiry), quantity, held, blocked });
  }
  lot(1, 'A-01-03', 360, 'LT-1108', 110, 60);
  lot(1, 'B-02-01', 120, 'LT-1108', 110);
  lot(2, 'A-02-01', 38, 'LT-1202', 150, 20);
  lot(4, 'B-03-02', 40, 'LT-0924', 6, 0, 4);
  lot(3, 'A-01-02', 50, 'LT-1024', 14);
  lot(5, 'A-01-06', 32, 'LT-1025', 23);
  lot(6, 'A-01-08', 48, 'LT-1204', 90);
  lot(7, 'A-01-09', 60, 'LT-1205', 160);
  lot(8, 'C-01-02', 22, 'LT-1112', 280);
  lot(9, 'C-01-03', 30, 'LT-1113', 280);
  lot(10, 'B-01-02', 54, 'LT-1102', 120);
  lot(13, 'Q-01', 116, 'LT-1009', 76, 0, 116);
  lot(11, 'A-01-07', 480, 'LT-1114', 300, 460);
  lot(12, 'B-01-01', 480, 'LT-1115', 300, 450);
  lot(14, 'C-01-01', 480, 'LT-1116', 300, 450);
  // Bulk packs share the front rack with the smaller lots above.
  for (const [index, percent] of [36, 0, 0, 69, 0, 0, 0, 0, 0, 72, 83, 0, 42, 100, 64, 75, 0, 34].entries()) {
    if (percent)
      lot(
        11 + (index % 5),
        locations[index],
        Math.round((percent * capacity) / 100),
        'LT-' + (3400 + index),
        310 + index,
      );
  }
  const taken = new Set(d.lots.map((l) => l.bin));
  const remaining = 12480 - sum(d.lots, (l) => l.quantity);
  const vacant = 912 - taken.size + 1;
  // Vary adjacent bin counts in equal and opposite pairs so totals stay exact.
  const perBin = Math.floor(remaining / vacant);
  const variation = [0, 0, 4, -4, 2, -2, 6, -6, 1, -1, 3, -3, 5, -5];
  let i = 0;
  for (const [z, target] of [352, 304, 256].entries()) {
    let used = [...taken].filter((b) => b.startsWith('ABC'[z])).length;
    for (const bin of locations.slice(z * 400, (z + 1) * 400)) {
      if (used >= target) break;
      if (taken.has(bin) || Number(bin.slice(-2)) % 12 === 5) continue;
      lot(
        11 + (i % 5),
        bin,
        perBin +
          Number(i < remaining % vacant) +
          (i === vacant - 1 && vacant % 2 ? 0 : variation[i % variation.length]),
        'LT-' + (2100 + (i % 5)),
        320 + (i % 5),
      );
      i++;
      used++;
    }
  }
  for (let w = 2; w <= 5; w++)
    for (let p = 1; p <= 15; p++) lot(p, locations[p * 7], p * 8 + w, 'LT-' + w + pad(p), 65 + p, 0, 0, w);
  const order = (
    inbound: boolean,
    n: number,
    stage: Order['stage'],
    productId: number,
    quantity: number,
    bin: string,
    batch: string,
  ): Order => ({
    code: ref(inbound ? 'PO' : 'SO', n),
    inbound,
    productId,
    warehouseId: 1,
    partner: (inbound ? d.vendors : d.clients)[(n + (inbound ? 0 : 2)) % 4].name,
    date: day(),
    stage,
    quantity,
    bin,
    batch,
    details: inbound
      ? {
          dock: 'Dok 02',
          slip: 'SJ-KL-' + (8833 + n),
          expiry: offset(182),
          pass: String(quantity),
          blocked: '0',
          reject: '0',
        }
      : { courier: 'JNE Reguler', address: 'Jl. Kenanga 18, Bandung', desk: '02', deadline: '16:00' },
  });
  d.orders = [
    order(true, 8, 'receive', 1, 120, 'A-01-03', 'LT-1229'),
    order(true, 7, 'qc', 2, 24, 'A-02-01', 'LT-1228'),
    order(true, 6, 'put', 3, 48, 'B-02-04', 'LT-1227'),
    order(false, 18, 'pick', 1, 24, 'A-01-03', 'LT-1108'),
    order(false, 17, 'pack', 1, 36, 'A-01-03', 'LT-1108'),
    order(false, 16, 'ship', 2, 20, 'A-02-01', 'LT-1202'),
  ];
  for (const l of d.lots.filter((l) => l.held && l.productId >= 11)) {
    let reserved = l.held;
    for (let j = 0; j < 11; j++) {
      const q = j === 10 ? reserved : 40;
      reserved -= q;
      d.orders.push(
        order(
          false,
          19 + (d.orders.length - 6),
          (['pick', 'pack', 'ship'] as const)[j % 3],
          l.productId,
          q,
          l.bin,
          l.batch,
        ),
      );
    }
  }
  d.adjustments = [
    {
      code: ref('ADJ', 4),
      productId: 2,
      warehouseId: 1,
      bin: 'A-02-01',
      batch: 'LT-1202',
      expected: 38,
      delta: -2,
      reason: 'Selisih hasil opname',
      actor: 'Sari Putri',
      date: day(),
      source: ref('OP', 2),
      status: 'Menunggu',
    },
  ];
  const inbound = [420, 550, 485, 630, 512, 448, 680],
    out = [288, 410, 376, 510, 424, 336, 480];
  // Split daily volumes across three lots. Each opening plus its signed moves reconciles to the rack balance.
  const rolling = d.lots.filter((l) => l.held && l.productId >= 11);
  const split = (n: number, i: number) => Math.floor(n / 3) + Number(i < n % 3);
  const opening = new Map<Lot, number>();
  for (const [index, l] of rolling.entries()) {
    opening.set(l, l.quantity - sum(inbound, (n) => split(n, index)) + sum(out, (n) => split(n, index)));
  }
  const balances = new Map(opening);
  for (let j = 0; j < 7; j++)
    for (const incoming of [false, true])
      for (const [index, l] of rolling.entries()) {
        const delta = incoming ? split(inbound[j], index) : -split(out[j], index),
          id = nextId(d.receipts);
        const before = balances.get(l)!;
        d.receipts.unshift({
          id,
          type: incoming ? 'RECEIPT' : 'ISSUE',
          warehouseId: 1,
          productId: l.productId,
          quantity: Math.abs(delta),
          reference: incoming ? 'Pembelian persediaan' : 'Pengiriman ke kedai',
          doc:
            (incoming ? 'GR' : 'SO') +
            '-' +
            offset(j - 6)
              .slice(5)
              .replace('-', '') +
            '-' +
            pad(id + 60),
          actor: incoming ? 'Bima Putra' : 'Rina Dewi',
          actorId: incoming ? 3 : 4,
          createdAt: offset(j - 6) + (incoming ? 'T10:26:00+07:00' : 'T08:20:00+07:00'),
          batch: l.batch,
          movements: [
            { warehouseId: 1, balanceBefore: before, delta, balanceAfter: before + delta, bin: l.bin },
          ],
        });
        balances.set(l, before + delta);
      }
  for (const [i, l] of d.lots.entries()) {
    const qty = opening.get(l) ?? l.quantity;
    if (qty)
      d.receipts.push({
        id: 1000 + i,
        type: 'RECEIPT',
        warehouseId: l.warehouseId,
        productId: l.productId,
        quantity: qty,
        reference: 'Saldo awal',
        doc: 'SA-' + (1000 + i),
        actor: d.users[0].name,
        actorId: 1,
        createdAt: offset(-8) + 'T08:00:00+07:00',
        batch: l.batch,
        movements: [
          { warehouseId: l.warehouseId, bin: l.bin, balanceBefore: 0, delta: qty, balanceAfter: qty },
        ],
      });
  }
  d.audit = [
    ['Memeriksa penerimaan', ref('PO', 7), 'Tiba', 'Diperiksa'],
    ['Memulai pengambilan', ref('SO', 18), 'Dialokasikan', 'Pengambilan'],
    ['Mengajukan koreksi', ref('ADJ', 4), '38', 'Menunggu'],
    ['Membuat pesanan', ref('PO', 8), '—', '120 bungkus'],
  ].map(([action, reference, before, after], i) => ({
    id: 4 - i,
    action,
    reference,
    before,
    after,
    actor: d.users[[2, 3, 1, 0][i]].name,
    createdAt: day() + 'T' + ['14:26', '14:20', '13:50', '13:28'][i] + ':00+07:00',
    warehouseId: 1,
  }));
  return d;
}
export function check(condition: unknown, msg: string): asserts condition {
  if (!condition) throw new Error(msg);
}
export function findLot(d: Data, match: Pick<Lot, 'productId' | 'warehouseId' | 'batch' | 'bin'>) {
  return d.lots.find(
    (l) =>
      l.productId === match.productId &&
      l.warehouseId === match.warehouseId &&
      l.bin === match.bin &&
      l.batch === match.batch,
  );
}
export function reserve(d: Data, o: Order) {
  const l = d.lots
    .filter(
      (l) =>
        l.productId === o.productId &&
        l.warehouseId === o.warehouseId &&
        free(l) >= o.quantity &&
        daysLeft(l.expiry) > 0,
    )
    .sort((a, b) => a.expiry.localeCompare(b.expiry))[0];
  check(
    l,
    'Tidak ada satu lokasi dengan stok tersedia yang cukup dan belum kedaluwarsa. Bagi pesanan menjadi jumlah lebih kecil.',
  );
  o.batch = l.batch;
  o.bin = l.bin;
  l.held += o.quantity;
}
export function change(d: Data, l: Lot, delta: number, blocked = 0): import('./model.ts').Move {
  check(
    Number.isSafeInteger(delta) &&
      l.quantity + delta >= 0 &&
      l.blocked + blocked >= 0 &&
      free(l) + delta - blocked >= 0,
    'Jumlah melebihi stok yang dapat digunakan.',
  );
  check(l.bin === 'Q-01' || locations.includes(l.bin), 'Lokasi tidak terdaftar.');
  const occupied = d.lots.filter((x) => x.warehouseId === l.warehouseId && x.bin === l.bin);
  check(
    l.bin === 'Q-01' || sum(occupied, (x) => x.quantity) + delta <= capacity,
    'Kapasitas lokasi tidak mencukupi.',
  );
  const movement = {
    warehouseId: l.warehouseId,
    bin: l.bin,
    balanceBefore: l.quantity,
    delta,
    balanceAfter: l.quantity + delta,
  };
  l.quantity += delta;
  l.blocked += blocked;
  if (!d.lots.includes(l)) d.lots.push(l);
  return movement;
}
export function record(
  d: Data,
  user: User,
  type: Kind,
  l: Lot,
  movements: Receipt['movements'],
  code: string,
  reference: string,
  other: Partial<Receipt> = {},
) {
  const r: Receipt = {
    id: nextId(d.receipts),
    type,
    warehouseId: l.warehouseId,
    productId: l.productId,
    quantity: Math.abs(movements[0].delta),
    reference,
    actor: user.name,
    actorId: user.id,
    createdAt: new Date().toISOString(),
    batch: l.batch,
    doc: code,
    movements,
    ...other,
  };
  d.receipts.unshift(r);
  log(
    d,
    user,
    reference,
    code,
    movements.map((m) => m.balanceBefore).join(' / '),
    movements.map((m) => m.balanceAfter).join(' / '),
    l.warehouseId,
  );
  return r.id;
}
export function transfer(
  d: Data,
  user: User,
  src: Lot,
  warehouseId: number,
  bin: string,
  qty: number,
  reason: string,
) {
  check(qty > 0 && Number.isInteger(qty) && qty <= free(src), 'Periksa jumlah transfer.');
  check(locations.includes(bin), 'Pilih lokasi penyimpanan yang terdaftar.');
  check(src.warehouseId !== warehouseId || src.bin !== bin, 'Lokasi asal dan tujuan harus berbeda.');
  const dst = findLot(d, { ...src, warehouseId, bin }) || {
    ...src,
    warehouseId,
    bin,
    quantity: 0,
    held: 0,
    blocked: 0,
  };
  return record(
    d,
    user,
    'TRANSFER',
    src,
    [change(d, src, -qty), change(d, dst, qty)],
    ref('TR', 3 + d.receipts.filter((r) => r.type === 'TRANSFER').length),
    reason,
    { destinationId: warehouseId },
  );
}
export function approve(d: Data, user: User, a: Adjustment, note: string, reject = false) {
  check(user.role !== 'STAFF' && a.status === 'Menunggu', 'Pengajuan sudah diproses atau akses ditolak.');
  a.note = [a.note, note].filter(Boolean).join(' · ');
  if (reject) {
    a.status = 'Ditolak';
    log(d, user, 'Menolak koreksi', a.code, a.reason, note, a.warehouseId);
    return;
  }
  const l = findLot(d, a);
  check(l && l.quantity === a.expected, 'Saldo telah berubah. Tolak dan ajukan hitung ulang.');
  a.status = 'Disetujui';
  a.receiptId = record(d, user, 'ADJUSTMENT', l, [change(d, l, a.delta)], a.code, a.reason, { notes: note });
}
export function completeOrder(d: Data, user: User, o: Order) {
  check(o.stage === 'put' || o.stage === 'ship', 'Tahap sudah berubah.');
  let l = findLot(d, o);
  if (o.inbound) {
    check(locations.includes(o.bin), 'Pilih lokasi penempatan yang terdaftar.');
    const pass = Number(o.details.pass),
      blocked = Number(o.details.blocked);
    check(pass + blocked + Number(o.details.reject) === o.quantity, 'Periksa kembali hasil pemeriksaan.');
    check(
      !d.lots.some(
        (x) => x.productId === o.productId && x.batch === o.batch && x.expiry !== o.details.expiry,
      ),
      'Tanggal kedaluwarsa batch ini berbeda.',
    );
    if (!l)
      l = {
        productId: o.productId,
        warehouseId: o.warehouseId,
        bin: o.bin,
        batch: o.batch,
        expiry: o.details.expiry,
        quantity: 0,
        held: 0,
        blocked: 0,
      };
    check(l.expiry === o.details.expiry, 'Tanggal kedaluwarsa batch ini berbeda.');
    const movements = [change(d, l, pass, 0)];
    if (blocked) {
      const q = findLot(d, { ...l, bin: 'Q-01' }) || { ...l, bin: 'Q-01', held: 0, quantity: 0, blocked: 0 };
      movements.push(change(d, q, blocked, blocked));
    }
    o.receiptId = record(d, user, 'RECEIPT', l, movements, o.code.replace('PO', 'GR'), o.code, {
      party: o.partner,
      quantity: pass + blocked,
    });
    o.stage = 'received';
  } else {
    check(l && l.held >= o.quantity, 'Alokasi tidak mencukupi.');
    l.held -= o.quantity;
    o.receiptId = record(
      d,
      user,
      'ISSUE',
      l,
      [change(d, l, -o.quantity)],
      o.code,
      'Pengiriman ke ' + o.partner,
      { party: o.partner, tracking: o.details.tracking },
    );
    o.stage = 'sent';
  }
  return o.receiptId;
}
