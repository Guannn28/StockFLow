import { param } from '@prisma/orm-postgres/runtime';
import type { RequestHandler } from 'express';
import { db } from '../../lib/db.ts';

const pageSize = 25;
const int = 'pg/int4@1';
const text = 'pg/text@1';

function positiveInt(value: unknown, fallback: number) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) return null;
  return Number(value);
}

export const listStock: RequestHandler = async (req, res) => {
  const { q = '', status = '' } = req.query;
  const warehouseId = positiveInt(req.query.warehouseId, 0);
  const categoryId = positiveInt(req.query.categoryId, 0);
  const page = positiveInt(req.query.page, 1);
  if (warehouseId === null || categoryId === null || page === null || (page - 1) * pageSize > 2147483647
      || typeof q !== 'string' || q.length > 200
      || typeof status !== 'string' || !['', 'Habis', 'Menipis', 'Tersedia'].includes(status)) {
    res.status(400).json({ message: 'Filter atau halaman stok tidak valid.' });
    return;
  }

  // An active pair with no Stock row yet still appears with a zero balance.
  const rows = await db.query(db.raw.sql`
    WITH pairs AS (
      SELECT p.id AS "productId", p.sku, p.name, p.unit,
             c.id AS "categoryId", c.name AS category,
             w.id AS "warehouseId", w.name AS warehouse,
             coalesce(s.quantity, 0) AS quantity, coalesce(s.minimum, 0) AS minimum
      FROM "Product" p
      JOIN "Category" c ON c.id = p."categoryId"
      CROSS JOIN "Warehouse" w
      LEFT JOIN "Stock" s ON s."productId" = p.id AND s."warehouseId" = w.id
      WHERE p.active AND w.active
        AND w.id = coalesce(nullif(${param(warehouseId, { codecId: int })}, 0), w.id)
        AND c.id = coalesce(nullif(${param(categoryId, { codecId: int })}, 0), c.id)
        AND (strpos(lower(p.sku), lower(${param(q.trim(), { codecId: text })})) > 0
          OR strpos(lower(p.name), lower(${param(q.trim(), { codecId: text })})) > 0)
    ), classified AS (
      SELECT *, CASE WHEN quantity = 0 THEN 'Habis'
                     WHEN quantity <= minimum THEN 'Menipis'
                     ELSE 'Tersedia' END AS status
      FROM pairs
    )
    SELECT * FROM classified
    WHERE status = coalesce(nullif(${param(status, { codecId: text })}, ''), status)
    ORDER BY sku, "warehouseId"
    LIMIT ${param(pageSize + 1, { codecId: int })} OFFSET ${param((page - 1) * pageSize, { codecId: int })}
  `.returnsRow({
    productId: int, sku: text, name: text, unit: text, categoryId: int, category: text,
    warehouseId: int, warehouse: text, quantity: int, minimum: int, status: text,
  }).build());

  res.json({ items: rows.slice(0, pageSize), page, pageSize, hasNext: rows.length > pageSize });
};
