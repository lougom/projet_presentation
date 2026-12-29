// Vue « Ventes et stock » du back-office (issue #31) : ce qui se vend, ce qui manque, ce que la reco sait des ruptures.
// Ventes = commandes payées (historique de l'île et boutique en ligne). Mise à jour en direct côté client
// (canaux backoffice.sales et backoffice.stock, CONTRACT.md section 7).
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';
import { LOW_STOCK } from '../stockLevels.ts';
import { reportMissingOutOfStock } from '../recoStock.ts';

export const salesRouter = Router();
salesRouter.use(requireStaff());

const PERIODS: Record<string, { interval: string; bucket: 'day' | 'week' | 'month' }> = {
  '7j': { interval: '7 days', bucket: 'day' },
  '30j': { interval: '30 days', bucket: 'day' },
  '12m': { interval: '12 months', bucket: 'month' },
};
const RANKED = 10;

type ProductSales = { id: string; name: string; category: string; stock: number; units: number; bells: number };
type SalesAggregate = {
  byProduct: Map<string, { units: number; bells: number }>;
  series: { bucket: Date; units: number; orders: number }[];
  totals: { orders: number; units: number; bells: number; siteOrders: number };
};

// Performance (issue #38) : les agrégats de ventes parcourent toutes les lignes de commande de la période
// (420 000 sur 12 mois). Ils sont gardés en cache, vidé à chaque vente ou changement de stock (le direct reste exact)
// et au plus tard après CACHE_MS (pour que la fenêtre « 7 derniers jours » avance).
const CACHE_MS = 60_000;
const cache = new Map<string, { at: number; value: Promise<SalesAggregate> }>();
export function invalidateSalesCache() {
  cache.clear();
}

function salesAggregate(period: string): Promise<SalesAggregate> {
  const hit = cache.get(period);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = computeSales(PERIODS[period]).catch((error) => {
    cache.delete(period); // une erreur n'est jamais gardée
    throw error;
  });
  cache.set(period, { at: Date.now(), value });
  return value;
}

// Deux passages sur les commandes au lieu de quatre : par produit (meilleures, moins bonnes ventes, totaux)
// et par jour ou par mois (courbe, nombre de commandes). Historique : prix d'époque inconnus, estimés au prix actuel.
async function computeSales(p: (typeof PERIODS)[string]): Promise<SalesAggregate> {
  const [byProduct, series] = await Promise.all([
    query<{ product_id: string; units: number; bells: number }>(
      `SELECT oi.product_id, sum(oi.quantity)::int AS units,
              sum(oi.quantity * coalesce(oi.unit_price_bells, p.price_bells))::int AS bells
       FROM order_item oi
       JOIN customer_order o ON o.id = oi.order_id
       JOIN product p ON p.id = oi.product_id
       WHERE o.status = 'paid' AND o.paid_at > now() - $1::interval
       GROUP BY oi.product_id`,
      [p.interval],
    ),
    // Une valeur par jour (7 et 30 jours) ou par mois (12 mois), les périodes vides à 0
    query<{ bucket: Date; units: number; orders: number; site_orders: number }>(
      `WITH per_order AS (
         SELECT date_trunc($2, o.paid_at) AS bucket, o.source, sum(oi.quantity)::int AS units
         FROM customer_order o JOIN order_item oi ON oi.order_id = o.id
         WHERE o.status = 'paid' AND o.paid_at > now() - $1::interval
         GROUP BY o.id
       ),
       buckets AS (
         SELECT generate_series(date_trunc($2, now() - $1::interval), date_trunc($2, now()), ('1 ' || $2)::interval) AS bucket
       )
       SELECT b.bucket, coalesce(sum(po.units), 0)::int AS units, count(po.bucket)::int AS orders,
              count(po.bucket) FILTER (WHERE po.source = 'site')::int AS site_orders
       FROM buckets b LEFT JOIN per_order po ON po.bucket = b.bucket
       GROUP BY b.bucket ORDER BY b.bucket`,
      [p.interval, p.bucket],
    ),
  ]);
  const totals = { orders: 0, units: 0, bells: 0, siteOrders: 0 };
  for (const r of byProduct.rows) {
    totals.units += r.units;
    totals.bells += r.bells;
  }
  for (const r of series.rows) {
    totals.orders += r.orders;
    totals.siteOrders += r.site_orders;
  }
  return {
    byProduct: new Map(byProduct.rows.map((r) => [r.product_id, { units: r.units, bells: r.bells }])),
    series: series.rows.map((r) => ({ bucket: r.bucket, units: r.units, orders: r.orders })),
    totals,
  };
}

