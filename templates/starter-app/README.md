# Arctic AI Starter App

![Tier](https://img.shields.io/badge/tier-sandbox-0b6bcb)
![LLM Mode](https://img.shields.io/badge/LLM-BYOK%20%2F%20Mock-0ea5a4)
![License](https://img.shields.io/badge/license-MIT-4b627a)

Reference starter template for **Arctic AI Association (`Arctic AI ry`)** projects — built with TypeScript, Vite, React, Tailwind CSS v4, Vitest, Oxc (`oxlint` + `oxfmt`), self-hosted `@fontsource-variable/*` fonts, `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui`, and a thin OpenAI-compatible LLM wrapper.

## Software Factory Workflow

```mermaid
flowchart LR
  Spec["1. SPEC.md"] --> Proto["2. UI Prototype<br/>(tokens + ui)"]
  Proto --> Impl["3. AI Build<br/>(AGENTS.md + BYOK)"]
  Impl --> CI["4. CI & Review<br/>(Mock Mode, $0)"]
  CI --> Ship["5. Published"]
```

## Quickstart

```bash
npm install
npm run dev
```

No API key is required to run locally or pass tests — mock mode is enabled by default.

## Environment Variables (BYOK)

Copy `.env.example` to `.env` when testing `src/lib/llm.ts` from Node/server code with your own API key:

- `LLM_BASE_URL` — OpenAI-compatible API base URL (default: `https://api.openai.com/v1`)
- `LLM_MODEL` — Model name (default: `gpt-4o-mini`)
- `LLM_API_KEY` — Provider API key (leave blank for deterministic mock mode)
- `LLM_MODE` — Optional: set to `mock` to force mock responses

> **Standalone usage (outside `arctic-ai-platform`):** Configure `.npmrc` to pull `@arctic-ai-ry/*` packages from GitHub Packages:
>
> ```
> @arctic-ai-ry:registry=https://npm.pkg.github.com
> ```

## Verification

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

## License

[MIT](./LICENSE) — © 2026 Arctic AI ry.
