import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import pg from 'pg';
import Stripe from 'stripe';
import { E2E_WEBHOOK_SECRET } from '../playwright.config.ts';

// Issue #17 : la commande n'est confirmée qu'au webhook Stripe, jamais au retour du navigateur.
// Pas de compte Stripe en CI : la commande pending est créée en base, et le webhook est signé comme le fait Stripe.
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0994' : 'V-0995');
const PRODUCT = 'FS-0009';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

async function signIn(page: Page, villagerId: string) {
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villagerId);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/bon-retour$/);
  await page.request.delete('/api/me/cart');
}

// Commande telle que la crée POST /api/checkout, avec une page de paiement Stripe fictive
async function pendingOrder(villagerId: string) {
  const orderId = `O-S-${crypto.randomUUID()}`;
  const sessionId = `cs_test_e2e_${Date.now()}`;
  const { rows: [p] } = await db.query<{ price_bells: number }>('SELECT price_bells FROM product WHERE id = $1', [PRODUCT]);
  await db.query(
    `INSERT INTO customer_order (id, villager_id, source, status, total_bells, stripe_checkout_session_id) VALUES ($1, $2, 'site', 'pending', $3, $4)`,
    [orderId, villagerId, p.price_bells * 2, sessionId],
  );
  await db.query('INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 2, $3)', [orderId, PRODUCT, p.price_bells]);
  return { orderId, sessionId, total: p.price_bells * 2 };
}

function signedWebhook(type: string, session: Record<string, unknown>) {
  const payload = JSON.stringify({ id: `evt_e2e_${crypto.randomUUID()}`, type, data: { object: { object: 'checkout.session', ...session } } });
  const signature = new Stripe('sk_test_unused').webhooks.generateTestHeaderString({ payload, secret: E2E_WEBHOOK_SECRET });
  return { data: payload, headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signature } };
}

test('revenir de Stripe ne suffit pas : la commande est confirmée en direct à la réception du webhook', async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await signIn(page, villagerId);
  const { orderId, sessionId, total } = await pendingOrder(villagerId);
  const before = (await db.query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [PRODUCT])).rows[0].stock;

  await page.goto(`/commande/${orderId}?session_id=${sessionId}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paiement en cours de confirmation…');
  await expect(page.getByText('Nous attendons la confirmation de Stripe.')).toBeVisible();

  // Signature fausse : refusée, rien ne change
  const forged = signedWebhook('checkout.session.completed', { id: sessionId, payment_status: 'paid', amount_total: total, metadata: { orderId } });
  expect((await page.request.post('/api/payments/webhook', { ...forged, headers: { ...forged.headers, 'Stripe-Signature': 't=1,v1=faux' } })).status()).toBe(400);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paiement en cours de confirmation…');

  const res = await page.request.post('/api/payments/webhook', forged);
  expect(res.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Commande confirmée');
  await expect(page.getByText('Paiement reçu, merci !')).toBeVisible();
  await expect(page.getByText(/2 ×/)).toBeVisible();

  const after = (await db.query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [PRODUCT])).rows[0].stock;
  expect(after).toBe(Math.max(before - 2, 0));

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  await db.query('UPDATE product SET stock = $2 WHERE id = $1', [PRODUCT, before]);
});

test('« Retour » depuis Stripe : paiement annulé, panier gardé', async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await signIn(page, villagerId);
  const { orderId } = await pendingOrder(villagerId);
  await page.goto(`/commande/${orderId}?annule=1`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paiement annulé');
  await expect(page.getByText('Votre panier est gardé')).toBeVisible();
  await page.getByRole('link', { name: 'Revenir au panier' }).click();
  await expect(page).toHaveURL(/\/panier$/);
});

test('paiement non configuré : message clair et panier gardé', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name));
  await page.goto(`/produits/${PRODUCT}`);
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await page.goto('/panier');
  await page.getByRole('button', { name: /^Payer/ }).click();
  await expect(page.getByRole('alert')).toContainText('momentanément indisponible');
  await expect(page.getByRole('heading', { name: /Pita/i })).toBeVisible();
});