// GET /api/admin/sales?period=12m
salesRouter.get('/', async (req, res) => {
  const period = String(req.query.period ?? '12m');
  if (!Object.hasOwn(PERIODS, period)) {
    throw badRequest('invalid_parameter', `period vaut ${Object.keys(PERIODS).join(', ')}`, { parameter: 'period' });
  }

  const [sales, products, levels, alerts] = await Promise.all([
    salesAggregate(period),
    query<{ id: string; name: string; category: string; stock: number }>('SELECT id, name, category, stock FROM product'),
    query<{ out: number; low: number; ok: number }>(
      `SELECT count(*) FILTER (WHERE stock = 0)::int AS out,
              count(*) FILTER (WHERE stock BETWEEN 1 AND $1)::int AS low,
              count(*) FILTER (WHERE stock > $1)::int AS ok
       FROM product`,
      [LOW_STOCK],
    ),
    // Alertes : ruptures et stocks bas, avec ce que la reco en sait
    query<{ id: string; name: string; category: string; stock: number; reco: 'delivered' | 'failed' | 'stale' | 'never'; reported_at: Date | null }>(
      `SELECT p.id, p.name, p.category, p.stock,
              CASE
                WHEN p.stock > 0 THEN NULL
                WHEN r.product_id IS NULL THEN 'never'
                WHEN r.available THEN 'stale'
                WHEN r.delivered THEN 'delivered'
                ELSE 'failed'
              END AS reco,
              r.reported_at
       FROM product p LEFT JOIN reco_availability_report r ON r.product_id = p.id
       WHERE p.stock <= $1
       ORDER BY p.stock, p.name`,
      [LOW_STOCK],
    ),
  ]);

  // Classement fait ici, sur les ~900 produits : stock et noms toujours à jour, ventes en cache
  const ranked: ProductSales[] = products.rows.map((p) => ({ ...p, ...(sales.byProduct.get(p.id) ?? { units: 0, bells: 0 }) }));
  const byIdAsc = (a: ProductSales, b: ProductSales) => (a.id < b.id ? -1 : 1);
  const best = [...ranked].sort((a, b) => b.units - a.units || b.bells - a.bells || byIdAsc(a, b)).slice(0, RANKED);
  // Moins bonnes ventes : parmi les produits disponibles (une rupture ne se vend pas, ce n'est pas un mauvais produit)
  const worst = ranked
    .filter((p) => p.stock > 0)
    .sort((a, b) => a.units - b.units || a.bells - b.bells || byIdAsc(a, b))
    .slice(0, RANKED);
  const p = PERIODS[period];

  res.set('Cache-Control', 'no-store');
  res.json({
    period,
    bucket: p.bucket,
    lowStockThreshold: LOW_STOCK,
    totals: sales.totals,
    series: sales.series,
    best,
    worst,
    stock: {
      levels: levels.rows[0],
      alerts: alerts.rows.map((r) => ({
        id: r.id, name: r.name, category: r.category, stock: r.stock,
        // Ruptures seulement : la reco a-t-elle reçu « available: false » ?
        reco: r.reco ?? undefined, reportedAt: r.reported_at,
      })),
    },
  });
});

// POST /api/admin/sales/report-out-of-stock (gérant) : renvoie à la reco les ruptures qu'elle n'a pas reçues
salesRouter.post('/report-out-of-stock', requireStaff('manager'), async (_req, res) => {
  res.json(await reportMissingOutOfStock());
});
