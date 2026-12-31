# Local Software Factory Control Panel (`apps/factory`)

A **local-only** (`127.0.0.1`) graphical control panel for **Arctic AI Association (`Arctic AI ry`)** members, students, and contributors to scaffold new apps, inspect 7-stage Software Factory readiness, run allowlisted quality checks with live streamed logs, and copy stage-aware prompts for a BYOK coding agent.

## Quickstart

From the root of `arctic-ai-platform`:

```bash
npm install
npm start
```

This single command launches:

- **Local Factory API:** `http://127.0.0.1:8788` (auto-discovers sibling app folders next to `arctic-ai-platform`, such as `../event-calendar`)
- **Factory UI:** `http://127.0.0.1:5174/`

Press `Ctrl+C` once to stop both processes cleanly.

## What You Can Do

1. **Inspect local apps:** Switch between discovered app repos in the top tab bar to view 7-stage readiness (`SPEC & Metadata`, `Design & Proto`, `Tests First`, `Build Scripts`, `Review & CI`, `Publish Ready`).
2. **Scaffold a new app (`+ New app`):** Fill in slug, title, owner, goal, tier, and persistence (`memory`, `google-calendar`, `sqlite-postgres`, or `custom`). Creates `../<slug>` from `templates/starter-app` with clean `SPEC.md` & `project.yaml`, then returns to the dashboard with the next manual `npm install` / `git init` steps.
3. **Run allowlisted checks:** Click **Run all checks** (or individual `typecheck`, `lint`, `format:check`, `test`, `build` buttons) to stream live output in zero-cost mock mode (`LLM_API_KEY=''`, `LLM_MODE=mock`).
4. **Hand off to your BYOK agent:** Copy the stage-aware prompt into your AI coding tool.
5. **Switch language:** Toggle `EN | FI` in the top-right header.

## Configuration (Optional)

| Env var            | Default                               | Purpose                                                   |
| ------------------ | ------------------------------------- | --------------------------------------------------------- |
| `FACTORY_APPS_DIR` | Parent folder of `arctic-ai-platform` | Directory scanned for sibling app repos and new scaffolds |
| `FACTORY_API_PORT` | `8788`                                | Local API port bound strictly to `127.0.0.1`              |

## Security Boundaries

- **Loopback only:** Binds strictly to `127.0.0.1` (never `0.0.0.0`).
- **CSRF protection:** Mutating requests (`POST`) require a `http://127.0.0.1:*` or `http://localhost:*` `Origin` header.
- **Path containment:** Slugs are strictly validated (`^[a-z0-9][a-z0-9-]{1,48}$`) and resolved inside `FACTORY_APPS_DIR`.
- **Allowlisted actions only:** Runs fixed npm scripts via `spawn(..., { shell: false })` — no arbitrary shell commands and no automated `git push` or `gh repo create`.

## Verification

```bash
npm run typecheck --workspace=@arctic-ai-ry/factory
npm test --workspace=@arctic-ai-ry/factory
npm run build --workspace=@arctic-ai-ry/factory
```
