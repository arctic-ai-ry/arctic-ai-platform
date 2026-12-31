import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

const MOCK_APPS = [
  {
    id: 'event-calendar',
    name: 'event-calendar',
    description: 'AI event calendar pilot.',
    tier: 'sandbox',
    owner: '@sz1521',
    hasSpec: true,
  },
];

const MOCK_STATUS = {
  id: 'event-calendar',
  path: '/tmp/event-calendar',
  name: 'event-calendar',
  description: 'AI event calendar pilot.',
  tier: 'sandbox',
  owner: '@sz1521',
  stages: {
    spec: { ready: true, hasSpec: true, hasProjectYaml: true, hasPlaceholders: false },
    proto: {
      ready: true,
      usesTokens: true,
      usesUi: true,
      hasAppEntry: true,
      isStarterTemplate: false,
    },
    tests: { ready: true, testFileCount: 11, hasSkippedOrFocused: false },
    build: {
      ready: true,
      hasNodeModules: true,
      scripts: ['build', 'format:check', 'lint', 'test', 'typecheck'],
    },
    reviewCi: { ready: true, hasGit: true, hasCiWorkflow: true },
    publish: { ready: true, tier: 'sandbox', reviewDate: '2027-06-30', hasEnvExample: true },
  },
};

function mockFetchRoutes() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';

    if (url === '/api/apps' && method === 'GET') {
      return new Response(JSON.stringify({ apps: MOCK_APPS }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url === '/api/apps/event-calendar/status') {
      return new Response(JSON.stringify({ status: MOCK_STATUS }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url === '/api/apps' && method === 'POST') {
      return new Response(
        JSON.stringify({
          app: { id: 'new-pilot', path: '/tmp/new-pilot', tier: 'sandbox', owner: '@contributor' },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url === '/api/apps/event-calendar/run' && method === 'POST') {
      return new Response(
        JSON.stringify({
          run: {
            id: 'run-1',
            appId: 'event-calendar',
            action: 'typecheck',
            status: 'passed',
            exitCode: 0,
            startedAt: '2026-12-31T08:00:00Z',
            finishedAt: '2026-12-31T08:00:01Z',
            durationMs: 1000,
            logs: '$ npm run typecheck\nok\n',
          },
        }),
        { status: 202, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('Factory Control Panel UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads discovered apps, renders 7-stage readiness, and switches UI to Finnish', async () => {
    mockFetchRoutes();
    render(<App />);

    expect(await screen.findByTestId('stage-grid')).toBeInTheDocument();
    expect(screen.getByText(/11 test file\(s\)/)).toBeInTheDocument();
    expect(screen.getByTestId('agent-prompt')).toHaveTextContent(/preview and pr-review/i);

    fireEvent.click(screen.getByRole('button', { name: 'FI' }));
    expect(document.documentElement.lang).toBe('fi');
    expect(
      screen.getByRole('heading', { name: /Arctic AI -ohjelmistotehdas/i }),
    ).toBeInTheDocument();
  });

  it('submits the New App Wizard to POST /api/apps and returns to the dashboard showing it', async () => {
    const fetchSpy = mockFetchRoutes();
    render(<App />);
    await screen.findByTestId('stage-grid');

    fireEvent.click(screen.getByRole('button', { name: /\+ New app/i }));
    fireEvent.change(screen.getByLabelText(/App slug/i), { target: { value: 'new-pilot' } });
    fireEvent.change(screen.getByLabelText(/Display title/i), { target: { value: 'New Pilot' } });
    fireEvent.change(screen.getByLabelText(/Owner handle/i), { target: { value: '@contributor' } });
    fireEvent.change(screen.getByLabelText(/Problem & goal/i), {
      target: { value: 'Test synthetic pilot.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create app locally/i }));

    expect(await screen.findByText(/App created locally/i)).toBeInTheDocument();
    expect(screen.getByTestId('app-list')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('/api/apps', expect.objectContaining({ method: 'POST' }));
  });

  it('triggers an allowlisted check action and renders output', async () => {
    mockFetchRoutes();
    render(<App />);

    await screen.findByTestId('stage-grid');
    fireEvent.click(screen.getByRole('button', { name: 'typecheck' }));

    await waitFor(() => {
      expect(screen.getByTestId('run-logs')).toHaveTextContent(/npm run typecheck/);
    });
  });
});
