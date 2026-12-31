import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { isAllowedAction, type FactoryAction } from './security.ts';

export type RunStatus = 'running' | 'passed' | 'failed';

export interface ActionRunRecord {
  id: string;
  appId: string;
  action: FactoryAction;
  status: RunStatus;
  exitCode: number | null;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  logs: string;
}

export type RunStreamEvent =
  | { type: 'log'; chunk: string }
  | { type: 'done'; status: RunStatus; exitCode: number; durationMs: number };

export type CommandExecutor = (
  cwd: string,
  args: readonly string[],
  onOutput: (chunk: string) => void,
) => Promise<{ exitCode: number }>;

export interface ActionRunnerOptions {
  executor?: CommandExecutor;
}

const ALL_SEQUENCE: readonly Exclude<FactoryAction, 'all'>[] = [
  'typecheck',
  'lint',
  'format:check',
  'test',
  'build',
];

const MAX_LOG_CHARS = 100_000;
const MAX_STORED_RUNS = 50;
const DEFAULT_RUN_TIMEOUT_MS = 5 * 60_000;

const SAFE_CHILD_ENV_KEYS = [
  'PATH',
  'Path',
  'PATHEXT',
  'HOME',
  'USERPROFILE',
  'HOMEDRIVE',
  'HOMEPATH',
  'APPDATA',
  'LOCALAPPDATA',
  'TEMP',
  'TMP',
  'SystemRoot',
  'ComSpec',
  'CI',
  'NODE_ENV',
] as const;

/**
 * Builds a minimal child process environment so local developer secrets
 * (such as `GITHUB_TOKEN`, `NPM_TOKEN`, or cloud credentials) are not leaked to child scripts.
 */
export function buildSafeChildEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const env: Record<string, string> = {};
  for (const key of SAFE_CHILD_ENV_KEYS) {
    const val = sourceEnv[key];
    if (val !== undefined) {
      env[key] = val;
    }
  }
  env.CI = 'true';
  env.NO_COLOR = '1';
  env.LLM_API_KEY = '';
  env.LLM_MODE = 'mock';
  return env;
}

function killProcessTree(pid: number | undefined) {
  if (!pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore', shell: false });
  } else {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        // Process already exited.
      }
    }
  }
}

function defaultNpmExecutor(
  cwd: string,
  args: readonly string[],
  onOutput: (chunk: string) => void,
): Promise<{ exitCode: number }> {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const command = isWin ? process.env.ComSpec || 'cmd.exe' : 'npm';
    const spawnArgs = isWin ? ['/d', '/s', '/c', 'npm', ...args] : [...args];

    const child = spawn(command, spawnArgs, {
      cwd,
      shell: false,
      detached: !isWin,
      env: buildSafeChildEnv(process.env),
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const timer = setTimeout(() => {
      onOutput(`\nRun timed out after ${DEFAULT_RUN_TIMEOUT_MS / 1000}s.\n`);
      killProcessTree(child.pid);
    }, DEFAULT_RUN_TIMEOUT_MS);

    child.stdout?.on('data', (buf: Buffer) => onOutput(buf.toString('utf8')));
    child.stderr?.on('data', (buf: Buffer) => onOutput(buf.toString('utf8')));
    child.once('error', (err) => {
      clearTimeout(timer);
      onOutput(`${err.message}\n`);
      resolve({ exitCode: 1 });
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: code ?? 1 });
    });
  });
}

function getStepsForAction(action: FactoryAction): readonly Exclude<FactoryAction, 'all'>[] {
  return action === 'all' ? ALL_SEQUENCE : [action];
}

/**
 * In-memory runner for fixed, allowlisted npm actions with live subscriber streaming (SSE-ready).
 */
export function createActionRunner(options: ActionRunnerOptions = {}) {
  const executor = options.executor ?? defaultNpmExecutor;
  const runs = new Map<string, ActionRunRecord>();
  const promises = new Map<string, Promise<ActionRunRecord>>();
  const listeners = new Map<string, Set<(event: RunStreamEvent) => void>>();
  const activeRunByApp = new Map<string, string>();

  function pruneOldRuns() {
    if (runs.size <= MAX_STORED_RUNS) return;
    for (const [runId, rec] of runs) {
      if (runs.size <= MAX_STORED_RUNS) break;
      if (rec.status !== 'running') {
        runs.delete(runId);
        promises.delete(runId);
        listeners.delete(runId);
      }
    }
  }

  function emit(runId: string, event: RunStreamEvent) {
    const subs = listeners.get(runId);
    if (!subs) return;
    for (const listener of subs) {
      listener(event);
    }
  }

  function startRun(appId: string, appDir: string, action: FactoryAction): ActionRunRecord {
    if (!isAllowedAction(action)) {
      throw new Error(`Action "${String(action)}" is not allowlisted.`);
    }
    if (activeRunByApp.has(appId)) {
      throw new Error(`A check run is already running for "${appId}". Wait for it to finish.`);
    }

    pruneOldRuns();
    const id = `run-${randomUUID()}`;
    activeRunByApp.set(appId, id);
    const startedMs = Date.now();
    const record: ActionRunRecord = {
      id,
      appId,
      action,
      status: 'running',
      exitCode: null,
      startedAt: new Date(startedMs).toISOString(),
      finishedAt: null,
      durationMs: null,
      logs: '',
    };
    runs.set(id, record);

    const appendLog = (chunk: string) => {
      if (record.logs.length < MAX_LOG_CHARS) {
        record.logs += chunk.slice(0, MAX_LOG_CHARS - record.logs.length);
      }
      emit(id, { type: 'log', chunk });
    };

    const steps = getStepsForAction(action);
    const work = (async () => {
      // Yield once so subscribers attached immediately after startRun receive initial output.
      await Promise.resolve();
      let exitCode = 0;
      try {
        for (const step of steps) {
          const args = step === 'test' ? ['test'] : ['run', step];
          appendLog(`$ npm ${args.join(' ')}\n`);
          const res = await executor(appDir, args, appendLog);
          if (res.exitCode !== 0) {
            exitCode = res.exitCode;
            break;
          }
        }
      } catch (err) {
        exitCode = 1;
        appendLog(`${err instanceof Error ? err.message : 'Unexpected runner error.'}\n`);
      } finally {
        const finishedMs = Date.now();
        activeRunByApp.delete(appId);
        record.exitCode = exitCode;
        record.status = exitCode === 0 ? 'passed' : 'failed';
        record.finishedAt = new Date(finishedMs).toISOString();
        record.durationMs = finishedMs - startedMs;
        emit(id, {
          type: 'done',
          status: record.status,
          exitCode,
          durationMs: record.durationMs,
        });
        listeners.delete(id);
      }
      return record;
    })();

    promises.set(id, work);
    return { ...record };
  }

  function getRun(runId: string): ActionRunRecord | null {
    const record = runs.get(runId);
    return record ? { ...record } : null;
  }

  function subscribe(runId: string, listener: (event: RunStreamEvent) => void): () => void {
    let subs = listeners.get(runId);
    if (!subs) {
      subs = new Set();
      listeners.set(runId, subs);
    }
    subs.add(listener);
    return () => {
      subs?.delete(listener);
    };
  }

  async function waitForRun(runId: string): Promise<ActionRunRecord | null> {
    const work = promises.get(runId);
    if (!work) return null;
    const finished = await work;
    return { ...finished };
  }

  return {
    startRun,
    getRun,
    subscribe,
    waitForRun,
  };
}

export type ActionRunner = ReturnType<typeof createActionRunner>;
