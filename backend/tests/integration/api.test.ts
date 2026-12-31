import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { after, before, test, type TestContext } from 'node:test';
import { Client } from 'pg';
import { testDatabaseUrl } from '../../src/config/env.ts';
import { hashPassword } from '../../src/modules/auth/password.ts';

process.env.DATABASE_URL = testDatabaseUrl();
const { app } = await import('../../src/app.ts');
const { checkAdminChange } = await import('../../src/modules/users/users.ts');
const { db } = await import('../../src/lib/db.ts');
const sql = new Client({ connectionString: process.env.DATABASE_URL });
const concurrent = new Client({ connectionString: process.env.DATABASE_URL });
const id = randomUUID();
const email = id + '@stockflow.test';
const managerEmail = 'manager-' + email;
let staff: number;
let manager: number;
const password = randomUUID();
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = server.address();
assert.ok(address && typeof address !== 'string');
const base = 'http://127.0.0.1:' + address.port + '/api';

before(async () => {
  await Promise.all([sql.connect(), concurrent.connect()]);
  assert.match((await sql.query('SELECT current_database() AS name')).rows[0].name, /_test$/);
  const result = await sql.query(`INSERT INTO "User" (email, name, role, "passwordHash")
    VALUES ($1, 'Penguji', 'STAFF', $3), ($2, 'Manajer', 'MANAGER', $3) RETURNING id, role`,
    [email, managerEmail, await hashPassword(password)]);
  staff = result.rows.find(row => row.role === 'STAFF').id;
  manager = result.rows.find(row => row.role === 'MANAGER').id;
});

after(async () => {
  server.close();
  await db.close();
  await sql.query('DELETE FROM "User" WHERE email IN ($1, $2)', [email, managerEmail]);
  await Promise.all([sql.end(), concurrent.end()]);
});

function login(value: string = password, account = email) {
  return fetch(base + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: account.toUpperCase(), password: value }),
  });
}

async function authenticate(account = email) {
  const response = await login(password, account);
  assert.equal(response.status, 200);
  const { token } = await response.json();
  return { Authorization: 'Bearer ' + token };
}

test('Akses stok perlu sesi, logout membatalkan token', async () => {
  assert.equal((await fetch(base + '/health')).status, 200);
  assert.equal((await fetch(base + '/stocks')).status, 401);
  assert.equal((await login('salah')).status, 401);
  const headers = await authenticate();
  const me = await (await fetch(base + '/auth/me', { headers })).json();
  assert.equal(me.role, 'STAFF');
  assert.equal('passwordHash' in me, false);
  assert.equal((await fetch(base + '/auth/logout', { method: 'POST', headers })).status, 204);
  assert.equal((await fetch(base + '/auth/me', { headers })).status, 401);
});

test('U01 Peran dan status akun diperiksa pada setiap permintaan', async () => {
  const headers = await authenticate();
  try {
    await sql.query(`UPDATE "User" SET role = 'MANAGER' WHERE email = $1`, [email]);
    assert.equal((await (await fetch(base + '/auth/me', { headers })).json()).role, 'MANAGER');
    await sql.query('UPDATE "User" SET active = false WHERE email = $1', [email]);
    assert.equal((await fetch(base + '/stocks', { headers })).status, 401);
    assert.equal((await login()).status, 401);
  } finally {
    await sql.query(`UPDATE "User" SET active = true, role = 'STAFF' WHERE email = $1`, [email]);
  }
});

