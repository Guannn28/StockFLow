import { createHash, randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import { db } from '../../lib/db.ts';
import { verifyPassword } from './password.ts';

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export const login: RequestHandler = async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email.trim())
      || typeof password !== 'string' || !password || password.length > 128) {
    res.status(400).json({ message: 'Isi email dan kata sandi dengan benar.' });
    return;
  }

  const user = await db.orm.public.User.where({ email: email.trim().toLowerCase() }).first();
  if (!await verifyPassword(password, user?.passwordHash) || !user?.active) {
    res.status(401).json({ message: 'Email atau kata sandi salah.' });
    return;
  }

  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await db.orm.public.Session.create({ userId: user.id, tokenHash: tokenHash(token), expiresAt });
  res.json({ token, expiresAt });
};

export const requireSession: RequestHandler = async (req, res, next) => {
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(req.get('authorization') ?? '')?.[1];
  const session = token && await db.orm.public.Session
    .where({ tokenHash: tokenHash(token) })
    .include('user', user => user.select('id', 'email', 'name', 'role', 'active'))
    .first();
  if (!session || session.expiresAt <= new Date() || !session.user?.active) {
    res.status(401).json({ message: 'Silakan masuk kembali.' });
    return;
  }
  res.locals.user = session.user;
  res.locals.tokenHash = session.tokenHash;
  next();
};

export const logout: RequestHandler = async (_req, res) => {
  await db.orm.public.Session.where({ tokenHash: res.locals.tokenHash }).deleteAll();
  res.sendStatus(204);
};
