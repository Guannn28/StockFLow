import { Router } from 'express';
import { pool, withActor } from '../../lib/db.ts';
import { ApiError, id, pageNumber, pageOf, text } from '../../lib/http.ts';
import { hashPassword } from '../auth/password.ts';

export const users = Router();
const fields = 'id, name, email, role, active';

export function checkAdminChange(activeAdmins: number, current: { active: boolean; role: string },
  change: { active?: boolean; role?: string | null }) {
  if (current.active && current.role === 'ADMIN' && activeAdmins === 1 &&
      (change.active === false || (change.role != null && change.role !== 'ADMIN'))) {
    throw new ApiError(409, 'Minimal satu admin harus tetap aktif.');
  }
}

function role(value: unknown) {
  if (value !== 'ADMIN' && value !== 'MANAGER' && value !== 'STAFF') {
    throw new ApiError(400, 'Peran tidak valid.');
  }
  return value;
}

users.get('/', async (req, res) => {
  const page = pageNumber(req.query.page);
  const { rows } = await pool.query(
    `SELECT ${fields} FROM "User" ORDER BY name, id LIMIT 26 OFFSET $1`, [(page - 1) * 25]);
  res.json(pageOf(rows, page));
});

users.post('/', async (req, res) => {
  const body = req.body ?? {};
  const email = text(body.email, 'Email', 254).toLowerCase();
  const name = text(body.name, 'Nama', 200);
  const userRole = role(body.role);
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new ApiError(400, 'Email tidak valid.');
  if (typeof body.password !== 'string' || body.password.trim().length < 12 || body.password.length > 128) {
    throw new ApiError(400, 'Gunakan kata sandi 12 sampai 128 karakter.');
  }
  const hash = await hashPassword(body.password);
  const result = await withActor(res.locals.user.id, client => client.query(
    `INSERT INTO "User" (email, name, role, "passwordHash") VALUES ($1, $2, $3, $4) RETURNING ${fields}`,
    [email, name, userRole, hash]));
  res.status(201).json(result.rows[0]);
});

users.patch('/:id', async (req, res) => {
  const target = id(req.params.id);
  const body = req.body ?? {};
  if (!Object.keys(body).length || Object.keys(body).some(key => !['role', 'active', 'name'].includes(key))
      || ('active' in body && typeof body.active !== 'boolean')) {
    throw new ApiError(400, 'Hanya nama, peran, dan status aktif yang dapat diubah.');
  }
  const newRole = body.role === undefined ? null : role(body.role);
  const name = body.name === undefined ? null : text(body.name, 'Nama', 200);
  const account = await withActor(res.locals.user.id, async client => {
    // Concurrent demotions must see the result of the previous admin change.
    const { rows } = await client.query(`SELECT id, active, role FROM "User"
      WHERE (active AND role = 'ADMIN') OR id = $1 ORDER BY id FOR UPDATE`, [target]);
    const current = rows.find(row => row.id === target);
    if (!current) throw new ApiError(404, 'Akun tidak ditemukan.');
    if (!rows.some(row => row.id === res.locals.user.id && row.active && row.role === 'ADMIN')) {
      throw new ApiError(403, 'Akses ditolak.');
    }
    const activeAdmins = rows.filter(row => row.active && row.role === 'ADMIN').length;
    checkAdminChange(activeAdmins, current, { role: newRole, active: body.active });
    const result = await client.query(`UPDATE "User" SET name = coalesce($2, name),
      role = coalesce($3, role), active = coalesce($4, active) WHERE id = $1 RETURNING ${fields}`,
      [target, name, newRole, body.active]);
    if (body.active === false) await client.query('DELETE FROM "Session" WHERE "userId" = $1', [target]);
    return result.rows[0];
  });
  res.json(account);
});
