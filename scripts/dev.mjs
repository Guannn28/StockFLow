import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const frontend = new URL('../frontend/', import.meta.url);
const backend = new URL('../backend/', import.meta.url);
const requireFrontend = createRequire(new URL('package.json', frontend));
const vite = join(dirname(requireFrontend.resolve('vite/package.json')), 'bin', 'vite.js');
const webUrl = 'http://127.0.0.1:5173';
const apiUrl = 'http://127.0.0.1:' + (process.env.PORT || '3000');
const children = new Set();

async function running(url, matches) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000), redirect: 'error' });
    return response.ok && matches(await response.text());
  } catch {
    return false;
  }
}

// Only stop processes started by this command. A workspace may already be running separately.
function stop() {
  for (const child of children) child.kill();
  children.clear();
}

function start(cwd, args, env = process.env) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit', env });
  children.add(child);
  child.once('exit', (code) => {
    if (!children.delete(child)) return;
    process.exitCode = code ?? 1;
    stop();
  });
  child.once('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
    stop();
  });
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);

const [apiReady, webReady] = await Promise.all([
  running(apiUrl + '/api/health', (body) => JSON.parse(body).status === 'ok'),
  running(webUrl, (html) => html.includes('<title>StockFlow') && html.includes('/@vite/client')),
]);

if (apiReady) console.log('API StockFlow sudah berjalan di ' + apiUrl);
else start(backend, ['src/server.ts']);

if (webReady) console.log('Buka StockFlow di ' + webUrl);
else start(frontend, [vite, '--host', '127.0.0.1', '--port', '5173', '--strictPort'], {
  ...process.env,
  STOCKFLOW_API: process.env.STOCKFLOW_API || apiUrl,
});
