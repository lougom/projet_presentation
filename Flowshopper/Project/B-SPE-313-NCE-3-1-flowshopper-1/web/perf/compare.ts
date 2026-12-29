// Tableau avant / après (issue #38) à partir de deux mesures de perf/measure.ts.
//   npm run perf:compare -- avant apres   -> affiche le tableau et l'écrit dans perf/results/avant-vs-apres.md
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Result = {
  label: string; machine: string; at: string;
  endpoints: { name: string; p50: number; p95: number }[];
  load: { clients: number; requestsPerSecond: number; p50: number; p95: number; cpuPercent: number; rssMb: { busy: number }; eventLoopDelayP99Ms: number };
};

const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('Usage : npm run perf:compare -- <avant> <après>');
const dir = join(import.meta.dirname, 'results');
const read = (label: string) => JSON.parse(readFileSync(join(dir, `${label}.json`), 'utf8')) as Result;
const a = read(before);
const b = read(after);

// Gain en % : positif = plus rapide (ou moins de ressources) après. Un temps qui bouge de moins de 3 ms est du bruit
// de mesure (planification, autres programmes) : affiché « ≈ », pas en pourcentage.
const NOISE_MS = 3;
const gain = (x: number, y: number, higherIsBetter = false, ms = false) => {
  if (!x || !y) return '–'; // ressources non mesurées sur cette version
  if (ms && Math.abs(x - y) < NOISE_MS) return '≈';
  const pct = Math.round(((higherIsBetter ? y - x : x - y) / x) * 100);
  return `${pct > 0 ? '+' : ''}${pct} %`;
};

const lines = [
  `# Performance : ${a.label} → ${b.label}`,
  '',
  `- Avant : ${new Date(a.at).toLocaleString('fr-FR')} · ${a.machine}`,
  `- Après : ${new Date(b.at).toLocaleString('fr-FR')} · ${b.machine}`,
  '',
  'Gain : positif = plus rapide (ou moins gourmand) après ; « ≈ » = écart de moins de 3 ms, du bruit de mesure.',
  '',
  '| Endpoint | p50 avant | p50 après | p95 avant | p95 après | Gain (p95) |',
  '|---|---|---|---|---|---|',
  ...a.endpoints.map((e) => {
    const n = b.endpoints.find((x) => x.name === e.name);
    return `| ${e.name} | ${e.p50} ms | ${n?.p50 ?? '–'} ms | ${e.p95} ms | ${n?.p95 ?? '–'} ms | ${n ? gain(e.p95, n.p95, false, true) : '–'} |`;
  }),
  '',
  '| Charge et ressources | Avant | Après | Gain |',
  '|---|---|---|---|',
  `| Requêtes par seconde (${a.load.clients} → ${b.load.clients} clients) | ${a.load.requestsPerSecond} | ${b.load.requestsPerSecond} | ${gain(a.load.requestsPerSecond, b.load.requestsPerSecond, true)} |`,
  `| Temps de réponse sous charge, p95 | ${a.load.p95} ms | ${b.load.p95} ms | ${gain(a.load.p95, b.load.p95, false, true)} |`,
  `| CPU du serveur | ${a.load.cpuPercent} % | ${b.load.cpuPercent} % | ${gain(a.load.cpuPercent, b.load.cpuPercent)} |`,
  `| Mémoire sous charge | ${a.load.rssMb.busy} Mo | ${b.load.rssMb.busy} Mo | ${gain(a.load.rssMb.busy, b.load.rssMb.busy)} |`,
  `| Retard de boucle p99 | ${a.load.eventLoopDelayP99Ms} ms | ${b.load.eventLoopDelayP99Ms} ms | ${gain(a.load.eventLoopDelayP99Ms, b.load.eventLoopDelayP99Ms, false, true)} |`,
  '',
];
const out = lines.join('\n');
writeFileSync(join(dir, `${a.label}-vs-${b.label}.md`), out);
console.log(out);
