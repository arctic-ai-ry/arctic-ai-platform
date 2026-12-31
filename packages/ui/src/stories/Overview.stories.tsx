import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Card } from '../Card';
import { StatusBanner } from '../StatusBanner';

type Locale = 'en' | 'fi';
type LaneFilter = 'all' | 'human' | 'agent' | 'ci';

interface Stage {
  id: string;
  number: string;
  lane: Exclude<LaneFilter, 'all'>;
  label: Record<Locale, string>;
  summary: Record<Locale, string>;
  artifact: string;
  skillOrTool: string;
  link: string;
}

const REPO_URL = 'https://github.com/arctic-ai-ry/arctic-ai-platform';

const STAGES: Stage[] = [
  {
    id: 'idea',
    number: '1',
    lane: 'human',
    label: { en: 'Idea', fi: 'Idea' },
    summary: {
      en: 'Capture problem, audience, and expected outcome using the Project Idea issue template.',
      fi: 'Kirjaa ongelma, kohderyhmä ja tavoite Project Idea -issue-pohjan avulla.',
    },
    artifact: '.github/ISSUE_TEMPLATE/project-idea.yml',
    skillOrTool: 'GitHub Issue',
    link: `${REPO_URL}/issues/new?template=project-idea.yml`,
  },
  {
    id: 'spec',
    number: '2',
    lane: 'human',
    label: { en: 'SPEC Ready', fi: 'SPEC valmis' },
    summary: {
      en: 'Define scope, non-goals, synthetic data boundaries, API contract, and write-first tests in 1 page.',
      fi: 'Määritä rajaus, synteettinen data, API-sopimus ja testitapaukset yhdellä sivulla.',
    },
    artifact: 'SPEC.md + project.yaml',
    skillOrTool: 'new-app',
    link: `${REPO_URL}/blob/main/docs/SPEC_TEMPLATE.md`,
  },
  {
    id: 'proto',
    number: '3',
    lane: 'agent',
    label: { en: 'Design / Proto', fi: 'Suunnittelu / Proto' },
    summary: {
      en: 'Start from starter-app and prototype UI using @arctic-ai-ry/tokens and @arctic-ai-ry/ui primitives.',
      fi: 'Luo projekti starter-app-pohjasta käyttäen @arctic-ai-ry/tokens ja @arctic-ai-ry/ui -komponentteja.',
    },
    artifact: 'templates/starter-app',
    skillOrTool: 'new-app + Storybook',
    link: `${REPO_URL}/blob/main/docs/PLATFORM_USAGE.md`,
  },
  {
    id: 'tests',
    number: '4',
    lane: 'agent',
    label: { en: 'Tests First', fi: 'Testit ensin' },
    summary: {
      en: 'Write failing Vitest spec tests with synthetic mock data before implementing logic (Red).',
      fi: 'Kirjoita epäonnistuvat Vitest-testit synteettisellä datalla ennen toteutusta (Red).',
    },
    artifact: 'src/tests/*.test.ts(x)',
    skillOrTool: 'spec-tdd',
    link: `${REPO_URL}/blob/main/.agents/skills/spec-tdd/SKILL.md`,
  },
  {
    id: 'build',
    number: '5',
    lane: 'agent',
    label: { en: 'Build', fi: 'Toteutus' },
    summary: {
      en: 'Implement the minimal TypeScript code to turn failing spec tests green with zero API keys required.',
      fi: 'Toteuta minimaalinen TypeScript-koodi testien läpäisyyn ilman API-avaimia (Green).',
    },
    artifact: 'src/ + server/',
    skillOrTool: 'spec-tdd',
    link: `${REPO_URL}/blob/main/AGENTS.md`,
  },
  {
    id: 'review',
    number: '6',
    lane: 'ci',
    label: { en: 'Review & CI', fi: 'Katselmointi & CI' },
    summary: {
      en: 'Run visual/a11y QA, a fresh read-only review pass, gitleaks, typecheck, lint, format, and mock-mode tests.',
      fi: 'Suorita visuaali/a11y-tarkistus, read-only-katselmointi, gitleaks sekä kaikki CI-tarkistukset.',
    },
    artifact: 'PR + reusable-*.yml',
    skillOrTool: 'preview + pr-review',
    link: `${REPO_URL}/blob/main/.agents/skills/pr-review/SKILL.md`,
  },
  {
    id: 'publish',
    number: '7',
    lane: 'ci',
    label: { en: 'Publish', fi: 'Julkaisu' },
    summary: {
      en: 'Squash-merge with human approval. Releases publish via npm OIDC Trusted Publishing and GitHub Pages.',
      fi: 'Yhdistä ihmisen hyväksynnällä. Julkaisu tapahtuu npm OIDC:n ja GitHub Pagesin kautta.',
    },
    artifact: 'v* tag / Pages',
    skillOrTool: 'release-packages.yml',
    link: `${REPO_URL}/blob/main/docs/GIT_WORKFLOW.md`,
  },
];

