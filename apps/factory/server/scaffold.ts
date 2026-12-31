import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { isValidAppSlug, resolveSafeAppDir } from './security.ts';

export type ProjectTier = 'sandbox' | 'published';
export type PersistenceOption = 'memory' | 'google-calendar' | 'sqlite-postgres' | 'custom';

export interface ScaffoldInput {
  slug: string;
  title: string;
  goal: string;
  owner: string;
  tier?: ProjectTier;
  locales?: Array<'en' | 'fi'>;
  persistence?: PersistenceOption;
  customPersistence?: string;
}

export interface NormalizedScaffoldInput {
  slug: string;
  title: string;
  goal: string;
  owner: string;
  tier: ProjectTier;
  locales: Array<'en' | 'fi'>;
  persistence: PersistenceOption;
  customPersistence?: string;
  todayIso: string;
}

export type ScaffoldValidationResult =
  | { ok: true; data: NormalizedScaffoldInput }
  | { ok: false; errors: string[] };

export interface ScaffoldedApp {
  id: string;
  path: string;
  tier: ProjectTier;
  owner: string;
}

const IGNORED_TEMPLATE_ENTRIES = new Set([
  'node_modules',
  'dist',
  '.git',
  'storybook-static',
  'coverage',
  '.vite',
]);

function shouldCopyTemplateEntry(src: string): boolean {
  const name = basename(src);
  if (IGNORED_TEMPLATE_ENTRIES.has(name)) return false;
  if (name.endsWith('.tsbuildinfo')) return false;
  if (name === '.env' || (name.startsWith('.env.') && name !== '.env.example')) return false;
  return true;
}

const GITHUB_HANDLE_PATTERN = /^@?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function addSixMonthsIso(todayIso: string): string {
  const date = new Date(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '2027-06-30';
  date.setUTCDate(date.getUTCDate() + 181);
  return date.toISOString().slice(0, 10);
}

/**
 * Validates and normalizes untrusted scaffold form input.
 */
export function validateScaffoldInput(input: unknown): ScaffoldValidationResult {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, errors: ['Request body must be a JSON object.'] };
  }

  const record = input as Record<string, unknown>;
  const errors: string[] = [];

  const slug = typeof record.slug === 'string' ? record.slug.trim() : '';
  const title = typeof record.title === 'string' ? record.title.trim() : '';
  const goal = typeof record.goal === 'string' ? record.goal.trim() : '';
  const owner = typeof record.owner === 'string' ? record.owner.trim() : '';
  const tier: ProjectTier = record.tier === 'published' ? 'published' : 'sandbox';
  const persistence: PersistenceOption =
    record.persistence === 'google-calendar' ||
    record.persistence === 'sqlite-postgres' ||
    record.persistence === 'custom'
      ? record.persistence
      : 'memory';
  const customPersistence =
    typeof record.customPersistence === 'string' ? record.customPersistence.trim() : '';

  const rawLocales = Array.isArray(record.locales) ? record.locales : ['en', 'fi'];
  const locales = rawLocales.filter((item): item is 'en' | 'fi' => item === 'en' || item === 'fi');

  if (!isValidAppSlug(slug)) {
    errors.push('App slug must be 2–49 lowercase letters, digits, or hyphens.');
  }
  if (!title || title.length > 80 || /[\r\n]/.test(title)) {
    errors.push('App title is required (single line, max 80 characters).');
  }
  if (!goal || goal.length > 400) {
    errors.push('App goal is required (max 400 characters).');
  }
  if (!GITHUB_HANDLE_PATTERN.test(owner)) {
    errors.push('Owner must be a valid GitHub handle (e.g. @handle).');
  }
  if (persistence === 'custom' && (!customPersistence || customPersistence.length > 200)) {
    errors.push('Describe your custom persistence choice (max 200 characters).');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      slug,
      title,
      goal,
      owner: owner.startsWith('@') ? owner : `@${owner}`,
      tier,
      locales: locales.length > 0 ? locales : ['en'],
      persistence,
      ...(persistence === 'custom' ? { customPersistence } : {}),
      todayIso: new Date().toISOString().slice(0, 10),
    },
  };
}

/**
 * Renders a filled 1-page `SPEC.md` with zero template placeholders.
 */
