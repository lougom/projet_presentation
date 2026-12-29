// Santé de l'instrumentation (issue #30) : tous les événements du contrat arrivent-ils ? que deviennent-ils ?
// Complète « Recommandations et usage » (#26, routes/usage.ts), qui mesure l'usage lui-même. Détails : INSTRUMENTATION.md.
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';
import { EVENT_TYPES } from '../events/schema.ts';

export const instrumentationRouter = Router();
instrumentationRouter.use(requireStaff());

const PERIODS: Record<string, string> = { '24h': '24 hours', '7j': '7 days', '30j': '30 days' };
const FAILED_SHOWN = 50;

// GET /api/admin/instrumentation?period=7j (&simulated=include)
instrumentationRouter.get('/', async (req, res) => {
  const period = String(req.query.period ?? '7j');
  if (!PERIODS[period]) throw badRequest('invalid_parameter', `period vaut ${Object.keys(PERIODS).join(', ')}`, { parameter: 'period' });
  const simulated = req.query.simulated ?? 'exclude';
  if (simulated !== 'exclude' && simulated !== 'include') {
    throw badRequest('invalid_parameter', 'simulated vaut exclude ou include', { parameter: 'simulated' });
  }
  const sim = simulated === 'include' ? '' : 'AND NOT simulated';

  const [types, statuses, reasons, failed] = await Promise.all([
    // Événements reçus par type (refusés compris : un type qui n'arrive que refusé est aussi un branchement à corriger)
    query<{ type: string; kept: number; rejected: number; last_at: Date }>(
      `SELECT type,
         count(*) FILTER (WHERE status <> 'rejected')::int AS kept,
         count(*) FILTER (WHERE status = 'rejected')::int AS rejected,
         max(received_at) AS last_at
       FROM event WHERE received_at > now() - $1::interval ${sim}
       GROUP BY type`,
      [PERIODS[period]],
    ),
    query<{ status: string; count: number }>(
      `SELECT status, count(*)::int AS count FROM event WHERE received_at > now() - $1::interval ${sim} GROUP BY status`,
      [PERIODS[period]],
    ),
    query<{ reason: string; count: number }>(
      `SELECT reject_reason AS reason, count(*)::int AS count
       FROM event WHERE status = 'rejected' AND received_at > now() - $1::interval ${sim}
       GROUP BY reject_reason ORDER BY count DESC`,
      [PERIODS[period]],
    ),
    // Échecs : toujours listés, quelle que soit la période, tant qu'ils ne sont pas renvoyés
    query<{ id: string; type: string; attempts: number; last_error: string | null; received_at: Date; simulated: boolean; total: number }>(
      `SELECT id, type, attempts, last_error, received_at, simulated, count(*) OVER ()::int AS total
       FROM event WHERE status = 'failed' ${sim}
       ORDER BY received_at DESC LIMIT ${FAILED_SHOWN}`,
    ),
  ]);

  const byType = new Map(types.rows.map((r) => [r.type, r]));
  const counts = Object.fromEntries(statuses.rows.map((r) => [r.status, r.count]));
  res.set('Cache-Control', 'no-store');
  res.json({
    period,
    includeSimulated: simulated === 'include',
    // Tous les types du contrat, même jamais reçus : un 0 signale un événement pas (ou plus) branché
    eventTypes: EVENT_TYPES.map((type) => {
      const r = byType.get(type);
      return { type, kept: r?.kept ?? 0, rejected: r?.rejected ?? 0, lastAt: r?.last_at ?? null };
    }),
    pipeline: {
      accepted: counts.accepted ?? 0,
      sent: counts.sent ?? 0,
      rejected: counts.rejected ?? 0,
      failed: counts.failed ?? 0,
      rejectReasons: reasons.rows,
    },
    failed: {
      total: failed.rows[0]?.total ?? 0,
      events: failed.rows.map((r) => ({
        id: r.id, type: r.type, attempts: r.attempts, lastError: r.last_error, receivedAt: r.received_at, simulated: r.simulated,
      })),
    },
  });
});

// POST /api/admin/instrumentation/retry { "ids"?: [...] } (gérant) : renvoie à la reco les événements en échec.
// Ils repartent au prochain passage du forwarder, avec 5 nouveaux essais. Sans ids : tous les échecs.
instrumentationRouter.post('/retry', requireStaff('manager'), async (req, res) => {
  const ids = req.body?.ids;
  if (ids !== undefined && (!Array.isArray(ids) || ids.length > 1000 || ids.some((id) => typeof id !== 'string'))) {
    throw badRequest('invalid_parameter', 'ids est une liste d’identifiants (1000 au plus)', { parameter: 'ids' });
  }
  const { rows } = await query<{ id: string }>(
    `UPDATE event SET status = 'accepted', attempts = 0, last_error = NULL, next_attempt_at = now()
     WHERE status = 'failed' AND purpose = 'personalization' AND ($1::text[] IS NULL OR id = ANY($1))
     RETURNING id`,
    [ids ?? null],
  );
  res.json({ requeued: rows.length, ids: rows.map((r) => r.id) });
});
