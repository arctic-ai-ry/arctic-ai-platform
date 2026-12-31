import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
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
});
