// Mesure de performance du site (issue #38) : temps de réponse des endpoints et ressources du serveur.
// Le site doit tourner (npm run dev ou npm start). Résultats dans perf/results/<étiquette>.json et .md.
//
//   npm run perf -- --label avant                    -> 50 appels par endpoint, puis une charge de 10 clients
//   npm run perf -- --label apres --calls 100 --clients 20
//   npm run perf:compare -- avant apres              -> tableau avant / après (perf/results/avant-vs-apres.md)
//
// Options : --url (http://localhost:3000), --calls, --clients, --duration (secondes de charge, 20 par défaut)
import { mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values: opts } = parseArgs({
  options: {
    url: { type: 'string', default: process.env.PERF_URL ?? 'http://localhost:3000' },
    label: { type: 'string', default: new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') },
    calls: { type: 'string', default: '50' },
    clients: { type: 'string', default: '10' },
    duration: { type: 'string', default: '20' },
  },
});
const BASE = opts.url!.replace(/\/$/, '');
const CALLS = Number(opts.calls);
const CLIENTS = Number(opts.clients);
const DURATION_S = Number(opts.duration);
const STAFF_PASSWORD = process.env.STAFF_PASSWORD ?? 'ile-de-nook';
const VILLAGER = 'V-0042';

type Who = 'visiteur' | 'villageois' | 'gérant';
const ENDPOINTS: { name: string; who: Who; path: string; method?: 'POST'; body?: () => unknown }[] = [
  { name: 'Catalogue (page 1)', who: 'visiteur', path: '/api/products?page=1' },
  { name: 'Catalogue filtré (rayon, régime, tri)', who: 'visiteur', path: '/api/products?category=Food&diet=vegetarian&sort=price&page=2' },
  { name: 'Recherche « pain »', who: 'visiteur', path: '/api/products?q=pain' },
  { name: 'Fiche produit', who: 'visiteur', path: '/api/products/FS-0001' },
  { name: 'Suggestions populaires', who: 'visiteur', path: '/api/recommendations?feature=trending&k=5' },
  { name: 'Session (/api/me)', who: 'villageois', path: '/api/me' },
  { name: 'Panier', who: 'villageois', path: '/api/me/cart' },
  { name: 'Mes commandes', who: 'villageois', path: '/api/me/orders' },
  { name: 'Suggestions habituelles', who: 'villageois', path: '/api/recommendations?feature=usual&k=5' },
  { name: 'Mes données', who: 'villageois', path: '/api/me/data' },
  {
    name: 'Événements (lot de 20)', who: 'villageois', path: '/api/events', method: 'POST',
    body: () => ({ events: Array.from({ length: 20 }, () => ({
      id: crypto.randomUUID(), type: 'page_viewed', purpose: 'analytics', occurredAt: new Date().toISOString(),
      villagerId: VILLAGER, sessionId: crypto.randomUUID(), simulated: true, payload: { page: 'catalog' },
    })) }),
  },
  { name: 'Back-office · ventes et stock (12 mois)', who: 'gérant', path: '/api/admin/sales?period=12m' },
  { name: 'Back-office · recommandations et usage', who: 'gérant', path: '/api/admin/usage?period=30j' },
  { name: 'Back-office · santé de l’instrumentation', who: 'gérant', path: '/api/admin/instrumentation?period=30j' },
  { name: 'Back-office · flux de données', who: 'gérant', path: '/api/admin/data-flow?status=sent' },
  { name: 'Back-office · activité en direct', who: 'gérant', path: '/api/admin/activity' },
  { name: 'Back-office · villageois actifs', who: 'gérant', path: '/api/admin/villagers' },
];

async function signIn(path: string, body: unknown) {
  const res = await fetch(`${BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Connexion impossible (${path}) : ${res.status}. Le site tourne-t-il sur ${BASE} ?`);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? 0;
const round = (n: number) => Math.round(n * 10) / 10;

async function call(endpoint: (typeof ENDPOINTS)[number], cookies: Record<Who, string>) {
  const started = performance.now();
  const res = await fetch(`${BASE}${endpoint.path}`, {
    method: endpoint.method ?? 'GET',
    headers: { Cookie: cookies[endpoint.who], ...(endpoint.body ? { 'Content-Type': 'application/json' } : {}) },
    body: endpoint.body ? JSON.stringify(endpoint.body()) : undefined,
  });
  await res.arrayBuffer();
  return { ms: performance.now() - started, ok: res.ok, status: res.status };
}

type Metrics = { memoryMb: { rss: number; heapUsed: number }; cpuMicros: { user: number; system: number }; eventLoopDelayMs: { p99: number; max: number } };
// Version du site sans /api/admin/metrics (avant l'issue #38) : les temps sont mesurés, pas les ressources
const NO_METRICS: Metrics = { memoryMb: { rss: 0, heapUsed: 0 }, cpuMicros: { user: 0, system: 0 }, eventLoopDelayMs: { p99: 0, max: 0 } };
async function metrics(cookie: string, reset = false): Promise<Metrics> {
  const res = await fetch(`${BASE}/api/admin/metrics${reset ? '?reset=1' : ''}`, { headers: { Cookie: cookie } });
  if (res.status === 404) return NO_METRICS;
  if (!res.ok) throw new Error(`/api/admin/metrics a répondu ${res.status}`);
  return res.json() as Promise<Metrics>;
}

async function main() {
  const cookies: Record<Who, string> = {
    visiteur: '',
    villageois: await signIn('/api/auth/villager', { villagerId: VILLAGER }),
    gérant: await signIn('/api/auth/staff', { staffId: 'nook', password: STAFF_PASSWORD }),
  };
  // Les suggestions « habituelles » demandent la personnalisation : on l'accepte le temps de la mesure, puis on remet le choix
  const me = (await (await fetch(`${BASE}/api/me`, { headers: { Cookie: cookies.villageois } })).json()) as {
    villager?: { consents: { personalization: boolean; analytics: boolean } };
  };
  const consentsBefore = me.villager?.consents ?? { personalization: false, analytics: false };
  const setConsents = (consents: { personalization: boolean; analytics: boolean }) =>
    fetch(`${BASE}/api/me/consents`, {
      method: 'PUT', headers: { Cookie: cookies.villageois, 'Content-Type': 'application/json' }, body: JSON.stringify(consents),
    });
  await setConsents({ personalization: true, analytics: true });
  try {
    await measure(cookies)
  } finally {
    await setConsents(consentsBefore);
  }
}

async function measure(cookies: Record<Who, string>) {
  const machine = `${os.cpus()[0]?.model.trim()} · ${os.cpus().length} cœurs · ${Math.round(os.totalmem() / 1024 ** 3)} Go · ${os.platform()} ${os.release()}`;
  console.log(`Mesure « ${opts.label} » sur ${BASE}\n${machine}\n`);

  // 1. Chaque endpoint seul, appels l'un après l'autre (après 3 appels d'échauffement)
  const endpoints = [];
  for (const endpoint of ENDPOINTS) {
    for (let i = 0; i < 3; i++) await call(endpoint, cookies);
    const times: number[] = [];
    let errors = 0;
    for (let i = 0; i < CALLS; i++) {
      const r = await call(endpoint, cookies);
      times.push(r.ms);
      if (!r.ok) errors++;
    }
    times.sort((a, b) => a - b);
    const row = { name: endpoint.name, path: endpoint.path, p50: round(percentile(times, 50)), p95: round(percentile(times, 95)), max: round(times.at(-1)!), errors };
    endpoints.push(row);
    console.log(`${row.name.padEnd(42)} p50 ${String(row.p50).padStart(6)} ms   p95 ${String(row.p95).padStart(6)} ms${errors ? `   ${errors} erreurs` : ''}`);
    if (errors && endpoint.path.includes('recommendations')) console.log('  ↳ la reco (ou le mock) tourne-t-elle sur le port 8000 ? Les erreurs faussent la mesure.');
  }

  // 2. Charge : CLIENTS clients en parallèle pendant DURATION_S secondes, parcours mélangé, puis ressources du serveur
  const idle = await metrics(cookies.gérant, true);
  const loadStarted = performance.now();
  const loadTimes: number[] = [];
  let loadErrors = 0;
  const visitor = ENDPOINTS.filter((e) => e.who !== 'gérant');
  await Promise.all(Array.from({ length: CLIENTS }, async (_, c) => {
    let i = c;
    while (performance.now() - loadStarted < DURATION_S * 1000) {
      const r = await call(visitor[i++ % visitor.length], cookies);
      loadTimes.push(r.ms);
      if (!r.ok) loadErrors++;
    }
  }));
  const elapsedS = (performance.now() - loadStarted) / 1000;
  const busy = await metrics(cookies.gérant);
  if (busy === NO_METRICS) console.log('\n(ressources du serveur non mesurées : cette version du site n’a pas /api/admin/metrics)');
  loadTimes.sort((a, b) => a - b);
  const cpuS = (busy.cpuMicros.user + busy.cpuMicros.system - idle.cpuMicros.user - idle.cpuMicros.system) / 1e6;
  const load = {
    clients: CLIENTS, durationS: round(elapsedS), requests: loadTimes.length,
    requestsPerSecond: round(loadTimes.length / elapsedS),
    p50: round(percentile(loadTimes, 50)), p95: round(percentile(loadTimes, 95)), errors: loadErrors,
    cpuPercent: round((cpuS / elapsedS) * 100), // 100 % = un cœur occupé en continu
    rssMb: { idle: idle.memoryMb.rss, busy: busy.memoryMb.rss },
    eventLoopDelayP99Ms: busy.eventLoopDelayMs.p99,
  };
  console.log(`\nCharge : ${load.clients} clients, ${load.requests} requêtes en ${load.durationS} s → ${load.requestsPerSecond} req/s, `
    + `p50 ${load.p50} ms, p95 ${load.p95} ms, ${load.errors} erreurs`);
  console.log(`Serveur : CPU ${load.cpuPercent} %, mémoire ${load.rssMb.idle} → ${load.rssMb.busy} Mo, retard de boucle p99 ${load.eventLoopDelayP99Ms} ms`);

  const result = { label: opts.label, at: new Date().toISOString(), url: BASE, machine, calls: CALLS, endpoints, load };
  const dir = join(import.meta.dirname, 'results');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${opts.label}.json`), `${JSON.stringify(result, null, 2)}\n`);
  writeFileSync(join(dir, `${opts.label}.md`), markdown(result));
  console.log(`\nRésultats : perf/results/${opts.label}.json et .md`);
}

function markdown(r: { label: string; at: string; machine: string; calls: number; endpoints: { name: string; p50: number; p95: number; max: number; errors: number }[]; load: Record<string, unknown> & { rssMb: { idle: number; busy: number } } }) {
  return [
    `# Mesure « ${r.label} »`,
    '',
    `${new Date(r.at).toLocaleString('fr-FR')} · ${r.machine}`,
    '',
    `## Endpoints (${r.calls} appels chacun, l'un après l'autre)`,
    '',
    '| Endpoint | p50 | p95 | max | Erreurs |',
    '|---|---|---|---|---|',
    ...r.endpoints.map((e) => `| ${e.name} | ${e.p50} ms | ${e.p95} ms | ${e.max} ms | ${e.errors} |`),
    '',
    '## Charge et ressources du serveur',
    '',
    '| Clients | Requêtes/s | p50 | p95 | Erreurs | CPU | Mémoire (repos → charge) | Retard de boucle p99 |',
    '|---|---|---|---|---|---|---|---|',
    `| ${r.load.clients} | ${r.load.requestsPerSecond} | ${r.load.p50} ms | ${r.load.p95} ms | ${r.load.errors} | ${r.load.cpuPercent} % | ${r.load.rssMb.idle} → ${r.load.rssMb.busy} Mo | ${r.load.eventLoopDelayP99Ms} ms |`,
    '',
  ].join('\n');
}

await main();
