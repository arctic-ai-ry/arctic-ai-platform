import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const factoryDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';

function spawnChild(label, command, args) {
  const child = spawn(command, args, {
    cwd: factoryDir,
    stdio: 'inherit',
    shell: false,
  });
  child.once('error', (err) => {
    console.error(`[factory:${label}] failed to start:`, err.message);
  });
  return child;
}

const api = spawnChild('api', process.execPath, ['server/index.ts']);
const ui = isWin
  ? spawnChild('ui', process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm', 'run', 'dev'])
  : spawnChild('ui', 'npm', ['run', 'dev']);

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  api.kill('SIGTERM');
  ui.kill('SIGTERM');
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

api.once('exit', (code) => {
  if (!shuttingDown) shutdown(code ?? 0);
});
ui.once('exit', (code) => {
  if (!shuttingDown) shutdown(code ?? 0);
});
