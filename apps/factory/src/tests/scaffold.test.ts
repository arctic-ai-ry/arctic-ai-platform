import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  renderProjectYaml,
  renderSpecMarkdown,
  scaffoldApp,
  validateScaffoldInput,
} from '../../server/scaffold';

describe('factory app scaffolder', () => {
  let rootDir = '';
  let templateDir = '';

  beforeAll(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'arcai-factory-scaf-'));
    templateDir = mkdtempSync(join(tmpdir(), 'arcai-factory-tmpl-'));

    mkdirSync(join(templateDir, 'src'), { recursive: true });
    mkdirSync(join(templateDir, 'node_modules', 'ignored-pkg'), { recursive: true });
    writeFileSync(
      join(templateDir, 'package.json'),
      JSON.stringify({ name: 'starter-app', description: 'Old desc', version: '0.1.0' }, null, 2),
    );
    writeFileSync(
      join(templateDir, 'index.html'),
      '<!doctype html><html lang="en"><head><title>Arctic AI Starter App</title></head><body></body></html>',
    );
    writeFileSync(join(templateDir, 'src', 'App.tsx'), 'export function App() { return null; }\n');
    writeFileSync(join(templateDir, 'node_modules', 'ignored-pkg', 'index.js'), '');
    writeFileSync(join(templateDir, '.env'), 'LLM_API_KEY=sk-synthetic-do-not-copy\n');
    writeFileSync(join(templateDir, '.env.local'), 'LLM_API_KEY=sk-synthetic-local\n');
    writeFileSync(join(templateDir, '.env.example'), 'LLM_MODE=mock\n');
  });

  afterAll(() => {
    rmSync(rootDir, { recursive: true, force: true });
    rmSync(templateDir, { recursive: true, force: true });
  });

  it('validates scaffold input and rejects invalid slugs or blank fields', () => {
    expect(
      validateScaffoldInput({
        slug: '../escape',
        title: 'Bad',
        goal: 'Escape',
        owner: '@dev',
      }).ok,
    ).toBe(false);

    expect(
      validateScaffoldInput({
        slug: 'good-app',
        title: '   ',
        goal: 'Goal',
        owner: '@dev',
      }).ok,
    ).toBe(false);

    const valid = validateScaffoldInput({
      slug: 'good-app',
      title: 'Good App',
      goal: 'Help teams and students collaborate.',
      owner: '@contributor',
      tier: 'sandbox',
      locales: ['en', 'fi'],
      persistence: 'memory',
    });
    expect(valid.ok).toBe(true);
  });

  it('renders SPEC.md and project.yaml without placeholder tokens', () => {
    const spec = renderSpecMarkdown({
      slug: 'ai-notes',
      title: 'AI Notes',
      goal: 'Organize synthetic meeting notes.',
      owner: '@contributor',
      tier: 'sandbox',
      locales: ['en', 'fi'],
      persistence: 'memory',
      todayIso: '2026-12-31',
    });
    expect(spec).toContain('# SPEC: AI Notes');
    expect(spec).toContain('@contributor');
    expect(spec).not.toContain('<Project Name>');

    const yaml = renderProjectYaml({
      slug: 'ai-notes',
      title: 'AI Notes',
      goal: 'Organize synthetic meeting notes.',
      owner: '@contributor',
      tier: 'sandbox',
      locales: ['en', 'fi'],
      persistence: 'memory',
      todayIso: '2026-12-31',
    });
    expect(yaml).toContain('name: ai-notes');
    expect(yaml).toContain('review_date: 2027-06-30');

    expect(
      validateScaffoldInput({
        slug: 'custom-app',
        title: 'Custom App',
        goal: 'Uses Azure storage.',
        owner: '@contributor',
        persistence: 'custom',
        customPersistence: '   ',
      }).ok,
    ).toBe(false);

    const customSpec = renderSpecMarkdown({
      slug: 'custom-app',
      title: 'Custom App',
      goal: 'Uses Azure storage.',
      owner: '@contributor',
      tier: 'sandbox',
      locales: ['en', 'fi'],
      persistence: 'custom',
      customPersistence: 'Azure Table Storage (EU)',
      todayIso: '2026-12-31',
    });
    expect(customSpec).toContain('custom backend: Azure Table Storage (EU)');
  });

  it('scaffolds a new app skipping node_modules and refuses to overwrite an existing folder', async () => {
    const created = await scaffoldApp(rootDir, templateDir, {
      slug: 'new-pilot',
      title: 'New Pilot',
      goal: 'Test scaffolding from starter template.',
      owner: '@contributor',
      tier: 'sandbox',
      locales: ['en', 'fi'],
      persistence: 'memory',
    });

    const appDir = join(rootDir, 'new-pilot');
    expect(created.id).toBe('new-pilot');
    expect(existsSync(join(appDir, 'src', 'App.tsx'))).toBe(true);
    expect(existsSync(join(appDir, 'node_modules'))).toBe(false);
    expect(existsSync(join(appDir, '.env'))).toBe(false);
    expect(existsSync(join(appDir, '.env.local'))).toBe(false);
    expect(existsSync(join(appDir, '.env.example'))).toBe(true);

    const pkg = JSON.parse(readFileSync(join(appDir, 'package.json'), 'utf8')) as {
      name: string;
      description: string;
    };
    expect(pkg.name).toBe('new-pilot');
    expect(pkg.description).toBe('Test scaffolding from starter template.');

    const html = readFileSync(join(appDir, 'index.html'), 'utf8');
    expect(html).toContain('<title>New Pilot</title>');
    expect(existsSync(join(appDir, 'SPEC.md'))).toBe(true);
    expect(existsSync(join(appDir, 'project.yaml'))).toBe(true);

    await expect(
      scaffoldApp(rootDir, templateDir, {
        slug: 'new-pilot',
        title: 'Duplicate',
        goal: 'Should fail.',
        owner: '@contributor',
      }),
    ).rejects.toThrow(/already exists/i);
  });

  it('blocks YAML/newline injection in owner/title and escapes HTML & $& in index.html title', async () => {
    expect(
      validateScaffoldInput({
        slug: 'safe-app',
        title: 'Line 1\nLine 2',
        goal: 'Valid goal.',
        owner: '@contributor',
      }).ok,
    ).toBe(false);

    expect(
      validateScaffoldInput({
        slug: 'safe-app',
        title: 'Safe Title',
        goal: 'Valid goal.',
        owner: "@a'\ntier: published\nx: '",
      }).ok,
    ).toBe(false);

    await scaffoldApp(rootDir, templateDir, {
      slug: 'escape-pilot',
      title: 'Cost $& <b>x</b>',
      goal: 'Escapes HTML safely.',
      owner: '@contributor',
    });

    const html = readFileSync(join(rootDir, 'escape-pilot', 'index.html'), 'utf8');
    expect(html).toContain('<title>Cost $&amp; &lt;b&gt;x&lt;/b&gt;</title>');
    expect(html).not.toContain('<b>x</b>');
  });
});
