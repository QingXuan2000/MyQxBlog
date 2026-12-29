import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { options } from './options.js';

const values = options();
const viteBin = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const port =
  values.port && values.port !== '5502' ? values.port : process.env.QXBLOG_DEV_PORT || '5518';
const base = values.base || process.env.QXBLOG_BASE_PATH || '/';

const child = spawn(
  process.execPath,
  [viteBin, '--host', values.host || '127.0.0.1', '--port', String(port), '--strictPort'],
  {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: { ...process.env, QXBLOG_BASE_PATH: base, QXBLOG_DEV_PORT: String(port) },
  },
);

child.on('exit', (code) => {
  process.exitCode = code ?? 0;
});
