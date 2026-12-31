# Localization (`i18n`) Guide

Lightweight, zero-dependency localization convention for **Arctic AI Association (`Arctic AI ry`)** web apps.

## 1. Supported Locales & Language Defaults

- **UI locales:** English (`en`, default) and Finnish (`fi`).
- **Code, commits, specs, and docs:** Keep identifiers, commit messages, `SPEC.md`, and platform documentation in **English** so tooling and contributors stay consistent.
- **Additional locales:** Add a new BCP-47 locale tag only when an app's `SPEC.md` requires it and a maintainer commits to reviewing translations.

## 2. Typed Dictionaries (Zero Dependencies)

Do not add heavy i18n frameworks unless an approved `SPEC.md` requires plurals, ICU message syntax, or remote translation workflows.

Use the starter template's typed dictionary pattern:

- `src/locales/en.ts` — source of truth (`export const en = { ... } as const`).
- `src/locales/fi.ts` — typed against `en`:
  ```ts
  import type { Messages } from './en';

  export const fi = {
    // ...
  } satisfies Messages;
  ```
- Missing or misspelled keys fail `npm run typecheck` immediately.

## 3. Dates, Times, and Numbers

Always use built-in `Intl` APIs instead of extra date libraries or hardcoded English labels:

```ts
formatDateTime('2027-01-28T17:00:00Z', 'fi'); // Europe/Helsinki default
```

Set `<html lang={locale}>` when switching languages in the browser so screen readers announce content accurately.

## 4. Shared UI Primitives (`@arctic-ai-ry/ui`)

Keep shared primitives language-agnostic and prop-driven. Never hardcode English or Finnish UI labels inside `packages/ui` — pass localized strings from the consuming app.

## 5. User-Generated & Submitted Content

- Translate **UI chrome** (headings, buttons, form labels, validation/status banners).
- Do **not** auto-translate user-submitted content (e.g., event titles or summaries) at runtime. Store and display it in its original language (optionally adding a `language?: 'fi' | 'en'` metadata tag if filtering is needed).

## 6. Testing Requirement

Every localized app should include a unit test (see `templates/starter-app/src/tests/i18n.test.ts`) verifying:

- Key parity between `en` and every additional locale dictionary.
- No empty translation strings.
- Locale resolution falls back safely to `en`.
