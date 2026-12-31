export interface TestGuardFinding {
  file: string;
  line: number;
  rule: string;
  snippet: string;
}

export function scanContent(source: string, file: string): TestGuardFinding[];
export function scanDirectory(rootDir: string): TestGuardFinding[];
