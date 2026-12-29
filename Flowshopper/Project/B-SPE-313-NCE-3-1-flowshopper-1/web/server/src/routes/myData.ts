// « Mes données » (issue #29) : tout ce que la boutique sait du villageois connecté, et son effacement.
import { Router } from 'express';
import { requireVillager, SESSION_COOKIE } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';
import { eraseVillager } from '../privacy/erasure.ts';

export const myDataRouter = Router();
myDataRouter.use(requireVillager);

const EVENTS_SHOWN = 200;
const villagerOf = (req: { auth?: { kind: string; villagerId?: string } }) => req.auth!.villagerId!;

async function collect(villagerId: string) {
  const [villager, consents, cart, orders, events, eventCount] = await Promise.all([
    query<{ id: string; display_name: string | null; source: string; declared_diets: string[]; declared_allergens: string[]; favorite_categories: string[]; display_prefs: object; onboarding_done: boolean; created_at: Date }>(
      'SELECT id, display_name, source, declared_diets, declared_allergens, favorite_categories, display_prefs, onboarding_done, created_at FROM villager WHERE id = $1',
      [villagerId],
    ),
    query<{ purpose: string; granted: boolean; policy_version: string; created_at: Date }>(
      'SELECT purpose, granted, policy_version, created_at FROM consent WHERE villager_id = $1 ORDER BY created_at DESC, id DESC', [villagerId],
    ),
    query<{ product_id: string; quantity: number; added_from: string; added_at: Date }>(
      'SELECT product_id, quantity, added_from, added_at FROM cart_item WHERE villager_id = $1 ORDER BY added_at', [villagerId],
    ),
    query<{ count: number; last: Date | null }>(
      "SELECT count(*)::int AS count, max(created_at) AS last FROM customer_order WHERE villager_id = $1 AND (source = 'history' OR status = 'paid')",
      [villagerId],
    ),
    query<{ type: string; purpose: string; occurred_at: Date; status: string; payload: object }>(
      'SELECT type, purpose, occurred_at, status, payload FROM event WHERE villager_id = $1 ORDER BY occurred_at DESC LIMIT $2',
      [villagerId, EVENTS_SHOWN],
    ),
    query<{ count: number }>('SELECT count(*)::int AS count FROM event WHERE villager_id = $1', [villagerId]),
  ]);
  const v = villager.rows[0];
  return {
    exportedAt: new Date().toISOString(),
    profile: { id: v.id, displayName: v.display_name, source: v.source, createdAt: v.created_at, onboardingDone: v.onboarding_done },
    preferences: { diets: v.declared_diets, allergens: v.declared_allergens, favoriteCategories: v.favorite_categories, display: v.display_prefs },
    consents: consents.rows.map((c) => ({ purpose: c.purpose, granted: c.granted, policyVersion: c.policy_version, at: c.created_at })),
    cart: cart.rows.map((c) => ({ productId: c.product_id, quantity: c.quantity, addedFrom: c.added_from, addedAt: c.added_at })),
    orders: { count: orders.rows[0].count, last: orders.rows[0].last },
    events: {
      total: eventCount.rows[0].count,
      shown: events.rows.length,
      items: events.rows.map((e) => ({ type: e.type, purpose: e.purpose, occurredAt: e.occurred_at, status: e.status, payload: e.payload })),
    },
  };
}

// GET /api/me/data (?download=1 : fichier JSON à garder)
myDataRouter.get('/', async (req, res) => {
  const data = await collect(villagerOf(req));
  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="flowshopper-${data.profile.id}.json"`);
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
});

// DELETE /api/me/data { "confirm": true } : efface tout, côté site puis côté reco
myDataRouter.delete('/', async (req, res) => {
  // Garde-fou : un appel sans confirmation explicite n'efface rien
  if (req.body?.confirm !== true) {
    throw badRequest('confirmation_required', 'Confirmez l’effacement avec { "confirm": true }', { parameter: 'confirm' });
  }
  const villagerId = villagerOf(req);
  const recoConfirmed = await eraseVillager(villagerId);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ villagerId, erased: true, recoConfirmed });
});
