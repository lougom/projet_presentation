import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import pg from 'pg';
import Stripe from 'stripe';
import { E2E_WEBHOOK_SECRET } from '../playwright.config.ts';

// Issue #31 : un achat test fait bouger la vue « Ventes et stock » en direct, sans recharger la page.
const STAFF_PASSWORD = process.env.STAFF_PASSWORD ?? 'ile-de-nook';
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0992' : 'V-0993');
const PRODUCT = 'FS-0010';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

function signedWebhook(session: Record<string, unknown>) {
  const payload = JSON.stringify({
    id: `evt_e2e_${crypto.randomUUID()}`,
    type: 'checkout.session.completed',
    data: { object: { object: 'checkout.session', ...session } },
  });
  const signature = new Stripe('sk_test_unused').webhooks.generateTestHeaderString({ payload, secret: E2E_WEBHOOK_SECRET });
  return { data: payload, headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signature } };
}

test('un achat test fait bouger la vue en direct', async ({ page }, info) => {
  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  const view = page.getByRole('region', { name: 'Ventes et stock' });
  await view.getByLabel('Période').selectOption('7j');
  const online = view.getByLabel('Totaux de la période').getByText('Commandes en ligne').locator('xpath=following-sibling::dd');
  await expect(online).toHaveText(/\d/);
  const count = async () => Number((await online.textContent())!.replace(/\D/g, ''));
  const before = await count();

  // Achat test : commande créée comme par POST /api/checkout, puis confirmée par le webhook Stripe signé
  const orderId = `O-S-${crypto.randomUUID()}`;
  const sessionId = `cs_test_e2e_${Date.now()}_${info.project.name}`;
  const { rows: [p] } = await db.query<{ price_bells: number }>('SELECT price_bells FROM product WHERE id = $1', [PRODUCT]);
  await db.query(
    `INSERT INTO customer_order (id, villager_id, source, status, total_bells, stripe_checkout_session_id) VALUES ($1, $2, 'site', 'pending', $3, $4)`,
    [orderId, villagerFor(info.project.name), p.price_bells, sessionId],
  );
  await db.query('INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 1, $3)', [orderId, PRODUCT, p.price_bells]);
  const res = await page.request.post(
    '/api/payments/webhook',
    signedWebhook({ id: sessionId, payment_status: 'paid', amount_total: p.price_bells, metadata: { orderId } }),
  );
  expect(res.status()).toBe(200);

  // Sans recharger : le total de commandes en ligne augmente
  await expect.poll(count, { timeout: 10_000 }).toBeGreaterThan(before);

  // Chaque graphique a son tableau équivalent
  const best = view.getByRole('region', { name: 'Meilleures ventes' });
  await best.getByRole('button', { name: 'Tableau' }).click();
  await expect(best.getByRole('table', { name: 'Meilleures ventes' })).toBeVisible();
  await expect(view.getByRole('region', { name: 'Alertes de stock' })).toContainText('en rupture');

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
