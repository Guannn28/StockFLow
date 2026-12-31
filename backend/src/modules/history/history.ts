import type { RequestHandler } from 'express';
import { pool } from '../../lib/db.ts';
import { ApiError, dateFilter, id, pageNumber, pageOf, text } from '../../lib/http.ts';

export const transactionTypes = ['RECEIPT', 'ISSUE', 'TRANSFER', 'DAMAGE', 'COUNT', 'ADJUSTMENT'];

export const receiptQuery = `
  SELECT t.id, t.type, t."actorId", u.name AS actor, t."productId", p.sku, p.name AS product, p.unit,
         t."warehouseId", w.name AS warehouse, t."destinationId", d.name AS destination,
         t.quantity, t."expectedQuantity", t.reference, t.notes, t."originalId",
         to_char(t."createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS.MS') || '+07:00' AS "createdAt",
         (SELECT json_agg(m ORDER BY m."warehouseId" = t."warehouseId" DESC)
          FROM "StockMovement" m WHERE m."transactionId" = t.id) AS movements
  FROM "InventoryTransaction" t
  JOIN "Product" p ON p.id = t."productId"
  JOIN "User" u ON u.id = t."actorId"
  JOIN "Warehouse" w ON w.id = t."warehouseId"
  LEFT JOIN "Warehouse" d ON d.id = t."destinationId"`;

export async function receipt(receiptId: number) {
  const result = await pool.query(receiptQuery + ' WHERE t.id = $1', [receiptId]);
  if (!result.rows.length) throw new ApiError(404, 'Bukti transaksi tidak ditemukan.');
  return result.rows[0];
}

export const detail: RequestHandler = async (req, res) => {
  const item = await receipt(id(req.params.id));
  const related = await pool.query(
    'SELECT id FROM "InventoryTransaction" WHERE "originalId" = $1 ORDER BY id', [item.id]);
  res.json({ ...item, correctionIds: related.rows.map(row => row.id) });
};

export const history: RequestHandler = async (req, res) => {
  const { q, sku, warehouseId, type, actorId } = req.query;
  const page = pageNumber(req.query.page);
  const from = dateFilter(req.query.from);
  const to = dateFilter(req.query.to);
  if (from && to && from > to) throw new ApiError(400, 'Rentang tanggal terbalik.');
  if (type !== undefined && (typeof type !== 'string' || !transactionTypes.includes(type))) {
    throw new ApiError(400, 'Jenis transaksi tidak valid.');
  }
  const { rows } = await pool.query(receiptQuery + `
    WHERE ($1::text IS NULL OR t.id::text = $1 OR strpos(lower(t.reference), lower($1)) > 0)
      AND ($2::text IS NULL OR p.sku = $2)
      AND ($3::int IS NULL OR t."warehouseId" = $3 OR t."destinationId" = $3)
      AND ($4::text IS NULL OR t.type = $4)
      AND ($5::int IS NULL OR t."actorId" = $5)
      AND ($6::date IS NULL OR t."createdAt" >= $6::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND ($7::date IS NULL OR t."createdAt" < ($7::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')
    ORDER BY t."createdAt" DESC, t.id DESC LIMIT 26 OFFSET $8`,
    [q === undefined ? null : text(q, 'Pencarian', 500),
      sku === undefined ? null : text(sku, 'SKU', 100).toUpperCase(),
      warehouseId === undefined ? null : id(warehouseId), type,
      actorId === undefined ? null : id(actorId), from, to, (page - 1) * 25]);
  res.json(pageOf(rows, page));
};
