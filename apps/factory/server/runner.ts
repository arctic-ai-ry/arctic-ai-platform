import { spawn } from 'node:child_process';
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
      env: { ...process.env, LLM_API_KEY: '', LLM_MODE: 'mock' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout?.on('data', (buf: Buffer) => onOutput(buf.toString('utf8')));
    child.stderr?.on('data', (buf: Buffer) => onOutput(buf.toString('utf8')));
    child.once('error', (err) => {
      onOutput(`${err.message}\n`);
      resolve({ exitCode: 1 });
    });
    child.once('close', (code) => {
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

    const id = `run-${randomUUID()}`;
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
      for (const step of steps) {
        const args = step === 'test' ? ['test'] : ['run', step];
        appendLog(`$ npm ${args.join(' ')}\n`);
        const res = await executor(appDir, args, appendLog);
        if (res.exitCode !== 0) {
          exitCode = res.exitCode;
          break;
        }
      }

      const finishedMs = Date.now();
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
