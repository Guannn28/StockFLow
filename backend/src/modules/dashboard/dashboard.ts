import type { RequestHandler } from 'express';
import { pool } from '../../lib/db.ts';
import { id } from '../../lib/http.ts';
import { receiptQuery } from '../history/history.ts';

export const dashboard: RequestHandler = async (req, res) => {
  const warehouseId = req.query.warehouseId === undefined ? null : id(req.query.warehouseId);
  const { rows } = await pool.query(`
    WITH pairs AS (
      SELECT coalesce(s.quantity, 0) AS balance, coalesce(s.minimum, 0) AS minimum
      FROM "Product" p CROSS JOIN "Warehouse" w
      LEFT JOIN "Stock" s ON s."productId" = p.id AND s."warehouseId" = w.id
      WHERE p.active AND w.active AND ($1::int IS NULL OR w.id = $1)
    ), recent AS (
      ${receiptQuery}
      WHERE $1::int IS NULL OR t."warehouseId" = $1 OR t."destinationId" = $1
      ORDER BY t."createdAt" DESC, t.id DESC LIMIT 5
    )
    SELECT (SELECT count(*)::int FROM "Product" WHERE active AND
               ($1::int IS NULL OR EXISTS (SELECT 1 FROM "Warehouse" WHERE active AND id = $1))) AS "activeSkus",
           (count(*) FILTER (WHERE balance = 0))::int AS "outOfStock",
           (count(*) FILTER (WHERE balance > 0 AND balance <= minimum))::int AS "lowStock",
           (SELECT count(*)::int FROM "InventoryTransaction" t
            WHERE ($1::int IS NULL OR t."warehouseId" = $1 OR t."destinationId" = $1)
              AND (t."createdAt" AT TIME ZONE 'Asia/Jakarta')::date =
                  (now() AT TIME ZONE 'Asia/Jakarta')::date) AS "transactionsToday",
           coalesce((SELECT json_agg(recent) FROM recent), '[]'::json) AS "latestTransactions"
    FROM pairs`, [warehouseId]);
  res.json(rows[0]);
};
