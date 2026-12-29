// Paiement du panier (issue #17, PAYMENT.md). Le villageois vient de la session, jamais de l'URL.
import { Router } from 'express';
import { requireVillager } from '../auth.ts';
import { query } from '../db.ts';
import { notFound } from '../errors.ts';
import { cancelCheckout, paymentUnavailable, startCheckout, syncWithStripe } from '../payments/orders.ts';
import { isStripeUnavailable, paymentsEnabled } from '../payments/stripe.ts';

export const checkoutRouter = Router();
checkoutRouter.use(requireVillager);

const villagerOf = (req: { auth?: { kind: string; villagerId?: string } }) => req.auth!.villagerId!;

// Commande du villageois connecté uniquement : celle d'un autre renvoie 404, comme une commande inexistante (pas d'IDOR)
async function ownOrder(orderId: string, villagerId: string) {
  const { rows: [order] } = await query<{ id: string }>(
    "SELECT id FROM customer_order WHERE id = $1 AND villager_id = $2 AND source = 'site'",
    [orderId, villagerId],
  );
  if (!order) throw notFound('order_not_found', `Commande ${orderId} introuvable`);
}

// POST /api/checkout → { orderId, url } : adresse de la page de paiement Stripe
checkoutRouter.post('/', async (req, res) => {
  if (!paymentsEnabled()) throw paymentUnavailable();
  res.status(201).json(await startCheckout(villagerOf(req)));
});

// POST /api/checkout/O-S-…/sync → { orderId, status } : où en est le paiement, demandé à Stripe si le webhook tarde
checkoutRouter.post('/:orderId/sync', async (req, res) => {
  await ownOrder(req.params.orderId, villagerOf(req));
  try {
    res.json({ orderId: req.params.orderId, status: await syncWithStripe(req.params.orderId) });
  } catch (error) {
    if (isStripeUnavailable(error)) throw paymentUnavailable();
    throw error;
  }
});

// POST /api/checkout/O-S-…/cancel → { orderId, status } : retour depuis Stripe sans payer
checkoutRouter.post('/:orderId/cancel', async (req, res) => {
  await ownOrder(req.params.orderId, villagerOf(req));
  res.json({ orderId: req.params.orderId, status: await cancelCheckout(req.params.orderId) });
});