async function inventory(t: TestContext) {
  const id = randomUUID();
  const extraProducts: number[] = [];
  const extraCategories: number[] = [];
  const extraWarehouses: number[] = [];
  const testUsers: number[] = [];
  const category = await db.orm.public.Category.create({ name: id });
  const product = await db.orm.public.Product.create({
    categoryId: category.id, name: 'Kertas', sku: id.toUpperCase(), unit: 'rim',
  });
  const warehouse = await db.orm.public.Warehouse.create({ name: id, code: id.toUpperCase() });
  const branch = await db.orm.public.Warehouse.create({ name: 'Cabang', code: 'B-' + id.toUpperCase() });
  t.after(async () => {
    // The HTTP server and the concurrency tests need committed fixtures. Scope cleanup to this SKU.
    await sql.query('BEGIN');
    try {
      // Trigger changes stay inside the cleanup transaction on the test database.
      const productIds = [product.id, ...extraProducts];
      if (testUsers.length) {
        await sql.query('ALTER TABLE "AuditLog" DISABLE TRIGGER sf_audit_lock');
        await sql.query('DELETE FROM "AuditLog" WHERE "actorId" = ANY($1::int[])', [testUsers]);
        await sql.query('ALTER TABLE "AuditLog" ENABLE TRIGGER sf_audit_lock');
      }
      await sql.query('ALTER TABLE "InventoryTransaction" DISABLE TRIGGER sf_receipt_lock');
      await sql.query('ALTER TABLE "StockMovement" DISABLE TRIGGER sf_movement_lock');
      await sql.query('DELETE FROM "StockMovement" WHERE "productId" = ANY($1::int[])', [productIds]);
      await sql.query('DELETE FROM "InventoryTransaction" WHERE "productId" = ANY($1::int[])', [productIds]);
      await sql.query('ALTER TABLE "StockMovement" ENABLE TRIGGER sf_movement_lock');
      await sql.query('ALTER TABLE "InventoryTransaction" ENABLE TRIGGER sf_receipt_lock');
      await sql.query('DELETE FROM "Stock" WHERE "productId" = ANY($1::int[])', [productIds]);
      await sql.query('DELETE FROM "Product" WHERE id = ANY($1::int[])', [productIds]);
      await sql.query('DELETE FROM "Category" WHERE id = ANY($1::int[])', [[category.id, ...extraCategories]]);
      await sql.query('DELETE FROM "Warehouse" WHERE id = ANY($1::int[])', [extraWarehouses]);
      await sql.query('DELETE FROM "User" WHERE id = ANY($1::int[])', [testUsers]);
      await sql.query('DELETE FROM "Warehouse" WHERE id IN ($1, $2)', [warehouse.id, branch.id]);
      await sql.query('COMMIT');
    } catch (error) {
      await sql.query('ROLLBACK');
      throw error;
    }
  });

  async function post(type: string, quantity: number, options: {
    client?: Client, actor?: number, key?: string, from?: number, to?: number,
    expected?: number, original?: number, reference?: string,
  } = {}) {
    const { rows } = await (options.client ?? sql).query(
      'SELECT sf_post_transaction($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS id',
      [options.key ?? randomUUID(), options.actor ?? manager, type, product.id, options.from ?? warehouse.id,
        quantity, options.reference ?? 'Tes stok', options.to, options.expected, options.original]);
    return rows[0].id as number;
  }
  async function balances() {
    const { rows } = await sql.query(`SELECT s.quantity, coalesce(sum(m.delta), 0)::int AS total
      FROM "Stock" s LEFT JOIN "StockMovement" m USING ("productId", "warehouseId")
      WHERE s."productId" = $1 GROUP BY s."warehouseId", s.quantity ORDER BY s."warehouseId"`, [product.id]);
    for (const row of rows) assert.equal(row.quantity, row.total);
    return rows.map(row => row.quantity);
  }
  return { id, category, product, warehouse, branch, post, balances,
    extraProducts, extraCategories, extraWarehouses, testUsers };
}

async function apiFor(account: string) {
  const headers = await authenticate(account);
  return async (path: string, expected: number, body?: object, method = body ? 'POST' : 'GET') => {
    const response = await fetch(base + path, {
      method,
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    assert.equal(response.status, expected, `${method} ${path} — ${response.status} ${result.message ?? ''}`);
    return result;
  };
}

async function adminInventory(t: TestContext) {
  const data = await inventory(t);
  const adminEmail = 'admin-' + data.id + '@stockflow.test';
  const { rows } = await sql.query(`
    INSERT INTO "User" (email, name, role, "passwordHash")
    VALUES ($1, 'Admin Uji', 'ADMIN', $2) RETURNING id`, [adminEmail, await hashPassword(password)]);
  const adminId: number = rows[0].id;
  data.testUsers.push(adminId);
  return { ...data, adminId, adminEmail, adminApi: await apiFor(adminEmail) };
}

test('F01 Admin aktif terakhir tidak bisa dinonaktifkan atau diturunkan perannya', async t => {
  const { adminId, adminEmail, adminApi, testUsers, id } = await adminInventory(t);
  const current = { active: true, role: 'ADMIN' };
  for (const change of [{ active: false }, { role: 'STAFF' }]) {
    assert.throws(() => checkAdminChange(1, current, change), { status: 409 });
    assert.doesNotThrow(() => checkAdminChange(2, current, change));
  }

  const existing = await sql.query(`SELECT id FROM "User" WHERE active AND role = 'ADMIN'`);
  if (existing.rows.length > 1) {
    t.diagnostic('Ada admin lain di database uji. Aturan admin terakhir diperiksa tanpa mengubah akunnya.');
    return;
  }
  const secondEmail = 'second-' + id + '@stockflow.test';
  const second = await adminApi('/users', 201, {
    email: secondEmail, name: 'Admin kedua', role: 'ADMIN', password,
  });
  testUsers.push(second.id);
  const accounts = [{ id: adminId, email: adminEmail }, { id: second.id, email: secondEmail }];
  const sessions = await Promise.all(accounts.map(async account => ({
    id: account.id, headers: await authenticate(account.email),
  })));
  const attempts = await Promise.all(sessions.map(({ id, headers }) => fetch(base + '/users/' + id, {
    method: 'PATCH',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'STAFF' }),
  })));
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 409]);
  const remainingAdmins = await sql.query(`SELECT id FROM "User" WHERE active AND role = 'ADMIN'`);
  assert.equal(remainingAdmins.rowCount, 1);
  const firstRemains = attempts[0]?.status === 409;
  const remaining = firstRemains ? adminApi : await apiFor(secondEmail);
  const target = '/users/' + (firstRemains ? adminId : second.id);
  assert.equal(remainingAdmins.rows[0].id, firstRemains ? adminId : second.id);
  await remaining(target, 409, { active: false }, 'PATCH');
  await remaining(target, 409, { role: 'MANAGER' }, 'PATCH');
  const me = await remaining('/auth/me', 200);
  assert.equal(me.role, 'ADMIN');
  assert.equal(me.active, true);
});

