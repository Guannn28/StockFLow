import type { RequestHandler } from 'express';
import { ApiError } from '../lib/http.ts';

export const manager: RequestHandler = (_req, res, next) => {
  if (!['ADMIN', 'MANAGER'].includes(res.locals.user.role)) throw new ApiError(403, 'Akses ditolak.');
  next();
};

export const admin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== 'ADMIN') throw new ApiError(403, 'Akses ditolak.');
  next();
};
