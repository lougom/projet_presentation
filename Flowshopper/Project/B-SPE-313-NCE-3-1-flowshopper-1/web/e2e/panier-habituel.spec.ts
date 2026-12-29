// Test E2E de « N'oubliez pas… » et « Refaire mon panier habituel », avec et sans la reco.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import pg from 'pg';
import { PAYING_SITE_URL } from '../playwright.config.ts';

// Issue #15 : Gulliver retrouve son panier habituel, avec et sans la reco.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

// Un villageois et des produits par projet (ordinateur, téléphone) : les deux tournent en même temps
const SETUP = {
  desktop: { villager: 'V-0978', noSuggestion: 'V-0941', products: ['FS-0090', 'FS-0091', 'FS-0092'] },
  mobile: { villager: 'V-0979', noSuggestion: 'V-0942', products: ['FS-0093', 'FS-0094', 'FS-0095'] },
} as const;
const setupFor = (project: string) => SETUP[project as keyof typeof SETUP];

const cartLink = (page: Page) => page.getByRole('link', { name: /^Panier/ });

async function signIn(page: Page, villagerId: string, personalization = true) {
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: { personalization, analytics: false } });
  await page.request.delete('/api/me/cart');
}

// Dernière commande payée du villageois : deux produits en stock et un en rupture
async function lastOrder(villagerId: string, [kept, other, gone]: readonly string[]) {
  const orderId = `O-T-habituel-${crypto.randomUUID()}`;
  const { rows: [{ stock, name }] } = await db.query<{ stock: number; name: string }>(
    'SELECT stock, coalesce(name_fr, name) AS name FROM product WHERE id = $1', [gone],
  );
  await db.query(`INSERT INTO customer_order (id, villager_id, source, status, total_bells) VALUES ($1, $2, 'site', 'paid', 600)`, [orderId, villagerId]);
  await db.query(
    'INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 2, 100), ($1, $3, 1, 100), ($1, $4, 1, 100)',
    [orderId, kept, other, gone],
  );
  await db.query('UPDATE product SET stock = 0 WHERE id = $1', [gone]);
  const { rows } = await db.query<{ name: string }>('SELECT coalesce(name_fr, name) AS name FROM product WHERE id = ANY($1) ORDER BY id', [[kept, other]]);
  return {
    goneName: name,
    keptNames: rows.map((r) => r.name),
    cleanup: async () => {
      await db.query('UPDATE product SET stock = $2 WHERE id = $1', [gone, stock]);
      await db.query('DELETE FROM order_item WHERE order_id = $1', [orderId]);
      await db.query('DELETE FROM customer_order WHERE id = $1', [orderId]);
    },
  };
}

test.describe('avec la reco', () => {
  test("« N'oubliez pas… » à l'ouverture, tout ajouter en une action", async ({ page }, testInfo) => {
    await signIn(page, setupFor(testInfo.project.name).villager);
    // « N'oubliez pas… » est sur l'écran « Bon retour », juste après la connexion
    await page.goto('/bon-retour');
    const zone = page.getByRole('region', { name: "N'oubliez pas…" });
    const cards = zone.getByRole('article');
    await expect(cards.first()).toBeVisible();
    await expect(zone).toContainText('Vous en prenez environ tous les');
    const count = await cards.count();
    expect(count).toBeGreaterThan(1);

    await zone.getByRole('button', { name: 'Tout ajouter au panier' }).click();
    await expect(cartLink(page)).toContainText(String(count));
  });

  test("rien d'affiché quand la reco n'a rien de sûr à proposer", async ({ page }, testInfo) => {
    await signIn(page, setupFor(testInfo.project.name).noSuggestion);
    await page.goto('/catalogue');
    await expect(page.getByRole('region', { name: "Populaire sur l'île" }).getByRole('article').first()).toBeVisible();
    await page.goto('/bon-retour');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Bon retour/);
    await expect(page.getByRole('region', { name: "N'oubliez pas…" })).toHaveCount(0);
  });

  test('« Refaire mon panier habituel » : rupture signalée, remplacement proposé', async ({ page }, testInfo) => {
    const { villager, products } = setupFor(testInfo.project.name);
    await signIn(page, villager);
    const order = await lastOrder(villager, products);
    try {
      await page.goto('/bon-retour');
      await page.getByRole('button', { name: 'Refaire mon panier habituel' }).click();

      await expect(page).toHaveURL(/\/panier$/);
      await expect(page.getByText('1 produit de votre commande est en rupture de stock.')).toBeVisible();
      await expect(page.getByRole('region', { name: 'Produits en rupture' })).toContainText(order.goneName);
      const replacements = page.getByRole('region', { name: `Remplacer ${order.goneName} par…` });
      await expect(replacements.getByRole('article').first()).toBeVisible();
      for (const name of order.keptNames) await expect(page.getByRole('heading', { level: 3, name })).toBeVisible();
      await expect(cartLink(page)).toContainText('3');

      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations).toEqual([]);
    } finally {
      await order.cleanup();
    }
  });
});

test.describe('sans la reco', () => {
  test.use({ baseURL: PAYING_SITE_URL });

  test('« Refaire ce panier » depuis le profil marche quand même', async ({ page }, testInfo) => {
    const { villager, products } = setupFor(testInfo.project.name);
    await signIn(page, villager);
    const order = await lastOrder(villager, products);
    try {
      await page.goto('/bon-retour');
      await expect(page.getByRole('button', { name: 'Refaire mon panier habituel' })).toBeVisible();
      await expect(page.getByRole('region', { name: "N'oubliez pas…" })).toHaveCount(0);

      await page.goto('/profil');
      await page.getByRole('button', { name: /^Refaire ce panier, commande du/ }).first().click();

      await expect(page).toHaveURL(/\/panier$/);
      await expect(page.getByRole('region', { name: 'Produits en rupture' })).toContainText(order.goneName);
      await expect(page.getByRole('region', { name: /^Remplacer/ })).toHaveCount(0);
      for (const name of order.keptNames) await expect(page.getByRole('heading', { level: 3, name })).toBeVisible();
    } finally {
      await order.cleanup();
    }
  });
});
