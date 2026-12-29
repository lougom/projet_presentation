// Le compte connecté (issue #6). Le villageois vient toujours de la session, jamais de l'URL.
import { Router } from 'express';
import { requireVillager } from '../auth.ts';
import { query } from '../db.ts';
import { config } from '../config.ts';
import { ApiError, badRequest, notFound } from '../errors.ts';
import { parsePagination } from '../pagination.ts';
import { suggestionsStale } from '../realtime/notify.ts';
import { forgetProfileAtReco, sendCurrentProfileToReco } from './preferences.ts';

export const meRouter = Router();

interface VillagerRow {
  id: string;
  display_name: string | null;
  source: 'history' | 'signup';
  declared_diets: string[];
  declared_allergens: string[];
  favorite_categories: string[];
  display_prefs: Record<string, unknown>;
  onboarding_done: boolean;
  order_count: number;
  last_order_at: Date | null;
}

// GET /api/me : qui est connecté (villageois ou équipe de Nook)
meRouter.get('/', async (req, res) => {
  const auth = req.auth;
  if (!auth) throw new ApiError(401, 'not_signed_in', 'Connexion requise');

  if (auth.kind === 'staff') {
    const { rows: [staff] } = await query<{ id: string; display_name: string; role: string }>(
      'SELECT id, display_name, role FROM staff WHERE id = $1', [auth.staffId],
    );
    res.json({ kind: 'staff', staff: { id: staff.id, displayName: staff.display_name, role: staff.role } });
    return;
  }

  const { rows: [v] } = await query<VillagerRow>(
    `SELECT v.*,
       (SELECT count(*)::int FROM customer_order o WHERE o.villager_id = v.id AND o.status = 'paid') AS order_count,
       (SELECT max(created_at) FROM customer_order o WHERE o.villager_id = v.id AND o.status = 'paid') AS last_order_at
     FROM villager v WHERE v.id = $1`,
    [auth.villagerId],
  );
  res.json({
    kind: 'villager',
    villager: {
      id: v.id,
      displayName: v.display_name,
      source: v.source,
      declaredDiets: v.declared_diets,
      declaredAllergens: v.declared_allergens,
      favoriteCategories: v.favorite_categories,
      displayPrefs: v.display_prefs,
      onboardingDone: v.onboarding_done,
      orderCount: v.order_count,
      lastOrderAt: v.last_order_at,
      consents: await consentsOf(v.id),
    },
  });
});

// Consentement courant par finalité : false tant que le villageois n'a rien accepté
async function consentsOf(villagerId: string) {
  const { rows } = await query<{ purpose: 'personalization' | 'analytics'; granted: boolean }>(
    'SELECT purpose, granted FROM current_consent WHERE villager_id = $1', [villagerId],
  );
  const consents = { personalization: false, analytics: false };
  for (const r of rows) consents[r.purpose] = r.granted;
  return consents;
}

// PUT /api/me/consents { "personalization": true, "analytics": false }
// Deux choix séparés. Chaque changement ajoute une ligne (preuve RGPD), la plus récente fait foi.
meRouter.put('/consents', requireVillager, async (req, res) => {
  const villagerId = req.auth!.kind === 'villager' ? req.auth!.villagerId : '';
  const body = req.body ?? {};
  for (const purpose of ['personalization', 'analytics'] as const) {
    if (typeof body[purpose] !== 'boolean') {
      throw badRequest('invalid_parameter', `${purpose} doit valoir true ou false`, { parameter: purpose });
    }
  }
  const current = await consentsOf(villagerId);
  for (const purpose of ['personalization', 'analytics'] as const) {
    if (current[purpose] !== body[purpose]) {
      await query(
        'INSERT INTO consent (villager_id, purpose, granted, policy_version) VALUES ($1, $2, $3, $4)',
        [villagerId, purpose, body[purpose], config.consentPolicyVersion],
      );
    }
  }

  // Effet immédiat (issue #21)
  if (current.personalization && !body.personalization) {
    // Ce qui attendait de partir vers la reco ne part plus ; la reco oublie le profil (contrat, section 6)
    await query(
      `UPDATE event SET status = 'rejected', reject_reason = 'consent_withdrawn', next_attempt_at = NULL
       WHERE villager_id = $1 AND purpose = 'personalization' AND status IN ('accepted', 'failed')`,
      [villagerId],
    );
    await forgetProfileAtReco(villagerId);
  }
  if (!current.personalization && body.personalization) await sendCurrentProfileToReco(villagerId);
  // Les suggestions affichées sont redemandées : personnalisées ou non selon le nouveau choix
  if (current.personalization !== body.personalization) {
    suggestionsStale(villagerId, ['trending', 'dont_forget', 'similar', 'for_you', 'cold_start'], 'preferences');
  }
  res.json(await consentsOf(villagerId));
});

