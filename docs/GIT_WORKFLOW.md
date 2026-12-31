# Git & Pull Request Workflow Guide

A concise cheat sheet for **Arctic AI Association (`arctic-ai-ry`)** members, students, and contributors. Keep `main` always deployable and green — work on short-lived branches and merge via Pull Requests.

## 1. One-Time Git Setup

1. Enable **2FA** on your GitHub account (required for `arctic-ai-ry` members).
2. Configure your commit identity (use either your official `@arcai.fi` email or your GitHub noreply address so commits link to your profile):

```bash
git config user.name "Your Name"
git config user.email "your.name@arcai.fi"
```

## 2. Starting a New Project Repo

```bash
npx degit arctic-ai-ry/arctic-ai-platform/templates/starter-app my-pilot
cd my-pilot
npm install
npm start
```

Once you've filled in `SPEC.md` and `project.yaml`, initialize Git and push to a new repo under `arctic-ai-ry`:

```bash
git init -b main
git add -A
git commit -m "feat: initialize project from starter-app"
git remote add origin https://github.com/arctic-ai-ry/my-pilot.git
git push -u origin main
```

> **Tip:** Commit `package-lock.json` on the initial push so CI runs deterministic `npm ci`.

## 3. Daily Feature & PR Flow

Because `main` is protected by a ruleset, always branch before making changes:

```bash
# 1. Start from an up-to-date main
git checkout main
git pull --ff-only origin main
git checkout -b feat/short-description

# 2. Build, verify locally ($0, no LLM_API_KEY needed)
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build

# 3. Commit & push your branch
git add -A
git commit -m "feat: concise summary of change"
git push -u origin feat/short-description
```

4. Open a **Pull Request** on GitHub against `main`, fill out the PR checklist, wait for `security` and `ci` checks to turn green, and use **Squash and merge** once approved (or bypass as repo admin on a solo `sandbox` repo).
5. Delete the merged branch on GitHub and switch back locally:

```bash
git checkout main
git pull --ff-only origin main
git branch -d feat/short-description
```

## 4. Common Mistakes & Quick Fixes

- **Accidentally committed on `main` (not pushed yet):**
  ```bash
  git checkout -b feat/my-fix
  git branch -f main origin/main
  ```
- **Accidentally staged `.env` or a secret before committing:**
  ```bash
  git reset HEAD .env
  ```
  If a secret was already pushed, **revoke/rotate it immediately** (GitHub Push Protection and `gitleaks` should block it first).
- **Keep commit messages clear:** Use short prefixes like `feat:`, `fix:`, `docs:`, `chore:`, `style:`.
