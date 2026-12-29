---
name: pr-review
description: >-
  Review a Pull Request or branch from a fresh, read-only perspective and
  return a concise structured verdict (approve or request-changes). Use when
  asked to review a PR, diff, or completed implementation before merging in
  arctic-ai-ry repositories.
---

# Fresh-Context Pull Request Review

Review code **without modifying files** so the reviewer stays independent from
the author (avoiding self-grading bias).

## Checklist

1. **Inspect scope & spec alignment:**
   - Run `git diff --stat <base>...HEAD` and read the changed files.
   - Confirm changes stay scoped to the linked `SPEC.md` or task (no unrelated
     refactors or heavy unapproved dependencies).
2. **Audit tests & guards:**
   - Check every modified `*.test.*` / `*.spec.*` file: confirm existing
     assertions were **not** weakened, `.skip`-ped, `.only`-focused, or deleted.
   - Confirm new behavior has deterministic mock-mode tests (`LLM_API_KEY`
     unset).
   - Verify `npm run check:gates` and CI checks are green.
3. **Security, GDPR & cost hygiene:**
   - Synthetic/anonymized data only — no real PII, emails, or partner data.
   - No secrets, `.env` files, or client-side `VITE_*` API keys.
   - GitHub Actions workflows declare explicit `permissions:` (default
     `contents: read`).
   - No hardcoded vendor model names or endpoints in application logic.
4. **Design system & accessibility (for UI changes):**
   - Uses Tailwind v4 theme utilities backed by `@arctic-ai-ry/tokens` and
     reuses `@arctic-ai-ry/ui` primitives.
   - Preserves sharp `0px` corners, light/dark support, keyboard focus rings,
     and semantic ARIA roles.

## Output Format

Keep the review concise and actionable:

- **Verdict:** `approve` | `request-changes`
- **Blocking findings:** Bullet list with `file:line` and concrete fix (or
  `None`).
- **Non-blocking notes:** Optional minor follow-ups.
- **Verification:** Summarize local/CI checks and test status observed.
