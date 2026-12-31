import type { Data, User, Receipt } from './model.ts';
import { empty } from './demo.ts';
export class ApiError extends Error {
  status = 0;
  currentQuantity?: number;
}
export async function api<T>(path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const token = sessionStorage.getItem('sf.session');
  const response = await fetch('/api/' + path, {
    method,
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  }).catch(() => {
    throw new ApiError('Koneksi API terputus. Periksa server lalu coba lagi.');
  });
  if (response.status === 204) return undefined as T;
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    if (response.status === 401 && path !== 'auth/login' && token === sessionStorage.getItem('sf.session'))
      window.dispatchEvent(new Event('sf-expired'));
    if (response.status === 403 && token === sessionStorage.getItem('sf.session'))
      window.dispatchEvent(new Event('sf-access-changed'));
    throw Object.assign(new ApiError(json?.message || 'Server tidak merespons. Periksa koneksi API.'), {
      status: response.status,
      currentQuantity: json?.currentQuantity,
    });
  }
  return json;
}
export async function pages<T>(path: string, active: () => boolean = () => true) {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const res = await api<{ items: T[]; hasNext: boolean }>(
      path + (path.includes('?') ? '&' : '?') + 'page=' + page,
    );
    all.push(...res.items);
    if (!res.hasNext || !active()) return all;
  }
}
export type Dashboard = {
  activeSkus: number;
  outOfStock: number;
  lowStock: number;
  transactionsToday: number;
  latestTransactions: Receipt[];
};
export async function load(w: number) {
  const user = await api<User>('auth/me'),
    data = empty();
  await Promise.all(
    (
      [
        'products',
        'warehouses',
        'categories',
        ...(user.role === 'ADMIN' ? (['users'] as const) : []),
      ] as const
    ).map(async (key) => {
      Object.assign(data, { [key]: await pages(key) });
    }),
  );
  const warehouse =
    data.warehouses.find((x) => x.active && x.id === w) || data.warehouses.find((x) => x.active);
  const filter = warehouse ? '?warehouseId=' + warehouse.id : '';
  const [stocks, dash] = await Promise.all([
    pages<Data['stocks'][number]>('stocks'),
    api<Dashboard>('dashboard' + filter),
  ]);
  data.stocks = stocks;
  data.receipts = dash.latestTransactions;
  return { user, data, dash, w: warehouse?.id || 0 };
}
