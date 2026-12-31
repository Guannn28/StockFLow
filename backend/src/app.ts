import express, { type ErrorRequestHandler } from 'express';
import { db } from './lib/db.ts';
import { login, logout, requireSession } from './modules/auth/auth.ts';
import { listStock } from './modules/inventory/list-stock.ts';
import { ApiError } from './lib/http.ts';
import { admin, manager } from './middleware/permissions.ts';
import { setMinimum } from './modules/inventory/minimum.ts';
import { postTransaction, requestStatus } from './modules/transactions/post.ts';
import { detail, history } from './modules/history/history.ts';
import { dashboard } from './modules/dashboard/dashboard.ts';
import { audit } from './modules/audit/audit.ts';
import { users } from './modules/users/users.ts';
import { catalog } from './modules/catalog/catalog.ts';

export const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await db.orm.public.User.select('id').first();
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});
app.post('/api/auth/login', login);
app.use('/api', requireSession);
app.get('/api/auth/me', (_req, res) => res.json(res.locals.user));
app.post('/api/auth/logout', logout);
app.get('/api/stocks', listStock);
app.put('/api/stocks/:productId/:warehouseId/minimum', manager, setMinimum);
app.post('/api/transactions', postTransaction);
app.get('/api/transactions/requests/:requestId', requestStatus);
app.get('/api/transactions/:id', detail);
app.get(['/api/transactions', '/api/history'], history);
app.get('/api/dashboard', dashboard);
app.get('/api/audit', manager, audit);
app.use('/api/users', admin, users);
app.use('/api', catalog);
app.use((_req, res) => res.status(404).json({ message: 'Rute tidak ditemukan.' }));

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ message: error.message, ...error.details });
    return;
  }
  if (error.code === '42501') {
    res.status(403).json({ message: 'Akses ditolak.' });
    return;
  }
  if (['23503', '23505', '23514'].includes(error.code)) {
    const known = ['Produk tidak aktif', 'Gudang tidak aktif', 'Referensi koreksi tidak sesuai',
      'SKU dan satuan sudah terkunci', 'Saldo harus nol sebelum pengarsipan'];
    const message = error.code === '23505' ? 'Data sudah digunakan.'
      : known.includes(error.message) ? error.message : 'Data tidak valid atau referensi tidak ditemukan.';
    res.status(409).json({ message });
    return;
  }
  if ([400, 413, 415].includes(error.status)) {
    res.status(error.status).json({ message: 'Isi permintaan tidak valid.' });
    return;
  }
  console.error('Permintaan gagal', error.code ?? error.name);
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
};
app.use(handleError);