test('HTTP F01/U01 Akun baru, email unik, perubahan peran, sesi lama dan audit', async t => {
  const { id, adminApi, adminId, testUsers } = await adminInventory(t);
  const account = { email: id + '@stockflow.test', name: 'Petugas', role: 'STAFF', password };
  const staffApi = await apiFor(email);
  await staffApi('/users', 403, account);
  const user = await adminApi('/users', 201, account);
  testUsers.push(user.id);
  assert.equal(user.email, account.email);
  assert.equal('passwordHash' in user, false);
  await adminApi('/users', 409, { ...account, email: ' ' + account.email.toUpperCase() + ' ' });
  const session = await apiFor(account.email);
  await session('/audit', 403);
  await adminApi('/users/' + user.id, 200, { role: 'MANAGER', name: 'Supervisor' }, 'PATCH');
  assert.equal((await session('/auth/me', 200)).role, 'MANAGER');
  const audit = await session('/audit?actorId=' + adminId, 200);
  assert.equal(audit.items[0].userId, user.id);
  assert.equal(audit.items[0].before.role, 'STAFF');
  assert.equal(audit.items[0].after.role, 'MANAGER');
  assert.doesNotMatch(JSON.stringify(audit), /password|token/i);
  const users = await adminApi('/users', 200);
  assert.equal(users.pageSize, 25);
  assert.doesNotMatch(JSON.stringify(users), /passwordHash/i);
  await adminApi('/users/' + user.id, 200, { active: false }, 'PATCH');
  await session('/auth/me', 401);
  assert.equal((await login(password, account.email)).status, 401);
  await adminApi('/users/' + user.id, 200, { active: true }, 'PATCH');
  await session('/auth/me', 401);
  assert.equal((await login(password, account.email)).status, 200);
});