const LANE_META: Record<
  Exclude<LaneFilter, 'all'>,
  { label: Record<Locale, string>; tone: 'info' | 'neutral' | 'success' }
> = {
  human: { label: { en: 'You / Human', fi: 'Ihminen / Ylläpito' }, tone: 'neutral' },
  agent: { label: { en: 'AI Agent Skill', fi: 'AI-agenttitaito' }, tone: 'info' },
  ci: { label: { en: 'Automated CI', fi: 'Automaattinen CI' }, tone: 'success' },
};

const COPY = {
  en: {
    title: 'Arctic AI Software Factory',
    subtitle: 'Platform status, 7-stage workflow, and live @arctic-ai-ry/ui components.',
    bannerTitle: 'Stage 3 Grounded AI Agent · Mock-Mode CI',
    bannerBody:
      'Human-in-the-loop workflow powered by AGENTS.md, SPEC.md, reusable GitHub Actions, and synthetic mock tests. New apps start at Stage 1 (LLM) by default.',
    statusHeading: 'Platform & Pilot Status',
    workflowHeading: 'Interactive 7-Stage Workflow',
    workflowSubtitle: 'Filter by responsibility lane and click any stage to inspect its gate.',
    allLanes: 'All lanes',
    artifactLabel: 'Artifact / Gate',
    toolLabel: 'Skill / Tool',
    openDocs: 'Open reference doc',
    uiHeading: 'UI Components Included',
    uiSubtitle: 'Browse live stories in the left sidebar under Primitives.',
    factoryTitle: 'Local Factory Control Panel',
    factorySubtitle: 'apps/factory · single-command `npm start` on 127.0.0.1',
    pilotTitle: 'Pilot #1: event-calendar',
    pilotSubtitle: 'Standalone repo · Google Calendar EventStore · en / fi',
    pkgTitle: 'Published Packages',
    pkgSubtitle: 'npmjs.org via OIDC Trusted Publishing (no NPM_TOKEN)',
    creditsTitle: 'Nonprofit Programs',
    creditsSubtitle: 'Tracked in docs/NONPROFIT_CREDITS.md',
    ciTitle: 'CI & Quality Gates',
    ciSubtitle: 'Automated PR checks running in mock mode (no API keys)',
  },
  fi: {
    title: 'Arctic AI -ohjelmistotehdas',
    subtitle: 'Alustan tila, 7-vaiheinen työnkulku ja live @arctic-ai-ry/ui -komponentit.',
    bannerTitle: 'Taso 3: kontekstiohjattu AI-agentti · Mock-tilan CI',
    bannerBody:
      'Ihmisen ohjaama työnkulku (AGENTS.md, SPEC.md, uudelleenkäytettävät GitHub Actions -putket ja synteettiset testit). Sovellukset alkavat oletuksena tasolta 1 (LLM).',
    statusHeading: 'Alustan ja pilottien tila',
    workflowHeading: 'Interaktiivinen 7-vaiheinen työnkulku',
    workflowSubtitle: 'Suodata vastuualueen mukaan ja napsauta vaihetta nähdäksesi vaatimukset.',
    allLanes: 'Kaikki vastuut',
    artifactLabel: 'Tuotos / Portti',
    toolLabel: 'Taito / Työkalu',
    openDocs: 'Avaa ohjedokumentti',
    uiHeading: 'Sisältyvät UI-komponentit',
    uiSubtitle: 'Selaa live-esimerkkejä vasemman sivupalkin kohdasta Primitives.',
    factoryTitle: 'Paikallinen tehdas-hallintapaneeli',
    factorySubtitle: 'apps/factory · yksi komento `npm start` osoitteessa 127.0.0.1',
    pilotTitle: 'Pilotti #1: event-calendar',
    pilotSubtitle: 'Oma repo · Google Calendar EventStore · en / fi',
    pkgTitle: 'Julkaistut paketit',
    pkgSubtitle: 'npmjs.org OIDC Trusted Publishing (ei NPM_TOKEN:ia)',
    creditsTitle: 'Yhdistys- ja pilviohjelmat',
    creditsSubtitle: 'Seuranta tiedostossa docs/NONPROFIT_CREDITS.md',
    ciTitle: 'CI ja laatuportit',
    ciSubtitle: 'Automaattiset PR-tarkistukset mock-tilassa (ei API-avaimia)',
  },
} as const;

