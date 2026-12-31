import { describe, expect, it } from 'vitest';
import { buildSafeChildEnv, createActionRunner, type CommandExecutor } from '../../server/runner';

describe('factory allowlisted action runner', () => {
  it('runs a single allowlisted action, streams output to subscribers, and records passed status', async () => {
    const receivedChunks: string[] = [];
    const fakeExecutor: CommandExecutor = async (_cwd, args, onOutput) => {
      onOutput(`running: ${args.join(' ')}\n`);
      return { exitCode: 0 };
    };

    const runner = createActionRunner({ executor: fakeExecutor });
    const run = runner.startRun('demo-pilot', '/tmp/demo-pilot', 'typecheck');

    const unsubscribe = runner.subscribe(run.id, (event) => {
      if (event.type === 'log') receivedChunks.push(event.chunk);
    });

    const finished = await runner.waitForRun(run.id);
    unsubscribe();

    expect(finished?.status).toBe('passed');
    expect(finished?.exitCode).toBe(0);
    expect(finished?.logs).toContain('run typecheck');
    expect(receivedChunks.join('')).toContain('run typecheck');
  });

  it('runs the fixed sequence for action "all" and stops on the first failing step', async () => {
    const executed: string[] = [];
    const fakeExecutor: CommandExecutor = async (_cwd, args, onOutput) => {
      const script = args[1] ?? '';
      executed.push(script);
      onOutput(`step ${script}\n`);
      return { exitCode: script === 'lint' ? 1 : 0 };
    };

    const runner = createActionRunner({ executor: fakeExecutor });
    const run = runner.startRun('demo-pilot', '/tmp/demo-pilot', 'all');
    const finished = await runner.waitForRun(run.id);

    expect(executed).toEqual(['typecheck', 'lint']);
    expect(finished?.status).toBe('failed');
    expect(finished?.exitCode).toBe(1);
  });

  it('rejects non-allowlisted actions before spawning anything', () => {
    const runner = createActionRunner();
    expect(() => runner.startRun('demo-pilot', '/tmp/demo-pilot', 'rm -rf /' as never)).toThrow(
      /not allowlisted/i,
    );
  });

  it('strips sensitive environment variables in buildSafeChildEnv and blocks concurrent runs per app', async () => {
    const safeEnv = buildSafeChildEnv({
      PATH: '/usr/bin',
      GITHUB_TOKEN: 'ghp_secret',
      AWS_SECRET_ACCESS_KEY: 'aws_secret',
      LLM_API_KEY: 'sk-secret',
    });
    expect(safeEnv.PATH).toBe('/usr/bin');
    expect(safeEnv.GITHUB_TOKEN).toBeUndefined();
    expect(safeEnv.AWS_SECRET_ACCESS_KEY).toBeUndefined();
    expect(safeEnv.LLM_API_KEY).toBe('');
    expect(safeEnv.LLM_MODE).toBe('mock');
    expect(safeEnv.CI).toBe('true');
    expect(safeEnv.NO_COLOR).toBe('1');

    let releaseRun!: () => void;
    const gate = new Promise<{ exitCode: number }>((resolve) => {
      releaseRun = () => resolve({ exitCode: 0 });
    });
    const blockingExecutor: CommandExecutor = () => gate;

    const runner = createActionRunner({ executor: blockingExecutor });
    const first = runner.startRun('demo-pilot', '/tmp/demo-pilot', 'typecheck');
    expect(() => runner.startRun('demo-pilot', '/tmp/demo-pilot', 'lint')).toThrow(
      /already running/i,
    );
    releaseRun();
    await runner.waitForRun(first.id);
  });

  it('releases activeRunByApp and emits done when an executor throws unexpectedly', async () => {
    let callCount = 0;
    const flakyExecutor: CommandExecutor = async () => {
      callCount += 1;
      if (callCount === 1) {
        throw new Error('spawn ENOENT');
      }
      return { exitCode: 0 };
    };

    const runner = createActionRunner({ executor: flakyExecutor });
    const first = runner.startRun('demo-pilot', '/tmp/demo-pilot', 'typecheck');

    let doneStatus: string | undefined;
    const unsubscribe = runner.subscribe(first.id, (event) => {
      if (event.type === 'done') doneStatus = event.status;
    });

    const failed = await runner.waitForRun(first.id);
    unsubscribe();

    expect(failed?.status).toBe('failed');
    expect(doneStatus).toBe('failed');

    const second = runner.startRun('demo-pilot', '/tmp/demo-pilot', 'typecheck');
    const passed = await runner.waitForRun(second.id);
    expect(passed?.status).toBe('passed');
  });
});
