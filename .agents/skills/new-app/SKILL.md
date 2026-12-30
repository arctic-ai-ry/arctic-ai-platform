---
name: new-app
description: >-
  Scaffold and onboard a new standalone arctic-ai-ry project repository from
  templates/starter-app, draft its initial SPEC.md and project.yaml, verify
  local checks, and (with human approval) create the GitHub repository and set
  its About metadata. Use when the user asks to start, create, or scaffold a
  new app or pilot on the Arctic AI platform.
---

# New App Onboarding (`arctic-ai-ry`)

Turn an idea into a working, verified standalone repository under
`arctic-ai-ry/<app-name>` using `templates/starter-app`. Works on macOS,
Linux, and Windows.

## Hard Rules

- **Human-in-the-loop:** Always confirm the app name, visibility
  (`private` vs. `public`), and tier (`sandbox` vs. `published`) **before**
  creating any GitHub repository or pushing.
- **Synthetic data only:** Confirm the drafted `SPEC.md` contains no real PII,
  member lists, or partner-confidential data.
- **No secrets:** Never create `.env` with real API keys or commit secrets.

## Steps

1. **Gather minimal inputs:**
   Ask the user for any missing fields:
   - **App slug** (`<app-name>`, lowercase kebab-case)
   - **1–3 sentence goal** (problem + expected outcome)
   - **Owner** (`@github-handle`)
   - **Tier:** `sandbox` (default) or `published`
   - **Visibility:** `private` (default for partner/early pilots) or `public`
   - **Target directory** (outside `arctic-ai-platform`!)

2. **Scaffold from `templates/starter-app`:**

   ```bash
   npx degit arctic-ai-ry/arctic-ai-platform/templates/starter-app <app-name>
   cd <app-name>
   npm install
   ```

3. **Draft `SPEC.md`, `project.yaml`, and starter placeholders:**
   - Fill out `SPEC.md` from the user's goal (problem, non-goals, synthetic
     data boundary, API/model contract, UI sketch, and Write-First test cases).
   - Update `project.yaml` (`name`, `owner`, `tier`, `status: active`,
     `review_date` 6 months out).
   - Update `package.json` (`name`, `description`), `index.html` (`<title>` and
     `<html lang>`), and `README.md` title and intro for the new app.

4. **Verify locally ($0, mock mode):**

   ```bash
   npm run format
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   npm run build
   ```

5. **Confirm & create the GitHub repository:**
   Show the user the summary (`arctic-ai-ry/<app-name>`, visibility, owner,
   tier, and drafted `SPEC.md` highlights) and get explicit confirmation.
   Then initialize Git, commit (including `package-lock.json`), create the repo,
   and push:

   ```bash
   git init -b main
   git add -A
   git commit -m "feat: initialize <app-name> from starter-app"
   gh repo create arctic-ai-ry/<app-name> --<private|public> --source=. --remote=origin --push
   ```

   Optionally apply GitHub About metadata using the `github-repo-metadata`
   skill (single-line `--description` + topics).

6. **Hand off next steps:**
   - Remind the user to enable a `main` branch ruleset requiring
     `security / Secret scan (gitleaks)` and `ci / Node checks` to pass (until
     org-level rulesets are active).
   - Point them to `SPEC.md` and the `spec-tdd` skill to write failing tests
     for their first feature.
   - If they want a static synthetic preview on GitHub Pages, build with
     `npx vite build --base=/<app-name>/` in a least-privilege Pages workflow
     (note: GitHub Pages is static-only and requires a public repo on free
     plans; use Cloudflare Pages/Workers or Vercel when a live `/api/*` backend
     is needed).
