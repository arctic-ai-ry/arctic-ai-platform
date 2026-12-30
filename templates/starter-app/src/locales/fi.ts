import type { Messages } from './en';

/**
 * Finnish UI messages for the starter template.
 * Verified at compile time against `Messages` from `en.ts`.
 */
export const fi = {
  appTitle: 'Arctic AI -aloitussovellus',
  bannerTitle: 'Synteettinen data ja maksuton mock-tila',
  promptLabel: 'Synteettinen kehote',
  runMock: 'Suorita mock-kehote',
  running: 'Suoritetaan…',
  sendServer: 'Lähetä /api/generate-reitille',
  clear: 'Tyhjennä',
  requestFailed: 'Pyyntö epäonnistui',
  outputTitle: 'Vastaus',
  languageLabel: 'Kieli',
} satisfies Messages;