test('HTTP U03 Katalog, gudang, normalisasi kode, pengarsipan dan riwayat', async t => {
  const data = await adminInventory(t);
  const { adminApi, adminId, testUsers, id } = data;
  const staffApi = await apiFor(email);
  const managerAccount = { name: 'Manajer', email: id + '@stockflow.test', password, role: 'MANAGER' };
  const editor = await adminApi('/users', 201, managerAccount);
  testUsers.push(editor.id);
  const managerApi = await apiFor(managerAccount.email);
  const code = 'GD-' + id.toUpperCase();
  const location = { code: ' ' + code.toLowerCase() + ' ', name: 'Gudang ' + id };
  await managerApi('/warehouses', 403, location);
  const warehouse = await adminApi('/warehouses', 201, location);
  data.extraWarehouses.push(warehouse.id);
  assert.equal(warehouse.code, code);
  await adminApi('/warehouses', 409, { ...location, code });
  const warehousePath = '/warehouses/' + warehouse.id;
  const renamed = await adminApi(warehousePath, 200, { name: 'Utama' }, 'PATCH');
  assert.equal(renamed.name, 'Utama');
  const name = 'Kertas ' + id;
  await staffApi('/categories', 403, { name });
  await managerApi('/categories', 400, { name: '   ' });
  const category = await managerApi('/categories', 201, { name });
  data.extraCategories.push(category.id);
  await managerApi('/categories', 409, { name });
  const updated = await managerApi('/categories/' + category.id, 200, { name: name + ' A4' }, 'PATCH');
  assert.equal(updated.name, name + ' A4');
  const sku = 'KRT-A4-' + id.toUpperCase();
  const payload = { sku, name: 'Kertas A4', categoryId: category.id, unit: 'rim' };
  await staffApi('/products', 403, payload);
  const product = await managerApi('/products', 201, payload);
  data.extraProducts.push(product.id);
  await managerApi('/products', 409, { ...payload, sku: ' ' + sku.toLowerCase() + ' ' });
  const productPath = '/products/' + product.id;
  await managerApi(productPath, 400, { quantity: 50 }, 'PATCH');
  const filter = '/stocks?warehouseId=' + warehouse.id + '&q=' + sku;
  assert.equal((await staffApi(filter, 200)).items[0].quantity, 0);
  const transaction = { productId: product.id, warehouseId: warehouse.id, quantity: 1, reference: id };
  const receipt = await staffApi('/transactions', 200, { ...transaction, requestId: randomUUID(), type: 'RECEIPT' });
  await managerApi(productPath, 409, { active: false }, 'PATCH');
  await adminApi(warehousePath, 409, { active: false }, 'PATCH');
  await managerApi(productPath, 409, { sku: 'NEW-' + sku }, 'PATCH');
  await managerApi(productPath, 409, { unit: 'dus' }, 'PATCH');
  assert.equal((await staffApi(filter, 200)).items[0].quantity, 1);
  await staffApi('/transactions', 200, { ...transaction, requestId: randomUUID(), type: 'ISSUE' });
  await managerApi(productPath, 200, { active: false }, 'PATCH');
  await adminApi(warehousePath, 200, { active: false }, 'PATCH');
  assert.deepEqual((await staffApi(filter, 200)).items, []);
  await staffApi('/transactions', 409, { ...transaction, requestId: randomUUID(), type: 'RECEIPT' });
  assert.equal((await staffApi('/transactions/' + receipt.id, 200)).sku, sku);
  const changes = await managerApi('/audit?productId=' + product.id, 200);
  assert.equal(changes.items.length, 2);
  assert.equal(changes.items[0].actorId, editor.id);
  assert.equal(changes.items[0].after.active, false);
  const warehouses = await managerApi('/audit?warehouseId=' + warehouse.id, 200);
  assert.equal(warehouses.items[0].actorId, adminId);
  assert.equal(warehouses.items[0].after.active, false);
  for (const route of ['/categories', '/products', '/warehouses']) {
    const result = await staffApi(route, 200);
    assert.ok(result.items.length > 0 && result.items.length <= 25);
  }
});

test('HTTP U04/U12 Saldo 0, 1, 5 dan 6 cocok dengan filter, dasbor dan audit minimum', async t => {
  const { id, product, warehouse, adminId, adminApi, post } = await adminInventory(t);
  const path = `/stocks/${product.id}/${warehouse.id}/minimum`;
  for (const minimum of [-1, 1.5]) await adminApi(path, 400, { minimum }, 'PUT');
  await adminApi(path, 200, { minimum: 2 }, 'PUT');
  await adminApi(path, 200, { minimum: 5 }, 'PUT');
  const filter = 'warehouseId=' + warehouse.id;
  const audit = await adminApi('/audit?' + filter + '&productId=' + product.id, 200);
  assert.equal(audit.items.length, 2);
  assert.equal(audit.items[0].actorId, adminId);
  assert.deepEqual(audit.items[0].before, { minimum: 2 });
  assert.deepEqual(audit.items[0].after, { minimum: 5 });
  const staffApi = await apiFor(email);
  let previous = 0;
  for (const [balance, status] of [[0, 'Habis'], [1, 'Menipis'], [5, 'Menipis'], [6, 'Tersedia']] as const) {
    if (balance > previous) await post('RECEIPT', balance - previous);
    previous = balance;
    const stock = await staffApi('/stocks?' + filter + '&q=' + id + '&status=' + status, 200);
    assert.equal(stock.items.length, 1);
    assert.equal(stock.items[0].quantity, balance);
    assert.equal(stock.items[0].minimum, 5);
    const dashboard = await staffApi('/dashboard?' + filter, 200);
    // Only this SKU has movements in the new warehouse.
    assert.ok(dashboard.activeSkus >= 1);
    assert.equal(dashboard.outOfStock, dashboard.activeSkus - (balance > 0 ? 1 : 0));
    assert.equal(dashboard.lowStock, status === 'Menipis' ? 1 : 0);
  }
});

