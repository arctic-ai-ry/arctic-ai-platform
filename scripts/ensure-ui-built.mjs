import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const uiDistEntry = resolve(rootDir, 'packages', 'ui', 'dist', 'index.js');
const uiDistTypes = resolve(rootDir, 'packages', 'ui', 'dist', 'index.d.ts');

if (existsSync(uiDistEntry) && existsSync(uiDistTypes)) {
  process.exit(0);
}

console.log('Building @arctic-ai-ry/tokens and @arctic-ai-ry/ui before running…');

const isWin = process.platform === 'win32';
function runWorkspaceBuild(workspace) {
  const command = isWin ? process.env.ComSpec || 'cmd.exe' : 'npm';
  const args = isWin
    ? ['/d', '/s', '/c', 'npm', 'run', 'build', `--workspace=${workspace}`]
    : ['run', 'build', `--workspace=${workspace}`];
  const res = spawnSync(command, args, { cwd: rootDir, stdio: 'inherit', shell: false });
  if ((res.status ?? 1) !== 0) {
    process.exit(res.status ?? 1);
  }
}

runWorkspaceBuild('@arctic-ai-ry/tokens');
runWorkspaceBuild('@arctic-ai-ry/ui');
