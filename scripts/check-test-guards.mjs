import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const IGNORED_DIRS = new Set([
  '.git',
  '.platform-gates',
  'node_modules',
  'dist',
  'build',
  'coverage',
  'storybook-static',
]);
const TEST_FILE_PATTERN = /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/;
const GUARD_PATTERNS = [
  {
    rule: 'no-skip',
    regex: /\b(?:it|test|describe)(?:\.[a-zA-Z_$][\w$]*)*\.(?:skip|todo|skipIf|runIf)\b/,
  },
  {
    rule: 'no-only',
    regex: /\b(?:it|test|describe)(?:\.[a-zA-Z_$][\w$]*)*\.only\b/,
  },
  { rule: 'no-skip', regex: /\b(?:xit|xtest|xdescribe)\s*\(/ },
  { rule: 'no-only', regex: /\b(?:fit|fdescribe)\s*\(/ },
  { rule: 'no-skip', regex: /\bctx\.skip\s*\(/ },
];

/**
 * Strips comments and string literals while preserving line breaks so line numbers stay accurate.
 */
function stripCommentsAndStrings(source) {
  return source.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g,
    (match) => match.replace(/[^\n]/g, ' '),
  );
}

/**
 * Scans test source text for skipped or focused test calls.
 *
 * @param {string} source File contents.
 * @param {string} file File path used in reported findings.
 * @returns {Array<{ file: string; line: number; rule: string; snippet: string }>}
 */
export function scanContent(source, file) {
  const cleaned = stripCommentsAndStrings(source);
  const lines = cleaned.split(/\r?\n/);
  const rawLines = source.split(/\r?\n/);
  const findings = [];

  for (let i = 0; i < lines.length; i++) {
    for (const { rule, regex } of GUARD_PATTERNS) {
      if (regex.test(lines[i])) {
        findings.push({
          file,
          line: i + 1,
          rule,
          snippet: rawLines[i].trim(),
        });
      }
    }
  }

  return findings;
}

/**
 * Recursively scans test files under `rootDir` for skipped or focused tests.
 *
 * @param {string} rootDir Directory to scan.
 * @returns {Array<{ file: string; line: number; rule: string; snippet: string }>}
 */
export function scanDirectory(rootDir) {
  const findings = [];

  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const fullPath = join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && TEST_FILE_PATTERN.test(entry.name)) {
        const content = readFileSync(fullPath, 'utf8');
        findings.push(...scanContent(content, relative(rootDir, fullPath)));
      }
    }
  }

  walk(rootDir);
  return findings;
}

const isCliEntry =
  process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);

if (isCliEntry) {
  const targetDir = resolve(process.argv[2] ?? process.cwd());
  const findings = scanDirectory(targetDir);

  if (findings.length > 0) {
    console.error('Test guard check failed (skipped or focused tests detected):');
    for (const f of findings) {
      console.error(`  ${f.file}:${f.line} [${f.rule}] ${f.snippet}`);
    }
    process.exit(1);
  }

  console.log('Test guards passed: no skipped or focused tests found.');
}
