# Arctic AI Starter App

![Tier](https://img.shields.io/badge/tier-sandbox-013047)
![LLM Mode](https://img.shields.io/badge/LLM-BYOK%20%2F%20Mock-17b588)
![License](https://img.shields.io/badge/license-MIT-06547f)

Reference starter template for **Arctic AI Association (`Arctic AI ry`)** projects — built with TypeScript, Vite, React, Tailwind CSS v4, Vitest, Oxc (`oxlint` + `oxfmt`), self-hosted `@fontsource-variable/*` fonts, `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui`, and a thin OpenAI-compatible LLM wrapper with a minimal Node `/api/generate` server proxy.

## Software Factory Workflow

```mermaid
flowchart LR
  Spec["1. SPEC.md"] --> Proto["2. UI Prototype<br/>(tokens + ui)"]
  Proto --> Tests["3. Tests First<br/>(Red)"]
  Tests --> Impl["4. AI Build<br/>(Green, BYOK)"]
  Impl --> CI["5. CI & Review<br/>(Mock Mode, $0)"]
  CI --> Ship["6. Published"]
```

## Quickstart

```bash
npm install
npm start
```

(`npm run dev` also starts the Vite dev server.) No API key is required to run locally or pass tests — mock mode is enabled by default. See [Git & PR Workflow Guide](https://github.com/arctic-ai-ry/arctic-ai-platform/blob/main/docs/GIT_WORKFLOW.md) for branching and PR steps.

## How to Build a Feature (Short Guide)

Each app lives in its own repository under `arctic-ai-ry/<app-name>`, consuming `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui`, and central CI from `arctic-ai-platform` — see the [Platform Usage Guide](https://github.com/arctic-ai-ry/arctic-ai-platform/blob/main/docs/PLATFORM_USAGE.md) for how platform and app repos connect.

Steps 1–6 below show the day-to-day loop inside your app repo:

1. **Describe it in `SPEC.md`:** Write the goal, non-goals, synthetic data boundary, API contract, and test cases before coding.
2. **Prototype the UI:** Assemble screens with `@arctic-ai-ry/ui` primitives and Tailwind tokens (`npm start` to preview live).
3. **Write failing tests first (Red):** Add Vitest tests from `SPEC.md` in `src/tests/` using synthetic data and mock mode; run `npm test` to confirm they fail for the expected reason.
4. **Implement with your AI tool (Green):** Point Antigravity, Claude Code, Copilot, Codex, or Cursor at `SPEC.md` and `AGENTS.md` to implement the minimal code that makes the tests pass (without weakening or skipping tests).
5. **Verify & preview:** Run the checks below, then check the production bundle (`npm run build && npm run preview`).
6. **Open a PR:** Branch off `main`, push, fill out the PR checklist (including brief RED → GREEN evidence), and merge once `security` and `ci` pass.

## Verification

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:coverage # optional v8 coverage report
npm run build
```

## Live LLM Calls (Server-Side BYOK)

To test against a real OpenAI-compatible endpoint without exposing keys to the browser:

1. Copy `.env.example` to `.env` and fill in `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`, and `LLM_MODE=live`.
2. Start the local Node API server in one terminal:
   ```bash
   npm run dev:api
   ```
3. Start the Vite frontend in another terminal (`npm run dev`). Vite proxies `/api/*` to `http://127.0.0.1:8787`, keeping `LLM_API_KEY` strictly on the server.

## New Repo Setup Checklist

When creating a new project from this template:

- [ ] Fill in `SPEC.md` and update `project.yaml` (`name`, `owner`, `review_date`).
- [ ] Run `npm install` and commit `package-lock.json` so CI uses deterministic `npm ci`.
- [ ] Update `.github/CODEOWNERS` before promoting from `sandbox` to `published`.
- [ ] On GitHub, enable a `main` branch ruleset requiring `security / Secret scan (gitleaks)` and `ci / Node checks` to pass (until org-level rulesets are active).

## License

[MIT](./LICENSE) — © 2026-2027 Arctic AI ry.
