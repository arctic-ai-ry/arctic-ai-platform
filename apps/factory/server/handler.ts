import { inspectApp, listApps, type AppStageSnapshot, type AppSummary } from './inspector.ts';
import { isAllowedLocalOrigin, isValidAppSlug } from './security.ts';

export interface FactoryApiRequest {
  method: string;
  path: string;
  origin?: string;
  body?: string;
}

export interface FactoryApiResponse {
  status: number;
  body: { apps: AppSummary[] } | { status: AppStageSnapshot } | { error: string };
}

export interface FactoryHandlerOptions {
  appsRoot: string;
}

const APP_STATUS_ROUTE = /^\/api\/apps\/([^/]+)\/status$/;

/**
 * Framework-free local API handler for the Software Factory Control Panel.
 * Enforces local-only Origin checks on mutating methods and strict app slug validation.
 */
export function createFactoryHandler(options: FactoryHandlerOptions) {
  return async function handleFactoryRequest(req: FactoryApiRequest): Promise<FactoryApiResponse> {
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
      if (req.method !== 'GET') {
        return { status: 405, body: { error: 'Method not allowed.' } };
      }
      const apps = await listApps(options.appsRoot);
      return { status: 200, body: { apps } };
    }

    const statusMatch = parsedUrl.pathname.match(APP_STATUS_ROUTE);
    if (statusMatch) {
      if (req.method !== 'GET') {
        return { status: 405, body: { error: 'Method not allowed. Use GET.' } };
      }

      const rawId = decodeURIComponent(statusMatch[1] ?? '');
      if (!isValidAppSlug(rawId)) {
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
        return { status: 404, body: { error: message } };
      }
    }

    return { status: 404, body: { error: 'Not found.' } };
  };
}
