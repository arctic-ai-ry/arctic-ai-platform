# How to Use the Arctic AI Platform

A practical 1-page guide explaining how `arctic-ai-platform` and individual project repos work together.

## 1. Hybrid Repository Model

| Repository                                                   | What Lives There                                                                                                                                                                                                                                       | Maintained By    |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| **`arctic-ai-ry/arctic-ai-platform`**                        | Shared standards (`AGENTS.md`, `SECURITY.md`, `SPEC_TEMPLATE.md`), design tokens (`@arctic-ai-ry/tokens`), UI primitives (`@arctic-ai-ry/ui`), Storybook, reusable GitHub Actions (`workflow_call`), `.agents/skills/`, and the `starter-app` template | Platform team    |
| **`arctic-ai-ry/<app-name>`** _(one repo per project/pilot)_ | App code, project-specific `SPEC.md`, `project.yaml`, tests, and a thin `.github/workflows/ci.yml` that calls central reusable workflows                                                                                                               | Project owner(s) |

**Why separate app repos?**

- **Isolated access control:** A partner or internal pilot can stay private while the platform stays public.
- **Clean lifecycle & archiving:** Finished or stalled pilots can be archived cleanly every 6 months (see [PROJECT_TIERS.md](./PROJECT_TIERS.md)).
- **Shared upgrades without copy-paste drift:** App repos consume `@arctic-ai-ry/*` via npm and call central CI via `workflow_call`.

## 2. How Platform & App Repos Connect

```mermaid
flowchart LR
  Platform["arctic-ai-platform"]
  Tokens["@arctic-ai-ry/tokens<br/>(npmjs.org)"]
  UI["@arctic-ai-ry/ui<br/>(npmjs.org)"]
  CI["reusable-*.yml<br/>(workflow_call)"]
  App["arctic-ai-ry/my-pilot<br/>(own repo)"]

  Platform --> Tokens
  Platform --> UI
  Platform --> CI
  Platform -. "npx degit starter-app" .-> App
  Tokens -. "npm install" .-> App
  UI -. "npm install" .-> App
  CI -. "uses: @main" .-> App
```

## 3. Starting a New App Repo (End-to-End)

> **Shortcut:** Ask your AI coding agent to use the [`new-app`](../.agents/skills/new-app/SKILL.md) skill to walk through steps 2–4 interactively (with confirmation before creating the GitHub repo).

1. **Log the idea:** Open a [Project Idea issue](https://github.com/arctic-ai-ry/arctic-ai-platform/issues/new?template=project-idea.yml) in `arctic-ai-platform`.
2. **Create the project in a new folder:**
   ```bash
   npx degit arctic-ai-ry/arctic-ai-platform/templates/starter-app my-pilot
   cd my-pilot
   npm install
   npm start
   ```
3. **Create the GitHub repo** under `arctic-ai-ry/my-pilot` and push (commit `package-lock.json` so CI uses deterministic `npm ci`):
   ```bash
   git init -b main
   git add -A
   git commit -m "feat: initialize project from starter-app"
   git remote add origin https://github.com/arctic-ai-ry/my-pilot.git
   git push -u origin main
   ```
4. **Complete setup:** Fill in `SPEC.md` and `project.yaml`, and enable a `main` ruleset requiring `security / Secret scan (gitleaks)` and `ci / Node checks` to pass (until org-level rulesets are active).
5. **Build & ship:** Follow the app's `README.md` and [GIT_WORKFLOW.md](./GIT_WORKFLOW.md) (`SPEC.md` → UI prototype → Tests First → AI build → `preview` → PR → merge).

## 4. Keeping App Repos Up to Date

- **Design tokens & UI updates:** Dependabot (pre-configured in the starter template) opens weekly PRs for new `@arctic-ai-ry/tokens` and `@arctic-ai-ry/ui` releases.
- **CI & security check updates:** App repos reference `@main` of `reusable-security.yml` and `reusable-ci-node.yml`, so improvements apply automatically.
- **Agent rules & skills:** Copy updates to `AGENTS.md` or `.agents/skills/` only when a project needs them.
- **Template baseline sync checklist (for older app repos):** Compare `package.json`, `src/vite-env.d.ts`, `.github/dependabot.yml`, and `src/lib/i18n.ts` against `templates/starter-app` in one PR, then run `typecheck`, `lint`, `format:check`, `test`, and `build`.

## 5. Persistence & Hosting Quick-Guide

### Persistence Options (BYOS / Zero-Cost)

Keep storage behind a small interface with an **in-memory store** as the default for local mock mode and `$0` PR CI:

- **Google for Nonprofits (Workspace):** Free Drive, Docs, Sheets, and Calendar — **not** an automatic free GCP database grant. For event/moderation apps, a two-calendar Google Calendar workflow (public `approved` calendar + private `pending` review calendar via server-side service-account JWT and `fetch`, zero extra SDK) gives free storage and built-in moderation UI.
- **Relational apps (`published`):** Use SQLite / Cloudflare D1 or managed Postgres with an **EU region** (e.g., Azure Database for PostgreSQL Flexible Server in an EU region, Supabase, or Neon) behind the same store interface.

### Hosting Targets

| Hosting Target                              | Best For                                         | Live `/api/*` & Server Secrets?   | Notes                                                                                                                                                                                                            |
| ------------------------------------------- | ------------------------------------------------ | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **GitHub Pages**                            | Static synthetic previews, Storybook, docs       | No (static-only)                  | Build with `npx vite build --base=/<app-name>/` for project subpaths. Free plans require a public repo.                                                                                                          |
| **Azure (EU region, e.g. `swedencentral`)** | `published` pilots needing EU hosting & LLM APIs | Yes (server-side env / Key Vault) | Prefer scale-to-zero (**Static Web Apps** / **Container Apps**), place **Azure AI Foundry** behind the existing `LLM_BASE_URL` / `LLM_MODEL` / `LLM_API_KEY` wrapper, and enforce budget alerts and rate limits. |
| **Cloudflare Pages + Workers / Vercel**     | Live apps embedding on `arcai.fi` with `/api/*`  | Yes (same-origin server env vars) | Keep `LLM_API_KEY` and service-account credentials strictly on the server (never `VITE_*`).                                                                                                                      |

### Cloud Cost & Security Guardrails (FinOps)

- Keep PR CI, unit tests, Storybook, and static previews in mock mode on free tiers (no cloud spend needed).
- Prefer serverless / scale-to-zero compute and pay-per-token model APIs over always-on VMs or GPUs.
- Store runtime secrets in server-side secret managers (e.g., Azure Key Vault or platform environment variables), never in git or `VITE_*` bundles.
- Configure monthly budget alerts and per-model rate limits before exposing any live endpoint.

## 6. Current Platform Status (Ready for External Apps)

- **`@arctic-ai-ry/tokens` & `@arctic-ai-ry/ui`:** Published on **npmjs.org** (latest `0.1.1`) via **OIDC Trusted Publishing** with Sigstore provenance (zero long-lived `NPM_TOKEN` secrets).
- **Live Storybook:** Deployed on **GitHub Pages** at https://arctic-ai-ry.github.io/arctic-ai-platform/.
- **CI & Quality Gates:** `reusable-security.yml` (`gitleaks`), `reusable-ci-node.yml`, standalone starter-app smoke test, Storybook build, and `pr-scope-check.yml` all active.
- **Releasing future package updates:** Bump versions in `packages/*/package.json`, merge to `main`, and push a `v*` tag to trigger `.github/workflows/release-packages.yml` over OIDC.