test('HTTP U05/U11 Bukti tidak berubah setelah koreksi, saldo kembali nol tanpa bukti tambahan', async t => {
  const { product, warehouse, balances } = await inventory(t);
  const staffApi = await apiFor(email);
  const managerApi = await apiFor(managerEmail);
  const common = { productId: product.id, warehouseId: warehouse.id, reference: 'Cek bukti' };
  for (const [type, quantity] of [['RECEIPT', 10], ['ISSUE', 10], ['RECEIPT', 0], ['ISSUE', 1.5]] as const) {
    await staffApi('/transactions', quantity === 10 ? 200 : 400, { ...common, requestId: randomUUID(), type, quantity });
  }
  assert.deepEqual(await balances(), [0]);
  assert.equal((await staffApi('/history?sku=' + product.sku, 200)).items.length, 2);
  await staffApi('/transactions', 200, { ...common, requestId: randomUUID(), type: 'RECEIPT', quantity: 8 });
  const loss = await managerApi('/transactions', 200, {
    ...common, requestId: randomUUID(), type: 'DAMAGE', quantity: 2,
  });
  const adjustment = {
    ...common, requestId: randomUUID(), type: 'ADJUSTMENT', quantity: 1, originalId: loss.id,
  };
  await staffApi('/transactions', 403, adjustment);
  const correction = await managerApi('/transactions', 200, adjustment);
  assert.equal(correction.originalId, loss.id);
  const original = await staffApi('/transactions/' + loss.id, 200);
  assert.deepEqual(original.correctionIds, [correction.id]);
  assert.deepEqual(original.movements, loss.movements);
  assert.deepEqual(await balances(), [7]);
});

test('Performa PRD 95 dari 100 pencarian selesai dalam 2 detik pada 1.000 SKU dan 10.000 transaksi', async t => {
  const { id, product, warehouse, category, extraProducts } = await inventory(t);
  const prefix = id.toUpperCase();
  const inserted = await sql.query(`
    INSERT INTO "Product" (sku, name, unit, "categoryId")
    SELECT $1::text || '-' || lpad(n::text, 4, '0'), 'Kertas ' || n, 'rim', $2
    FROM generate_series(1, 999) AS n RETURNING id`, [prefix, category.id]);
  extraProducts.push(...inserted.rows.map(row => row.id));
  const ids = [product.id, ...extraProducts];
  assert.equal(ids.length, 1000);
  const posted = await sql.query(`
    SELECT count(public.sf_post_transaction(
      $1::text || '-' || n, $2::int, 'RECEIPT', ($3::int[])[1 + (n - 1) % 1000], $4::int,
      1, $1::text || '-ref-' || lpad(n::text, 5, '0')
    ))::int AS total FROM generate_series(1, 10000) AS n`, [prefix, staff, ids, warehouse.id]);
  assert.equal(posted.rows[0].total, 10000);
  const staffApi = await apiFor(email);
  const timings: number[] = [];
  // Keep fixture creation and login outside the timed HTTP requests.
  for (let i = 0; i < 100; i++) {
    const sku = prefix + '-' + String(1 + (i * 37) % 999).padStart(4, '0');
    const ref = prefix + '-ref-' + String(1 + i * 97).padStart(5, '0');
    const path = i % 2 === 0 ? '/stocks?warehouseId=' + warehouse.id + '&q=' + sku
      : i % 4 === 1 ? '/history?sku=' + sku : '/history?q=' + ref;
    const start = performance.now();
    const result = await staffApi(path, 200);
    timings.push(performance.now() - start);
    assert.equal(result.items.length, i % 4 === 1 ? 10 : 1);
    if (i % 4 === 3) assert.equal(result.items[0].reference, ref);
    else assert.equal(result.items[0].sku, sku);
  }
  timings.sort((a, b) => a - b);
  const passed = timings.filter(ms => ms <= 2000).length;
  t.diagnostic(`${passed}/100 selesai dalam 2 detik. P95 ${Math.ceil(timings[94]!)} ms. Terlama ${Math.ceil(timings[99]!)} ms.`);
  assert.ok(passed >= 95, 'Target performa pencarian belum terpenuhi.');
});

