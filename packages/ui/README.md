# `@arctic-ai-ry/ui`

Minimal, accessible React primitives for Arctic AI Association projects, styled with **Tailwind CSS v4** and `@arctic-ai-ry/tokens`.

## Usage

In your app's Tailwind CSS v4 entry stylesheet (e.g. `src/styles.css`):

```css
@import 'tailwindcss';
@import '@arctic-ai-ry/tokens/tokens.css';
@import '@arctic-ai-ry/tokens/tailwind-theme.css';
@import '@arctic-ai-ry/ui/styles.css';
```

`@arctic-ai-ry/ui/styles.css` registers a Tailwind `@source` directive so utility classes used by these components are compiled into your app's CSS bundle automatically (with zero duplicate CSS resets).

```tsx
import { Badge, Button, Card, StatusBanner } from '@arctic-ai-ry/ui';
```

## Components

- `Button` — Primary, secondary, and ghost actions with focus-visible states.
- `Card` — Sharp-cornered surface container with optional title, subtitle, and header aside.
- `Badge` — Compact status label (`neutral`, `info`, `success`, `warning`, `danger`).
- `StatusBanner` — Accessible notice banner (`role="status"` / `role="alert"`).

## Visual Testing & Storybook

- **Live Storybook (GitHub Pages):** https://arctic-ai-ry.github.io/arctic-ai-platform/

Run interactive Storybook (includes a light/dark theme toggle and `@storybook/addon-a11y` checks):

```bash
npm run storybook
```

Build the static Storybook site:

```bash
npm run build-storybook
```
