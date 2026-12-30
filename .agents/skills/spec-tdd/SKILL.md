---
name: spec-tdd
description: >-
  Run a pragmatic Tests-First (Spec -> Failing Tests -> Implementation ->
  Verify) loop using Vitest and synthetic mock data. Use when implementing a
  feature, API contract, validation rule, or security guard from SPEC.md in
  arctic-ai-ry repositories.
---

# Spec-Driven Tests-First Workflow

Turn `SPEC.md` into an executable contract before writing implementation code.

## When to Use (and Skip)

- **Use for:** API/model contracts, business logic, input validation, error
  handling, security guards, and core user flows in `SPEC.md`.
- **Skip strict TDD for:** Early visual/CSS layout prototyping (`Design/Proto`)
  or pure documentation edits.

## Small-Change Fast Lane

For tiny bugfixes or isolated tweaks, skip full `SPEC.md` ceremony:

1. Write 1 failing regression test reproducing the bug (confirm RED).
2. Implement the minimal fix (confirm GREEN).
3. Run the verification suite and note the RED → GREEN evidence in the PR.

## Steps

1. **Read `SPEC.md` first:**
   Identify the exact API contract, data/security boundaries, and Acceptance
   Criteria test cases (`Contract / Logic`, `Validation / Security`,
   `Core UI Flow`).

2. **Write failing Vitest tests (Red):**
   - Use **synthetic/anonymized data only** and deterministic mock mode (zero
     network calls, zero `LLM_API_KEY`).
   - Run `npm test` and confirm the new tests **fail for the expected reason**
     (missing behavior, not a syntax/import typo).

3. **Implement minimal code to pass (Green):**
   - Write the smallest clean TypeScript implementation that satisfies the
     tests and `AGENTS.md` rules.
   - **Hard guardrail:** Never weaken, `.skip`, or delete a failing spec test to
     make `npm test` pass. If a test conflicts with a requirement change, ask a
     human to approve updating `SPEC.md` first.
   - **Localized apps (`fi`/`en`):** Prefer returning structured error codes or
     keys from validators rather than hardcoded English prose so UI
     localization stays clean without string-matching maps.

4. **Verify full suite & record evidence:**

   ```bash
   npm run check:gates # arctic-ai-platform monorepo (skip if not in app package.json)
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   npm run build
   ```

   Include a brief **RED → GREEN** note in the PR summary (which test failed
   before coding and why, plus the passing test count afterward).
