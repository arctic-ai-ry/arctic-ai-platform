import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { inspectApp, listApps } from '../../server/inspector';

describe('factory app inspector', () => {
  let rootDir = '';

  beforeAll(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'arcai-factory-insp-'));

    // 1. A well-configured synthetic app
    const goodApp = join(rootDir, 'demo-pilot');
    mkdirSync(join(goodApp, 'src', 'tests'), { recursive: true });
    mkdirSync(join(goodApp, '.github', 'workflows'), { recursive: true });
    mkdirSync(join(goodApp, 'node_modules'), { recursive: true });
    mkdirSync(join(goodApp, '.git'), { recursive: true });
    writeFileSync(
      join(goodApp, 'package.json'),
      JSON.stringify({
        name: 'demo-pilot',
        description: 'Synthetic demo pilot.',
        dependencies: {
          '@arctic-ai-ry/tokens': '^0.1.1',
          '@arctic-ai-ry/ui': '^0.1.1',
        },
        scripts: {
          typecheck: 'tsc --noEmit',
          lint: 'oxlint',
          'format:check': 'oxfmt --check',
          test: 'vitest run',
          build: 'vite build',
        },
      }),
    );
    writeFileSync(
      join(goodApp, 'SPEC.md'),
      '# SPEC: Demo Pilot\n\n- **Owner:** `@contributor`\n- **Tier:** `sandbox`\n',
    );
    writeFileSync(
      join(goodApp, 'project.yaml'),
      "name: demo-pilot\nowner: '@contributor'\ntier: sandbox\nstatus: active\nreview_date: 2027-06-30\n",
    );
    writeFileSync(join(goodApp, 'src', 'App.tsx'), 'export function App() { return <main />; }\n');
    writeFileSync(
      join(goodApp, 'src', 'tests', 'app.test.tsx'),
      "// Never call it.skip() in spec tests\nimport { it, expect } from 'vitest';\nit('works', () => expect(true).toBe(true));\n",
    );
    writeFileSync(join(goodApp, '.github', 'workflows', 'ci.yml'), 'name: CI\n');
    writeFileSync(join(goodApp, '.env.example'), 'LLM_MODE=mock\n');

    // 2. A draft app with placeholders and a skipped test
    const draftApp = join(rootDir, 'draft-pilot');
    mkdirSync(join(draftApp, 'src', 'tests'), { recursive: true });
    writeFileSync(
      join(draftApp, 'package.json'),
      JSON.stringify({ name: 'starter-app', description: 'Placeholder' }),
    );
    writeFileSync(
      join(draftApp, 'SPEC.md'),
      '# SPEC: `<Project Name>`\n\n- **Owner:** `@github-handle`\n',
    );
    writeFileSync(
      join(draftApp, 'src', 'tests', 'bad.test.ts'),
      "import { it } from 'vitest';\nit.skip('disabled', () => {});\n",
    );

    // 3. Ignored directories: hidden folder, platform itself, plain non-app folder
    mkdirSync(join(rootDir, '.hidden-dir'));
    mkdirSync(join(rootDir, 'arctic-ai-platform'));
    writeFileSync(
      join(rootDir, 'arctic-ai-platform', 'package.json'),
      JSON.stringify({ name: 'arctic-ai-platform' }),
    );
    mkdirSync(join(rootDir, 'notes-only'));
  });

  afterAll(() => {
    rmSync(rootDir, { recursive: true, force: true });
  });

  it('lists only valid app directories and excludes platform, hidden, and non-app folders', async () => {
    const apps = await listApps(rootDir);
    expect(apps.map((app) => app.id)).toEqual(['demo-pilot', 'draft-pilot']);
    expect(apps[0]).toMatchObject({
      id: 'demo-pilot',
      tier: 'sandbox',
      owner: '@contributor',
      hasSpec: true,
    });
  });

  it('computes accurate 7-stage readiness for a configured app', async () => {
    const status = await inspectApp(rootDir, 'demo-pilot');
    expect(status.id).toBe('demo-pilot');
    expect(status.stages.spec.ready).toBe(true);
    expect(status.stages.proto.ready).toBe(true);
    expect(status.stages.tests.ready).toBe(true);
    expect(status.stages.tests.testFileCount).toBe(1);
    expect(status.stages.tests.hasSkippedOrFocused).toBe(false);
    expect(status.stages.build.ready).toBe(true);
    expect(status.stages.reviewCi.hasCiWorkflow).toBe(true);
    expect(status.stages.publish.hasEnvExample).toBe(true);
    expect(status.stages.publish.reviewDate).toBe('2027-06-30');
  });

  it('flags placeholder SPEC.md, missing project.yaml, and skipped tests on a draft app', async () => {
    const status = await inspectApp(rootDir, 'draft-pilot');
    expect(status.stages.spec.ready).toBe(false);
    expect(status.stages.spec.hasPlaceholders).toBe(true);
    expect(status.stages.proto.ready).toBe(false);
    expect(status.stages.tests.ready).toBe(false);
    expect(status.stages.tests.hasSkippedOrFocused).toBe(true);
    expect(status.stages.reviewCi.hasCiWorkflow).toBe(false);
  });

  it('marks newly scaffolded untouched starter apps as needs work beyond SPEC', async () => {
    const freshApp = join(rootDir, 'fresh-scaffold');
    mkdirSync(join(freshApp, 'src', 'tests'), { recursive: true });
    mkdirSync(join(freshApp, '.github', 'workflows'), { recursive: true });
    writeFileSync(
      join(freshApp, 'package.json'),
      JSON.stringify({
        name: 'fresh-scaffold',
        dependencies: { '@arctic-ai-ry/tokens': '^0.1.1', '@arctic-ai-ry/ui': '^0.1.1' },
        scripts: {
          typecheck: 'tsc',
          lint: 'oxlint',
          'format:check': 'oxfmt',
          test: 'vitest',
          build: 'vite',
        },
      }),
    );
    writeFileSync(join(freshApp, 'SPEC.md'), '# SPEC: Fresh App\n');
    writeFileSync(
      join(freshApp, 'project.yaml'),
      'name: fresh-scaffold\nreview_date: 2027-06-30\n',
    );
    writeFileSync(
      join(freshApp, 'src', 'App.tsx'),
      'export function App() { return <h1>Arctic AI Starter App</h1>; }\n',
    );
    writeFileSync(join(freshApp, 'src', 'tests', 'app.test.tsx'), "it('ok', () => {});\n");
    writeFileSync(join(freshApp, '.github', 'workflows', 'ci.yml'), 'name: CI\n');
    writeFileSync(join(freshApp, '.env.example'), 'LLM_MODE=mock\n');

    const status = await inspectApp(rootDir, 'fresh-scaffold');
    expect(status.stages.spec.ready).toBe(true);
    expect(status.stages.proto.ready).toBe(false);
    expect(status.stages.proto.isStarterTemplate).toBe(true);
    expect(status.stages.tests.ready).toBe(false);
    expect(status.stages.build.ready).toBe(false);
    expect(status.stages.reviewCi.ready).toBe(false);
    expect(status.stages.publish.ready).toBe(false);
  });

  it('strips inline YAML comments, flags @your-github-handle, and requires testsReady for publishReady', async () => {
    const commentedApp = join(rootDir, 'commented-pilot');
    mkdirSync(join(commentedApp, 'src', 'tests'), { recursive: true });
    mkdirSync(join(commentedApp, '.github', 'workflows'), { recursive: true });
    mkdirSync(join(commentedApp, 'node_modules'), { recursive: true });
    mkdirSync(join(commentedApp, '.git'), { recursive: true });
    writeFileSync(
      join(commentedApp, 'package.json'),
      JSON.stringify({
        name: 'commented-pilot',
        dependencies: { '@arctic-ai-ry/tokens': '^0.1.1', '@arctic-ai-ry/ui': '^0.1.1' },
        scripts: {
          typecheck: 'tsc',
          lint: 'oxlint',
          'format:check': 'oxfmt',
          test: 'vitest',
          build: 'vite',
        },
      }),
    );
    writeFileSync(join(commentedApp, 'SPEC.md'), '# SPEC: Commented Pilot\n');
    writeFileSync(
      join(commentedApp, 'project.yaml'),
      [
        'name: commented-pilot',
        "owner: '@your-github-handle'",
        'tier: sandbox # sandbox | published',
        "review_date: '2027-06-27' # Next 6-month check-in date",
      ].join('\n'),
    );
    writeFileSync(
      join(commentedApp, 'src', 'App.tsx'),
      'export function App() { return <main />; }\n',
    );
    writeFileSync(
      join(commentedApp, 'src', 'tests', 'bad.test.ts'),
      "it.skip('nope', () => {});\n",
    );
    writeFileSync(join(commentedApp, '.github', 'workflows', 'ci.yml'), 'name: CI\n');
    writeFileSync(join(commentedApp, '.env.example'), 'LLM_MODE=mock\n');

    const status = await inspectApp(rootDir, 'commented-pilot');
    expect(status.tier).toBe('sandbox');
    expect(status.stages.publish.reviewDate).toBe('2027-06-27');
    expect(status.stages.spec.hasPlaceholders).toBe(true);
    expect(status.stages.tests.ready).toBe(false);
    expect(status.stages.publish.ready).toBe(false);
  });
});
