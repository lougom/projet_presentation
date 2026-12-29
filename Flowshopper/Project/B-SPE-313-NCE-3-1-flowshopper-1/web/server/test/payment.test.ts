// Paiement Stripe (issue #17, PAYMENT.md). Base migrée et seedée requise.
// Stripe n'est jamais appelé : un faux client remplace l'API, et les webhooks sont signés comme le fait Stripe.
import Stripe from 'stripe';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool, query } from '../src/db.ts';
import { reconcilePending } from '../src/payments/orders.ts';
import { setStripeClient, type StripeClient } from '../src/payments/stripe.ts';

const app = createApp();
const VILLAGER = 'V-0042';
const OTHER = 'V-0043';
const P1 = 'FS-0005';
const P2 = 'FS-0006';
const WEBHOOK_SECRET = 'whsec_test_flowshopper';

// Faux Stripe : garde les pages de paiement créées et répond comme l'API
type FakeSession = { id: string; url: string; status: 'open' | 'complete' | 'expired'; payment_status: 'unpaid' | 'paid'; amount_total: number; metadata: { orderId: string }; client_reference_id: string };
let sessions: Map<string, FakeSession>;
let created: Stripe.Checkout.SessionCreateParams[];
let stripeDown = false;
const fake = {
  checkout: {
    sessions: {
      create: async (params: Stripe.Checkout.SessionCreateParams) => {
        if (stripeDown) throw new Stripe.errors.StripeConnectionError({ message: 'connect ECONNREFUSED' });
        created.push(params);
        const id = `cs_test_${sessions.size + 1}_${Date.now()}`;
        const amount = (params.line_items ?? []).reduce((sum, l) => sum + (l.price_data!.unit_amount ?? 0) * (l.quantity ?? 0), 0);
        const session: FakeSession = {
          id, url: `https://checkout.stripe.com/c/pay/${id}`, status: 'open', payment_status: 'unpaid',
          amount_total: amount, metadata: { orderId: params.metadata!.orderId as string }, client_reference_id: params.client_reference_id!,
        };
        sessions.set(id, session);
        return session;
      },
      retrieve: async (id: string) => {
        if (stripeDown) throw new Stripe.errors.StripeConnectionError({ message: 'connect ECONNREFUSED' });
        return sessions.get(id)!;
      },
      expire: async (id: string) => {
        const s = sessions.get(id)!;
        if (s.status !== 'open') throw new Stripe.errors.StripeInvalidRequestError({ message: 'not open' });
        s.status = 'expired';
        return s;
      },
    },
  },
} as unknown as StripeClient;

const signer = new Stripe('sk_test_unused');
let eventCount = 0;
function webhook(type: string, session: FakeSession, id = `evt_test_${++eventCount}_${Date.now()}`) {
  const payload = JSON.stringify({ id, object: 'event', type, data: { object: { object: 'checkout.session', ...session } } });
  const signature = signer.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  return request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').set('Stripe-Signature', signature).send(payload);
}

async function signIn(villagerId = VILLAGER) {
  const agent = request.agent(app);
  await agent.post('/api/auth/villager').send({ villagerId }).expect(200);
  return agent;
}

const stockOf = async (id: string) => (await query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [id])).rows[0].stock;
const orderOf = async (id: string) => (await query<{ status: string; paid_at: Date | null; total_bells: number }>('SELECT status, paid_at, total_bells FROM customer_order WHERE id = $1', [id])).rows[0];

let initialStock: Record<string, number>;

beforeAll(async () => {
  config.stripeWebhookSecret = WEBHOOK_SECRET;
  setStripeClient(fake);
  initialStock = { [P1]: await stockOf(P1), [P2]: await stockOf(P2) };
});

beforeEach(async () => {
  sessions = new Map();
  created = [];
  stripeDown = false;
  await query('UPDATE product SET stock = 20 WHERE id = ANY($1)', [[P1, P2]]);
  await query('DELETE FROM cart_item WHERE villager_id = ANY($1)', [[VILLAGER, OTHER]]);
  await query("DELETE FROM customer_order WHERE villager_id = ANY($1) AND source = 'site'", [[VILLAGER, OTHER]]);
});

afterAll(async () => {
  for (const [id, stock] of Object.entries(initialStock)) await query('UPDATE product SET stock = $2 WHERE id = $1', [id, stock]);
  await query("DELETE FROM customer_order WHERE villager_id = ANY($1) AND source = 'site'", [[VILLAGER, OTHER]]);
  await query("DELETE FROM event WHERE type = 'order_paid'");
  await query("DELETE FROM payment_webhook_event WHERE id LIKE 'evt_test_%'");
  setStripeClient(null);
  await pool.end();
});

