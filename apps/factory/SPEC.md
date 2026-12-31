# SPEC: Local Software Factory Control Panel (`apps/factory`)

- **Owner:** `@sz1521`
- **Tier:** `sandbox`
- **Last Updated:** `2026-12-31`

## 1. Problem & Goal

Provide a **local-only** (`127.0.0.1`) graphical control panel for Arctic AI members, students, and contributors to scaffold new apps from `templates/starter-app`, inspect live 7-stage Software Factory readiness across local app folders, run allowlisted quality checks with streamed logs, and copy stage-aware prompts for their BYOK coding agent.

## 2. Non-Goals

- No cloud hosting, multi-tenant auth, or public internet exposure (strictly `127.0.0.1`).
- No arbitrary shell command execution — only fixed, allowlisted npm scripts via `spawn(..., { shell: false })`.
- No unconfirmed remote Git/GitHub mutations (`git push`, `gh repo create` remain copyable commands in v1).
- No LLM API keys stored in the Factory UI.

## 3. Data & Security Boundaries

- **Data types used:** Local repository metadata (`SPEC.md`, `project.yaml`, `package.json`, test counts, allowlisted command output). Synthetic temp directories only in tests.
- **PII / confidential data:** `None`.
- **Loopback & CSRF boundary:** Server binds strictly to `127.0.0.1`; all requests require a loopback `Host` header, and mutating requests (`POST`, `DELETE`) require `Origin` matching `http://127.0.0.1:<FACTORY_UI_PORT>` or `http://localhost:<FACTORY_UI_PORT>` (default `5174`).
- **Path containment:** Every `appId` matches `^[a-z0-9][a-z0-9-]{1,48}$` and is `realpathSync`-verified strictly inside the configured `FACTORY_APPS_DIR` (blocks `..`, absolute paths, and symlink escapes).
- **Action allowlist:** Only fixed actions (`typecheck`, `lint`, `format`, `format:check`, `test`, `build`, `all`) are accepted; child processes receive a minimal allowlisted environment (`CI=true`, `NO_COLOR=1`, `LLM_MODE=mock`).

## 4. API Contract

- `GET /api/apps` — lists valid app directories inside `FACTORY_APPS_DIR` (excluding the platform repo by realpath and hidden folders) with summary metadata.
- `GET /api/apps/:id/status` — inspects `<FACTORY_APPS_DIR>/<id>` read-only and returns a readiness snapshot (`stages.spec`, `proto`, `tests`, `build`, `reviewCi`, `publish`).
- `POST /api/apps` — creates a new local app from `templates/starter-app` (skipping `.env*` except `.env.example`) with validated `SPEC.md` and `project.yaml`.
- `POST /api/apps/:id/run`, `GET /api/runs/:id`, `GET /api/runs/:id/stream` — starts a single allowlisted check run per app with SSE streaming and polling fallback.

## 5. UI Sketch & Design Tokens (Phase 3)

- **Shared primitives reused:** `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui` (`Card`, `Button`, `Badge`, `StatusBanner`).
- **Supported locales:** `en` / `fi` (typed dictionaries per `docs/LOCALIZATION.md`).
- **Accessibility notes:** Keyboard navigation, semantic headings, light/dark mode contrast.

## 6. Acceptance Criteria & Test Cases (Write First)

- **Security (`server/security.ts`):**
  - Rejects invalid slugs (`../etc`, `UPPER`, `a`, `foo/bar`).
  - Rejects paths escaping `appsRoot`.
  - Blocks mutating requests with missing or non-local `Origin` header (`https://evil.example`), allows `http://127.0.0.1:5174` and `http://localhost:5174`.
  - Rejects non-allowlisted action names (`rm -rf`, `sh`).
- **Inspector (`server/inspector.ts`):**
  - Lists valid local app repos inside a temp root while skipping hidden directories and non-app folders.
  - Detects complete vs. draft `SPEC.md` (`<Project Name>` placeholder), `project.yaml` (`tier`, `owner`, `review_date`), `@arctic-ai-ry/ui` usage, test file count, skipped/focused test guards, `.github/workflows/ci.yml`, and `.env.example`.
- **HTTP Handler (`server/handler.ts`):**
  - `GET /api/apps` returns `200` JSON list; `GET /api/apps/:id/status` returns `200` snapshot or `400`/`404` for invalid/missing app IDs; `POST` without local `Origin` returns `403`.
