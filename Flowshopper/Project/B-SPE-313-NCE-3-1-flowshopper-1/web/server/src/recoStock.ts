// Ruptures de stock signalées à la reco (CONTRACT.md, section 6, « Stock en direct »).
// PUT {RECO_API_URL}/products/{productId}/availability, seulement quand le produit passe à 0 ou revient en stock.
import { config } from './config.ts';
import { query } from './db.ts';

const TIMEOUT_MS = 2000;

/** true si la reco a bien reçu l'information (colonne « Signalé à la reco » du back-office) */
export async function reportAvailability(productId: string, stock: number, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const delivered = await sendAvailability(productId, stock, fetchImpl);
  // Gardé pour la vue « Ventes et stock » (#31) : signalé à la reco ou pas, et quand. Jamais bloquant.
  await query(
    `INSERT INTO reco_availability_report (product_id, available, stock, delivered, reported_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (product_id) DO UPDATE
       SET available = EXCLUDED.available, stock = EXCLUDED.stock, delivered = EXCLUDED.delivered, reported_at = now()`,
    [productId, stock > 0, stock, delivered],
  ).catch(() => undefined);
  return delivered;
}

async function sendAvailability(productId: string, stock: number, fetchImpl: typeof fetch): Promise<boolean> {
  try {
    const response = await fetchImpl(`${config.recoApiUrl}/products/${encodeURIComponent(productId)}/availability`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ available: stock > 0, stock, updatedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    // Reco absente ou lente : la boutique continue, la reco filtre aussi les ruptures à l'affichage côté site
    return false;
  }
}

/**
 * Signale de nouveau à la reco les ruptures qu'elle n'a pas reçues (bouton du gérant, vue « Ventes et stock »).
 * S'arrête au premier échec : la reco est sans doute coupée.
 */
export async function reportMissingOutOfStock() {
  const { rows } = await query<{ id: string }>(
    `SELECT p.id FROM product p LEFT JOIN reco_availability_report r ON r.product_id = p.id
     WHERE p.stock = 0 AND (r.product_id IS NULL OR NOT r.delivered OR r.available) ORDER BY p.id`,
  );
  let delivered = 0;
  for (const { id } of rows) {
    if (!(await reportAvailability(id, 0))) break;
    delivered++;
  }
  return { delivered, total: rows.length };
}

/** Au démarrage : la reco reçoit l'état de tous les produits en rupture (contrat). S'arrête au premier échec. */
export async function reportOutOfStockAtStartup() {
  const { rows } = await query<{ id: string }>('SELECT id FROM product WHERE stock = 0 ORDER BY id');
  let sent = 0;
  for (const { id } of rows) {
    if (!(await reportAvailability(id, 0))) break;
    sent++;
  }
  if (rows.length) console.log(`Ruptures signalées à la reco : ${sent}/${rows.length}`);
}
