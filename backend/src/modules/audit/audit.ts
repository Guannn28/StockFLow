import type { RequestHandler } from 'express';
import { pool } from '../../lib/db.ts';
import { dateFilter, ApiError, id, pageNumber, pageOf } from '../../lib/http.ts';

export const audit: RequestHandler = async (req, res) => {
  const page = pageNumber(req.query.page);
  const from = dateFilter(req.query.from);
  const to = dateFilter(req.query.to);
  if (from && to && from > to) throw new ApiError(400, 'Rentang tanggal terbalik.');
  const { actorId, warehouseId, productId } = req.query;
  const { rows } = await pool.query(`
    SELECT a.id, a."actorId", u.name AS actor, a.action, a."userId", a."categoryId",
           a."productId", a."warehouseId", a."stockProductId", a."stockWarehouseId",
           a."before", a."after",
           to_char(a."createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS.MS') || '+07:00' AS "createdAt"
    FROM "AuditLog" a JOIN "User" u ON u.id = a."actorId"
    WHERE ($1::int IS NULL OR a."actorId" = $1)
      AND ($2::int IS NULL OR a."warehouseId" = $2 OR a."stockWarehouseId" = $2)
      AND ($3::int IS NULL OR a."productId" = $3 OR a."stockProductId" = $3)
      AND ($4::date IS NULL OR a."createdAt" >= $4::date::timestamp AT TIME ZONE 'Asia/Jakarta')
      AND ($5::date IS NULL OR a."createdAt" < ($5::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')
    ORDER BY a."createdAt" DESC, a.id DESC LIMIT 26 OFFSET $6`,
    [actorId === undefined ? null : id(actorId), warehouseId === undefined ? null : id(warehouseId),
      productId === undefined ? null : id(productId), from, to, (page - 1) * 25]);
  res.json(pageOf(rows, page));
};
