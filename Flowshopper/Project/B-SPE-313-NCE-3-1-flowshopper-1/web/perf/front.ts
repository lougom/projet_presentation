// Mesure du front (issue #38) : chargement des pages à froid, sur ordinateur et sur un téléphone moyen en 4G lente.
// Usage : npm run perf:front -- [--url http://localhost:3000] [--runs 5]
// Le site doit tourner (docker compose up). Résultat : médianes, en tableau Markdown, prêt pour ARCHITECTURE.md.
import { chromium, type Browser } from '@playwright/test';

const args = new Map(process.argv.slice(2).map((arg, i, all) => [arg, all[i + 1]]));
const BASE_URL = args.get('--url') ?? 'http://localhost:3000';
const RUNS = Number(args.get('--runs') ?? 5);

const PAGES = [
  { name: 'Accueil', path: '/' },
  { name: 'Catalogue', path: '/catalogue' },
  { name: 'Recherche « lait »', path: '/recherche?q=lait' },
  { name: 'Fiche produit', path: '/produits/FS-0001' },
  { name: 'Panier', path: '/panier' },
];

// Profils de Lighthouse : ordinateur sans bridage ; téléphone moyen (processeur 4 fois plus lent, 4G lente)
const PROFILES = [
  { name: 'Ordinateur', viewport: { width: 1366, height: 768 }, cpu: 1, network: null },
  {
    name: 'Téléphone, 4G lente',
    viewport: { width: 412, height: 823 },
    cpu: 4,
    network: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  },
] as const;

type Measure = { fcp: number; lcp: number; kb: number; jsKb: number; requests: number };

async function measure(browser: Browser, profile: (typeof PROFILES)[number], path: string): Promise<Measure> {
  // Contexte neuf : cache vide, comme une première visite ; bandeau de consentement déjà répondu
  const context = await browser.newContext({
    viewport: profile.viewport,
    storageState: {
      cookies: [{ name: 'fs_consent', value: 'analytics=0', domain: new URL(BASE_URL).hostname, path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }],
      origins: [],
    },
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (profile.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  if (profile.network) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...profile.network });

  let bytes = 0;
  let jsBytes = 0;
  let requests = 0;
  const types = new Map<string, string>();
  cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
  cdp.on('Network.loadingFinished', (e) => {
    bytes += e.encodedDataLength;
    requests += 1;
    if (types.get(e.requestId) === 'Script') jsBytes += e.encodedDataLength;
  });

  await page.goto(BASE_URL + path, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  const timings = await page.evaluate(
    () =>
      new Promise<{ fcp: number; lcp: number }>((resolve) => {
        let lcp = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) lcp = entry.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        setTimeout(() => {
          const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
          resolve({ fcp, lcp: lcp || fcp });
        }, 300);
      }),
  );
  await context.close();
  return { ...timings, kb: bytes / 1024, jsKb: jsBytes / 1024, requests };
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const ms = (value: number) => `${Math.round(value)} ms`;
const kb = (value: number) => `${Math.round(value)} Ko`;

const browser = await chromium.launch();
console.log(`Mesures sur ${BASE_URL}, cache vide, médiane de ${RUNS} chargements\n`);
for (const profile of PROFILES) {
  console.log(`### ${profile.name}\n`);
  console.log('| Page | Premier affichage (FCP) | Plus grand élément (LCP) | Transféré | dont JavaScript | Requêtes |');
  console.log('|---|---|---|---|---|---|');
  for (const { name, path } of PAGES) {
    const runs: Measure[] = [];
    for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, profile, path));
    const m = (key: keyof Measure) => median(runs.map((r) => r[key]));
    console.log(`| ${name} | ${ms(m('fcp'))} | ${ms(m('lcp'))} | ${kb(m('kb'))} | ${kb(m('jsKb'))} | ${m('requests')} |`);
  }
  console.log('');
}
await browser.close();