// Panier de V-0042 : 2 × P1 + 1 × P2, puis paiement démarré
async function checkout() {
  const agent = await signIn();
  await agent.put(`/api/me/cart/items/${P1}`).send({ quantity: 2 }).expect(200);
  await agent.put(`/api/me/cart/items/${P2}`).send({ quantity: 1 }).expect(200);
  const res = await agent.post('/api/checkout').expect(201);
  const session = [...sessions.values()].at(-1)!;
  return { agent, orderId: res.body.orderId as string, url: res.body.url as string, session };
}

describe('POST /api/checkout', () => {
  it('demande une connexion', async () => {
    expect((await request(app).post('/api/checkout')).status).toBe(401);
  });

  it('refuse un panier vide', async () => {
    const agent = await signIn();
    const res = await agent.post('/api/checkout');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('cart_empty');
  });

  it('crée une commande pending aux prix du moment et une page de paiement Stripe, sans donnée personnelle', async () => {
    const { orderId, url, session } = await checkout();
    expect(orderId).toMatch(/^O-S-[0-9a-f-]{36}$/);
    expect(url).toBe(session.url);

    const order = await orderOf(orderId);
    expect(order.status).toBe('pending');
    expect(order.paid_at).toBeNull();
    const { rows: [prices] } = await query<{ total: number }>(
      'SELECT sum(price_bells * CASE id WHEN $1 THEN 2 ELSE 1 END)::int AS total FROM product WHERE id = ANY($2)', [P1, [P1, P2]],
    );
    expect(order.total_bells).toBe(prices.total);
    expect(session.amount_total).toBe(prices.total);

    const params = created[0];
    expect(params.metadata).toEqual({ orderId });
    expect(params.success_url).toContain(`/commande/${orderId}`);
    expect(JSON.stringify(params)).not.toContain(VILLAGER); // ni identifiant, ni e-mail envoyés à Stripe
    expect(params.customer_email).toBeUndefined();
    // Rien n'est décrémenté avant la preuve de paiement
    expect(await stockOf(P1)).toBe(20);
  });

  it('refuse un panier avec un produit devenu indisponible', async () => {
    const agent = await signIn();
    await agent.put(`/api/me/cart/items/${P1}`).send({ quantity: 5 }).expect(200);
    await query('UPDATE product SET stock = 2 WHERE id = $1', [P1]);
    const res = await agent.post('/api/checkout');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('cart_unavailable_items');
  });

  it('Stripe indisponible : 503 clair, aucune commande créée, panier gardé', async () => {
    const agent = await signIn();
    await agent.put(`/api/me/cart/items/${P1}`).send({ quantity: 2 }).expect(200);
    stripeDown = true;
    const res = await agent.post('/api/checkout');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('payment_unavailable');
    const { rows } = await query("SELECT id FROM customer_order WHERE villager_id = $1 AND source = 'site'", [VILLAGER]);
    expect(rows).toHaveLength(0);
    expect((await agent.get('/api/me/cart')).body.items).toHaveLength(1);
  });
});

