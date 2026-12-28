# `@arctic-ai-ry/tokens`

Framework-agnostic design tokens for Arctic AI Association (`Arctic AI ry`) apps.

## Relationship to `arcai-ai-design-system`

The base brand tokens (`--arcai-*`) are aligned with the upstream brand system at
[arctic-ai-ry/arcai-ai-design-system](https://github.com/arctic-ai-ry/arcai-ai-design-system/tree/main/tokens):

- **Brand palette:** Navy `#013047`, Blue `#06547F`, Teal `#17B588`, Flare `#1EFD6E`, White `#FEFEFE` (no pure black).
- **Typography:** `Archivo` (display) and `Familjen Grotesk` (UI/text).
- **Shape:** Sharp `0px` corners (`--arcai-radius: 0px`) — no rounded cards or pills.
- **Gradients & motion:** `--arcai-gradient-line`, `--arcai-gradient-cta`, `--arcai-gradient-navy`, and `--arcai-ease-snap` / `--arcai-ease-glide`.

On top of `--arcai-*`, this package adds an application semantic layer (`--arc-*`):

- **Dark theme** derived from the official deep-navy cover ground (`#001c2b` / `#013047`) via `prefers-color-scheme: dark` and `[data-theme="dark"]`.
- **Semantic feedback states** (`info`, `success`, `warning`, `danger`) with contrast-safe foreground/background/border pairs.
- **Monospace font token** (`--arc-font-mono`) for code, logs, and LLM output.
- **Package exports** for cross-repo consumption via npm / GitHub Packages.

## Usage

- **Tailwind CSS v4 (recommended for web apps):**
  ```css
  @import 'tailwindcss';
  @import '@arctic-ai-ry/tokens/tokens.css';
  @import '@arctic-ai-ry/tokens/tailwind-theme.css';
  ```
- **Plain CSS / React / Vite:** `import '@arctic-ai-ry/tokens/tokens.css';`
- **Python (Streamlit / Gradio) or tooling:** Load `tokens.json` or inject `tokens.css` custom properties (`--arcai-*` / `--arc-*`).

> **Note on future refactoring:** Once `arcai-ai-design-system/tokens` is ready to be consumed directly as a package or build input, `@arctic-ai-ry/tokens` can generate `tokens.css` from its W3C-style `tokens.json` automatically so there is a single upstream source of truth.
