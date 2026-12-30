# Arctic AI Platform (`arctic-ai-platform`)

Foundation monorepo for **Arctic AI Association (`Arctic AI ry`)** — a lightweight, GitHub-native **Software Factory** enabling volunteer teams to design, prototype, and ship AI projects safely under BYOK/BYOS constraints with zero always-on cloud infrastructure.

## Software Factory Workflow

```mermaid
flowchart LR
  Idea["Idea"] --> Spec["SPEC Ready<br/>(SPEC.md)"]
  Spec --> Proto["Design / Proto<br/>(tokens + ui)"]
  Proto --> Tests["Tests First<br/>(Failing Spec Tests)"]
  Tests --> Impl["AI Implementation<br/>(Make Tests Green)"]
  Impl --> Review["Review & CI<br/>(Zero-Cost Checks)"]
  Review --> Pub["Published<br/>(Named Owner + Cap)"]
```

## Repository Structure

| Path                                                       | Purpose                                                                                                                                                               |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`AGENTS.md`](./AGENTS.md)                                 | Single source of truth for all AI coding agents (`CLAUDE.md` and `.github/copilot-instructions.md` point here).                                                       |
| [`docs/PLATFORM_USAGE.md`](./docs/PLATFORM_USAGE.md)       | How `arctic-ai-platform` and individual app repos work together end-to-end.                                                                                           |
| [`docs/SECURITY.md`](./docs/SECURITY.md)                   | 1-page Secure by Default, GDPR/BYOS, Agent Security, and FinOps policy.                                                                                               |
| [`docs/SPEC_TEMPLATE.md`](./docs/SPEC_TEMPLATE.md)         | Concise 1-page spec template for new projects and pilots.                                                                                                             |
| [`docs/PROJECT_TIERS.md`](./docs/PROJECT_TIERS.md)         | `sandbox` vs. `published` governance tiers, `project.yaml` schema, and archiving policy.                                                                              |
| [`docs/NONPROFIT_CREDITS.md`](./docs/NONPROFIT_CREDITS.md) | Tracker for GitHub, Microsoft, Google, and Finnish/OSS nonprofit programs.                                                                                            |
| [`docs/GIT_WORKFLOW.md`](./docs/GIT_WORKFLOW.md)           | 1-page Git & Pull Request cheat sheet for volunteers.                                                                                                                 |
| [`docs/LOCALIZATION.md`](./docs/LOCALIZATION.md)           | Lightweight `en` / `fi` localization convention (typed dictionaries, `Intl`, tests).                                                                                  |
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

## Start a New Project (Volunteers)

**Fastest way (with an AI coding agent):** Ask your agent to run the [`new-app`](./.agents/skills/new-app/SKILL.md) skill — it guides you through scaffolding, drafting `SPEC.md` and `project.yaml`, verifying checks, and (with your approval) creating the GitHub repo.

**Manual flow:**

1. Open a [Project Idea issue](https://github.com/arctic-ai-ry/arctic-ai-platform/issues/new?template=project-idea.yml) to place it on the Software Factory board.
2. Scaffold a new standalone repo from `templates/starter-app` in one command:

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

To run the starter app locally:

```bash
npm start
```

To inspect `@arctic-ai-ry/ui` components visually in Storybook (light/dark toggle + a11y checks) — or browse the [live Storybook on GitHub Pages](https://arctic-ai-ry.github.io/arctic-ai-platform/):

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

[MIT](./LICENSE) — © 2026 Arctic AI ry.
