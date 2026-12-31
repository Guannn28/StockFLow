import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt);
  return `scrypt-v1:${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, hash?: string) {
  const [version, salt, digest] = hash?.split(':') ?? [];
  // Run the same expensive step for an unknown email.
  const key = await derive(password, salt ?? 'missing-account');
  const expected = Buffer.from(digest ?? '', 'hex');
  return version === 'scrypt-v1' && expected.length === key.length && timingSafeEqual(expected, key);
}
