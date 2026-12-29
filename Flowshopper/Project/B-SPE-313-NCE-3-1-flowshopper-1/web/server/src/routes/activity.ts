// Activité en direct du back-office (issue #27) : ce qui se passe sur la boutique ces 15 dernières minutes.
// Le trafic du simulateur est exclu par défaut (événements marqués simulated, CONTRACT.md section 4).
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';

export const activityRouter = Router();
activityRouter.use(requireStaff());

const WINDOW_MINUTES = 15;

// GET /api/admin/activity (&simulated=include pour compter aussi le trafic simulé)
activityRouter.get('/', async (req, res) => {
  const simulated = req.query.simulated ?? 'exclude';
  if (simulated !== 'exclude' && simulated !== 'include') {
    throw badRequest('invalid_parameter', 'simulated vaut exclude ou include', { parameter: 'simulated' });
  }
  const include = simulated === 'include';
  // Seulement les événements gardés (acceptés, puis envoyés à la reco), pas les rejets
  const recent = `status IN ('accepted', 'sent') AND received_at > now() - make_interval(mins => ${WINDOW_MINUTES})`;
  const shown = include ? recent : `${recent} AND NOT simulated`;

  const [{ rows: [totals] }, { rows: byType }, { rows: [hidden] }] = await Promise.all([
    query<{ events: number; sessions: number; villagers: number }>(
      `SELECT count(*)::int AS events, count(DISTINCT session_id)::int AS sessions, count(DISTINCT villager_id)::int AS villagers
       FROM event WHERE ${shown}`,
    ),
    query<{ type: string; count: number }>(
      `SELECT type, count(*)::int AS count FROM event WHERE ${shown} GROUP BY type ORDER BY count DESC, type`,
    ),
    query<{ events: number; sessions: number }>(
      `SELECT count(*)::int AS events, count(DISTINCT session_id)::int AS sessions FROM event WHERE ${recent} AND simulated`,
    ),
  ]);
  res.json({ windowMinutes: WINDOW_MINUTES, includeSimulated: include, ...totals, byType, simulated: hidden });
});
