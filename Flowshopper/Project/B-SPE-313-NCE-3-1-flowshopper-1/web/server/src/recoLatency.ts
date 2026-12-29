// Temps de réponse de l'API reco (issue #10, CONTRACT.md section 5 « Temps de réponse »).
// Appelle chaque route plusieurs fois et sort un tableau Markdown à coller dans le contrat.
//   cd web && npm run reco:latency            -> 100 appels par route, RECO_API_URL (http://localhost:8000)
//   npm run reco:latency -- 300               -> 300 appels par route
import { config } from './config.ts';

const VILLAGER = 'V-0042';
const ROUTES = [
  ['Populaire', '/reco/popular?k=20'],
  ['Habituels', `/reco/usual?villager_id=${VILLAGER}&k=20`],
  ["N'oubliez pas", `/reco/buy-again?villager_id=${VILLAGER}&k=20`],
  ['Similaires', '/reco/similar?product_id=FS-0001&k=20'],
  ['Choisi pour vous', `/reco/for-you?villager_id=${VILLAGER}&k=20`],
  ['Démarrage', '/reco/cold-start?allergens=milk&favorite_categories=Food&k=20'],
] as const;

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];

async function measure(path: string, calls: number) {
  const times: number[] = [];
  const statuses = new Map<number, number>();
  await fetch(new URL(path, config.recoApiUrl)).catch(() => null); // échauffement, non compté
  for (let i = 0; i < calls; i++) {
    const started = performance.now();
    let status = 0;
    try {
      const res = await fetch(new URL(path, config.recoApiUrl), { signal: AbortSignal.timeout(config.recoTimeoutMs) });
      await res.arrayBuffer();
      status = res.status;
    } catch {
      status = 0; // délai dépassé ou API injoignable
    }
    times.push(performance.now() - started);
    statuses.set(status, (statuses.get(status) ?? 0) + 1);
  }
  times.sort((a, b) => a - b);
  return { p50: percentile(times, 50), p95: percentile(times, 95), max: times.at(-1)!, statuses };
}

export async function latencyReport(calls: number) {
  const lines = [
    `Mesuré le ${new Date().toLocaleDateString('fr-FR')}, ${calls} appels par route, contre ${config.recoApiUrl} (k=20, appels l'un après l'autre).`,
    '',
    '| Liste | Route | p50 | p95 | max | Réponses |',
    '|---|---|---|---|---|---|',
  ];
  for (const [label, path] of ROUTES) {
    const r = await measure(path, calls);
    const statuses = [...r.statuses].map(([code, n]) => `${n} × ${code === 0 ? 'délai/erreur réseau' : code}`).join(', ');
    lines.push(`| ${label} | \`${path.split('?')[0]}\` | ${r.p50.toFixed(0)} ms | ${r.p95.toFixed(0)} ms | ${r.max.toFixed(0)} ms | ${statuses} |`);
  }
  return lines.join('\n');
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const calls = Number(process.argv[2] ?? 100);
  if (!Number.isInteger(calls) || calls < 1) throw new Error('Nombre d’appels invalide');
  console.log(await latencyReport(calls));
}
