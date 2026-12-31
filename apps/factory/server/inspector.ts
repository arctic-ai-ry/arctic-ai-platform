import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { scanContent } from '../../../scripts/check-test-guards.mjs';
import { isValidAppSlug, resolveSafeAppDir } from './security.ts';

export interface AppSummary {
  id: string;
  name: string;
  description: string;
  tier: string;
  owner: string;
  hasSpec: boolean;
}

export interface AppStageSnapshot {
  id: string;
  path: string;
  name: string;
  description: string;
  tier: string;
  owner: string;
  stages: {
    spec: {
      ready: boolean;
      hasSpec: boolean;
      hasProjectYaml: boolean;
      hasPlaceholders: boolean;
    };
    proto: {
      ready: boolean;
      usesTokens: boolean;
      usesUi: boolean;
      hasAppEntry: boolean;
      isStarterTemplate: boolean;
    };
    tests: {
      ready: boolean;
      testFileCount: number;
      hasSkippedOrFocused: boolean;
    };
    build: {
      ready: boolean;
      hasNodeModules: boolean;
      scripts: string[];
    };
    reviewCi: {
      ready: boolean;
      hasGit: boolean;
      hasCiWorkflow: boolean;
    };
    publish: {
      ready: boolean;
      tier: string;
      reviewDate: string | null;
      hasEnvExample: boolean;
    };
  };
}

const PLACEHOLDER_PATTERN = /<Project Name>|@(?:your-)?github-handle|YYYY-MM-DD/;
const REQUIRED_BUILD_SCRIPTS = ['typecheck', 'lint', 'format:check', 'test', 'build'];
const IGNORED_DIRS = new Set(['arctic-ai-platform', 'node_modules']);
const PLATFORM_ROOT_REAL = (() => {
  const candidate = resolve(import.meta.dirname, '..', '..', '..');
  return existsSync(candidate) ? realpathSync(candidate) : candidate;
})();

function readTextIfExists(filePath: string): string | null {
  if (!existsSync(filePath)) return null;
  try {
    return readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function readJsonIfExists(filePath: string): Record<string, unknown> | null {
  const raw = readTextIfExists(filePath);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function parseYamlField(yaml: string | null, key: string): string | null {
  if (!yaml) return null;
  const match = yaml.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  if (!match?.[1]) return null;
  const raw = match[1].trim();
  const singleQuoted = raw.match(/^'((?:''|[^'])*)'/);
  if (singleQuoted?.[1] !== undefined) {
    return singleQuoted[1].replaceAll("''", "'");
  }
  const doubleQuoted = raw.match(/^"((?:\\.|[^"\\])*)"/);
  if (doubleQuoted?.[1] !== undefined) {
    return doubleQuoted[1].replace(/\\(.)/g, '$1');
  }
  return raw.replace(/\s+#.*$/, '').trim();
}

function collectTestFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTestFiles(full));
    } else if (/\.(?:test|spec)\.(?:ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }

  return results;
}

/**
 * Lists valid local app directories inside `appsRoot` (each must have a `package.json`,
 * excluding `arctic-ai-platform` itself and hidden directories).
 */
