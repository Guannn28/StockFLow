import type { RequestHandler } from 'express';
import { DatabaseError } from 'pg';
import { pool } from '../../lib/db.ts';
import { ApiError, integer, text } from '../../lib/http.ts';
import { receipt, transactionTypes } from '../history/history.ts';

const fields = ['requestId', 'type', 'productId', 'warehouseId', 'quantity', 'reference',
  'destinationId', 'expectedQuantity', 'originalId', 'notes'];

export const postTransaction: RequestHandler = async (req, res) => {
  const body = req.body;
  if (!body || !transactionTypes.includes(body.type) || Object.keys(body).some(key => !fields.includes(key))) {
    throw new ApiError(400, 'Jenis atau kolom transaksi tidak valid.');
  }
  const { type } = body;
  const actor = res.locals.user;
  if (actor.role === 'STAFF' && (body.originalId != null || !['RECEIPT', 'ISSUE', 'TRANSFER'].includes(type))) {
    throw new ApiError(403, 'Akses ditolak.');
  }
  const requestId = text(body.requestId, 'ID permintaan', 128);
  const product = integer(body.productId, 'Produk');
  const warehouse = integer(body.warehouseId, 'Gudang');
  const destination = body.destinationId == null ? null : integer(body.destinationId, 'Tujuan');
  const original = body.originalId == null ? null : integer(body.originalId, 'Nomor bukti asal');
  const expected = body.expectedQuantity == null ? null : integer(body.expectedQuantity, 'Saldo awal', 0);
  const quantity = integer(body.quantity, 'Jumlah', type === 'COUNT' ? 0 : type === 'ADJUSTMENT' ? -2147483647 : 1);
  const reason = text(body.reference, 'Referensi atau alasan', 500);
  const notes = body.notes == null ? null : text(body.notes, 'Catatan', 2000);

  if ((type === 'TRANSFER') !== (destination !== null) || destination === warehouse) {
    throw new ApiError(400, 'Tujuan hanya untuk transfer dan harus berbeda dari gudang asal.');
  }
  if ((type === 'COUNT') !== (expected !== null)) {
    throw new ApiError(400, 'Saldo awal wajib diisi khusus untuk opname.');
  }
  if ((type === 'ADJUSTMENT' && (!original || !quantity)) ||
      (original && !['ADJUSTMENT', 'TRANSFER'].includes(type))) {
    throw new ApiError(400, 'Koreksi memerlukan bukti asal dan selisih bukan nol.');
  }

  let receiptId: number;
  try {
    const result = await pool.query(
      'SELECT public.sf_post_transaction($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) AS id',
      [requestId, actor.id, type, product, warehouse, quantity, reason, destination, expected, original, notes]);
    receiptId = result.rows[0].id;
  } catch (error) {
    if (!(error instanceof DatabaseError)) throw error;
    if (error.code === '23505') throw new ApiError(409, 'ID permintaan sudah dipakai dengan isi berbeda.');
    if (error.code === '22003') throw new ApiError(409, 'Saldo melebihi batas penyimpanan.');
    if (error.code === '23514') {
      const conflict = /^(?:Saldo berubah menjadi |Saldo tidak cukup\. Saldo saat ini )(\d+)\./.exec(error.message);
      if (conflict) {
        throw new ApiError(409, error.message, { currentQuantity: Number(conflict[1]) });
      }
    }
    throw error;
  }
  res.json(await receipt(receiptId));
};

export const requestStatus: RequestHandler = async (req, res) => {
  const requestId = text(req.params.requestId, 'ID permintaan', 128);
  const { rows } = await pool.query(
    'SELECT id FROM "InventoryTransaction" WHERE "requestId" = $1 AND "actorId" = $2',
    [requestId, res.locals.user.id]);
  if (!rows.length) throw new ApiError(404, 'Bukti belum ditemukan. Coba lagi dengan ID yang sama.');
  res.json(await receipt(rows[0].id));
};
