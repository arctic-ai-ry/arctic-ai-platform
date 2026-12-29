# SPEC: Starter App

> Replace this with your project's 1-page specification before implementation.
> Move from `Idea` → `SPEC Ready` once all sections below are completed.

- **Owner:** `@your-github-handle`
- **Tier:** `sandbox`
- **Last Updated:** `2026-12-27`

## 1. Problem & Goal

Provide a minimal, working reference app demonstrating Arctic AI Association's design tokens, UI primitives, OpenAI-compatible LLM wrapper (with mock mode), and zero-cost CI checks.

## 2. Non-Goals

- No production backend, database, or authentication flow included in the starter.
- No live LLM calls in PR CI.

## 3. Data & Security Boundaries

- **Data types used:** Synthetic prompt strings only.
- **PII / confidential data:** `None`.
- **External APIs / models:** Optional OpenAI-compatible endpoint configured via `LLM_BASE_URL`, `LLM_MODEL`, and `LLM_API_KEY` (server-side / Node only).
- **Human-in-the-loop actions:** None in the starter template.

## 4. API / Model Contract

- **Function:** `generateText(prompt: string, config?: Partial<LlmConfig>): Promise<LlmResult>`
- **Output schema:** `{ text: string; model: string; mode: 'mock' | 'live' }`
- **Fallback / error behavior:** Uses deterministic mock mode when `LLM_API_KEY` is empty or `LLM_MODE=mock`; throws a clear error for blank prompts or invalid live API responses.

## 5. UI Sketch & Design Tokens

- **Core states:** Ready, generating, result shown, validation/error banner.
- **Shared primitives reused:** `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui` (`Card`, `Button`, `Badge`, `StatusBanner`).
- **Accessibility notes:** Labeled prompt input, focus-visible controls, light/dark support.

## 6. Acceptance Criteria & Test Cases (Write First)

- **Contract / Logic (`src/tests/llm.test.ts`):** Mock mode defaults, env-var resolution, OpenAI-compatible client contract.
- **Validation / Security (`src/tests/llm.test.ts`, `src/tests/server.test.ts`):** Empty prompts, required `LLM_MODEL`/`LLM_BASE_URL` in live mode, browser live-mode guard, `POST /api/generate` method/JSON/size validation.
- **Core UI Flow (`src/tests/app.test.tsx`):** Mock prompt execution, empty prompt alert, `/api/generate` success badge update, and non-JSON proxy error banner.

- [x] Failing spec tests written first, then implementation made them pass (no weakened/skipped tests)
- [x] Works end-to-end in mock mode with zero API keys set
- [x] Uses only synthetic data
- [x] Passes `typecheck`, `lint`, `format:check`, `test`, `build`, and secret scanning
- [x] Documents setup and `.env.example` variables