test('HTTP U07/U08 Transfer ulang menghasilkan satu bukti di riwayat dan dasbor kedua gudang', async t => {
  const { product, warehouse, branch, balances } = await inventory(t);
  const staffApi = await apiFor(email);
  const location = { productId: product.id, warehouseId: warehouse.id };
  const incoming = {
    ...location, requestId: randomUUID(), type: 'RECEIPT', quantity: 12, reference: 'Saldo awal',
  };
  await staffApi('/transactions', 400, { ...incoming, quantity: 1.5 });
  const first = await staffApi('/transactions', 200, incoming);
  assert.equal(first.actorId, staff);
  assert.equal(first.movements[0].balanceAfter, 12);
  const transfer = {
    ...location, requestId: randomUUID(), type: 'TRANSFER', destinationId: branch.id,
    quantity: 4, reference: 'Surat jalan ' + product.sku, notes: 'Ke cabang',
  };
  const [proof, retry] = await Promise.all([
    staffApi('/transactions', 200, transfer), staffApi('/transactions', 200, transfer),
  ]);
  assert.deepEqual(retry, proof);
  assert.deepEqual(proof.movements.map((m: { balanceAfter: number }) => m.balanceAfter), [8, 4]);
  assert.deepEqual(await staffApi('/transactions/requests/' + transfer.requestId, 200), proof);
  await staffApi('/transactions', 409, { ...transfer, quantity: 5 });
  assert.deepEqual(await balances(), [8, 4]);

  const day = proof.createdAt.slice(0, 10);
  assert.match(proof.createdAt, /\+07:00$/);
  const filters = new URLSearchParams({
    q: 'surat jalan', sku: product.sku, type: 'TRANSFER', warehouseId: String(branch.id),
    actorId: String(staff), from: day, to: day,
  });
  const history = await staffApi('/history?' + filters, 200);
  assert.deepEqual(history.items, [proof]);
  const detail = await staffApi('/transactions/' + proof.id, 200);
  assert.equal(detail.notes, 'Ke cabang');
  assert.deepEqual(detail.movements, proof.movements);
  for (const warehouseId of [warehouse.id, branch.id]) {
    const dashboard = await staffApi('/dashboard?warehouseId=' + warehouseId, 200);
    assert.equal(dashboard.latestTransactions[0].id, proof.id);
    assert.equal(dashboard.latestTransactions.length, warehouseId === branch.id ? 1 : 2);
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
    assert.equal(dashboard.transactionsToday,
      dashboard.latestTransactions.filter((item: { createdAt: string }) => item.createdAt.startsWith(today)).length);
  }
});

test('HTTP U02/U10 Staf ditolak, manajer harus mengonfirmasi saldo opname terbaru', async t => {
  const { product, warehouse, post, balances } = await inventory(t);
  const staffApi = await apiFor(email);
  const managerApi = await apiFor(managerEmail);
  await post('RECEIPT', 5);
  const location = { productId: product.id, warehouseId: warehouse.id };
  const count = {
    ...location, requestId: randomUUID(), type: 'COUNT', quantity: 4,
    expectedQuantity: 5, reference: 'Hitung fisik',
  };
  await staffApi('/transactions', 403, count);
  await staffApi('/audit', 403);
  await staffApi(`/stocks/${product.id}/${warehouse.id}/minimum`, 403, { minimum: 2 }, 'PUT');
  await managerApi('/users', 403);
  const audit = await managerApi('/audit?productId=' + product.id, 200);
  assert.deepEqual(audit.items, []);

  await staffApi('/transactions', 200, {
    ...location, requestId: randomUUID(), type: 'ISSUE', quantity: 1, reference: 'Barang keluar',
  });
  const conflict = await managerApi('/transactions', 409, count);
  assert.equal(conflict.currentQuantity, 4);
  await managerApi('/transactions/requests/' + count.requestId, 404);
  const proof = await managerApi('/transactions', 200, { ...count, expectedQuantity: 4 });
  assert.equal(proof.actorId, manager);
  assert.equal(proof.movements[0].delta, 0);
  await staffApi('/transactions/requests/' + count.requestId, 404);
  assert.deepEqual(await balances(), [4]);
});

test('F03 Pasangan aktif, batas minimum, filter, dan integritas saldo', async (t) => {
  const { id, category, product, warehouse, post } = await inventory(t);
  const pair = [product.id, warehouse.id];
  const headers = await authenticate();
  const get = (filter: string) => fetch(base + '/stocks?q=' + id + filter, { headers });
  const filter = '&warehouseId=' + warehouse.id + '&categoryId=' + category.id;
  const empty = await (await get(filter)).json();
  assert.equal(empty.items.length, 1);
  assert.equal(empty.items[0].quantity, 0);
  const insert = 'INSERT INTO "Stock" ("productId", "warehouseId", minimum) VALUES ($1, $2, 5)';
  await sql.query(insert, pair);
  await assert.rejects(sql.query(insert, pair), { code: '23505' });
  const update = 'UPDATE "Stock" SET quantity = $3 WHERE "productId" = $1 AND "warehouseId" = $2';
  await assert.rejects(sql.query(update, [...pair, -1]), { code: '23514' });
  await assert.rejects(sql.query(update, [...pair, 1]), { code: '23514' });
  let previous = 0;
  for (const [quantity, status] of [[0, 'Habis'], [1, 'Menipis'], [5, 'Menipis'], [6, 'Tersedia']] as const) {
    if (quantity > previous) await post('RECEIPT', quantity - previous);
    previous = quantity;
    const { items } = await (await get(filter + '&status=' + status)).json();
    assert.equal(items.length, 1);
    assert.equal(items[0].status, status);
    assert.equal(items[0].quantity, quantity);
  }
  assert.deepEqual((await (await get(filter + '&status=Habis')).json()).items, []);
  assert.equal((await get('&page=1.5')).status, 400);
  await assert.rejects(sql.query('UPDATE "Warehouse" SET active = false WHERE id = $1', [warehouse.id]), { code: '23514' });
  await post('ISSUE', 6);
  await sql.query('UPDATE "Warehouse" SET active = false WHERE id = $1', [warehouse.id]);
  assert.deepEqual((await (await get(filter)).json()).items, []);
});

