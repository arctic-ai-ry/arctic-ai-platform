/**
 * Source-of-truth English UI messages for the starter template.
 * Additional locales must satisfy `Messages` so missing keys fail `typecheck`.
 */
export const en = {
  appTitle: 'Arctic AI Starter App',
  bannerTitle: 'Synthetic Data & Zero-Cost Mock Mode',
  promptLabel: 'Synthetic prompt',
  runMock: 'Run mock prompt',
  running: 'Running…',
  sendServer: 'Send via /api/generate',
  clear: 'Clear',
  requestFailed: 'Request failed',
  outputTitle: 'Output',
  languageLabel: 'Language',
} as const;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
