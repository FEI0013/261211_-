import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLogger, createServer } from 'vite';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtime = resolve(project, '.demo-runtime');
const port = Number(process.argv[2] ?? 5173);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid demo port');
mkdirSync(runtime, { recursive: true });
const log = (level, message) => appendFileSync(resolve(runtime, 'server.log'), `${new Date().toISOString()} [${level}] ${message}\n`);
const logger = {
  ...createLogger('info'),
  info: message => log('info', message),
  warn: message => log('warn', message),
  warnOnce: message => log('warn', message),
  error: message => log('error', message),
  clearScreen() {},
};

try {
  const server = await createServer({
    root: project,
    customLogger: logger,
    server: { host: '127.0.0.1', port, strictPort: true },
  });
  await server.listen();
  const url = `http://127.0.0.1:${port}/`;
  const metadata = JSON.stringify({ pid: process.pid, port, url, startedAt: new Date().toISOString() }, null, 2);
  writeFileSync(resolve(runtime, `server-${port}.json`), metadata);
  if (port === 5173) writeFileSync(resolve(runtime, 'server.json'), metadata);
  log('info', `React Table Demo ready at ${url} (PID ${process.pid})`);
  const stop = async () => { await server.close(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} catch (error) {
  log('error', error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
}
