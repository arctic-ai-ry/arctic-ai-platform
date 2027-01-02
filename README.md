# Arctic AI Platform (`arctic-ai-platform`)

Foundation monorepo for **Arctic AI Association (`Arctic AI ry`)** — a lightweight, GitHub-native **Software Factory** enabling members, students, and contributors to design, prototype, and ship AI projects safely under BYOK/BYOS constraints with zero always-on cloud infrastructure.

## Software Factory Workflow

![Arctic AI Software Factory overview](./docs/assets/software-factory.svg)

**[Open live interactive dashboard →](https://arctic-ai-ry.github.io/arctic-ai-platform/)** _(platform & pilot status, interactive 7-stage workflow, `EN / FI` toggle, and `@arctic-ai-ry/ui` components)_

<details>
<summary>Editable Mermaid diagram (3 swimlanes)</summary>

```mermaid
flowchart LR
  subgraph Human["You / Human (Orchestrator)"]
    Idea["1. Idea<br/>(issue template)"]
    Spec["2. SPEC Ready<br/>(SPEC.md)"]
    Merge["Approve & Merge<br/>(PR ruleset)"]
  end

  subgraph Agent["AI Agent Skills (AGENTS.md + SPEC.md)"]
    Create["new-app<br/>(create repo)"]
    Proto["3. Design / Proto<br/>(tokens + ui)"]
    Tests["4. Tests First<br/>(spec-tdd Red)"]
    Impl["5. Build<br/>(spec-tdd Green)"]
    QA["preview<br/>(browser & a11y QA)"]
    Review["pr-review<br/>(fresh read-only)"]
  end

  subgraph CI["Automated CI ($0, no API keys)"]
    Gates["gitleaks +<br/>check-test-guards"]
    Checks["tsc · oxlint · oxfmt<br/>vitest (mock mode)"]
    Pub["7. Publish<br/>(OIDC / Pages)"]
  end

  Idea --> Spec
  Spec --> Create --> Proto --> Tests --> Impl --> QA --> Review
  Impl --> Gates --> Checks --> Review
  Review --> Merge --> Pub

  style Human fill:#f8fafc,stroke:#013047,stroke-width:2px,color:#013047
  style Agent fill:#f0f7fb,stroke:#06547f,stroke-width:2px,color:#013047
  style CI fill:#effbf6,stroke:#17b588,stroke-width:2px,color:#013047
  style Pub fill:#013047,stroke:#1efd6e,stroke-width:2px,color:#fefefe
```

</details>

## Repository Structure

| Path                                                       | Purpose                                                                                                                                                               |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`AGENTS.md`](./AGENTS.md)                                 | Single source of truth for all AI coding agents (`CLAUDE.md` and `.github/copilot-instructions.md` point here).                                                       |
| [`docs/PLATFORM_USAGE.md`](./docs/PLATFORM_USAGE.md)       | How `arctic-ai-platform` and individual app repos work together end-to-end.                                                                                           |
| [`docs/SECURITY.md`](./docs/SECURITY.md)                   | 1-page Secure by Default, GDPR/BYOS, Agent Security, and FinOps policy.                                                                                               |
| [`docs/SPEC_TEMPLATE.md`](./docs/SPEC_TEMPLATE.md)         | Concise 1-page spec template for new projects and pilots.                                                                                                             |
| [`docs/PROJECT_TIERS.md`](./docs/PROJECT_TIERS.md)         | `sandbox` vs. `published` governance tiers, `project.yaml` schema, and archiving policy.                                                                              |
| [`docs/NONPROFIT_CREDITS.md`](./docs/NONPROFIT_CREDITS.md) | Tracker for GitHub, Microsoft, Google, and Finnish/OSS nonprofit programs.                                                                                            |
| [`docs/GIT_WORKFLOW.md`](./docs/GIT_WORKFLOW.md)           | 1-page Git & Pull Request cheat sheet for contributors and students.                                                                                                  |
| [`docs/LOCALIZATION.md`](./docs/LOCALIZATION.md)           | Lightweight `en` / `fi` localization convention (typed dictionaries, `Intl`, tests).                                                                                  |
| [`apps/factory`](./apps/factory)                           | `@arctic-ai-ry/factory` — local-only (`127.0.0.1`) graphical Software Factory Control Panel (`npm start`).                                                            |
| [`packages/tokens`](./packages/tokens)                     | `@arctic-ai-ry/tokens` — CSS/JSON tokens built on [`arcai-ai-design-system`](https://github.com/arctic-ai-ry/arcai-ai-design-system/tree/main/tokens) (light & dark). |
| [`packages/ui`](./packages/ui)                             | `@arctic-ai-ry/ui` — minimal, accessible React primitives built on `@arctic-ai-ry/tokens`.                                                                            |
| [`templates/starter-app`](./templates/starter-app)         | Reference starter app (TS + Vite + React + Vitest) with an OpenAI-compatible LLM wrapper and mock mode.                                                               |
| [`.agents/skills`](./.agents/skills)                       | Shared workspace skills for AI coding agents (`github-pr`, `github-repo-metadata`, `new-app`, `pr-review`, `preview`, `spec-tdd`).                                    |
| [`.github/workflows`](./.github/workflows)                 | Monorepo CI and reusable `workflow_call` pipelines for downstream project repos.                                                                                      |

## Prerequisites (Needed Tools)

- **Node.js `>= 22.18`** and **npm** — runs workspaces, Vite, Vitest, Oxc (`oxlint` / `oxfmt`), and the native TypeScript dev API (`npm run dev:api`).
- **Git `>= 2.41`** — required for SHA-256 repository support (with 2FA enabled on GitHub).
- **GitHub CLI (`gh`)** _(optional, recommended)_ — used for PR workflows, CI checks, and `.agents/skills/` (`github-pr`, `github-repo-metadata`).
- **AI coding tool of your choice (BYOK / BYOS)** _(optional)_ — e.g., Antigravity, Claude Code, GitHub Copilot, Codex, or Cursor (all read `AGENTS.md` automatically).

## Start a New Project

**Fastest way (with an AI coding agent):** Ask your agent to run the [`new-app`](./.agents/skills/new-app/SKILL.md) skill — it guides you through creating the project folder, drafting `SPEC.md` and `project.yaml`, verifying checks, and (with your approval) creating the GitHub repo.

**Manual flow:**

1. Open a [Project Idea issue](https://github.com/arctic-ai-ry/arctic-ai-platform/issues/new?template=project-idea.yml) to place it on the Software Factory board.
2. Create a new standalone repo from `templates/starter-app` in one command:

```bash
npx degit arctic-ai-ry/arctic-ai-platform/templates/starter-app my-pilot
cd my-pilot
npm install
```

3. Fill in `SPEC.md` and `project.yaml`, commit `package-lock.json`, push to a new repo under `arctic-ai-ry`, and enable a `main` ruleset requiring the `security` and `ci` checks to pass.

## Quickstart (Local Development in This Monorepo)

Requires **Node.js >= 22.18** and **npm**.

```bash
npm install
npm run build
npm run typecheck
npm run lint
npm test
```

To launch the local **Software Factory Control Panel** (API on `127.0.0.1:8788` + UI on `http://127.0.0.1:5174/`):

```bash
npm start
# or run the reference starter-app template directly:
npm run starter
```

To inspect `@arctic-ai-ry/ui` components visually in Storybook (light/dark toggle + a11y checks) — or browse the [live Storybook Primitives on GitHub Pages](https://arctic-ai-ry.github.io/arctic-ai-platform/?path=/story/primitives-badge--neutral):

```bash
npm run storybook
# or build static Storybook:
npm run build-storybook
```

By default, the starter app runs in **mock LLM mode** with no API key required. Copy `templates/starter-app/.env.example` to `templates/starter-app/.env` only when testing against a live OpenAI-compatible endpoint with your own BYOK key.

## Using Reusable Workflows in Project Repos

Downstream repositories in `arctic-ai-ry` can call the central CI and security checks without duplicating logic:

```yaml
jobs:
  security:
    uses: arctic-ai-ry/arctic-ai-platform/.github/workflows/reusable-security.yml@main
  ci:
    uses: arctic-ai-ry/arctic-ai-platform/.github/workflows/reusable-ci-node.yml@main
```

## License

[MIT](./LICENSE) — © 2026-2027 Arctic AI ry.
