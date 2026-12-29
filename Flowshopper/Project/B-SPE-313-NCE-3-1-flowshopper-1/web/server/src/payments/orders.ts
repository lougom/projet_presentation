// Commandes payées par Stripe (issue #17, PAYMENT.md).
// Règle d'or : une commande n'est confirmée (paid) que sur une preuve venant de Stripe, jamais sur le retour du navigateur.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type Stripe from 'stripe';
import { config } from '../config.ts';
import { isSimulatorAccount } from '../events/simulated.ts';
import { pool, query } from '../db.ts';
import { ApiError, badRequest } from '../errors.ts';
import { orderUpdated, saleRecorded, stockChanged } from '../realtime/notify.ts';
import { readCart } from '../routes/cart.ts';
import { isStripeUnavailable, paymentsEnabled, stripe } from './stripe.ts';

// Les prix sont en clochettes : en mode test, 1 clochette = 1 centime d'euro (PAYMENT.md)
const CURRENCY = 'eur';
// Montant minimum accepté par Stripe pour un paiement en euros
const MIN_TOTAL_BELLS = 50;
// La page de paiement expire au bout de 30 min (minimum imposé par Stripe) : la commande passe alors en cancelled
const CHECKOUT_TTL_S = 30 * 60 + 60;

type Db = pg.PoolClient;
type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

interface OrderRow {
  id: string; villager_id: string; status: OrderStatus; total_bells: number; stripe_checkout_session_id: string | null;
}

/** Ce qu'il faut annoncer une fois la transaction validée (temps réel, reco) */
export interface PaidOrder {
  orderId: string;
  villagerId: string;
  totalBells: number;
  items: { productId: string; quantity: number; unitPriceBells: number }[];
  stock: { productId: string; stock: number; before: number }[];
}

export const paymentUnavailable = () =>
  new ApiError(503, 'payment_unavailable', 'Le paiement est momentanément indisponible. Votre panier est gardé, réessayez dans quelques minutes.');

