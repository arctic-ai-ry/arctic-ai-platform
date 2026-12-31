import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  isAllowedAction,
  isAllowedLocalHost,
  isAllowedLocalOrigin,
  isValidAppSlug,
  resolveSafeAppDir,
} from '../../server/security';

describe('factory security boundaries', () => {
  let rootDir = '';

  beforeAll(() => {
    rootDir = mkdtempSync(join(tmpdir(), 'arcai-factory-sec-'));
    mkdirSync(join(rootDir, 'valid-app'));
  });

  afterAll(() => {
    rmSync(rootDir, { recursive: true, force: true });
  });

  it('validates strict kebab-case app slugs and rejects traversal or invalid names', () => {
    expect(isValidAppSlug('event-calendar')).toBe(true);
    expect(isValidAppSlug('pilot-2')).toBe(true);

    expect(isValidAppSlug('../etc')).toBe(false);
    expect(isValidAppSlug('UPPERCASE')).toBe(false);
    expect(isValidAppSlug('a')).toBe(false);
    expect(isValidAppSlug('foo/bar')).toBe(false);
    expect(isValidAppSlug('.hidden')).toBe(false);
    expect(isValidAppSlug('a'.repeat(55))).toBe(false);
  });

  it('resolves safe app directories strictly inside appsRoot', () => {
    const resolved = resolveSafeAppDir(rootDir, 'valid-app');
    expect(resolved).toBe(join(rootDir, 'valid-app'));

    expect(() => resolveSafeAppDir(rootDir, '../outside')).toThrow(/invalid app slug/i);
    expect(() => resolveSafeAppDir(rootDir, 'foo\\bar')).toThrow(/invalid app slug/i);
  });

  it('enforces pinned local Origin and loopback Host headers (CSRF & DNS rebinding guard)', () => {
    expect(isAllowedLocalOrigin('http://127.0.0.1:5174')).toBe(true);
    expect(isAllowedLocalOrigin('http://localhost:5174')).toBe(true);
    expect(isAllowedLocalOrigin('http://127.0.0.1:9999')).toBe(false);
    expect(isAllowedLocalOrigin('http://127.0.0.1')).toBe(false);

    expect(isAllowedLocalOrigin(undefined)).toBe(false);
    expect(isAllowedLocalOrigin('')).toBe(false);
    expect(isAllowedLocalOrigin('https://evil.example')).toBe(false);
    expect(isAllowedLocalOrigin('http://127.0.0.1.evil.example')).toBe(false);
    expect(isAllowedLocalOrigin('https://localhost:5174')).toBe(false);

    expect(isAllowedLocalHost('127.0.0.1:8788')).toBe(true);
    expect(isAllowedLocalHost('localhost:8788')).toBe(true);
    expect(isAllowedLocalHost('evil.example')).toBe(false);
    expect(isAllowedLocalHost('')).toBe(false);
  });

  it('accepts only fixed allowlisted npm actions', () => {
    expect(isAllowedAction('typecheck')).toBe(true);
    expect(isAllowedAction('lint')).toBe(true);
    expect(isAllowedAction('format')).toBe(true);
    expect(isAllowedAction('format:check')).toBe(true);
    expect(isAllowedAction('test')).toBe(true);
    expect(isAllowedAction('build')).toBe(true);
    expect(isAllowedAction('all')).toBe(true);

    expect(isAllowedAction('rm -rf /')).toBe(false);
    expect(isAllowedAction('sh')).toBe(false);
    expect(isAllowedAction('publish')).toBe(false);
  });
});