export function renderSpecMarkdown(input: NormalizedScaffoldInput): string {
  const persistenceNote =
    input.persistence === 'google-calendar'
      ? 'Swappable store interface (`InMemoryStore` for mock/CI, two-calendar Google Calendar API v3 server-side).'
      : input.persistence === 'sqlite-postgres'
        ? 'Swappable store interface (`InMemoryStore` for mock/CI, SQLite/D1 or EU-region Postgres for published tier).'
        : input.persistence === 'custom' && input.customPersistence
          ? `Swappable store interface (\`InMemoryStore\` for mock/CI, custom backend: ${input.customPersistence}).`
          : 'In-memory synthetic store for sandbox mock mode and zero-cost PR CI.';

  return `# SPEC: ${input.title}

- **Owner:** \`${input.owner}\`
- **Tier:** \`${input.tier}\`
- **Last Updated:** \`${input.todayIso}\`

## 1. Problem & Goal

${input.goal}

## 2. Non-Goals

- No user accounts, payment processing, or always-on paid cloud infrastructure in the initial milestone.
- No live LLM calls in PR CI (deterministic mock mode by default).

## 3. Data & Security Boundaries

- **Data types used:** Synthetic/anonymized development fixtures only.
- **PII / confidential data:** \`None\` in code, tests, fixtures, or local dev.
- **External APIs / models:** Server-side only (never expose API keys or service-account credentials via \`VITE_*\`).
- **Persistence:** ${persistenceNote}

## 4. API / Model Contract

- Uses \`LLM_BASE_URL\`, \`LLM_MODEL\`, \`LLM_API_KEY\` via server-side \`/api/generate\` with deterministic mock mode.

## 5. UI Sketch & Design Tokens

- **Shared primitives reused:** \`@arctic-ai-ry/tokens\`, \`@arctic-ai-ry/ui\` (\`Card\`, \`Button\`, \`Badge\`, \`StatusBanner\`).
- **Supported locales:** \`${input.locales.join(' / ')}\` (typed dictionaries per \`docs/LOCALIZATION.md\`).
- **Accessibility notes:** Semantic HTML, keyboard focus rings, light/dark contrast.

## 6. Acceptance Criteria & Test Cases (Write First)

- [ ] Failing spec tests written first, then implementation made them pass (no weakened/skipped tests)
- [ ] Works end-to-end in mock mode with zero API keys set
- [ ] Uses only synthetic/anonymized data
- [ ] Passes \`typecheck\`, \`lint\`, \`format:check\`, \`test\`, \`build\`, and secret scanning
`;
}

/**
 * Renders `project.yaml` with a 6-month review date.
 */
export function renderProjectYaml(input: NormalizedScaffoldInput): string {
  const reviewDate = addSixMonthsIso(input.todayIso);
  const singleLineGoal = input.goal.replace(/\r?\n/g, ' ');
  return `name: ${input.slug}
owner: ${JSON.stringify(input.owner)}
tier: ${input.tier}
status: active
review_date: ${reviewDate}
description: ${JSON.stringify(singleLineGoal)}
`;
}

/**
 * Scaffolds a new standalone app directory from `templateDir` into `appsRoot/<slug>`.
 * Refuses to overwrite an existing folder and skips `node_modules` / `dist` / `.git`.
 */
export async function scaffoldApp(
  appsRoot: string,
  templateDir: string,
  rawInput: ScaffoldInput,
): Promise<ScaffoldedApp> {
  const validation = validateScaffoldInput(rawInput);
  if (!validation.ok) {
    throw new Error(validation.errors[0] ?? 'Invalid scaffold input.');
  }

  const data = validation.data;
  const targetDir = resolveSafeAppDir(appsRoot, data.slug);
  if (existsSync(targetDir)) {
    throw new Error(`App directory "${data.slug}" already exists.`);
  }

  try {
    cpSync(templateDir, targetDir, {
      recursive: true,
      filter: shouldCopyTemplateEntry,
    });

    const pkgPath = join(targetDir, 'package.json');
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as Record<string, unknown>;
      pkg.name = data.slug;
      pkg.description = data.goal;
      writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
    }

    const indexHtmlPath = join(targetDir, 'index.html');
    if (existsSync(indexHtmlPath)) {
      const safeTitle = escapeHtml(data.title);
      const html = readFileSync(indexHtmlPath, 'utf8').replace(
        /<title>[^<]*<\/title>/,
        () => `<title>${safeTitle}</title>`,
      );
      writeFileSync(indexHtmlPath, html, 'utf8');
    }

    writeFileSync(join(targetDir, 'SPEC.md'), renderSpecMarkdown(data), 'utf8');
    writeFileSync(join(targetDir, 'project.yaml'), renderProjectYaml(data), 'utf8');
  } catch (err) {
    rmSync(targetDir, { recursive: true, force: true });
    throw err;
  }

  return {
    id: data.slug,
    path: targetDir,
    tier: data.tier,
    owner: data.owner,
  };
}
