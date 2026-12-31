import 'dotenv/config';

export function databaseUrl(value = process.env.DATABASE_URL) {
  if (!value || !URL.canParse(value)) throw new Error('DATABASE_URL belum valid.');
  const url = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
    throw new Error('DATABASE_URL harus menunjuk ke database PostgreSQL.');
  }
  return value;
}

export function testDatabaseUrl() {
  const value = process.env.TEST_DATABASE_URL;
  if (!value || !new URL(databaseUrl(value)).pathname.endsWith('_test')
      || new URL(value).pathname === new URL(databaseUrl()).pathname) {
    throw new Error('TEST_DATABASE_URL harus menunjuk ke database terpisah dengan akhiran _test.');
  }
  return value;
}

export function serverPort(value = process.env.PORT ?? '3000') {
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
    throw new Error('PORT harus berupa bilangan bulat dari 1 sampai 65535.');
  }
  return Number(value);
}
