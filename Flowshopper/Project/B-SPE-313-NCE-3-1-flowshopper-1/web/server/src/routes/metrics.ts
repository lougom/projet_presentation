// Ressources du serveur (issue #38, ARCHITECTURE.md section « Performance ») : mémoire, CPU, boucle d'événements, base.
// Lu par l'outil de mesure (web/perf/measure.ts) avant et après une charge. Équipe de Nook seulement.
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { pool } from '../db.ts';

export const metricsRouter = Router();
metricsRouter.use(requireStaff());

// Retard de la boucle d'événements : si le serveur calcule trop, toutes les requêtes attendent
const loopDelay = monitorEventLoopDelay({ resolution: 10 });
loopDelay.enable();

// GET /api/admin/metrics (?reset=1 remet à zéro le retard de boucle mesuré)
metricsRouter.get('/', (req, res) => {
  const memory = process.memoryUsage();
  const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;
  const body = {
    at: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: { rss: mb(memory.rss), heapUsed: mb(memory.heapUsed), heapTotal: mb(memory.heapTotal) },
    // Temps CPU cumulé du processus (µs) : la différence entre deux lectures, divisée par le temps écoulé, donne le % CPU
    cpuMicros: process.cpuUsage(),
    eventLoopDelayMs: {
      p50: Math.round(loopDelay.percentile(50) / 1e4) / 100,
      p99: Math.round(loopDelay.percentile(99) / 1e4) / 100,
      max: Math.round(loopDelay.max / 1e4) / 100,
    },
    db: { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount },
  };
  if (req.query.reset === '1') loopDelay.reset();
  res.set('Cache-Control', 'no-store');
  res.json(body);
});
