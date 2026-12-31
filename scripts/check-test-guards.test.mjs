import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { scanContent, scanDirectory } from './check-test-guards.mjs';

describe('check-test-guards', () => {
  it('flags skipped and focused test calls with file and line numbers', () => {
    const sample = [
      "import { describe, it } from 'vitest';",
      "describe('suite', () => {",
      "  it.skip('skipped test', () => {});",
      "  it.only('focused test', () => {});",
      "  describe.skip('skipped suite', () => {});",
      "  test.only('focused test', () => {});",
      "  xit('legacy skip', () => {});",
      "  fit('legacy focus', () => {});",
      "  xdescribe('legacy suite skip', () => {});",
      "  fdescribe('legacy suite focus', () => {});",
      "  xtest('legacy xtest', () => {});",
      '});',
    ].join('\n');

    const findings = scanContent(sample, 'sample.test.ts');
    assert.equal(findings.length, 9);
    assert.equal(findings[0].line, 3);
    assert.equal(findings[1].line, 4);
    assert.equal(findings[8].line, 11);
  });

  it('flags chained Vitest skip/only/todo/conditional modifiers and ctx.skip()', () => {
    const sample = [
      "it.skip.each([1, 2])('case %i', () => {});",
      "test.only.each([1])('only %i', () => {});",
      "test.skipIf(true)('cond skip', () => {});",
      "test.runIf(false)('cond run', () => {});",
      "describe.concurrent.skip('concurrent skip', () => {});",
      "it.todo('unfinished test');",
      "it('skips via context', (ctx) => { ctx.skip(); });",
    ].join('\n');

    const findings = scanContent(sample, 'vitest-forms.test.ts');
    assert.equal(findings.length, 7);
    assert.deepEqual(
      findings.map((f) => f.line),
      [1, 2, 3, 4, 5, 6, 7],
    );
  });

  it('ignores mentions inside comments and string literals', () => {
    const sample = [
      '// Do not use it.skip() or test.only() in spec tests',
      '/* Also ignore xit("old") and fit("old") in comments */',
      "const example = 'it.skip(foo)';",
      'const other = "test.only(bar)";',
      "it('runs cleanly', () => {",
      '  // describe.only() example',
      '});',
    ].join('\n');

    const findings = scanContent(sample, 'clean.test.ts');
    assert.deepEqual(findings, []);
  });

  it('passes on a directory with clean tests and flags one with a skipped test', () => {
    const dir = mkdtempSync(join(tmpdir(), 'arc-test-guards-'));
    try {
      writeFileSync(join(dir, 'ok.test.ts'), "it('passes', () => {});\n");
      assert.deepEqual(scanDirectory(dir), []);

      writeFileSync(join(dir, 'bad.spec.tsx'), "it.skip('broken', () => {});\n");
      const findings = scanDirectory(dir);
      assert.equal(findings.length, 1);
      assert.match(findings[0].file, /bad\.spec\.tsx$/);
      assert.equal(findings[0].line, 1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
