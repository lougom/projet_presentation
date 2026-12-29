// Messages temps réel envoyés par le reste du serveur (CONTRACT.md section 7).
// Les autres issues (paiement, reco, back-office) appellent ces fonctions au lieu de publish() directement,
// pour que le contenu des messages reste au même endroit que le contrat.
import { query } from '../db.ts';
import { reportAvailability } from '../recoStock.ts';
import { invalidateSalesCache } from '../routes/sales.ts';
import { LOW_STOCK } from '../stockLevels.ts';
import { publish } from './hub.ts';

/**
 * Stock d'un produit modifié (back-office, commande payée…). `before` : stock d'avant, pour savoir si le produit
 * vient de passer en rupture ou de revenir en stock : seuls ces changements d'état sont signalés à la reco.
 */
export async function stockChanged(productId: string, stock: number, before?: number) {
  publish('stock', 'stock.updated', { productId, stock, available: stock > 0 });
  // Alerte « stock bas » (issue #41) : seulement quand le produit passe sous le seuil, pas à chaque vente ensuite
  const becameLow = stock > 0 && stock <= LOW_STOCK && (before === undefined || before > LOW_STOCK);
  if (becameLow) publish('backoffice.stock', 'stock.alert', { productId, name: await nameOf(productId), stock, level: 'low' });
  const stateChanged = before === undefined ? stock === 0 : (before > 0) !== (stock > 0);
  if (!stateChanged) return;
  const reportedToReco = await reportAvailability(productId, stock);
  if (stock === 0) {
    publish('backoffice.stock', 'stock.alert', { productId, name: await nameOf(productId), stock, level: 'out', reportedToReco });
  }
}

async function nameOf(productId: string) {
  const { rows } = await query<{ name: string }>('SELECT name FROM product WHERE id = $1', [productId]).catch(() => ({ rows: [] }));
  return rows[0]?.name ?? productId;
}

/** Statut d'une commande changé par le webhook Stripe : seul son villageois le reçoit */
export function orderUpdated(villagerId: string, orderId: string, status: 'paid' | 'failed' | 'cancelled') {
  publish('orders', 'order.updated', { orderId, status }, { villagerId });
}

/** Les suggestions d'un villageois sont à redemander à l'API */
export function suggestionsStale(villagerId: string, features: string[], reason: 'stock' | 'cart' | 'preferences') {
  publish('suggestions', 'suggestions.stale', { features, reason }, { villagerId });
}

/** Vente enregistrée (back-office : pas de villageois, seulement la commande) */
export function saleRecorded(orderId: string, items: { productId: string; quantity: number }[], totalBells: number) {
  invalidateSalesCache(); // avant l'annonce : la vue qui recharge voit déjà la vente
  publish('backoffice.sales', 'sale.recorded', { orderId, items, totalBells });
}

// Vue « Flux de données » : au plus un résumé par seconde, quel que soit le nombre de lots reçus
type EventLine = { id: string; type: string; status: 'accepted' | 'rejected'; reason?: string; simulated?: boolean };
const SUMMARY_INTERVAL_MS = 1000;
const LAST_MAX = 20;
// simulated : dont combien viennent du simulateur de trafic (issue #27), pour les filtrer
let pending: { accepted: number; rejected: number; failed: number; simulated: number; last: EventLine[] } | null = null;
let timer: NodeJS.Timeout | null = null;

export function eventsReceived(lines: EventLine[], failed = 0) {
  pending ??= { accepted: 0, rejected: 0, failed: 0, simulated: 0, last: [] };
  for (const line of lines) {
    pending[line.status]++;
    if (line.simulated) pending.simulated++;
  }
  pending.failed += failed;
  pending.last = [...lines, ...pending.last].slice(0, LAST_MAX);
  timer ??= setTimeout(() => {
    if (pending) publish('backoffice.events', 'events.summary', pending);
    pending = null;
    timer = null;
  }, SUMMARY_INTERVAL_MS);
  timer.unref();
}