test('PRD 04 Saldo dua gudang selalu cocok dengan mutasi sepanjang contoh transaksi', async t => {
  const { post, balances, branch, product } = await inventory(t);
  await post('RECEIPT', 12, { reference: 'Saldo awal' });
  assert.deepEqual(await balances(), [12]);
  await post('TRANSFER', 4, { to: branch.id });
  assert.deepEqual(await balances(), [8, 4]);
  await post('ISSUE', 3);
  assert.deepEqual(await balances(), [5, 4]);
  await post('DAMAGE', 1, { from: branch.id });
  assert.deepEqual(await balances(), [5, 3]);
  await post('COUNT', 4, { expected: 5 });
  assert.deepEqual(await balances(), [4, 3]);
  const receipts = await sql.query(`SELECT id FROM "InventoryTransaction" WHERE "productId" = $1 ORDER BY id`, [product.id]);
  assert.equal(receipts.rowCount, 5);
  t.diagnostic('Nomor bukti sementara di database uji ' + receipts.rows.map(row => row.id).join(', '));
});

test('U05/U06 Dua koneksi tidak bisa mengeluarkan lebih dari saldo yang sama', async t => {
  const { product, post, balances } = await inventory(t);
  await assert.rejects(post('RECEIPT', 0), { code: '23514' });
  await assert.rejects(post('RECEIPT', 1.5), { code: '22P02' });
  await assert.rejects(post('RECEIPT', 1, { reference: '  ' }), { code: '23514' });
  await post('RECEIPT', 10, { actor: staff });
  const results = await Promise.allSettled([
    post('ISSUE', 8, { actor: staff }), post('ISSUE', 7, { client: concurrent }),
  ]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(results.find(r => r.status === 'rejected')?.reason.code, '23514');
  assert.deepEqual(await balances(), [results[0].status === 'fulfilled' ? 2 : 3]);
  const receipts = await sql.query('SELECT id FROM "InventoryTransaction" WHERE "productId" = $1', [product.id]);
  assert.equal(receipts.rowCount, 2);
});

test('U07 Dua kiriman identik mendapat bukti sama, isi berbeda ditolak', async t => {
  const { post, balances } = await inventory(t);
  const key = randomUUID();
  const [first, second] = await Promise.all([
    post('RECEIPT', 5, { key }), post('RECEIPT', 5, { key, client: concurrent }),
  ]);
  assert.equal(first, second);
  assert.equal(await post('RECEIPT', 5, { key }), first);
  await assert.rejects(post('RECEIPT', 6, { key }), { code: '23505' });
  await assert.rejects(post('RECEIPT', 5, { key, actor: staff }), { code: '23505' });
  assert.deepEqual(await balances(), [5]);
});

test('U08 Transfer menghasilkan dua mutasi dan satu bukti, koreksi memakai rute balik', async t => {
  const { product, warehouse, branch, post, balances } = await inventory(t);
  await post('RECEIPT', 12);
  const original = await post('TRANSFER', 4, { to: branch.id, actor: staff });
  assert.deepEqual(await balances(), [8, 4]);
  const movements = await sql.query(`SELECT "balanceBefore",delta,"balanceAfter" FROM "StockMovement"
    WHERE "transactionId"=$1 ORDER BY "warehouseId"`, [original]);
  assert.deepEqual(movements.rows, [
    { balanceBefore: 12, delta: -4, balanceAfter: 8 }, { balanceBefore: 0, delta: 4, balanceAfter: 4 },
  ]);
  await assert.rejects(post('ADJUSTMENT', 1, { original }), { code: '23514' });
  await assert.rejects(post('TRANSFER', 1, { original, to: branch.id }), { code: '23514' });
  await post('TRANSFER', 1, { original, from: branch.id, to: warehouse.id });
  assert.deepEqual(await balances(), [9, 3]);
  await assert.rejects(sql.query('UPDATE "Product" SET unit=$1 WHERE id=$2', ['dus', product.id]), { code: '23514' });
  await assert.rejects(sql.query('DELETE FROM "StockMovement" WHERE "transactionId"=$1', [original]), { code: '23514' });
});

test('U09 Kegagalan setelah debit asal membatalkan seluruh transfer', async t => {
  const { warehouse, branch, product, post, balances } = await inventory(t);
  await post('RECEIPT', 5);
  await assert.rejects(post('TRANSFER', 1, { to: warehouse.id }), { code: '23514' });
  await assert.rejects(post('TRANSFER', 6, { to: branch.id }), { code: '23514' });
  assert.deepEqual(await balances(), [5]);
  // The second warehouse is processed last. Its next increment overflows int4.
  await post('RECEIPT', 2147483647, { from: branch.id });
  await assert.rejects(post('TRANSFER', 1, { to: branch.id }), { code: '22003' });
  assert.deepEqual(await balances(), [5, 2147483647]);
  const transfers = await sql.query(`SELECT id FROM "InventoryTransaction"
    WHERE "productId"=$1 AND type='TRANSFER'`, [product.id]);
  assert.equal(transfers.rowCount, 0);
});

test('U02/U10 Opname memeriksa izin dan saldo terkonfirmasi, termasuk selisih nol', async t => {
  const { post, balances } = await inventory(t);
  await post('RECEIPT', 5);
  await assert.rejects(post('COUNT', 3, { actor: staff, expected: 5 }), { code: '42501' });
  await post('ISSUE', 1);
  await assert.rejects(post('COUNT', 4, { expected: 5 }), { code: '23514' });
  const receipt = await post('COUNT', 4, { expected: 4 });
  const result = await sql.query('SELECT delta FROM "StockMovement" WHERE "transactionId"=$1', [receipt]);
  assert.deepEqual(result.rows, [{ delta: 0 }]);
  await post('COUNT', 0, { expected: 4 });
  assert.deepEqual(await balances(), [0]);
});

test('U11 Koreksi merujuk bukti awal yang tidak bisa diedit', async t => {
  const { post, branch, balances } = await inventory(t);
  await post('RECEIPT', 8);
  const original = await post('DAMAGE', 2);
  await assert.rejects(post('ADJUSTMENT', 1), { code: '23514' });
  await assert.rejects(post('ADJUSTMENT', 1, { original, from: branch.id }), { code: '23514' });
  const correction = await post('ADJUSTMENT', 1, { original });
  const result = await sql.query('SELECT "originalId" FROM "InventoryTransaction" WHERE id=$1', [correction]);
  assert.equal(result.rows[0].originalId, original);
  await assert.rejects(sql.query('UPDATE "InventoryTransaction" SET quantity=1 WHERE id=$1', [original]), { code: '23514' });
  assert.deepEqual(await balances(), [7]);
});

test('U12 Audit minimum dan akun mencatat pelaksana tanpa kredensial', async t => {
  const { product, warehouse } = await inventory(t);
  await sql.query('BEGIN');
  try {
    await sql.query('INSERT INTO "Stock" ("productId","warehouseId",minimum) VALUES ($1,$2,2)', [product.id, warehouse.id]);
    await sql.query("SELECT set_config('stockflow.actor_id', $1, true)", [manager]);
    await sql.query('UPDATE "Stock" SET minimum=5 WHERE "productId"=$1', [product.id]);
    await sql.query('UPDATE "User" SET name=$1 WHERE id=$2', ['Penguji baru', staff]);
    const { rows } = await sql.query(`SELECT "actorId","before","after","userId","stockWarehouseId"
      FROM "AuditLog" WHERE "actorId"=$1 ORDER BY id`, [manager]);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0], { actorId: manager, before: { minimum: 2 }, after: { minimum: 5 },
      userId: null, stockWarehouseId: warehouse.id });
    assert.equal(rows[1].userId, staff);
    assert.equal(rows[1].after.name, 'Penguji baru');
    assert.doesNotMatch(JSON.stringify(rows), /password|token/i);
    await assert.rejects(sql.query(`INSERT INTO "AuditLog" ("actorId","userId",action,"after")
      VALUES ($1,$2,'UPDATE','{"token":"secret"}')`, [manager, staff]), { code: '23514' });
  } finally {
    await sql.query('ROLLBACK');
  }
});