function FactoryOverviewPage() {
  const [locale, setLocale] = useState<Locale>('en');
  const [laneFilter, setLaneFilter] = useState<LaneFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('spec');

  const t = COPY[locale];
  const visibleStages = STAGES.filter((stage) => laneFilter === 'all' || stage.lane === laneFilter);
  const selectedStage =
    visibleStages.find((stage) => stage.id === selectedId) ?? visibleStages[0] ?? STAGES[0];

  return (
    <main className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="arcai-title m-0 text-[clamp(1.75rem,3vw,2.5rem)]">{t.title}</h1>
            <p className="mt-1 mb-0 text-sm text-text-muted">{t.subtitle}</p>
          </div>
          <div
            className="inline-flex border border-border bg-surface-muted"
            role="group"
            aria-label="Language"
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
        <div className="arcai-gradient-line" aria-hidden="true" />
      </header>

      <section aria-labelledby="status-heading" className="flex flex-col gap-3">
        <h2 id="status-heading" className="m-0 text-lg font-bold">
          {t.statusHeading}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Card
            title={t.factoryTitle}
            subtitle={t.factorySubtitle}
            headerAside={<Badge tone="success">live local</Badge>}
          >
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">create · inspect · run</Badge>
              <Badge tone="neutral">en / fi</Badge>
              <Badge tone="neutral">22 tests</Badge>
            </div>
          </Card>

          <Card
            title={t.pilotTitle}
            subtitle={t.pilotSubtitle}
            headerAside={<Badge tone="success">CI green</Badge>}
          >
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">tier: sandbox</Badge>
              <Badge tone="neutral">Vite 8 · TS 7</Badge>
              <Badge tone="neutral">67 tests</Badge>
            </div>
          </Card>

          <Card
            title={t.pkgTitle}
            subtitle={t.pkgSubtitle}
            headerAside={<Badge tone="success">0.1.1 live</Badge>}
          >
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">@arctic-ai-ry/tokens</Badge>
              <Badge tone="info">@arctic-ai-ry/ui</Badge>
            </div>
          </Card>

          <Card title={t.creditsTitle} subtitle={t.creditsSubtitle}>
            <div className="flex flex-wrap gap-2">
              <Badge tone="success">Google: Exists</Badge>
              <Badge tone="warning">GitHub: Waiting</Badge>
              <Badge tone="success">Microsoft: Approved</Badge>
            </div>
          </Card>

          <Card
            title={t.ciTitle}
            subtitle={t.ciSubtitle}
            headerAside={<Badge tone="success">Mock mode</Badge>}
          >
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">gitleaks</Badge>
              <Badge tone="neutral">check-test-guards</Badge>
              <Badge tone="neutral">oxlint · oxfmt</Badge>
              <Badge tone="neutral">vitest</Badge>
            </div>
          </Card>
        </div>
      </section>

      <StatusBanner tone="info" title={t.bannerTitle}>
        {t.bannerBody}
      </StatusBanner>

      <Card
        title={t.workflowHeading}
        subtitle={t.workflowSubtitle}
        headerAside={
          <div className="flex flex-wrap gap-1" role="group" aria-label="Responsibility lane">
            {(['all', 'human', 'agent', 'ci'] as const).map((lane) => (
              <Button
                key={lane}
                type="button"
                size="sm"
                variant={laneFilter === lane ? 'primary' : 'secondary'}
                aria-pressed={laneFilter === lane}
                onClick={() => setLaneFilter(lane)}
              >
                {lane === 'all' ? t.allLanes : LANE_META[lane].label[locale]}
              </Button>
            ))}
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {visibleStages.map((stage) => {
              const isSelected = stage.id === selectedStage?.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(stage.id)}
                  className={`flex cursor-pointer flex-col gap-1 border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                    isSelected
                      ? 'border-primary bg-surface-muted'
                      : 'border-border bg-surface hover:bg-surface-muted'
                  }`}
                >
                  <span className="text-xs font-bold text-text-muted">
                    {stage.number}. {LANE_META[stage.lane].label[locale]}
                  </span>
                  <span className="text-sm font-bold text-text">{stage.label[locale]}</span>
                </button>
              );
            })}
          </div>

          {selectedStage && (
            <div className="flex flex-col gap-3 border border-border bg-surface-muted p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="m-0 text-base font-bold">
                  {selectedStage.number}. {selectedStage.label[locale]}
                </h3>
                <Badge tone={LANE_META[selectedStage.lane].tone}>
                  {LANE_META[selectedStage.lane].label[locale]}
                </Badge>
              </div>
              <p className="m-0 text-sm text-text">{selectedStage.summary[locale]}</p>
              <div className="flex flex-wrap gap-6 text-xs">
                <div>
                  <span className="font-bold text-text-muted">{t.artifactLabel}: </span>
                  <code>{selectedStage.artifact}</code>
                </div>
                <div>
                  <span className="font-bold text-text-muted">{t.toolLabel}: </span>
                  <code>{selectedStage.skillOrTool}</code>
                </div>
              </div>
              <div>
                <a
                  href={selectedStage.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold underline"
                >
                  {t.openDocs}
                </a>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Card title={t.uiHeading} subtitle={t.uiSubtitle}>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="sm">
            Button
          </Button>
          <Button type="button" size="sm" variant="secondary">
            Secondary
          </Button>
          <Badge tone="info">Badge</Badge>
          <Badge tone="success">Card</Badge>
          <Badge tone="warning">StatusBanner</Badge>
        </div>
      </Card>
    </main>
  );
}

const meta = {
  title: 'Overview/Status & Software Factory',
  component: FactoryOverviewPage,
  parameters: {
    layout: 'padded',
  },
} satisfies Meta<typeof FactoryOverviewPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
