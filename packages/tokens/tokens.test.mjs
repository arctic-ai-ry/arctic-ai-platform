import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const tokensJson = JSON.parse(readFileSync(join(dir, 'tokens.json'), 'utf8'));
const tokensCss = readFileSync(join(dir, 'tokens.css'), 'utf8');
const tailwindThemeCss = readFileSync(join(dir, 'tailwind-theme.css'), 'utf8');

describe('@arctic-ai-ry/tokens', () => {
  it('defines all required brand colors and sharp 0px radius in tokens.json', () => {
    for (const key of ['navy', 'blue', 'teal', 'flare', 'white']) {
      assert.match(
        tokensJson.brand[key],
        /^#[0-9a-f]{6}$/i,
        `brand.${key} should be a 6-digit hex`,
      );
    }
    assert.equal(tokensJson.brand.radius, '0px');
    assert.equal(tokensJson.radius.default, '0px');
  });

  it('keeps identical semantic color keys between light and dark themes', () => {
    const lightKeys = Object.keys(tokensJson.color.light).sort();
    const darkKeys = Object.keys(tokensJson.color.dark).sort();
    assert.deepEqual(lightKeys, darkKeys);
    assert.ok(lightKeys.length >= 15, 'expected comprehensive semantic color tokens');
  });

  it('mirrors brand palette values from tokens.json into tokens.css', () => {
    for (const key of ['navy', 'blue', 'teal', 'flare', 'white']) {
      const expected = tokensJson.brand[key].toLowerCase();
      const pattern = new RegExp(`--arcai-${key}:\\s*${expected}\\s*;`, 'i');
      assert.match(tokensCss, pattern, `tokens.css should declare --arcai-${key}: ${expected}`);
    }
    assert.match(tokensCss, /--arcai-radius:\s*0px\s*;/);
  });

  it('supports both prefers-color-scheme and explicit data-theme dark mode in tokens.css', () => {
    assert.match(tokensCss, /@media\s*\(prefers-color-scheme:\s*dark\)/);
    assert.match(tokensCss, /\[data-theme='dark'\]/);
    assert.match(tokensCss, /\[data-theme='light'\]/);
  });

  it('defines matching Tailwind v4 brand theme, inline semantic tokens, and utilities', () => {
    for (const key of ['navy', 'blue', 'teal', 'flare', 'white']) {
      const expected = tokensJson.brand[key].toLowerCase();
      const pattern = new RegExp(`--color-${key}:\\s*${expected}\\s*;`, 'i');
      assert.match(tailwindThemeCss, pattern, `tailwind-theme.css missing --color-${key}`);
    }
    assert.match(tailwindThemeCss, /@theme\s+inline\s*\{/);
    assert.match(tailwindThemeCss, /--radius-\*:\s*initial\s*;/);
    assert.match(tailwindThemeCss, /--radius-none:\s*0px\s*;/);
    assert.match(tailwindThemeCss, /@utility\s+arcai-title\b/);
    assert.match(tailwindThemeCss, /@utility\s+arcai-gradient-line\b/);
  });

  it('maps every semantic --arc-color-* token referenced in tailwind-theme.css to tokens.css', () => {
    const refs = [...tailwindThemeCss.matchAll(/var\((--arc-color-[a-z-]+)\)/g)].map((m) => m[1]);
    assert.ok(refs.length > 0, 'expected semantic --arc-color-* references');
    for (const ref of new Set(refs)) {
      const pattern = new RegExp(`${ref}:\\s*`);
      assert.match(tokensCss, pattern, `tokens.css must define ${ref}`);
    }
  });
});
