// Webhook Stripe (issue #17) : seule source qui confirme un paiement. Branché AVANT express.json() dans app.ts,
// car la signature se vérifie sur le corps brut, octet pour octet.
import type { Request, Response } from 'express';
import type Stripe from 'stripe';
import { config } from '../config.ts';
import { ApiError } from '../errors.ts';
import { announceClosed, announcePaid, closeOrder, inTransaction, markPaid, paymentUnavailable, type PaidOrder } from './orders.ts';
import { verifyWebhook } from './stripe.ts';

type Outcome = { paid?: PaidOrder | null; closed?: Awaited<ReturnType<typeof closeOrder>> };

// POST /api/payments/webhook
export async function stripeWebhook(req: Request, res: Response) {
  if (!config.stripeWebhookSecret) throw paymentUnavailable();
  const signature = req.headers['stripe-signature'];
  let event: Stripe.Event;
  try {
    if (typeof signature !== 'string' || !Buffer.isBuffer(req.body)) throw new Error('signature absente');
    event = verifyWebhook(req.body, signature);
  } catch {
    // Signature absente ou fausse : ce n'est pas Stripe qui parle. Rien n'est lu ni enregistré.
    throw new ApiError(400, 'invalid_signature', 'Signature Stripe invalide');
  }

  // Tout dans une transaction : l'id de l'événement est enregistré EN MÊME TEMPS que son effet.
  // Reçu deux fois (Stripe renvoie tant qu'il n'a pas eu de 2xx) : la 2e fois, l'insertion ne fait rien et on s'arrête.
  // En cas d'erreur, rien n'est gardé : Stripe renverra l'événement plus tard.
  const outcome = await inTransaction<Outcome | 'duplicate'>(async (db) => {
    const { rowCount } = await db.query(
      'INSERT INTO payment_webhook_event (id, type) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
      [event.id, event.type],
    );
    if (rowCount === 0) return 'duplicate';

    let result: Outcome = {};
    const session = event.data.object as Stripe.Checkout.Session;
    switch (event.type) {
      case 'checkout.session.completed':
        // Carte : payé tout de suite. Moyens de paiement différés : on attend async_payment_succeeded.
        if (session.payment_status === 'paid') result = { paid: await markPaid(db, session) };
        break;
      case 'checkout.session.async_payment_succeeded':
        result = { paid: await markPaid(db, session) };
        break;
      case 'checkout.session.async_payment_failed':
        result = { closed: await closeOrder(db, session.metadata?.orderId, 'failed') };
        break;
      case 'checkout.session.expired':
        // Page de paiement abandonnée (30 min) ou fermée par « Retour » : rien n'a été payé
        result = { closed: await closeOrder(db, session.metadata?.orderId, 'cancelled') };
        break;
      default:
        // Les autres événements (carte refusée pendant la saisie…) sont gardés mais ne changent rien :
        // le villageois peut réessayer sur la même page de paiement tant qu'elle n'a pas expiré.
        break;
    }
    await db.query('UPDATE payment_webhook_event SET processed_at = now() WHERE id = $1', [event.id]);
    return result;
  });

  if (outcome === 'duplicate') {
    res.json({ received: true, duplicate: true });
    return;
  }
  if (outcome.paid) announcePaid(outcome.paid);
  if (outcome.closed) announceClosed(outcome.closed);
  res.json({ received: true });
}
