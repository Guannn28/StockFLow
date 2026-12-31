// Read-only inventory smoke test through the running Vite preview. Only temporary demo sessions are created.
import assert from 'node:assert/strict';
import { api, load } from '../src/lib/api.ts';
const password = process.env.DEMO_PASSWORD;
assert.ok(password, 'Isi DEMO_PASSWORD pada backend/.env');
let session: string | undefined;
Object.defineProperty(globalThis, 'sessionStorage', { value: { getItem: () => session } });
const request = globalThis.fetch;
globalThis.fetch = (path, opts) => {
  assert.ok(typeof path === 'string' && path.startsWith('/api/'));
  return request('http://127.0.0.1:5190' + path, { ...opts, redirect: 'error' });
};
for (const role of ['admin', 'manager', 'staff']) {
  const { token } = await api<{ token: string }>('auth/login', { email: role + '@stockflow.test', password });
  session = token;
  try {
    const result = await load(0);
    assert.equal(result.user.role, role.toUpperCase());
    assert.equal(result.data.users.length > 0, role === 'admin');
    for (const w of result.data.warehouses.filter((x) => x.active)) {
      const wh = await load(w.id);
      const rows = wh.data.stocks.filter((x) => x.warehouseId === w.id);
      assert.equal(wh.dash.activeSkus, rows.length);
      assert.equal(wh.dash.outOfStock, rows.filter((r) => !r.quantity).length);
      await api('history?warehouseId=' + w.id);
    }
    if (role !== 'staff') await api('audit');
    console.log('OK', role, result.data.warehouses.length, 'gudang', result.data.products.length, 'produk');
  } finally {
    await api('auth/logout', {});
    session = undefined;
  }
}