export async function listApps(appsRoot: string): Promise<AppSummary[]> {
  if (!existsSync(appsRoot)) return [];

  const summaries: AppSummary[] = [];
  for (const entry of readdirSync(appsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.') || IGNORED_DIRS.has(entry.name)) continue;
    if (!isValidAppSlug(entry.name)) continue;

    const appDir = join(appsRoot, entry.name);
    try {
      if (realpathSync(appDir) === PLATFORM_ROOT_REAL) continue;
    } catch {
      continue;
    }
    const pkg = readJsonIfExists(join(appDir, 'package.json'));
    if (!pkg) continue;

    const projectYaml = readTextIfExists(join(appDir, 'project.yaml'));
    summaries.push({
      id: entry.name,
      name: typeof pkg.name === 'string' ? pkg.name : entry.name,
      description: typeof pkg.description === 'string' ? pkg.description : '',
      tier: parseYamlField(projectYaml, 'tier') ?? 'sandbox',
      owner: parseYamlField(projectYaml, 'owner') ?? 'TBD',
      hasSpec: existsSync(join(appDir, 'SPEC.md')),
    });
  }

  return summaries.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Inspects a single app directory read-only and returns its 7-stage Software Factory readiness.
 */
export async function inspectApp(appsRoot: string, appId: string): Promise<AppStageSnapshot> {
  const appDir = resolveSafeAppDir(appsRoot, appId);
  if (!existsSync(appDir) || !statSync(appDir).isDirectory()) {
    throw new Error(`App "${appId}" not found.`);
  }

  const pkg = readJsonIfExists(join(appDir, 'package.json'));
  if (!pkg) {
    throw new Error(`App "${appId}" is missing package.json.`);
  }

  const specText = readTextIfExists(join(appDir, 'SPEC.md'));
  const projectYaml = readTextIfExists(join(appDir, 'project.yaml'));

  const hasSpec = specText !== null;
  const hasProjectYaml = projectYaml !== null;
  const hasPlaceholders =
    (specText !== null && PLACEHOLDER_PATTERN.test(specText)) ||
    (projectYaml !== null && PLACEHOLDER_PATTERN.test(projectYaml));

  const deps = {
    ...(typeof pkg.dependencies === 'object' && pkg.dependencies !== null
      ? (pkg.dependencies as Record<string, unknown>)
      : {}),
    ...(typeof pkg.devDependencies === 'object' && pkg.devDependencies !== null
      ? (pkg.devDependencies as Record<string, unknown>)
      : {}),
  };

  const usesTokens = '@arctic-ai-ry/tokens' in deps;
  const usesUi = '@arctic-ai-ry/ui' in deps;
  const appEntryText = readTextIfExists(join(appDir, 'src', 'App.tsx'));
  const hasAppEntry = appEntryText !== null;
  const isStarterTemplate = appEntryText !== null && appEntryText.includes('Arctic AI Starter App');

  const testFiles = collectTestFiles(join(appDir, 'src'));
  const hasSkippedOrFocused = testFiles.some((file) => {
    const content = readTextIfExists(file);
    return content !== null && scanContent(content, file).length > 0;
  });

  const scriptsObj =
    typeof pkg.scripts === 'object' && pkg.scripts !== null
      ? (pkg.scripts as Record<string, unknown>)
      : {};
  const scripts = Object.keys(scriptsObj).sort();
  const hasAllBuildScripts = REQUIRED_BUILD_SCRIPTS.every((name) => name in scriptsObj);
  const hasNodeModules = existsSync(join(appDir, 'node_modules'));

  const hasGit = existsSync(join(appDir, '.git'));
  const hasCiWorkflow = existsSync(join(appDir, '.github', 'workflows', 'ci.yml'));
  const hasEnvExample = existsSync(join(appDir, '.env.example'));
  const tier = parseYamlField(projectYaml, 'tier') ?? 'sandbox';
  const owner = parseYamlField(projectYaml, 'owner') ?? 'TBD';
  const reviewDate = parseYamlField(projectYaml, 'review_date');

  const specReady = hasSpec && hasProjectYaml && !hasPlaceholders;
  const protoReady = usesTokens && usesUi && hasAppEntry && !isStarterTemplate;
  const testsReady = testFiles.length > 0 && !hasSkippedOrFocused && !isStarterTemplate;
  const buildReady = hasAllBuildScripts && hasNodeModules;
  const reviewCiReady = hasCiWorkflow && hasGit;
  const publishReady =
    hasEnvExample &&
    reviewDate !== null &&
    specReady &&
    protoReady &&
    testsReady &&
    buildReady &&
    reviewCiReady;

  return {
    id: appId,
    path: appDir,
    name: typeof pkg.name === 'string' ? pkg.name : appId,
    description: typeof pkg.description === 'string' ? pkg.description : '',
    tier,
    owner,
    stages: {
      spec: {
        ready: specReady,
        hasSpec,
        hasProjectYaml,
        hasPlaceholders,
      },
      proto: {
        ready: protoReady,
        usesTokens,
        usesUi,
        hasAppEntry,
        isStarterTemplate,
      },
      tests: {
        ready: testsReady,
        testFileCount: testFiles.length,
        hasSkippedOrFocused,
      },
      build: {
        ready: buildReady,
        hasNodeModules,
        scripts,
      },
      reviewCi: {
        ready: reviewCiReady,
        hasGit,
        hasCiWorkflow,
      },
      publish: {
        ready: publishReady,
        tier,
        reviewDate,
        hasEnvExample,
      },
    },
  };
}
