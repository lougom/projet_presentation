// Faux Stripe pour les tests de bout en bout (issue #13) : la CI n'a pas de compte Stripe.
// Le serveur du site lui parle comme au vrai (STRIPE_API_URL), et le navigateur y trouve une page de paiement.
// « Payer » renvoie vers le site puis envoie le webhook signé, comme Stripe.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import Stripe from 'stripe';

const PORT = Number(process.env.FAKE_STRIPE_PORT ?? 8102);
const SITE_URL = process.env.SITE_URL ?? 'http://localhost:3101';
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? '';

type Session = {
  id: string;
  object: 'checkout.session';
  url: string;
  status: 'open' | 'complete' | 'expired';
  payment_status: 'unpaid' | 'paid';
  amount_total: number;
  currency: string;
  client_reference_id: string | null;
  metadata: Record<string, string>;
  success_url: string;
  cancel_url: string;
};

const sessions = new Map<string, Session>();
const signer = new Stripe('sk_test_fake');

async function body(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return new URLSearchParams(Buffer.concat(chunks).toString());
}

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
}

function createSession(form: URLSearchParams): Session {
  const id = `cs_test_fake_${crypto.randomUUID().replaceAll('-', '')}`;
  let amount = 0;
  for (let i = 0; form.has(`line_items[${i}][quantity]`); i++) {
    amount += Number(form.get(`line_items[${i}][quantity]`)) * Number(form.get(`line_items[${i}][price_data][unit_amount]`));
  }
  const metadata: Record<string, string> = {};
  for (const [key, value] of form) {
    const match = /^metadata\[(.+)\]$/.exec(key);
    if (match) metadata[match[1]] = value;
  }
  const session: Session = {
    id,
    object: 'checkout.session',
    url: `http://localhost:${PORT}/pay/${id}`,
    status: 'open',
    payment_status: 'unpaid',
    amount_total: amount,
    currency: form.get('line_items[0][price_data][currency]') ?? 'eur',
    client_reference_id: form.get('client_reference_id'),
    metadata,
    success_url: form.get('success_url') ?? '',
    cancel_url: form.get('cancel_url') ?? '',
  };
  sessions.set(id, session);
  return session;
}

function paymentPage(session: Session) {
  const total = (session.amount_total / 100).toFixed(2).replace('.', ',');
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Paiement de test</title></head>
<body><main>
<h1>Paiement de test</h1>
<p>Montant : ${total} €</p>
<form method="post"><button type="submit">Payer</button></form>
<p><a href="${session.cancel_url}">Retour</a></p>
</main></body></html>`;
}

async function sendWebhook(session: Session) {
  const payload = JSON.stringify({ id: `evt_fake_${crypto.randomUUID()}`, object: 'event', type: 'checkout.session.completed', data: { object: session } });
  const signature = signer.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  await fetch(`${SITE_URL}/api/payments/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signature },
    body: payload,
  }).catch((error) => console.error('Webhook non envoyé :', error));
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const [, first, ...rest] = url.pathname.split('/');

  if (url.pathname === '/health') return json(res, 200, { ok: true });

  if (first === 'v1' && rest[0] === 'checkout' && rest[1] === 'sessions') {
    const session = rest[2] ? sessions.get(rest[2]) : undefined;
    if (req.method === 'POST' && !rest[2]) return json(res, 200, createSession(await body(req)));
    if (!session) return json(res, 404, { error: { type: 'invalid_request_error', message: 'No such checkout.session' } });
    if (req.method === 'GET' && rest.length === 3) return json(res, 200, session);
    if (req.method === 'POST' && rest[3] === 'expire') {
      if (session.status === 'open') session.status = 'expired';
      return json(res, 200, session);
    }
  }

  if (first === 'pay') {
    const session = sessions.get(rest[0] ?? '');
    if (!session) return res.writeHead(404).end('Session inconnue');
    if (req.method === 'GET') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(paymentPage(session));
    if (req.method === 'POST') {
      session.status = 'complete';
      session.payment_status = 'paid';
      res.writeHead(303, { Location: session.success_url.replace('{CHECKOUT_SESSION_ID}', session.id) }).end();
      void sendWebhook(session);
      return;
    }
  }

  json(res, 404, { error: { type: 'invalid_request_error', message: 'Unknown route' } });
}).listen(PORT, () => console.log(`Faux Stripe sur http://localhost:${PORT}`));
