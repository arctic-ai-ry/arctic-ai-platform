import type { Messages } from './en';

/**
 * Finnish UI messages for the Local Software Factory Control Panel.
 * Verified at compile time against `Messages` from `en.ts`.
 */
export const fi = {
  languageLabel: 'Kieli',
  title: 'Arctic AI -ohjelmistotehdas',
  subtitle:
    'Paikallinen hallintapaneeli (127.0.0.1) — luo, tarkista, aja testit ja jatka BYOK-agentilla.',
  refreshApps: 'Päivitä sovellukset',
  newAppButton: '+ Uusi sovellus',
  closeWizard: 'Takaisin näkymään',
  localAppsHeading: 'Paikalliset sovellukset',
  noAppsFound:
    'Paikallisia sovelluksia ei löytynyt. Luo ensimmäinen pilotti "+ Uusi sovellus" -painikkeella.',
  apiOfflineTitle: 'Factory API ei vastaa',
  apiOfflineHint:
    'Käynnistä `npm run factory`, joka avaa sekä paikallisen API:n että käyttöliittymän.',
  pipelineHeading: '7-vaiheinen valmius',
  stageSpec: 'SPEC & metatiedot',
  stageProto: 'Suunnittelu & Proto',
  stageTests: 'Testit ensin',
  stageBuild: 'Build-skriptit',
  stageReview: 'Katselmointi & CI',
  stagePublish: 'Julkaisuvalmius',
  ready: 'valmis',
  needsWork: 'kesken',
  actionsHeading: 'Sallitut tarkistukset',
  actionsSubtitle: 'Ajaa sallitut npm-skriptit paikallisesti maksuttomassa mock-tilassa.',
  runAll: 'Aja kaikki tarkistukset',
  running: 'Suoritetaan…',
  logsHeading: 'Reaaliaikainen loki',
  logsEmpty: 'Aja jokin tarkistus yltä nähdäksesi tulosteen tässä.',
  handoffHeading: 'Kehote BYOK-agentille',
  handoffSubtitle: 'Kopioi tämä vaihekohtainen kehote koodausagentillesi.',
  copyPrompt: 'Kopioi kehote',
  copied: 'Kopioitu',
  wizardTitle: 'Luo uusi sovellus',
  wizardSubtitle: 'Kopioi templates/starter-app paikallisesti ja luo SPEC.md + project.yaml.',
  slugLabel: 'Sovelluksen tunnus (kansio)',
  slugPlaceholder: 'esim. oma-pilotti (pienet kirjaimet, numerot, viiva)',
  titleLabel: 'Näyttönimi',
  titlePlaceholder: 'esim. Arctic AI -tapahtumahubi',
  ownerLabel: 'Omistaja',
  ownerPlaceholder: 'esim. @github-tunnus',
  goalLabel: 'Ongelma ja tavoite',
  goalPlaceholder:
    'esim. Auttaa paikallisia järjestäjiä jakamaan tekoälytapahtumat yhdessä kalenterissa.',
  tierLabel: 'Taso',
  persistenceLabel: 'Tallennus',
  customPersistenceLabel: 'Oma tallennusratkaisu',
  customPersistencePlaceholder: 'esim. JSON-tiedosto, Azure Table Storage (EU), SharePoint-lista',
  scaffoldButton: 'Luo paikallisesti',
  scaffolding: 'Luodaan…',
  scaffoldSuccessTitle: 'Sovellus luotu paikallisesti',
  gitNextStep: 'Seuraavaksi (ihmisen vahvistamana):',
} satisfies Messages;
