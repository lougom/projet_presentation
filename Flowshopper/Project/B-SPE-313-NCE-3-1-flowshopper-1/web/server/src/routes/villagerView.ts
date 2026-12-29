// Back-office · ce que la reco reçoit sur un villageois (issue #32, PRIVACY.md section 4).
// Réservé au gérant. Le villageois n'apparaît que sous son pseudonyme : ni identifiant V-xxxx, ni nom,
// ni numéro de commande (qui permettrait de le retrouver dans le fichier de l'île).
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest, notFound } from '../errors.ts';
import { isSimulatorAccount } from '../events/simulated.ts';
import { PSEUDONYM_PATTERN, pseudonymOf, villagerIdOf } from '../privacy/pseudonym.ts';

export const villagerViewRouter = Router();
villagerViewRouter.use(requireStaff('manager'));

const LIST_SIZE = 20;
const EVENTS_SHOWN = 100;
const ORDERS_SHOWN = 20;

// Champs d'un événement montrés au gérant : ce qui sert à la reco, jamais d'identifiant
const PAYLOAD_FIELDS = ['productId', 'source', 'query', 'resultCount', 'feature', 'position', 'quantity', 'page', 'name', 'addedFrom', 'totalBells'];
const summarize = (payload: Record<string, unknown>) =>
  Object.fromEntries(PAYLOAD_FIELDS.filter((k) => payload[k] !== undefined).map((k) => [k, payload[k]]));

// GET /api/admin/villagers (?pseudonym=P-…) : les villageois actifs le plus récemment, ou celui cherché
villagerViewRouter.get('/', async (req, res) => {
  const wanted = req.query.pseudonym;
  if (wanted !== undefined && (typeof wanted !== 'string' || !PSEUDONYM_PATTERN.test(wanted.trim().toUpperCase()))) {
    throw badRequest('invalid_parameter', 'pseudonym a la forme P-1A2B3C4D5E', { parameter: 'pseudonym' });
  }
  const only = wanted ? await villagerIdOf(String(wanted).trim().toUpperCase()) : null;
  if (wanted && !only) {
    res.json({ items: [] });
    return;
  }
  const { rows } = await query<{ id: string; source: string; last_at: Date | null; events: number; orders: number }>(
    `SELECT v.id, v.source, greatest(e.last_at, o.last_at) AS last_at, coalesce(e.events, 0) AS events, coalesce(o.orders, 0) AS orders
     FROM villager v
     LEFT JOIN (SELECT villager_id, max(received_at) AS last_at, count(*)::int AS events FROM event GROUP BY villager_id) e ON e.villager_id = v.id
     LEFT JOIN (SELECT villager_id, max(paid_at) AS last_at, count(*)::int AS orders FROM customer_order WHERE status = 'paid' GROUP BY villager_id) o
       ON o.villager_id = v.id
     WHERE ($1::text IS NULL OR v.id = $1)
     ORDER BY greatest(e.last_at, o.last_at) DESC NULLS LAST, v.id
     LIMIT ${LIST_SIZE}`,
    [only],
  );
  res.set('Cache-Control', 'no-store');
  res.json({
    items: rows.map((r) => ({
      pseudonym: pseudonymOf(r.id), source: r.source, simulated: isSimulatorAccount(r.id),
      lastActivityAt: r.last_at, events: r.events, orders: r.orders,
    })),
  });
});

// GET /api/admin/villagers/:pseudonym : achats, événements, préférences déclarées, consentements
villagerViewRouter.get('/:pseudonym', async (req, res) => {
  const pseudonym = req.params.pseudonym.toUpperCase();
  const villagerId = await villagerIdOf(pseudonym);
  if (!villagerId) throw notFound('villager_not_found', `Aucun villageois sous le pseudonyme ${pseudonym}`);

  const [villager, consents, orders, orderCount, events, eventCounts] = await Promise.all([
    query<{ source: string; declared_diets: string[]; declared_allergens: string[]; favorite_categories: string[] }>(
      'SELECT source, declared_diets, declared_allergens, favorite_categories FROM villager WHERE id = $1', [villagerId],
    ),
    query<{ purpose: string; granted: boolean; policy_version: string; created_at: Date }>(
      'SELECT purpose, granted, policy_version, created_at FROM consent WHERE villager_id = $1 ORDER BY created_at DESC, id DESC',
      [villagerId],
    ),
    query<{ paid_at: Date; source: string; total_bells: number | null; items: { productId: string; name: string; quantity: number }[] }>(
      `SELECT o.paid_at, o.source, o.total_bells,
              json_agg(json_build_object('productId', oi.product_id, 'name', p.name, 'quantity', oi.quantity) ORDER BY p.name) AS items
       FROM customer_order o JOIN order_item oi ON oi.order_id = o.id JOIN product p ON p.id = oi.product_id
       WHERE o.villager_id = $1 AND o.status = 'paid'
       GROUP BY o.id ORDER BY o.paid_at DESC LIMIT ${ORDERS_SHOWN}`,
      [villagerId],
    ),
    query<{ count: number }>(`SELECT count(*)::int AS count FROM customer_order WHERE villager_id = $1 AND status = 'paid'`, [villagerId]),
    query<{ type: string; purpose: string; status: string; reject_reason: string | null; received_at: Date; simulated: boolean; payload: Record<string, unknown> }>(
      `SELECT type, purpose, status, reject_reason, received_at, simulated, payload
       FROM event WHERE villager_id = $1 ORDER BY received_at DESC LIMIT ${EVENTS_SHOWN}`,
      [villagerId],
    ),
    query<{ purpose: string; status: string; count: number }>(
      'SELECT purpose, status, count(*)::int AS count FROM event WHERE villager_id = $1 GROUP BY purpose, status',
      [villagerId],
    ),
  ]);
  const v = villager.rows[0];
  const current = (purpose: string) => consents.rows.find((c) => c.purpose === purpose)?.granted ?? false;
  const personalization = current('personalization');
  const count = (purpose: string, status: string) =>
    eventCounts.rows.find((r) => r.purpose === purpose && r.status === status)?.count ?? 0;

  res.set('Cache-Control', 'no-store');
  res.json({
    pseudonym,
    source: v.source,
    simulated: isSimulatorAccount(villagerId),
    // Ce qui part vers la reco (CONTRACT.md sections 4, 5 et 6)
    reco: {
      // Profil déclaré envoyé seulement avec le consentement « personnalisation »
      profileShared: personalization,
      // Historique de l'île : la reco le lit dans data/ ; boutique en ligne : événements order_paid
      historyKnown: v.source === 'history',
      eventsSent: count('personalization', 'sent'),
      eventsPending: count('personalization', 'accepted'),
      eventsFailed: count('personalization', 'failed'),
    },
    consents: {
      personalization,
      analytics: current('analytics'),
      history: consents.rows.map((c) => ({ purpose: c.purpose, granted: c.granted, policyVersion: c.policy_version, at: c.created_at })),
    },
    preferences: { diets: v.declared_diets, allergens: v.declared_allergens, favoriteCategories: v.favorite_categories },
    purchases: {
      count: orderCount.rows[0].count,
      latest: orders.rows.map((o) => ({ paidAt: o.paid_at, source: o.source, totalBells: o.total_bells, items: o.items })),
    },
    events: {
      byStatus: eventCounts.rows,
      latest: events.rows.map((e) => ({
        type: e.type, purpose: e.purpose, status: e.status, reason: e.reject_reason, receivedAt: e.received_at,
        simulated: e.simulated, toReco: e.purpose === 'personalization', payload: summarize(e.payload ?? {}),
      })),
    },
  });
});
