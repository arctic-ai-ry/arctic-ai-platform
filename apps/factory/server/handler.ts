import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { inspectApp, listApps, type AppStageSnapshot, type AppSummary } from './inspector.ts';
import {
  createActionRunner,
  type ActionRunRecord,
  type ActionRunner,
  type CommandExecutor,
} from './runner.ts';
import { scaffoldApp, type ScaffoldInput, type ScaffoldedApp } from './scaffold.ts';
import {
  isAllowedAction,
  isAllowedLocalHost,
  isAllowedLocalOrigin,
  isValidAppSlug,
  resolveSafeAppDir,
} from './security.ts';

export interface FactoryApiRequest {
  method: string;
  path: string;
  origin?: string;
  host?: string;
  body?: string;
}

export interface FactoryApiResponse {
  status: number;
  body:
    | { apps: AppSummary[] }
    | { app: ScaffoldedApp }
    | { status: AppStageSnapshot }
    | { run: ActionRunRecord }
    | { error: string };
}

export interface FactoryHandlerOptions {
  appsRoot: string;
  templateDir?: string;
  runner?: ActionRunner;
  commandExecutor?: CommandExecutor;
}

const MAX_BODY_BYTES = 32_768;
const APP_STATUS_ROUTE = /^\/api\/apps\/([^/]+)\/status$/;
const APP_RUN_ROUTE = /^\/api\/apps\/([^/]+)\/run$/;
const RUN_STATUS_ROUTE = /^\/api\/runs\/([^/]+)$/;

function safeDecodeParam(raw: string | undefined): string | null {
  try {
    return decodeURIComponent(raw ?? '');
  } catch {
    return null;
  }
}

function parseJsonBody(
  rawBody: string | undefined,
): { ok: true; data: unknown } | { ok: false; status: number; error: string } {
  const raw = rawBody ?? '';
  if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload too large.' };
  }
  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, status: 400, error: 'Request body must be valid JSON.' };
  }
}

/**
 * Framework-free local API handler for the Software Factory Control Panel.
 * Enforces local-only Origin checks on mutating methods, strict app slug validation,
 * and fixed allowlisted npm actions.
 */
export function createFactoryHandler(options: FactoryHandlerOptions) {
  const templateDir =
    options.templateDir ??
    resolve(import.meta.dirname, '..', '..', '..', 'templates', 'starter-app');
  const runner = options.runner ?? createActionRunner({ executor: options.commandExecutor });

  async function handleFactoryRequest(req: FactoryApiRequest): Promise<FactoryApiResponse> {
    if (req.host !== undefined && !isAllowedLocalHost(req.host)) {
      return {
        status: 403,
        body: { error: 'Forbidden: non-local Host header.' },
      };
    }

    if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
      if (!isAllowedLocalOrigin(req.origin)) {
        return {
          status: 403,
          body: {
            error: 'Forbidden: mutating requests require a local 127.0.0.1/localhost Origin.',
          },
        };
      }
    }

    const parsedUrl = new URL(req.path, 'http://127.0.0.1');

    if (parsedUrl.pathname === '/api/apps') {
      if (req.method === 'GET') {
        const apps = await listApps(options.appsRoot);
        return { status: 200, body: { apps } };
      }

      if (req.method === 'POST') {
        const parsed = parseJsonBody(req.body);
        if (!parsed.ok) {
          return { status: parsed.status, body: { error: parsed.error } };
        }

        try {
          const app = await scaffoldApp(
            options.appsRoot,
            templateDir,
            parsed.data as ScaffoldInput,
          );
          return { status: 201, body: { app } };
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to scaffold app.';
          const status = /already exists/i.test(message) ? 409 : 400;
          return { status, body: { error: message } };
        }
      }

      return { status: 405, body: { error: 'Method not allowed. Use GET or POST.' } };
    }

    const statusMatch = parsedUrl.pathname.match(APP_STATUS_ROUTE);
    if (statusMatch) {
      if (req.method !== 'GET') {
        return { status: 405, body: { error: 'Method not allowed. Use GET.' } };
      }

      const rawId = safeDecodeParam(statusMatch[1]);
      if (rawId === null || !isValidAppSlug(rawId)) {
        return {
          status: 400,
          body: { error: 'Invalid app slug. Use lowercase letters, digits, and hyphens.' },
        };
      }

      try {
        const status = await inspectApp(options.appsRoot, rawId);
        return { status: 200, body: { status } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'App not found.';
        const status = /escapes the configured workspace root/i.test(message) ? 403 : 404;
        return { status, body: { error: message } };
      }
    }

    const runMatch = parsedUrl.pathname.match(APP_RUN_ROUTE);
    if (runMatch) {
      if (req.method !== 'POST') {
        return { status: 405, body: { error: 'Method not allowed. Use POST.' } };
      }

      const rawId = safeDecodeParam(runMatch[1]);
      if (rawId === null || !isValidAppSlug(rawId)) {
        return { status: 400, body: { error: 'Invalid app slug.' } };
      }

      let appDir: string;
      try {
        appDir = resolveSafeAppDir(options.appsRoot, rawId);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Forbidden app path.';
        return { status: 403, body: { error: message } };
      }
      if (!existsSync(appDir)) {
        return { status: 404, body: { error: `App "${rawId}" not found.` } };
      }

      const parsed = parseJsonBody(req.body);
      if (!parsed.ok) {
        return { status: parsed.status, body: { error: parsed.error } };
      }

      const action =
        typeof parsed.data === 'object' && parsed.data !== null
          ? (parsed.data as { action?: unknown }).action
          : undefined;
      if (!isAllowedAction(action)) {
        return {
          status: 400,
          body: { error: 'Action must be an allowlisted npm script (or "all").' },
        };
      }

      try {
        const run = runner.startRun(rawId, appDir, action);
        return { status: 202, body: { run } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to start run.';
        const status = /already running/i.test(message) ? 409 : 400;
        return { status, body: { error: message } };
      }
    }

    const runStatusMatch = parsedUrl.pathname.match(RUN_STATUS_ROUTE);
    if (runStatusMatch) {
      if (req.method !== 'GET') {
        return { status: 405, body: { error: 'Method not allowed. Use GET.' } };
      }
      const runId = safeDecodeParam(runStatusMatch[1]);
      if (runId === null) {
        return { status: 400, body: { error: 'Invalid run identifier.' } };
      }
      const run = runner.getRun(runId);
      if (!run) {
        return { status: 404, body: { error: 'Run not found.' } };
      }
      return { status: 200, body: { run } };
    }

    return { status: 404, body: { error: 'Not found.' } };
  }

  return Object.assign(handleFactoryRequest, { runner });
}
