// Test E2E des produits similaires et des remplacements sur la fiche produit.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import pg from 'pg';

// Issue #16 : « Vous aimerez aussi… » et « Remplacer par… » sur la fiche produit, contre le mock de la reco.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

// Un villageois par projet (ordinateur, téléphone), allergique au lait le temps du test
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0990' : 'V-0991');

const zone = (page: Page, name: string) => page.getByRole('region', { name });

// Les produits proposés dans une zone, avec leur stock et leurs allergènes lus dans la base
async function suggested(page: Page, name: string) {
  const links = zone(page, name).getByRole('article').getByRole('heading').getByRole('link');
  await expect(links.first()).toBeVisible();
  const ids = (await links.evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''))).map((href) => href.split('/').pop());
  const { rows } = await db.query<{ id: string; stock: number; allergens: string[] | null }>(
    'SELECT id, stock, allergens FROM product WHERE id = ANY($1)', [ids],
  );
  return rows;
}

test('« Vous aimerez aussi… » sur la fiche, chaque suggestion avec sa raison', async ({ page }) => {
  await page.goto('/produits/FS-0001');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const products = await suggested(page, 'Vous aimerez aussi…');
  expect(products.map((p) => p.id)).not.toContain('FS-0001');
  expect(products.every((p) => p.stock > 0)).toBe(true);

  const link = zone(page, 'Vous aimerez aussi…').getByRole('heading').getByRole('link').first();
  // La raison dit ce qui est commun (rayon, produit) et ce qui diffère (prix, Nutri-Score)
  await expect(link).toHaveAccessibleDescription(/^Pourquoi \? (Même produit chez|Même rayon)/);
  await expect(zone(page, 'Remplacer par…')).toHaveCount(0);

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test('produit en rupture : « Remplacer par… » ne propose que des produits en stock', async ({ page }) => {
  await page.goto('/produits/FS-0014');
  await expect(page.getByRole('button', { name: 'En rupture' })).toBeDisabled();
  const products = await suggested(page, 'Remplacer par…');
  expect(products.length).toBeGreaterThan(0);
  expect(products.every((p) => p.stock > 0)).toBe(true);
  await expect(zone(page, 'Vous aimerez aussi…')).toHaveCount(0);
});

test.describe('allergène déclaré', () => {
  test.afterEach(async ({}, testInfo) => {
    await db.query("UPDATE villager SET declared_allergens = '{}' WHERE id = $1", [villagerFor(testInfo.project.name)]);
  });

  test('aucun remplacement ne contient un allergène déclaré', async ({ page }, testInfo) => {
    const villagerId = villagerFor(testInfo.project.name);
    await db.query("UPDATE villager SET declared_allergens = '{milk}' WHERE id = $1", [villagerId]);
    await page.request.post('/api/auth/villager', { data: { villagerId } });

    // Yaourt à la grecque : contient du lait
    await page.goto('/produits/FS-0035');
    await expect(page.getByRole('alert').filter({ hasText: 'Contient lait, que vous avez déclaré.' })).toBeVisible();
    const products = await suggested(page, 'Remplacer par…');
    expect(products.length).toBeGreaterThan(0);
    for (const product of products) {
      expect(product.allergens, product.id).not.toBeNull();
      expect(product.allergens, product.id).not.toContain('milk');
    }
  });
});

test.describe('reco en mode « down »', () => {
  test.use({ baseURL: `http://localhost:${Number(process.env.E2E_PORT ?? 3100) + 1}` });

  test('la fiche reste utilisable sans suggestions', async ({ page }) => {
    await page.goto('/produits/FS-0001');
    await expect(page.getByRole('button', { name: 'Ajouter au panier' })).toBeEnabled();
    await expect(page.getByRole('region')).toHaveCount(0);
  });
});

test.describe('stock en direct', () => {
  const STAFF_PASSWORD = process.env.STAFF_PASSWORD ?? 'ile-de-nook';
  // Un produit par projet (ordinateur, téléphone), différents de ceux de realtime.spec.ts
  const productFor = (project: string) => (project === 'mobile' ? 'FS-0051' : 'FS-0050');
  const changed: { id: string; stock: number }[] = [];

  async function setStock(request: APIRequestContext, productId: string, stock: number) {
    const { rows: [before] } = await db.query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [productId]);
    if (!changed.some((c) => c.id === productId)) changed.push({ id: productId, stock: before.stock });
    await request.post('/api/auth/staff', { data: { staffId: 'nook', password: STAFF_PASSWORD } });
    expect((await request.put(`/api/admin/products/${productId}/stock`, { data: { stock } })).ok()).toBeTruthy();
  }

  test.afterEach(async ({ request }) => {
    for (const { id, stock } of changed.splice(0)) await setStock(request, id, stock);
    changed.length = 0;
  });

  test('une suggestion qui tombe en rupture disparaît sans recharger', async ({ page, request }, testInfo) => {
    await page.goto(`/produits/${productFor(testInfo.project.name)}`);
    const suggestions = zone(page, 'Vous aimerez aussi…');
    const links = suggestions.getByRole('heading').getByRole('link');
    await expect(links.first()).toBeVisible();
    const first = await links.first().getAttribute('href');
    const name = await links.first().innerText();

    await setStock(request, first!.split('/').pop()!, 0);
    await expect(suggestions.getByRole('link', { name, exact: true })).toHaveCount(0);
    await expect(links.first()).toBeVisible();
  });

  test('le produit de la fiche tombe en rupture : « Remplacer par… » apparaît sans recharger', async ({ page, request }, testInfo) => {
    const productId = productFor(testInfo.project.name);
    await page.goto(`/produits/${productId}`);
    await expect(zone(page, 'Vous aimerez aussi…')).toBeVisible();

    await setStock(request, productId, 0);
    await expect(zone(page, 'Remplacer par…')).toBeVisible();
    await expect(zone(page, 'Vous aimerez aussi…')).toHaveCount(0);
  });
});
