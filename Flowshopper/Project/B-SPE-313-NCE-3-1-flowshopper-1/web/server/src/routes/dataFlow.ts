// Back-office · flux de données vers la reco (issue #33) : événements envoyés, rejetés (avec la raison), échoués.
// Réservé au gérant, comme le canal temps réel backoffice.events (CONTRACT.md section 7).
// Villageois sous pseudonyme seulement (PRIVACY.md section 4).
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';
import { pseudonymOf } from '../privacy/pseudonym.ts';

export const dataFlowRouter = Router();
dataFlowRouter.use(requireStaff('manager'));

const STATUSES = ['sent', 'rejected', 'failed'] as const;
type FlowStatus = (typeof STATUSES)[number];
const SHOWN = 30;
const WINDOW = '24 hours';

// GET /api/admin/data-flow?status=rejected (&simulated=include)
dataFlowRouter.get('/', async (req, res) => {
  const status = (req.query.status ?? 'rejected') as FlowStatus;
  if (!STATUSES.includes(status)) throw badRequest('invalid_parameter', `status vaut ${STATUSES.join(', ')}`, { parameter: 'status' });
  const simulated = req.query.simulated ?? 'exclude';
  if (simulated !== 'exclude' && simulated !== 'include') {
    throw badRequest('invalid_parameter', 'simulated vaut exclude ou include', { parameter: 'simulated' });
  }
  const sim = simulated === 'include' ? '' : 'AND NOT simulated';

  const [counts, lines] = await Promise.all([
    query<{ status: string; count: number }>(
      `SELECT status, count(*)::int AS count FROM event
       WHERE status IN ('sent', 'rejected', 'failed') AND received_at > now() - $1::interval ${sim}
       GROUP BY status`,
      [WINDOW],
    ),
    query<{
      id: string; type: string; purpose: string; villager_id: string | null; received_at: Date; forwarded_at: Date | null;
      reject_reason: string | null; attempts: number; last_error: string | null; simulated: boolean; payload: unknown;
    }>(
      `SELECT id, type, purpose, villager_id, received_at, forwarded_at, reject_reason, attempts, last_error, simulated, payload
       FROM event WHERE status = $1 ${sim}
       ORDER BY coalesce(forwarded_at, received_at) DESC LIMIT ${SHOWN}`,
      [status],
    ),
  ]);

  const byStatus = Object.fromEntries(counts.rows.map((r) => [r.status, r.count]));
  res.set('Cache-Control', 'no-store');
  res.json({
    status,
    includeSimulated: simulated === 'include',
    last24h: { sent: byStatus.sent ?? 0, rejected: byStatus.rejected ?? 0, failed: byStatus.failed ?? 0 },
    events: lines.rows.map((e) => ({
      id: e.id,
      type: e.type,
      purpose: e.purpose,
      pseudonym: pseudonymOf(e.villager_id),
      receivedAt: e.received_at,
      sentAt: e.forwarded_at,
      reason: e.reject_reason,
      attempts: e.attempts,
      lastError: e.last_error,
      simulated: e.simulated,
      // Un rejet « hors contrat » : on montre les champs reçus, pour voir ce qui manque ou ce qui est en trop
      fields: e.payload && typeof e.payload === 'object' ? Object.keys(e.payload).sort() : [],
    })),
  });
});
