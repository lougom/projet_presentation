// Comptes de test du simulateur (V-S0001…, CONTRACT.md section 6) : créés s'ils manquent,
// avec une commande passée pour Gulliver (« Refaire mon panier habituel »).
// Seul accès direct à la base : il n'existe pas de route d'inscription pour ces identifiants.
// Tout le reste passe par l'API, comme un navigateur.
import pg from 'pg'
import { PROFILES, accountsOf } from './profiles.ts'

export async function ensureAccounts(databaseUrl: string) {
  const ids = Object.values(PROFILES).flatMap(accountsOf)
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 })
  try {
    const { rowCount } = await pool.query(
      `INSERT INTO villager (id, display_name, source)
       SELECT id, 'Villageois simulé', 'signup' FROM unnest($1::text[]) AS id
       ON CONFLICT (id) DO NOTHING`,
      [ids],
    )
    // Gulliver refait son panier habituel : ses comptes ont une commande payée, la dernière semaine
    await pool.query(
      `INSERT INTO customer_order (id, villager_id, source, status, total_bells, created_at)
       SELECT 'O-SIM-' || id, id, 'site', 'paid', 0, now() - interval '7 days' FROM unnest($1::text[]) AS id
       ON CONFLICT (id) DO NOTHING`,
      [accountsOf(PROFILES.gulliver)],
    )
    await pool.query(
      `INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells)
       SELECT 'O-SIM-' || v.id, p.id, 1, p.price_bells
       FROM unnest($1::text[]) AS v(id)
       CROSS JOIN LATERAL (SELECT id, price_bells FROM product WHERE stock > 0 ORDER BY md5(id || v.id) LIMIT 15) p
       WHERE NOT EXISTS (SELECT 1 FROM order_item oi WHERE oi.order_id = 'O-SIM-' || v.id)`,
      [accountsOf(PROFILES.gulliver)],
    )
    return { total: ids.length, created: rowCount ?? 0 }
  } finally {
    await pool.end()
  }
}
