import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../../server/security', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../server/security')>();
  return {
    ...actual,
    resolveSafeAppDir: (appsRoot: string, slug: string) => {
      if (slug === 'escaped-app') {
        throw new Error(`Symlink "${slug}" escapes the configured workspace root.`);
      }
      return actual.resolveSafeAppDir(appsRoot, slug);
    },
  };
});

import { createFactoryHandler } from '../../server/handler';

describe('createFactoryHandler (Phase 1 API)', () => {
  let rootDir = '';

  beforeAll(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'arcai-factory-api-'));
    const appDir = join(rootDir, 'sample-app');
    mkdirSync(join(appDir, 'src'), { recursive: true });
    writeFileSync(
      join(appDir, 'package.json'),
      JSON.stringify({ name: 'sample-app', description: 'Sample' }),
    );
    writeFileSync(join(appDir, 'SPEC.md'), '# SPEC: Sample App\n');
  });

  afterAll(() => {
    rmSync(rootDir, { recursive: true, force: true });
  });

  it('GET /api/apps returns discovered apps inside appsRoot', async () => {
    const handler = createFactoryHandler({ appsRoot: rootDir });
    const res = await handler({ method: 'GET', path: '/api/apps' });

    expect(res.status).toBe(200);
    expect('apps' in res.body && res.body.apps.map((a) => a.id)).toEqual(['sample-app']);
  });

  it('GET /api/apps/:id/status returns 200 for existing app, 400 for bad slug, 404 for missing', async () => {
    const handler = createFactoryHandler({ appsRoot: rootDir });

    const ok = await handler({ method: 'GET', path: '/api/apps/sample-app/status' });
    expect(ok.status).toBe(200);
    expect('status' in ok.body && ok.body.status.id).toBe('sample-app');

    const bad = await handler({ method: 'GET', path: '/api/apps/..%2Fetc/status' });
    expect(bad.status).toBe(400);

    const missing = await handler({ method: 'GET', path: '/api/apps/no-such-app/status' });
    expect(missing.status).toBe(404);
  });

  it('blocks mutating requests without a valid local Origin header (403)', async () => {
    const handler = createFactoryHandler({ appsRoot: rootDir });

    const noOrigin = await handler({ method: 'POST', path: '/api/apps' });
    expect(noOrigin.status).toBe(403);

    const evilOrigin = await handler({
      method: 'POST',
      path: '/api/apps',
      origin: 'https://evil.example',
    });
    expect(evilOrigin.status).toBe(403);
  });

  it('POST /api/apps scaffolds a new app with local Origin and returns 409 on duplicate', async () => {
    const templateDir = mkdtempSync(join(tmpdir(), 'arcai-factory-api-tmpl-'));
    try {
      mkdirSync(join(templateDir, 'src'), { recursive: true });
      writeFileSync(
        join(templateDir, 'package.json'),
        JSON.stringify({ name: 'starter-app', description: 'Starter' }),
      );
      writeFileSync(join(templateDir, 'index.html'), '<title>Starter</title>');

      const handler = createFactoryHandler({ appsRoot: rootDir, templateDir });
      const createRes = await handler({
        method: 'POST',
        path: '/api/apps',
        origin: 'http://127.0.0.1:5174',
        body: JSON.stringify({
          slug: 'api-created-app',
          title: 'API Created App',
          goal: 'Created via local factory API.',
          owner: '@contributor',
        }),
      });
      expect(createRes.status).toBe(201);
      expect('app' in createRes.body && createRes.body.app.id).toBe('api-created-app');

      const dupRes = await handler({
        method: 'POST',
        path: '/api/apps',
        origin: 'http://127.0.0.1:5174',
        body: JSON.stringify({
          slug: 'api-created-app',
          title: 'Duplicate',
          goal: 'Should fail.',
          owner: '@contributor',
        }),
      });
      expect(dupRes.status).toBe(409);
    } finally {
      rmSync(templateDir, { recursive: true, force: true });
    }
  });

  it('POST /api/apps/:id/run starts an allowlisted action and GET /api/runs/:id returns status', async () => {
    const handler = createFactoryHandler({
      appsRoot: rootDir,
      commandExecutor: async (_cwd, args, onOutput) => {
        onOutput(`ok ${args.join(' ')}\n`);
        return { exitCode: 0 };
      },
    });

    const badAction = await handler({
      method: 'POST',
      path: '/api/apps/sample-app/run',
      origin: 'http://127.0.0.1:5174',
      body: JSON.stringify({ action: 'rm -rf /' }),
    });
    expect(badAction.status).toBe(400);

    const runRes = await handler({
      method: 'POST',
      path: '/api/apps/sample-app/run',
      origin: 'http://127.0.0.1:5174',
      body: JSON.stringify({ action: 'typecheck' }),
    });
    expect(runRes.status).toBe(202);
    const runId = 'run' in runRes.body ? runRes.body.run.id : '';
    expect(runId).toBeTruthy();

    const statusRes = await handler({ method: 'GET', path: `/api/runs/${runId}` });
    expect(statusRes.status).toBe(200);
    expect('run' in statusRes.body && statusRes.body.run.action).toBe('typecheck');

    const missingRun = await handler({ method: 'GET', path: '/api/runs/does-not-exist' });
    expect(missingRun.status).toBe(404);
  });

  it('returns 400 instead of throwing URIError for malformed percent-encoding', async () => {
    const handler = createFactoryHandler({ appsRoot: rootDir });

    const badStatus = await handler({ method: 'GET', path: '/api/apps/%E0%A4%A/status' });
    expect(badStatus.status).toBe(400);

    const badRun = await handler({ method: 'GET', path: '/api/runs/%E0%A4%A' });
    expect(badRun.status).toBe(400);
  });

  it('blocks non-local Host headers on GET requests (DNS rebinding guard)', async () => {
    const handler = createFactoryHandler({ appsRoot: rootDir });
    const res = await handler({ method: 'GET', path: '/api/apps', host: 'evil.example' });
    expect(res.status).toBe(403);
  });

  it('returns 403 on GET /status and POST /run when an app symlink escapes appsRoot', async () => {
    const handler = createFactoryHandler({ appsRoot: rootDir });

    const statusRes = await handler({ method: 'GET', path: '/api/apps/escaped-app/status' });
    expect(statusRes.status).toBe(403);

    const runRes = await handler({
      method: 'POST',
      path: '/api/apps/escaped-app/run',
      origin: 'http://127.0.0.1:5174',
      body: JSON.stringify({ action: 'typecheck' }),
    });
    expect(runRes.status).toBe(403);
  });
});
