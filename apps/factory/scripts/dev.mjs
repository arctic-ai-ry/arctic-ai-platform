import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const factoryDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';

function killTree(child) {
  if (!child?.pid) return;
  if (isWin) {
    spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], {
      stdio: 'ignore',
      shell: false,
    });
  } else {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  }
}

function spawnChild(label, command, args) {
  const child = spawn(command, args, {
    cwd: factoryDir,
    stdio: 'inherit',
    shell: false,
    detached: !isWin,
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
  killTree(api);
  killTree(ui);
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
