# SPEC: `<Project Name>`

> Copy this file to `SPEC.md` in your project repository and keep it to **1 page**.
> A project moves from `Idea` → `SPEC Ready` once all sections below are filled in.

- **Owner:** `@github-handle`
- **Tier:** `sandbox` | `published` (see `PROJECT_TIERS.md`)
- **Last Updated:** `YYYY-MM-DD`

## 1. Problem & Goal

What problem are we solving, for whom, and what does success look like in 1–3 sentences?

## 2. Non-Goals

Explicitly list what this project will **not** build in this iteration to keep scope small and focused.

## 3. Data & Security Boundaries

- **Data types used:** _(Must be synthetic/anonymized for development & demos)_
- **PII / confidential data:** `None` _(if anything else, pause and complete a privacy/admin review first)_
- **External APIs / models:** _(List endpoints and confirm no secrets in browser bundles)_
- **Human-in-the-loop actions:** _(List any destructive, external, or high-impact actions requiring approval)_

## 4. API / Model Contract

Describe inputs, outputs, and failure modes so tests and mock mode stay deterministic.

- **LLM config:** Uses `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY` (with deterministic mock mode for \$0 CI).
- **Input schema:** _(Brief JSON or TypeScript signature)_
- **Output schema:** _(Brief JSON or TypeScript signature)_
- **Fallback / error behavior:** _(Timeout, rate limit, malformed output, unconfigured key)_

## 5. UI Sketch & Design Tokens

- **Core screens / states:** _(Empty, loading, success, error)_
- **Shared primitives reused:** _(`@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui` — e.g., `Card`, `Button`, `Badge`, `StatusBanner`)_
- **Supported locales:** _(`en` / `fi` — see `docs/LOCALIZATION.md`)_
- **Accessibility notes:** _(Keyboard navigation, labels, dark/light contrast)_

## 6. Acceptance Criteria & Test Cases (Write First)

Write failing Vitest tests for these buckets before implementing logic:

- **Contract / Logic:** _(Happy-path input → output schema assertions in mock mode)_
- **Validation / Security:** _(Empty/malformed inputs, payload limits, no browser API keys)_
- **Core UI Flow:** _(User-visible states: loading, result, error banner)_

Checklist verified before moving to `Review` / `Published`:

- [ ] Failing spec tests written first, then implementation made them pass (no weakened/skipped tests)
- [ ] Works end-to-end in **mock mode** with zero API keys set
- [ ] Uses only synthetic/anonymized data
- [ ] Passes `typecheck`, `lint`, `format:check`, `test`, `build`, and secret scanning
- [ ] `README.md` documents local setup and `.env.example` variables
