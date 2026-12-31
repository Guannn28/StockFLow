import { Router } from 'express';
import { pool, withActor } from '../../lib/db.ts';
import { ApiError, id, integer, pageNumber, pageOf, text } from '../../lib/http.ts';
import { admin, manager } from '../../middleware/permissions.ts';

export const catalog = Router();

const resources = [
  { route: '/categories', table: 'Category', required: ['name'], permission: manager },
  { route: '/products', table: 'Product', required: ['sku', 'name', 'unit', 'categoryId'], permission: manager },
  { route: '/warehouses', table: 'Warehouse', required: ['code', 'name'], permission: admin },
];

for (const { route, table, required, permission } of resources) {
  const allowed = table === 'Category' ? required : [...required, 'active'];

  catalog.get(route, async (req, res) => {
    const page = pageNumber(req.query.page);
    const { rows } = await pool.query(
      `SELECT * FROM "${table}" ORDER BY name, id LIMIT 26 OFFSET $1`, [(page - 1) * 25]);
    res.json(pageOf(rows, page));
  });

  catalog.post(route, permission, save);
  catalog.patch(route + '/:id', permission, save);

  async function save(req: import('express').Request, res: import('express').Response) {
    const creating = req.method === 'POST';
    const body = req.body ?? {};
    const keys = allowed.filter(key => Object.hasOwn(body, key));
    if (!keys.length || keys.length !== Object.keys(body).length ||
        (creating && required.some(key => !keys.includes(key)))) {
      throw new ApiError(400, 'Kolom tidak lengkap atau tidak diizinkan.');
    }
    const values = keys.map(key => {
      const value = body[key];
      if (key === 'categoryId') return integer(value, 'Kategori');
      if (key === 'active') {
        if (typeof value !== 'boolean') throw new ApiError(400, 'Status aktif harus boolean.');
        return value;
      }
      if (key === 'code' || key === 'sku') return text(value, key, 100).toUpperCase();
      return text(value, key, 200);
    });
    // Only server-defined table and column names are interpolated.
    const columns = keys.map(key => `"${key}"`);
    const params = keys.map((_, i) => '$' + (i + 1));
    const assignments = columns.map((col, i) => col + ' = ' + params[i]);
    const statement = creating
      ? `INSERT INTO "${table}" (${columns.join(', ')}) VALUES (${params.join(', ')})`
      : `UPDATE "${table}" SET ${assignments.join(', ')} WHERE id = $${keys.length + 1}`;
    if (!creating) values.push(id(req.params.id));
    const result = await withActor(res.locals.user.id, client => client.query(statement + ' RETURNING *', values));
    if (!result.rowCount) throw new ApiError(404, 'Data tidak ditemukan.');
    res.status(creating ? 201 : 200).json(result.rows[0]);
  }
}