/** Crée la commande pending et la page de paiement Stripe à partir du panier. Renvoie l'adresse de la page. */
export async function startCheckout(villagerId: string) {
  const cart = await readCart(villagerId);
  if (cart.items.length === 0) throw badRequest('cart_empty', 'Votre panier est vide');
  if (cart.items.some((line) => !line.available)) {
    throw new ApiError(409, 'cart_unavailable_items', 'Certains produits ne sont plus disponibles en quantité suffisante : ajustez votre panier.');
  }
  if (cart.totalBells < MIN_TOTAL_BELLS) {
    throw badRequest('amount_too_small', `Le paiement en ligne demande au moins ${MIN_TOTAL_BELLS} clochettes`, { minimum: MIN_TOTAL_BELLS });
  }

  // 1. Commande pending avec les prix du moment (le prix payé ne bougera plus, même si le catalogue change)
  const orderId = `O-S-${randomUUID()}`;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO customer_order (id, villager_id, order_number, source, status, total_bells)
       VALUES ($1, $2, (SELECT coalesce(max(order_number), 0) + 1 FROM customer_order WHERE villager_id = $2), 'site', 'pending', $3)`,
      [orderId, villagerId, cart.totalBells],
    );
    for (const line of cart.items) {
      await client.query(
        'INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, $3, $4)',
        [orderId, line.product.id, line.quantity, line.product.priceBells],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  // 2. Page de paiement Stripe. Aucune donnée personnelle envoyée : ni nom, ni e-mail, ni identifiant V-xxxx.
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.create(
      {
        mode: 'payment',
        locale: 'fr',
        client_reference_id: orderId,
        metadata: { orderId },
        payment_intent_data: { metadata: { orderId } },
        line_items: cart.items.map((line) => ({
          quantity: line.quantity,
          price_data: {
            currency: CURRENCY,
            unit_amount: line.product.priceBells,
            product_data: { name: line.product.name },
          },
        })),
        success_url: `${config.publicUrl}/commande/${orderId}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${config.publicUrl}/commande/${orderId}?annule=1`,
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_TTL_S,
      },
      // Un double envoi de la même commande ne crée qu'une seule page de paiement
      { idempotencyKey: orderId },
    );
  } catch (error) {
    // Stripe en panne ou injoignable : la commande n'a jamais existé pour le villageois, son panier est intact
    await query('DELETE FROM customer_order WHERE id = $1', [orderId]);
    if (isStripeUnavailable(error)) {
      console.error(`Stripe indisponible (${(error as Error).name}) : ${(error as Error).message}`);
      throw paymentUnavailable();
    }
    throw error;
  }

  await query('UPDATE customer_order SET stripe_checkout_session_id = $2 WHERE id = $1', [orderId, session.id]);
  return { orderId, url: session.url! };
}

async function lockOrder(db: Db, orderId: string) {
  const { rows: [order] } = await db.query<OrderRow>(
    'SELECT id, villager_id, status, total_bells, stripe_checkout_session_id FROM customer_order WHERE id = $1 AND source = $2 FOR UPDATE',
    [orderId, 'site'],
  );
  return order;
}

/**
 * Paiement prouvé par Stripe : commande payée, stock décrémenté, panier vidé des produits achetés, événement
 * order_paid mis en file pour la reco. Ne fait rien si la commande est déjà payée : appelé par le webhook ET par la
 * vérification au retour du navigateur, le stock n'est décrémenté qu'une fois (verrou sur la ligne de la commande).
 */
export async function markPaid(db: Db, session: Stripe.Checkout.Session): Promise<PaidOrder | null> {
  const orderId = session.metadata?.orderId ?? session.client_reference_id;
  if (!orderId) return null;
  const order = await lockOrder(db, orderId);
  if (!order || order.stripe_checkout_session_id !== session.id) {
    console.error(`Paiement Stripe ${session.id} sans commande correspondante (${orderId})`);
    return null;
  }
  if (order.status === 'paid') return null;
  if (session.amount_total !== order.total_bells) {
    // Impossible sans bug : c'est le serveur qui a fixé le montant. Gardé pour l'enquête, la commande reste payée.
    console.error(`Montant Stripe ${session.amount_total} ≠ commande ${order.total_bells} (${orderId})`);
  }

  await db.query("UPDATE customer_order SET status = 'paid', paid_at = now() WHERE id = $1", [orderId]);
  const { rows: items } = await db.query<{ product_id: string; quantity: number; unit_price_bells: number }>(
    'SELECT product_id, quantity, unit_price_bells FROM order_item WHERE order_id = $1 ORDER BY product_id',
    [orderId],
  );

  const stock: PaidOrder['stock'] = [];
  for (const item of items) {
    // Jamais sous 0 : une survente (deux paiements du dernier exemplaire en même temps) est signalée, pas bloquée
    const { rows: [row] } = await db.query<{ stock: number; before: number }>(
      `WITH old AS (SELECT stock FROM product WHERE id = $1 FOR UPDATE)
       UPDATE product p SET stock = GREATEST(p.stock - $2, 0), updated_at = now() FROM old WHERE p.id = $1
       RETURNING p.stock, old.stock AS before`,
      [item.product_id, item.quantity],
    );
    if (row.before < item.quantity) console.error(`Survente : ${item.product_id}, ${item.quantity} payés pour ${row.before} en stock (${orderId})`);
    stock.push({ productId: item.product_id, stock: row.stock, before: row.before });
  }

  await db.query('DELETE FROM cart_item WHERE villager_id = $1 AND product_id = ANY($2)', [
    order.villager_id, items.map((i) => i.product_id),
  ]);

  // Événement order_paid pour la reco (contrat, section 4) : sans consentement personalization, il part sans villageois
  const { rows: [consent] } = await db.query<{ granted: boolean }>(
    "SELECT granted FROM current_consent WHERE villager_id = $1 AND purpose = 'personalization'",
    [order.villager_id],
  );
  const paidItems = items.map((i) => ({ productId: i.product_id, quantity: i.quantity, unitPriceBells: i.unit_price_bells }));
  await db.query(
    `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status, next_attempt_at)
     VALUES ($1, 'order_paid', 'personalization', $2, 'server', now(), $3, $4, 'accepted', now())`,
    [
      randomUUID(), consent?.granted ? order.villager_id : null,
      JSON.stringify({ orderId, items: paidItems, totalBells: order.total_bells }),
      isSimulatorAccount(order.villager_id), // achat d'un compte du simulateur (#30)
    ],
  );

  return { orderId, villagerId: order.villager_id, totalBells: order.total_bells, items: paidItems, stock };
}

/** Paiement abandonné (page expirée) ou refusé : la commande pending est fermée, le stock n'a jamais bougé */
export async function closeOrder(db: Db, orderId: string | null | undefined, status: 'failed' | 'cancelled') {
  if (!orderId) return null;
  const { rows: [row] } = await db.query<{ villager_id: string }>(
    "UPDATE customer_order SET status = $2 WHERE id = $1 AND source = 'site' AND status = 'pending' RETURNING villager_id",
    [orderId, status],
  );
  return row ? { orderId, villagerId: row.villager_id, status } : null;
}

/** Après la transaction : back-office, page de confirmation et stock en direct (#8), ruptures à la reco */
export function announcePaid(paid: PaidOrder) {
  orderUpdated(paid.villagerId, paid.orderId, 'paid');
  saleRecorded(paid.orderId, paid.items.map(({ productId, quantity }) => ({ productId, quantity })), paid.totalBells);
  for (const s of paid.stock) void stockChanged(s.productId, s.stock, s.before);
}

export function announceClosed(closed: { orderId: string; villagerId: string; status: 'failed' | 'cancelled' }) {
  orderUpdated(closed.villagerId, closed.orderId, closed.status);
}

export async function inTransaction<T>(work: (db: Db) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Demande directement à Stripe où en est le paiement d'une commande pending. Sert quand le webhook n'est pas
 * (encore) arrivé : au retour sur la page de confirmation, et toutes les 10 min pour les commandes oubliées.
 */
export async function syncWithStripe(orderId: string): Promise<OrderStatus | null> {
  const { rows: [order] } = await query<OrderRow>(
    "SELECT id, villager_id, status, total_bells, stripe_checkout_session_id FROM customer_order WHERE id = $1 AND source = 'site'",
    [orderId],
  );
  if (!order) return null;
  // Sans clé Stripe (démo, CI) : seul le webhook peut confirmer la commande
  if (order.status !== 'pending' || !order.stripe_checkout_session_id || !paymentsEnabled()) return order.status;

  const session = await stripe().checkout.sessions.retrieve(order.stripe_checkout_session_id);
  if (session.payment_status === 'paid') {
    const paid = await inTransaction((db) => markPaid(db, session));
    if (paid) announcePaid(paid);
    return 'paid';
  }
  if (session.status === 'expired') {
    const closed = await inTransaction((db) => closeOrder(db, orderId, 'cancelled'));
    if (closed) announceClosed(closed);
    return 'cancelled';
  }
  return 'pending';
}

/** Le villageois revient de Stripe par « Retour » : on ferme la page de paiement pour qu'elle ne soit plus payable */
export async function cancelCheckout(orderId: string) {
  const { rows: [order] } = await query<OrderRow>(
    "SELECT id, villager_id, status, total_bells, stripe_checkout_session_id FROM customer_order WHERE id = $1 AND source = 'site'",
    [orderId],
  );
  if (!order || order.status !== 'pending') return order?.status ?? null;
  if (order.stripe_checkout_session_id && paymentsEnabled()) {
    try {
      await stripe().checkout.sessions.expire(order.stripe_checkout_session_id);
    } catch {
      // Déjà payée entre-temps, ou Stripe injoignable : on relit l'état réel plutôt que d'annuler à l'aveugle
      return syncWithStripe(orderId).catch(() => 'pending' as const);
    }
  }
  const closed = await inTransaction((db) => closeOrder(db, orderId, 'cancelled'));
  if (closed) announceClosed(closed);
  return 'cancelled';
}

const RECONCILE_EVERY_MS = 10 * 60 * 1000;

/** Toutes les 10 min : les commandes pending de plus de 5 min sont vérifiées auprès de Stripe (webhook perdu) */
export async function reconcilePending() {
  const { rows } = await query<{ id: string }>(
    `SELECT id FROM customer_order
     WHERE source = 'site' AND status = 'pending' AND stripe_checkout_session_id IS NOT NULL
       AND created_at < now() - interval '5 minutes'
     ORDER BY created_at LIMIT 50`,
  );
  for (const { id } of rows) {
    try {
      await syncWithStripe(id);
    } catch (error) {
      console.error(`Vérification Stripe de ${id} impossible : ${(error as Error).message}`);
      break; // Stripe en panne : on réessaiera au prochain passage
    }
  }
}

export function startPaymentReconciler() {
  const timer = setInterval(() => void reconcilePending(), RECONCILE_EVERY_MS);
  timer.unref();
  void reconcilePending();
  return () => clearInterval(timer);
}
