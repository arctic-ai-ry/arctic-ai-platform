import type { AppStageSnapshot, AppSummary } from '../../server/inspector';
import type { ActionRunRecord } from '../../server/runner';
import type { PersistenceOption, ProjectTier, ScaffoldedApp } from '../../server/scaffold';
import type { FactoryAction } from '../../server/security';

export interface CreateAppPayload {
  slug: string;
  title: string;
  goal: string;
  owner: string;
  tier: ProjectTier;
  locales: Array<'en' | 'fi'>;
  persistence: PersistenceOption;
  customPersistence?: string;
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Factory API returned non-JSON response. Is `npm run factory:api` running?');
  }
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Request failed with HTTP ${response.status}.`);
  }
  return data;
}

/**
 * Fetches the list of discovered local apps from `/api/apps`.
 */
export async function fetchLocalApps(): Promise<AppSummary[]> {
  const res = await fetch('/api/apps');
  const data = await parseJsonOrThrow<{ apps: AppSummary[] }>(res);
  return data.apps;
}

/**
 * Fetches the 7-stage readiness snapshot for a single local app.
 */
export async function fetchAppStatus(appId: string): Promise<AppStageSnapshot> {
  const res = await fetch(`/api/apps/${encodeURIComponent(appId)}/status`);
  const data = await parseJsonOrThrow<{ status: AppStageSnapshot }>(res);
  return data.status;
}

/**
 * Scaffolds a new local app folder via `POST /api/apps`.
 */
export async function createLocalApp(payload: CreateAppPayload): Promise<ScaffoldedApp> {
  const res = await fetch('/api/apps', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ app: ScaffoldedApp }>(res);
  return data.app;
}

/**
 * Starts an allowlisted check action for an app via `POST /api/apps/:id/run`.
 */
export async function triggerAppAction(
  appId: string,
  action: FactoryAction,
): Promise<ActionRunRecord> {
  const res = await fetch(`/api/apps/${encodeURIComponent(appId)}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  const data = await parseJsonOrThrow<{ run: ActionRunRecord }>(res);
  return data.run;
}

/**
 * Polls the current status and logs of a run via `GET /api/runs/:id`.
 */
export async function fetchRunStatus(runId: string): Promise<ActionRunRecord> {
  const res = await fetch(`/api/runs/${encodeURIComponent(runId)}`);
  const data = await parseJsonOrThrow<{ run: ActionRunRecord }>(res);
  return data.run;
}

/**
 * Builds a concise, stage-aware handoff prompt for a BYOK coding agent.
 */
export function buildAgentHandoffPrompt(snapshot: AppStageSnapshot): string {
  if (!snapshot.stages.spec.ready) {
    return `Read ${snapshot.id}/SPEC.md and ${snapshot.id}/project.yaml, fill in any remaining placeholders with synthetic data boundaries, and confirm the API contract before coding.`;
  }
  if (!snapshot.stages.tests.ready) {
    return `Use the spec-tdd skill on ${snapshot.id}: read SPEC.md, write failing Vitest tests in src/tests/ using synthetic mock data (no .skip or .only), then implement the minimal code to make them pass.`;
  }
  if (!snapshot.stages.reviewCi.ready) {
    return `Add .github/workflows/ci.yml calling arctic-ai-ry/arctic-ai-platform reusable security and Node CI workflows for ${snapshot.id}, then run typecheck, lint, format:check, test, and build.`;
  }
  return `Run the preview and pr-review skills on ${snapshot.id} to verify visual/a11y quality and review the diff before opening a PR.`;
}
