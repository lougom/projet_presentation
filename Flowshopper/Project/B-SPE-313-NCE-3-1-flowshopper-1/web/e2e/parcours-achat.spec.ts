// Test E2E du parcours d'achat complet : catalogue, panier, paiement, commande confirmée en direct.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import pg from 'pg';
import { PAYING_SITE_URL } from '../playwright.config.ts';

// Issue #13 : parcours complet catalogue → panier → paiement → confirmation, sur le site branché au faux Stripe.
test.use({ baseURL: PAYING_SITE_URL });

const SETUP = {
  desktop: { villager: 'V-0985', product: 'FS-0081', page: 7 },
  mobile: { villager: 'V-0984', product: 'FS-0080', page: 7 },
} as const;

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

const stockOf = async (id: string) => (await db.query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [id])).rows[0].stock;

test('un villageois achète depuis le catalogue et voit sa commande confirmée', async ({ page }, testInfo) => {
  const { villager, product, page: catalogPage } = SETUP[testInfo.project.name as keyof typeof SETUP];
  const { rows: [{ name }] } = await db.query<{ name: string }>('SELECT coalesce(name_fr, name) AS name FROM product WHERE id = $1', [product]);
  const before = await stockOf(product);

  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villager);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/bon-retour$/);
  await page.request.delete('/api/me/cart');

  try {
    await page.goto(`/catalogue?page=${catalogPage}`);
    const card = page.getByRole('list', { name: 'Produits' }).getByRole('article').filter({ hasText: name });
    await card.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.getByRole('link', { name: /^Panier/ })).toContainText('1');
    await card.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.getByRole('link', { name: /^Panier/ })).toContainText('2');

    await page.getByRole('link', { name: /^Panier/ }).click();
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await page.getByRole('button', { name: /^Payer/ }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Paiement de test' })).toBeVisible();
    await page.getByRole('button', { name: 'Payer' }).click();

    await expect(page).toHaveURL(/\/commande\/O-S-/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Commande confirmée');
    await expect(page.getByText('Paiement reçu, merci !')).toBeVisible();
    await expect(page.getByText(/2 ×/)).toBeVisible();
    await expect(page.getByRole('link', { name: /^Panier/ })).toContainText('0');
    expect(await stockOf(product)).toBe(before - 2);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  } finally {
    await db.query('UPDATE product SET stock = $2 WHERE id = $1', [product, before]);
  }
});

test('« Retour » depuis la page de paiement : rien n\'est payé, le panier est gardé', async ({ page }, testInfo) => {
  const { villager, product } = SETUP[testInfo.project.name as keyof typeof SETUP];
  const before = await stockOf(product);

  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villager);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/bon-retour$/);
  await page.request.delete('/api/me/cart');
  await page.request.put(`/api/me/cart/items/${product}`, { data: { quantity: 1 } });

  await page.goto('/panier');
  await page.getByRole('button', { name: /^Payer/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Paiement de test' })).toBeVisible();
  await page.getByRole('link', { name: 'Retour' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paiement annulé');
  await page.getByRole('link', { name: 'Revenir au panier' }).click();
  await expect(page.getByRole('link', { name: /^Panier/ })).toContainText('1');
  expect(await stockOf(product)).toBe(before);
});
