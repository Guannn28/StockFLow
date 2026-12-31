import { app } from './app.ts';
import { serverPort } from './config/env.ts';
import { db, pool } from './lib/db.ts';

const port = serverPort();
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`StockFlow API berjalan di http://127.0.0.1:${port}`);
});

function shutdown() {
  server.close(async () => {
    await db.close();
    await pool.end();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