// GET /api/me/orders?page=1&pageSize=10 : historique des commandes, les plus récentes d'abord
meRouter.get('/orders', requireVillager, async (req, res) => {
  const villagerId = req.auth!.kind === 'villager' ? req.auth!.villagerId : '';
  const { page, pageSize, offset } = parsePagination(req.query, 10);
  const [{ rows }, { rows: [{ total }] }] = await Promise.all([
    query<{
      id: string; order_number: number | null; source: string; status: string;
      total_bells: number | null; created_at: Date; product_count: number; item_count: number;
    }>(
      `SELECT o.id, o.order_number, o.source, o.status, o.total_bells, o.created_at,
         count(oi.product_id)::int AS product_count, coalesce(sum(oi.quantity), 0)::int AS item_count
       FROM customer_order o LEFT JOIN order_item oi ON oi.order_id = o.id
       WHERE o.villager_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $2 OFFSET $3`,
      [villagerId, pageSize, offset],
    ),
    query<{ total: number }>('SELECT count(*)::int AS total FROM customer_order WHERE villager_id = $1', [villagerId]),
  ]);
  res.json({
    items: rows.map((o) => ({
      id: o.id,
      number: o.order_number,
      source: o.source,
      status: o.status,
      totalBells: o.total_bells,
      createdAt: o.created_at,
      productCount: o.product_count,
      itemCount: o.item_count,
    })),
    total,
    page,
    pageSize,
  });
});

// GET /api/me/orders/O-000001 : détail d'une commande du villageois connecté
meRouter.get('/orders/:orderId', requireVillager, async (req, res) => {
  const villagerId = req.auth!.kind === 'villager' ? req.auth!.villagerId : '';
  const { rows: [order] } = await query<{
    id: string; order_number: number | null; source: string; status: string; total_bells: number | null; created_at: Date;
  }>(
    // Filtre sur le villageois connecté : la commande d'un autre renvoie 404, comme une commande inexistante
    'SELECT * FROM customer_order WHERE id = $1 AND villager_id = $2',
    [req.params.orderId, villagerId],
  );
  if (!order) throw notFound('order_not_found', `Commande ${req.params.orderId} introuvable`);
  const { rows: items } = await query<{
    product_id: string; name: string; quantity: number; unit_price_bells: number | null; price_bells: number;
  }>(
    `SELECT oi.product_id, p.name, oi.quantity, oi.unit_price_bells, p.price_bells
     FROM order_item oi JOIN product p ON p.id = oi.product_id
     WHERE oi.order_id = $1 ORDER BY p.name`,
    [order.id],
  );
  res.json({
    id: order.id,
    number: order.order_number,
    source: order.source,
    status: order.status,
    totalBells: order.total_bells,
    createdAt: order.created_at,
    items: items.map((i) => ({
      productId: i.product_id,
      name: i.name,
      quantity: i.quantity,
      // Prix payé pour les commandes du site ; null pour l'historique (prix d'époque inconnus)
      unitPriceBells: i.unit_price_bells,
      currentPriceBells: i.price_bells,
    })),
  });
});
