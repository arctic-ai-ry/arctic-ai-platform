import { existsSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const APP_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,48}$/;

export const ALLOWED_ACTIONS = [
  'typecheck',
  'lint',
  'format',
  'format:check',
  'test',
  'build',
  'all',
] as const;

export type FactoryAction = (typeof ALLOWED_ACTIONS)[number];

const ALLOWED_ACTION_SET = new Set<string>(ALLOWED_ACTIONS);

/**
 * Validates that an app folder slug is lowercase kebab-case (2–49 chars) with no path separators.
 */
export function isValidAppSlug(slug: string): boolean {
  return APP_SLUG_PATTERN.test(slug);
}

/**
 * Resolves `<appsRoot>/<slug>` and guarantees the target path stays strictly inside `appsRoot`.
 * Throws if the slug is invalid or attempts path traversal.
 */
export function resolveSafeAppDir(appsRoot: string, slug: string): string {
  if (!isValidAppSlug(slug)) {
    throw new Error(`Invalid app slug "${slug}". Use lowercase letters, digits, and hyphens.`);
  }

  const rootAbs = resolve(appsRoot);
  const targetAbs = resolve(rootAbs, slug);
  if (!targetAbs.startsWith(`${rootAbs}${sep}`)) {
    throw new Error(`Path "${slug}" escapes the configured workspace root.`);
  }

  if (existsSync(rootAbs) && existsSync(targetAbs)) {
    const realRoot = realpathSync(rootAbs);
    const realTarget = realpathSync(targetAbs);
    if (!realTarget.startsWith(`${realRoot}${sep}`)) {
      throw new Error(`Symlink "${slug}" escapes the configured workspace root.`);
    }
  }

  return targetAbs;
}

const DEFAULT_UI_PORT = '5174';

/**
 * Validates that an HTTP `Origin` header comes strictly from the Factory UI's loopback origin
 * (`http://127.0.0.1:<uiPort>` or `http://localhost:<uiPort>`).
 * Blocks drive-by browser CSRF requests from external sites and other local dev servers.
 */
export function isAllowedLocalOrigin(
  origin: string | undefined,
  allowedPort: string = process.env.FACTORY_UI_PORT || DEFAULT_UI_PORT,
): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
      parsed.port === allowedPort
    );
  } catch {
    return false;
  }
}

/**
 * Validates that an HTTP `Host` header targets loopback (`127.0.0.1` or `localhost`),
 * mitigating DNS-rebinding attacks against local GET endpoints.
 */
export function isAllowedLocalHost(host: string | undefined): boolean {
  if (!host) return false;
  const normalized = host.trim().toLowerCase().replace(/:\d+$/, '');
  return normalized === '127.0.0.1' || normalized === 'localhost';
}

/**
 * Type guard ensuring only fixed allowlisted npm actions can be executed.
 */
export function isAllowedAction(value: unknown): value is FactoryAction {
  return typeof value === 'string' && ALLOWED_ACTION_SET.has(value);
}
