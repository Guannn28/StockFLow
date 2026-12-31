import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approve, change, completeOrder, findLot, reserve, seed, transfer } from '../src/lib/demo.ts';
import { capacity, free, inventory, offset, totals, zones, type Data } from '../src/lib/model.ts';

function checkLedger(d: Data) {
  const balances = new Map<string, number>();
  for (const r of [...d.receipts].reverse())
    for (const m of r.movements) {
      const key = [m.warehouseId, m.bin, r.productId, r.batch].join('/');
      assert.equal(m.balanceBefore, balances.get(key) || 0, key);
      assert.equal(m.balanceAfter, m.balanceBefore + m.delta);
      assert.ok(m.balanceAfter >= 0 && (m.bin === 'Q-01' || m.balanceAfter <= capacity), key);
      balances.set(key, m.balanceAfter);
    }
  for (const l of d.lots) {
    assert.ok(free(l) >= 0);
    assert.equal(l.quantity, balances.get([l.warehouseId, l.bin, l.productId, l.batch].join('/')) || 0);
  }
}

test('Saldo awal, pemakaian rak dan seluruh mutasi per batch cocok', () => {
  const d = seed();
  assert.deepEqual(totals(inventory(d, 1, true)), {
    physical: 12480,
    available: 10920,
    held: 1440,
    blocked: 120,
  });
  assert.deepEqual(
    zones(d, 1).map((z) => z.pct),
    [88, 76, 64],
  );
  checkLedger(d);
});

test('Transfer antarrak mempunyai dua mutasi dan stok gudang tetap', () => {
  const d = seed(),
    l = d.lots[1];
  const id = transfer(d, d.users[0], l, 1, 'A-01-03', 24, 'Isi ulang rak');
  const r = d.receipts[0];
  assert.equal(r.id, id);
  assert.deepEqual(
    r.movements.map((x) => x.delta),
    [-24, 24],
  );
  assert.equal(l.quantity, 96);
  assert.equal(d.lots[0].quantity, 384);
  assert.equal(inventory(d, 1, true)[0].physical, 480);
  checkLedger(d);
  assert.throws(() => transfer(d, d.users[0], l, 1, l.bin, 1, 'Sama'));
  assert.throws(() => transfer(d, d.users[0], l, 1, 'A-01-05', 1000, 'Kurang'));
});

test('Persetujuan tunggal, penolakan dan konflik saldo', () => {
  for (const decision of ['accept', 'reject', 'stale', 'staff']) {
    const d = seed(),
      a = d.adjustments[0],
      l = findLot(d, a)!;
    assert.equal(l.quantity, 38);
    if (decision === 'staff') {
      assert.throws(() => approve(d, d.users[2], a, ''));
      continue;
    }
    if (decision === 'stale') {
      l.quantity++;
      assert.throws(() => approve(d, d.users[0], a, ''));
      continue;
    }
    approve(d, d.users[0], a, 'Cek ulang', decision === 'reject');
    assert.equal(l.quantity, decision === 'reject' ? 38 : 36);
    assert.throws(() => approve(d, d.users[0], a, ''));
    checkLedger(d);
  }
});

test('Penerimaan setelah penempatan, karantina dan retur tidak menambah ketersediaan', () => {
  const d = seed(),
    o = d.orders[0];
  assert.throws(() => completeOrder(d, d.users[0], o));
  o.stage = 'put';
  o.details.pass = '115';
  o.details.blocked = '4';
  o.details.reject = '1';
  completeOrder(d, d.users[0], o);
  const row = inventory(d, 1, true)[0];
  assert.deepEqual([row.physical, row.available, row.blocked], [599, 535, 4]);
  checkLedger(d);
  const q = row.places.find((l) => l.blocked)!;
  change(d, q, -4, -4);
  assert.equal(inventory(d, 1, true)[0].available, 535);
  assert.throws(() => change(d, q, -1, -1));
});

test('Pengiriman 24 unit menutup alokasi dan tidak mendebit dua kali', () => {
  const d = seed(),
    o = d.orders[3];
  o.stage = 'ship';
  completeOrder(d, d.users[0], o);
  const row = inventory(d, 1, true)[0];
  assert.deepEqual([row.physical, row.held, row.available], [456, 36, 420]);
  assert.throws(() => completeOrder(d, d.users[0], o));
  checkLedger(d);
});

test('FEFO mengabaikan batch kedaluwarsa dan memprioritaskan tanggal terdekat', () => {
  const d = seed(),
    o = d.orders[3];
  d.lots[1].expiry = offset(1);
  reserve(d, o);
  assert.equal(o.bin, 'B-02-01');
  d.lots[1].expiry = offset(-1);
  reserve(d, o);
  assert.equal(o.bin, 'A-01-03');
  o.quantity = 2000;
  assert.throws(() => reserve(d, o));
});

test('Batas minimum mengikuti kontrak per mode', () => {
  const d = seed();
  d.stocks[0].minimum = 420;
  d.stocks[0].quantity = 420;
  assert.equal(inventory(d, 1, true)[0].status, 'Tersedia');
  assert.equal(inventory(d, 1, false)[0].status, 'Menipis');
});
