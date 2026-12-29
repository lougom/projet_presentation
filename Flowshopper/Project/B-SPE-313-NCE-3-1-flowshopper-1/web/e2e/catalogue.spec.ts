// Test E2E du catalogue : pages, prix unitaire, allergènes, rupture, clavier, filtre par rayon.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Issue #3 : les 896 produits du vrai catalogue, sur ordinateur et téléphone, entièrement au clavier.

// Les cartes du catalogue, sans les suggestions affichées au-dessus (issue #14)
const cards = (page: Page) => page.getByRole('list', { name: 'Produits' }).getByRole('article');
const status = (page: Page) => page.getByRole('main').getByRole('status');

const hasHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('affiche la première page du catalogue', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/catalogue$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Catalogue' })).toBeVisible();
  await expect(status(page)).toHaveText('896 produits · page 1 sur 75');
  await expect(cards(page)).toHaveCount(12);
  expect(await hasHorizontalScroll(page)).toBe(false);
});

test('montre prix unitaire, allergènes inconnus et rupture de stock', async ({ page }) => {
  await page.goto('/catalogue');
  const baguette = cards(page).filter({ hasText: 'Coral Bay Gourmet Baguette 1 pièce' });
  await expect(baguette).toContainText('173 clochettes');
  await expect(baguette).toContainText('173 / pièce');
  await expect(baguette.getByRole('img', { name: 'Nutri-Score C' })).toBeVisible();

  // Champ allergènes vide dans le CSV : jamais présenté comme sûr.
  await expect(cards(page).filter({ hasText: 'Driftwood Farms Pain sans gluten 300 g' })).toContainText('Allergènes non renseignés');

  await page.goto('/catalogue?page=2');
  const outOfStock = cards(page).filter({ hasText: 'Flowshopper Basics Muffins aux myrtilles lot de 4' });
  await expect(outOfStock).toContainText('Rupture de stock');
  await expect(outOfStock.getByRole('button', { name: 'En rupture' })).toBeDisabled();
});

test('se parcourt entièrement au clavier', async ({ page }) => {
  await page.goto('/catalogue');
  await expect(cards(page)).toHaveCount(12);

  // Premier Tab : le lien d'évitement, qui envoie le focus sur le contenu.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  // Tab jusqu'à « Page suivante », en passant par les rayons et chaque carte.
  const next = page.getByRole('link', { name: 'Page suivante' });
  for (let i = 0; i < 150 && !(await next.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/page=2/);
  await expect(status(page)).toHaveText('896 produits · page 2 sur 75');
  await expect(page.getByRole('heading', { level: 1, name: 'Catalogue' })).toBeFocused();
});

test("atteint les 896 produits jusqu'à la dernière page", async ({ page }) => {
  await page.goto('/catalogue?page=75');
  await expect(status(page)).toHaveText('896 produits · page 75 sur 75');
  await expect(cards(page)).toHaveCount(896 - 74 * 12);
  await expect(page.getByRole('link', { name: 'Page suivante' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Page précédente' })).toBeVisible();
});

test('renvoie une page hors limites vers la dernière', async ({ page }) => {
  await page.goto('/catalogue?page=999');
  await expect(page).toHaveURL(/page=75/);
  await expect(status(page)).toHaveText('896 produits · page 75 sur 75');
});

test('filtre par rayon', async ({ page }) => {
  await page.goto('/catalogue');
  await page.getByRole('navigation', { name: 'Rayons' }).getByRole('link', { name: 'Animaux' }).click();
  await expect(page).toHaveURL(/rayon=Pet/);
  await expect(page.getByRole('heading', { level: 1, name: 'Animaux' })).toBeVisible();
  await expect(status(page)).toHaveText('30 produits · page 1 sur 3');
  await expect(page.getByRole('link', { name: 'Animaux' })).toHaveAttribute('aria-current', 'page');
});

test('reste lisible en paysage', async ({ page }) => {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto('/catalogue');
  await expect(cards(page)).toHaveCount(12);
  expect(await hasHorizontalScroll(page)).toBe(false);
});

test("affiche l'erreur de l'API et permet de réessayer", async ({ page }) => {
  // On simule une panne de la base pour un seul appel, puis l'API répond normalement.
  let down = true;
  await page.route('**/api/products?*', async (route) => {
    if (!down) return route.continue();
    await route.fulfill({ status: 503, json: { error: { code: 'database_unavailable', message: 'La base de données ne répond pas.' } } });
  });
  await page.goto('/catalogue');
  await expect(page.getByRole('alert')).toContainText('La base de données ne répond pas.');
  down = false;
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(cards(page)).toHaveCount(12);
});

test("n'a aucune erreur axe-core", async ({ page }) => {
  await page.goto('/catalogue');
  await expect(cards(page)).toHaveCount(12);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});
