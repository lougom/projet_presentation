// Recommandations et usage de la boutique (issue #26) : quelles suggestions servent, quelles fonctions personne n'utilise.
// Calculé sur les événements de statistique (finalité analytics, CONTRACT.md section 4) ; indicateurs : INSTRUMENTATION.md.
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';

export const usageRouter = Router();
usageRouter.use(requireStaff());

// Les 5 features de recommandation du contrat, et les fonctions de la boutique suivies par feature_used
export const FEATURES = ['trending', 'dont_forget', 'similar', 'for_you', 'cold_start'] as const;
export const SHOP_FEATURES = ['usual_cart_reorder', 'compare', 'filters', 'display_settings', 'suggestion_count', 'preferences_edit'] as const;
const PERIODS: Record<string, string> = { '24h': '24 hours', '7j': '7 days', '30j': '30 days' };

// GET /api/admin/usage?period=7j (&simulated=include pour compter aussi le trafic simulé)
usageRouter.get('/', async (req, res) => {
  const period = String(req.query.period ?? '7j');
  if (!PERIODS[period]) throw badRequest('invalid_parameter', `period vaut ${Object.keys(PERIODS).join(', ')}`, { parameter: 'period' });
  const simulated = req.query.simulated ?? 'exclude';
  if (simulated !== 'exclude' && simulated !== 'include') {
    throw badRequest('invalid_parameter', 'simulated vaut exclude ou include', { parameter: 'simulated' });
  }
  const include = simulated === 'include';
  // Événements gardés (acceptés, puis envoyés), sur la période, sans le trafic simulé par défaut
  const kept = `status IN ('accepted', 'sent')${include ? '' : ' AND NOT simulated'}`;
  const recent = `${kept} AND received_at > now() - $1::interval`;

  const [{ rows: recos }, { rows: uses }] = await Promise.all([
    query<{ feature: string; lists: number; shown: number; clicked: number; added: number; dismissed: number }>(
      `SELECT payload->>'feature' AS feature,
         count(*) FILTER (WHERE type = 'recommendation_shown')::int AS lists,
         coalesce(sum(jsonb_array_length(payload->'productIds')) FILTER (WHERE type = 'recommendation_shown'), 0)::int AS shown,
         count(*) FILTER (WHERE type = 'recommendation_clicked')::int AS clicked,
         count(*) FILTER (WHERE type = 'recommendation_added')::int AS added,
         count(*) FILTER (WHERE type = 'recommendation_dismissed_stat')::int AS dismissed
       FROM event
       WHERE ${recent} AND type IN ('recommendation_shown', 'recommendation_clicked', 'recommendation_added', 'recommendation_dismissed_stat')
       GROUP BY 1`,
      [PERIODS[period]],
    ),
    // « Découverte » : premier usage de la fonction par ce villageois, pendant la période
    query<{ name: string; uses: number; villagers: number; discovered: number }>(
      `WITH used AS (
         SELECT payload->>'name' AS name, villager_id, received_at FROM event WHERE ${kept} AND type = 'feature_used'
       ), first_use AS (
         SELECT name, villager_id, min(received_at) AS first_at FROM used GROUP BY 1, 2
       )
       SELECT u.name,
         count(*) FILTER (WHERE u.received_at > now() - $1::interval)::int AS uses,
         count(DISTINCT u.villager_id) FILTER (WHERE u.received_at > now() - $1::interval)::int AS villagers,
         (SELECT count(*)::int FROM first_use f WHERE f.name = u.name AND f.first_at > now() - $1::interval) AS discovered
       FROM used u GROUP BY u.name`,
      [PERIODS[period]],
    ),
  ]);

  const byFeature = new Map(recos.map((r) => [r.feature, r]));
  const byName = new Map(uses.map((u) => [u.name, u]));
  res.json({
    period,
    includeSimulated: include,
    recommendations: FEATURES.map((feature) => {
      const r = byFeature.get(feature);
      return { feature, lists: r?.lists ?? 0, shown: r?.shown ?? 0, clicked: r?.clicked ?? 0, added: r?.added ?? 0, dismissed: r?.dismissed ?? 0 };
    }),
    features: SHOP_FEATURES.map((name) => {
      const u = byName.get(name);
      return { name, uses: u?.uses ?? 0, villagers: u?.villagers ?? 0, discovered: u?.discovered ?? 0 };
    }),
  });
});