describe('POST /api/payments/webhook', () => {
  it('refuse une signature fausse ou absente, sans rien enregistrer', async () => {
    const { session, orderId } = await checkout();
    session.payment_status = 'paid';
    const payload = JSON.stringify({ id: 'evt_forged', type: 'checkout.session.completed', data: { object: session } });
    const forged = new Stripe('sk_test_unused').webhooks.generateTestHeaderString({ payload, secret: 'whsec_pirate' });
    const res = await request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').set('Stripe-Signature', forged).send(payload);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('invalid_signature');
    expect((await request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').send(payload)).status).toBe(400);
    expect((await orderOf(orderId)).status).toBe('pending');
    expect((await query("SELECT id FROM payment_webhook_event WHERE id = 'evt_forged'")).rows).toHaveLength(0);
  });

  it('paiement réussi : commande payée, stock décrémenté, panier vidé, order_paid en file pour la reco', async () => {
    const { session, orderId, agent } = await checkout();
    session.status = 'complete';
    session.payment_status = 'paid';
    expect((await webhook('checkout.session.completed', session)).status).toBe(200);

    const order = await orderOf(orderId);
    expect(order.status).toBe('paid');
    expect(order.paid_at).not.toBeNull();
    expect(await stockOf(P1)).toBe(18);
    expect(await stockOf(P2)).toBe(19);
    expect((await agent.get('/api/me/cart')).body.items).toHaveLength(0);

    const { rows: [event] } = await query<{ villager_id: string | null; payload: { orderId: string; items: unknown[] }; status: string }>(
      "SELECT villager_id, payload, status FROM event WHERE type = 'order_paid' AND payload->>'orderId' = $1", [orderId],
    );
    expect(event.status).toBe('accepted');
    expect(event.payload.items).toHaveLength(2);
    expect(event.villager_id).toBeNull(); // pas de consentement personalization : envoyé sans villageois (contrat)
  });

  it('le même webhook rejoué deux fois ne décrémente le stock qu’une fois', async () => {
    const { session, orderId } = await checkout();
    session.payment_status = 'paid';
    const id = `evt_test_replay_${Date.now()}`;
    const first = await webhook('checkout.session.completed', session, id);
    const second = await webhook('checkout.session.completed', session, id);
    expect(first.body).toEqual({ received: true });
    expect(second.status).toBe(200);
    expect(second.body).toEqual({ received: true, duplicate: true });
    expect(await stockOf(P1)).toBe(18);
    expect(await stockOf(P2)).toBe(19);
    expect((await orderOf(orderId)).status).toBe('paid');
    const { rows } = await query("SELECT id FROM event WHERE type = 'order_paid' AND payload->>'orderId' = $1", [orderId]);
    expect(rows).toHaveLength(1);
  });

  it('deux webhooks différents pour le même paiement (completed puis async_succeeded) : un seul décrément', async () => {
    const { session } = await checkout();
    session.payment_status = 'paid';
    await webhook('checkout.session.completed', session).expect(200);
    await webhook('checkout.session.async_payment_succeeded', session).expect(200);
    expect(await stockOf(P1)).toBe(18);
  });

  it('page de paiement abandonnée (expired) : commande annulée, stock intact', async () => {
    const { session, orderId } = await checkout();
    session.status = 'expired';
    await webhook('checkout.session.expired', session).expect(200);
    expect((await orderOf(orderId)).status).toBe('cancelled');
    expect(await stockOf(P1)).toBe(20);
  });

  it('paiement différé refusé : commande failed, stock intact', async () => {
    const { session, orderId } = await checkout();
    await webhook('checkout.session.async_payment_failed', session).expect(200);
    expect((await orderOf(orderId)).status).toBe('failed');
    expect(await stockOf(P1)).toBe(20);
  });

  it('carte refusée pendant la saisie : rien ne change, la page reste payable', async () => {
    const { session, orderId } = await checkout();
    await webhook('payment_intent.payment_failed', session).expect(200);
    expect((await orderOf(orderId)).status).toBe('pending');
  });

  it("une commande déjà payée n'est pas annulée par un expired arrivé en retard", async () => {
    const { session, orderId } = await checkout();
    session.payment_status = 'paid';
    await webhook('checkout.session.completed', session).expect(200);
    await webhook('checkout.session.expired', session).expect(200);
    expect((await orderOf(orderId)).status).toBe('paid');
  });
});

describe('webhook jamais reçu', () => {
  it('au retour sur le site, le serveur demande à Stripe et confirme la commande', async () => {
    const { session, orderId, agent } = await checkout();
    session.payment_status = 'paid';
    const res = await agent.post(`/api/checkout/${orderId}/sync`).expect(200);
    expect(res.body).toEqual({ orderId, status: 'paid' });
    expect(await stockOf(P1)).toBe(18);
    // Le webhook finit par arriver : pas de second décrément
    await webhook('checkout.session.completed', session).expect(200);
    expect(await stockOf(P1)).toBe(18);
  });

  it('la vérification périodique rattrape les commandes oubliées', async () => {
    const { session, orderId } = await checkout();
    session.payment_status = 'paid';
    await query("UPDATE customer_order SET created_at = now() - interval '10 minutes' WHERE id = $1", [orderId]);
    await reconcilePending();
    expect((await orderOf(orderId)).status).toBe('paid');
  });

  it('Stripe injoignable pendant la vérification : 503, la commande reste pending', async () => {
    const { orderId, agent } = await checkout();
    stripeDown = true;
    expect((await agent.post(`/api/checkout/${orderId}/sync`)).status).toBe(503);
    expect((await orderOf(orderId)).status).toBe('pending');
  });
});

describe('retour sans payer et accès', () => {
  it('« Retour » depuis Stripe : la page de paiement est fermée et la commande annulée', async () => {
    const { session, orderId, agent } = await checkout();
    const res = await agent.post(`/api/checkout/${orderId}/cancel`).expect(200);
    expect(res.body.status).toBe('cancelled');
    expect(session.status).toBe('expired');
    expect((await agent.get('/api/me/cart')).body.items).toHaveLength(2); // panier gardé pour réessayer
  });

  it("la commande d'un autre villageois renvoie 404", async () => {
    const { orderId } = await checkout();
    const other = await signIn(OTHER);
    expect((await other.post(`/api/checkout/${orderId}/sync`)).status).toBe(404);
    expect((await other.post(`/api/checkout/${orderId}/cancel`)).status).toBe(404);
  });
});
