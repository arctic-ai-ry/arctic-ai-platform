---
name: preview
description: >-
  Start, verify, and visually inspect a local app preview (Vite dev or
  production preview build, plus optional local /api server) in mock mode
  across macOS, Linux, and Windows. Use when asked to preview, run, demo, or
  visually QA an arctic-ai-ry web app before opening or merging a PR.
---

# Local App Preview & Visual QA

Verify the running app safely at **$0** (mock mode, synthetic data only) before
handing off a UI change or opening a PR.

## Best Practices

1. **Default to mock mode & synthetic data:**
   - Never require a live `LLM_API_KEY` for previews or demos.
   - Use synthetic prompts and fixtures only — never real PII or partner data.
2. **Bind to localhost only:**
   - Keep dev/preview servers bound to `127.0.0.1` / `localhost` (never expose
     a local BYOK dev server on `0.0.0.0` or a public tunnel).
3. **Prefer `vite preview` for final QA:**
   - Use `npm start` (or `npm run dev`) while iterating.
   - Before finishing a PR, run `npm run build` and check the production
     bundle with `npm run preview` (catches missing assets, font bundling, and
     Tailwind `@source` scan issues that dev mode can mask).
4. **Clean up background processes:**
   - Stop dev/preview servers (and `npm run dev:api` if started) once QA is
     done so ports aren't left dangling.

## Steps

1. **Start the frontend (mock mode, works identically on macOS, Linux, and Windows):**

   ```bash
   # Fast iteration (dev server)
   npm start

   # Production bundle check (recommended before PR)
   npm run build
   npm run preview --workspace=starter-app
   ```

   _(In a standalone repo created from `starter-app`, run `npm run preview`
   directly without `--workspace=starter-app`.)_

2. **Optional — start the local API proxy** (only when testing `/api/generate`):

   ```bash
   npm run dev:api --workspace=starter-app
   ```

   Verify it responds cleanly in mock mode before switching to live BYOK keys.

3. **Optional — inspect `@arctic-ai-ry/ui` visually in Storybook** (for design-system or token changes):

   ```bash
   # Interactive Storybook with Light/Dark theme toggle & axe-core a11y panel
   npm run storybook

   # Verify static Storybook build (matches CI)
   npm run build-storybook
   ```

4. **Run the Visual & Accessibility QA Checklist:**
   - **Light & dark themes:** Verify contrast and token colors in both modes
     (`prefers-color-scheme` and `[data-theme="dark"]` / `[data-theme="light"]`).
   - **Arctic AI brand rules:** Confirm sharp `0px` corners (no unintended
     rounded cards/pills), `Archivo` display titles, `Familjen Grotesk` body
     text, self-hosted fonts loading with zero external CDN requests, and clear
     button affordance (prefer bordered `variant="secondary"` over borderless
     `variant="ghost"` for primary toolbar or destructive actions on light
     `#fefefe` surfaces).
   - **Core UI states:** Empty/ready, loading, success output, and error banner
     (including non-JSON API error when `/api/generate` is stopped).
   - **Responsive layout:** Check desktop (~1280px) and mobile (~375px) widths
     with no horizontal overflow.
   - **Keyboard & accessibility:** Tab through all interactive controls, verify
     visible focus rings, semantic headings, labeled form inputs with explicit
     `id`/`name` attributes (no DevTools form-field issues), and screen-reader
     new-tab hints on external links.
   - **Console & network:** Confirm zero uncaught errors, zero 404 assets, and
     no `openai` SDK / API keys in the browser bundle.

5. **Report concisely:**
   Share the preview URL, which mode (`dev` vs `preview`, `mock` vs `live`) was
   checked, and any issues found or confirmed clear.
