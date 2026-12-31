import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Badge, Button, Card, StatusBanner } from '@arctic-ai-ry/ui';
import type { AppStageSnapshot, AppSummary } from '../server/inspector';
import type { RunStatus } from '../server/runner';
import type { PersistenceOption, ProjectTier } from '../server/scaffold';
import type { FactoryAction } from '../server/security';
import {
  buildAgentHandoffPrompt,
  createLocalApp,
  fetchAppStatus,
  fetchLocalApps,
  triggerAppAction,
} from './lib/factory-api';
import { en } from './locales/en';
import { fi } from './locales/fi';

type Locale = 'en' | 'fi';

const INPUT_CLASS =
  'w-full rounded-none border border-border bg-surface-muted px-3 py-2 font-sans text-sm text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring';

const INDIVIDUAL_ACTIONS: readonly Exclude<FactoryAction, 'all'>[] = [
  'typecheck',
  'lint',
  'format:check',
  'test',
  'build',
];

/**
 * Local-only Arctic AI Software Factory Control Panel (`127.0.0.1`).
 */
export function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const t = locale === 'fi' ? fi : en;

  const [apps, setApps] = useState<AppSummary[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [snapshot, setSnapshot] = useState<AppStageSnapshot | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);

  const [runStatus, setRunStatus] = useState<RunStatus | null>(null);
  const [activeAction, setActiveAction] = useState<FactoryAction | null>(null);
  const [logs, setLogs] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  // New App Wizard state
  const [slug, setSlug] = useState('');
  const [appTitle, setAppTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [goal, setGoal] = useState('');
  const [tier, setTier] = useState<ProjectTier>('sandbox');
  const [persistence, setPersistence] = useState<PersistenceOption>('memory');
  const [customPersistence, setCustomPersistence] = useState('');
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [wizardSuccessId, setWizardSuccessId] = useState<string | null>(null);
  const [isScaffolding, setIsScaffolding] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const loadStatus = useCallback(async (appId: string) => {
    if (!appId) {
      setSnapshot(null);
      return;
    }
    try {
      const next = await fetchAppStatus(appId);
      setSnapshot(next);
      setApiError(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to inspect app.');
    }
  }, []);

  const loadApps = useCallback(async () => {
    try {
      const list = await fetchLocalApps();
      setApps(list);
      setApiError(null);
      setSelectedAppId((current) => {
        if (current && list.some((item) => item.id === current)) return current;
        return list[0]?.id ?? '';
      });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : t.apiOfflineHint);
    }
  }, [t.apiOfflineHint]);

  useEffect(() => {
    let cancelled = false;
    void fetchLocalApps()
      .then((list) => {
        if (cancelled) return;
        setApps(list);
        setApiError(null);
        setSelectedAppId((current) => {
          if (current && list.some((item) => item.id === current)) return current;
          return list[0]?.id ?? '';
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setApiError(err instanceof Error ? err.message : t.apiOfflineHint);
      });
    return () => {
      cancelled = true;
    };
  }, [t.apiOfflineHint]);

  useEffect(() => {
    if (!selectedAppId) return;
    let cancelled = false;
    void fetchAppStatus(selectedAppId)
      .then((next) => {
        if (cancelled) return;
        setSnapshot(next);
        setApiError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setApiError(err instanceof Error ? err.message : 'Failed to inspect app.');
      });
    return () => {
      cancelled = true;
    };
  }, [selectedAppId]);

  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  async function handleRunAction(action: FactoryAction) {
    if (!selectedAppId) return;
    eventSourceRef.current?.close();
    setApiError(null);
    setActiveAction(action);
    setRunStatus('running');
    setLogs('');

    try {
      const run = await triggerAppAction(selectedAppId, action);
      if (typeof EventSource !== 'undefined') {
        const stream = new EventSource(`/api/runs/${encodeURIComponent(run.id)}/stream`);
        eventSourceRef.current = stream;

        stream.onmessage = (event) => {
          const parsed = JSON.parse(String(event.data)) as
            | { type: 'log'; chunk: string }
            | { type: 'done'; status: RunStatus };
          if (parsed.type === 'log') {
            setLogs((prev) => prev + parsed.chunk);
          } else if (parsed.type === 'done') {
            setRunStatus(parsed.status);
            stream.close();
            void loadStatus(selectedAppId);
          }
        };
        stream.onerror = () => {
          stream.close();
        };
      } else {
        setRunStatus(run.status);
        setLogs(run.logs);
      }
    } catch (err) {
      setRunStatus('failed');
      setApiError(err instanceof Error ? err.message : 'Failed to start action.');
    }
  }

  async function handleScaffoldSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setWizardError(null);
    setWizardSuccessId(null);
    setIsScaffolding(true);

    try {
      const created = await createLocalApp({
        slug,
        title: appTitle,
        goal,
        owner,
        tier,
        locales: ['en', 'fi'],
        persistence,
        ...(persistence === 'custom' ? { customPersistence } : {}),
      });
      setWizardSuccessId(created.id);
      setSlug('');
      setAppTitle('');
      setOwner('');
      setGoal('');
      setCustomPersistence('');
      await loadApps();
      setSelectedAppId(created.id);
      setShowWizard(false);
    } catch (err) {
      setWizardError(err instanceof Error ? err.message : 'Failed to scaffold app.');
    } finally {
      setIsScaffolding(false);
    }
  }

  async function handleCopyPrompt() {
    if (!snapshot) return;
    const prompt = buildAgentHandoffPrompt(snapshot);
    try {
      await navigator.clipboard?.writeText(prompt);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const stageCards = snapshot
    ? [
        {
          key: 'spec',
          label: `1–2. ${t.stageSpec}`,
          ready: snapshot.stages.spec.ready,
          detail: snapshot.stages.spec.hasPlaceholders
            ? t.detailPlaceholders
            : 'SPEC.md · project.yaml',
        },
        {
          key: 'proto',
          label: `3. ${t.stageProto}`,
          ready: snapshot.stages.proto.ready,
          detail: snapshot.stages.proto.isStarterTemplate
            ? t.detailStarterUntouched
            : '@arctic-ai-ry/tokens + ui',
        },
        {
          key: 'tests',
          label: `4. ${t.stageTests}`,
          ready: snapshot.stages.tests.ready,
          detail: snapshot.stages.proto.isStarterTemplate
            ? `${snapshot.stages.tests.testFileCount} ${t.detailStarterTestsSuffix}`
            : `${snapshot.stages.tests.testFileCount} ${t.detailTestFilesSuffix}${
                snapshot.stages.tests.hasSkippedOrFocused ? ` · ${t.detailSkipped}` : ''
              }`,
        },
        {
          key: 'build',
          label: `5. ${t.stageBuild}`,
          ready: snapshot.stages.build.ready,
          detail: snapshot.stages.build.hasNodeModules
            ? `${snapshot.stages.build.scripts.length} ${t.detailNpmScriptsSuffix}`
            : t.detailRunNpmInstall,
        },
        {
          key: 'review',
          label: `6. ${t.stageReview}`,
          ready: snapshot.stages.reviewCi.ready,
          detail: !snapshot.stages.reviewCi.hasGit
            ? t.detailRunGitInit
            : snapshot.stages.reviewCi.hasCiWorkflow
              ? t.detailGitAndCi
              : t.detailMissingCi,
        },
        {
          key: 'publish',
          label: `7. ${t.stagePublish}`,
          ready: snapshot.stages.publish.ready,
          detail: `${snapshot.stages.publish.tier} · ${t.detailReviewPrefix} ${snapshot.stages.publish.reviewDate ?? t.detailUnset}`,
        },
      ]
    : [];

  return (
    <main className="mx-auto flex max-w-[1040px] flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="arcai-title m-0 text-[clamp(1.75rem,3vw,2.5rem)]">{t.title}</h1>
            <p className="mt-1 mb-0 text-sm text-text-muted">{t.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex border border-border bg-surface-muted"
              role="group"
              aria-label={t.languageLabel}
            >
              <button
                type="button"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
                className={`cursor-pointer px-2.5 py-1 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                  locale === 'en'
                    ? 'bg-primary text-primary-contrast'
                    : 'bg-transparent text-text-muted hover:text-text'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={locale === 'fi'}
                onClick={() => setLocale('fi')}
                className={`cursor-pointer border-l border-border px-2.5 py-1 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                  locale === 'fi'
                    ? 'bg-primary text-primary-contrast'
                    : 'bg-transparent text-text-muted hover:text-text'
                }`}
              >
                FI
              </button>
            </div>
          </div>
        </div>
        <div className="arcai-gradient-line" aria-hidden="true" />
      </header>

      {apiError && (
        <StatusBanner tone="danger" title={t.apiOfflineTitle}>
          {apiError}
        </StatusBanner>
      )}

      {wizardSuccessId && !showWizard && (
        <StatusBanner tone="success" title={t.scaffoldSuccessTitle}>
          <p className="m-0">
            {t.scaffoldCreatedPrefix} <code>{wizardSuccessId}</code>. {t.gitNextStep}
          </p>
          <pre className="mt-2 mb-0 overflow-x-auto border border-border bg-surface-muted p-2 font-mono text-xs">
            {`cd ../${wizardSuccessId}\nnpm install\ngit init -b main && git add -A && git commit -m "feat: initialize from starter-app"`}
          </pre>
        </StatusBanner>
      )}

      {showWizard ? (
        <Card
          title={t.wizardTitle}
          subtitle={t.wizardSubtitle}
          headerAside={
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setShowWizard(false)}
            >
              {t.closeWizard}
            </Button>
          }
        >
          {wizardError && (
            <div className="mb-4">
              <StatusBanner tone="danger" title="Error">
                {wizardError}
              </StatusBanner>
            </div>
          )}

          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleScaffoldSubmit} noValidate>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.slugLabel}
              <input
                id="wizard-slug"
                name="slug"
                type="text"
                className={INPUT_CLASS}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={t.slugPlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.titleLabel}
              <input
                id="wizard-title"
                name="title"
                type="text"
                className={INPUT_CLASS}
                value={appTitle}
                onChange={(e) => setAppTitle(e.target.value)}
                placeholder={t.titlePlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.ownerLabel}
              <input
                id="wizard-owner"
                name="owner"
                type="text"
                className={INPUT_CLASS}
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder={t.ownerPlaceholder}
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.tierLabel}
              <select
                id="wizard-tier"
                name="tier"
                className={INPUT_CLASS}
                value={tier}
                onChange={(e) => setTier(e.target.value as ProjectTier)}
              >
                <option value="sandbox">sandbox</option>
                <option value="published">published</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              {t.persistenceLabel}
              <select
                id="wizard-persistence"
                name="persistence"
                className={INPUT_CLASS}
                value={persistence}
                onChange={(e) => setPersistence(e.target.value as PersistenceOption)}
              >
                <option value="memory">{t.persistenceMemory}</option>
                <option value="google-calendar">{t.persistenceGoogleCalendar}</option>
                <option value="sqlite-postgres">{t.persistenceSqlitePostgres}</option>
                <option value="custom">{t.persistenceCustom}</option>
              </select>
            </label>

            {persistence === 'custom' && (
              <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
                {t.customPersistenceLabel}
                <input
                  id="wizard-custom-persistence"
                  name="customPersistence"
                  type="text"
                  className={INPUT_CLASS}
                  value={customPersistence}
                  onChange={(e) => setCustomPersistence(e.target.value)}
                  placeholder={t.customPersistencePlaceholder}
                />
              </label>
            )}

            <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
              {t.goalLabel}
              <textarea
                id="wizard-goal"
                name="goal"
                className={`${INPUT_CLASS} min-h-20 resize-y`}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder={t.goalPlaceholder}
              />
            </label>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={isScaffolding}>
                {isScaffolding ? t.scaffolding : t.scaffoldButton}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border">
            {apps.length === 0 ? (
              <p className="m-0 pb-2 text-sm text-text-muted">{t.noAppsFound}</p>
            ) : (
              <div
                className="flex flex-wrap gap-1"
                role="tablist"
                aria-label={t.localAppsHeading}
                data-testid="app-list"
              >
                {apps.map((app) => {
                  const isSelected = selectedAppId === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedAppId(app.id)}
                      className={`-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                        isSelected
                          ? 'border-primary bg-surface-muted text-text'
                          : 'border-transparent text-text-muted hover:border-border hover:text-text'
                      }`}
                    >
                      {app.id}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pb-1.5">
              <Button type="button" size="sm" variant="secondary" onClick={() => void loadApps()}>
                {t.refreshApps}
              </Button>
              <Button type="button" size="sm" onClick={() => setShowWizard(true)}>
                {t.newAppButton}
              </Button>
            </div>
          </div>

          {snapshot && (
            <>
              <Card
                title={`${snapshot.id} — ${t.pipelineHeading}`}
                subtitle={snapshot.description || snapshot.path}
                headerAside={
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="info">
                      {t.tierPrefix} {snapshot.tier}
                    </Badge>
                    <Badge tone="neutral">{snapshot.owner}</Badge>
                  </div>
                }
              >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="stage-grid">
                  {stageCards.map((stage) => (
                    <div
                      key={stage.key}
                      className="flex flex-col gap-2 border border-border bg-surface-muted p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{stage.label}</span>
                        <Badge tone={stage.ready ? 'success' : 'warning'}>
                          {stage.ready ? t.ready : t.needsWork}
                        </Badge>
                      </div>
                      <span className="text-xs text-text-muted">{stage.detail}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card
                title={t.actionsHeading}
                subtitle={t.actionsSubtitle}
                headerAside={
                  runStatus && (
                    <Badge
                      tone={
                        runStatus === 'passed'
                          ? 'success'
                          : runStatus === 'failed'
                            ? 'danger'
                            : 'info'
                      }
                    >
                      {activeAction}: {runStatus}
                    </Badge>
                  )
                }
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={runStatus === 'running'}
                      onClick={() => void handleRunAction('all')}
                    >
                      {runStatus === 'running' && activeAction === 'all' ? t.running : t.runAll}
                    </Button>
                    {INDIVIDUAL_ACTIONS.map((action) => (
                      <Button
                        key={action}
                        type="button"
                        variant="secondary"
                        disabled={runStatus === 'running'}
                        onClick={() => void handleRunAction(action)}
                      >
                        {action}
                      </Button>
                    ))}
                  </div>

                  <div>
                    <p className="mt-0 mb-2 text-xs font-bold text-text-muted">{t.logsHeading}</p>
                    <pre
                      className="m-0 max-h-64 overflow-auto border border-border bg-surface-muted p-3 font-mono text-xs whitespace-pre-wrap"
                      data-testid="run-logs"
                    >
                      {logs || t.logsEmpty}
                    </pre>
                  </div>
                </div>
              </Card>

              <Card
                title={t.handoffHeading}
                subtitle={t.handoffSubtitle}
                headerAside={
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleCopyPrompt()}
                  >
                    {copied ? t.copied : t.copyPrompt}
                  </Button>
                }
              >
                <pre
                  className="m-0 overflow-x-auto border border-border bg-surface-muted p-3 font-mono text-xs whitespace-pre-wrap"
                  data-testid="agent-prompt"
                >
                  {buildAgentHandoffPrompt(snapshot)}
                </pre>
              </Card>
            </>
          )}
        </>
      )}
    </main>
  );
}
