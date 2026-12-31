import type { RequestHandler } from 'express';
import { withActor } from '../../lib/db.ts';
import { ApiError, id, integer } from '../../lib/http.ts';

export const setMinimum: RequestHandler = async (req, res) => {
  const productId = id(req.params.productId);
  const warehouseId = id(req.params.warehouseId);
  const minimum = integer(req.body?.minimum, 'Batas minimum', 0);
  if (Object.keys(req.body).some(key => key !== 'minimum')) {
    throw new ApiError(400, 'Hanya batas minimum yang boleh diubah.');
  }
  const stock = await withActor(res.locals.user.id, async client => {
    const active = await client.query(`
      SELECT 1 FROM "Product" p CROSS JOIN "Warehouse" w
      WHERE p.id = $1 AND p.active AND w.id = $2 AND w.active FOR SHARE`, [productId, warehouseId]);
    if (!active.rowCount) throw new ApiError(404, 'Produk atau gudang aktif tidak ditemukan.');
    await client.query(`INSERT INTO "Stock" ("productId", "warehouseId")
      VALUES ($1, $2) ON CONFLICT DO NOTHING`, [productId, warehouseId]);
    const result = await client.query(`UPDATE "Stock" SET minimum = $3
      WHERE "productId" = $1 AND "warehouseId" = $2 RETURNING *`, [productId, warehouseId, minimum]);
    return result.rows[0];
  });
  res.json(stock);
};
