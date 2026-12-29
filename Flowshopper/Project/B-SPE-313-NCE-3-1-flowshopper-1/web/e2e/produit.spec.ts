// Test E2E de la fiche produit : prix, Nutri-Score, allergènes (inconnu jamais présenté comme sûr), nutrition.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';

// Issue #12 : fiche produit lisible, allergènes jamais présentés comme sûrs quand ils sont inconnus.

test('ouvre la fiche depuis le catalogue', async ({ page }) => {
  await page.goto('/catalogue');
  await page.getByRole('list', { name: 'Produits' }).getByRole('link', { name: 'Coral Bay Gourmet Baguette 1 pièce' }).click();
  await expect(page).toHaveURL(/\/produits\/FS-0001$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coral Bay Gourmet Baguette 1 pièce');
  await expect(page).toHaveTitle('Coral Bay Gourmet Baguette 1 pièce · Flowshopper');
  // Le nom d'origine du catalogue reste affiché, en petit.
  await expect(page.getByRole('main').getByText('Coral Bay Gourmet Baguette 1 piece', { exact: true })).toBeVisible();
});

test('affiche prix, contenance, Nutri-Score, allergènes et nutrition', async ({ page }) => {
  await page.goto('/produits/FS-0001');
  const main = page.getByRole('main');
  await expect(main).toContainText('173 clochettes');
  await expect(main).toContainText('1 pièce · soit 173 / pièce');
  // first() : celui de la fiche, avant ceux des suggestions (issue #16)
  await expect(main.getByRole('img', { name: 'Nutri-Score C' }).first()).toBeVisible();
  await expect(main.getByRole('note')).toContainText('Contient : gluten.');
  await expect(main.getByRole('row', { name: /Énergie/ })).toContainText('288 kcal');
  await expect(main.getByRole('navigation', { name: "Fil d'Ariane" }).getByRole('link', { name: 'Boulangerie' })).toBeVisible();
  await expect(main.getByRole('list', { name: 'Labels' })).toContainText('Végétalien');
  await expect(main.getByText(/^En stock : \d+ disponibles$/)).toBeVisible();
});

test('ne présente jamais un allergène inconnu comme sûr', async ({ page }) => {
  await page.goto('/produits/FS-0007');
  await expect(page.getByRole('main').getByRole('note')).toContainText('Allergènes non renseignés.');
  await expect(page.getByRole('main')).not.toContainText('Aucun allergène');
});

test("désactive l'ajout pour un produit en rupture", async ({ page }) => {
  await page.goto('/produits/FS-0014');
  await expect(page.getByRole('main')).toContainText('Rupture de stock');
  await expect(page.getByRole('button', { name: 'En rupture' })).toBeDisabled();
  await expect(page.getByRole('group', { name: /Quantité/ })).toHaveCount(0);
});

test("n'affiche ni Nutri-Score ni allergènes pour un produit ménager", async ({ page }) => {
  await page.goto('/produits/FS-0637');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flowshopper Basics Sacs poubelle 30 L lot de 20');
  await expect(page.getByRole('main').getByRole('img', { name: /Nutri-Score/ })).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText('Allergènes');
});

test('indique un produit introuvable', async ({ page }) => {
  await page.goto('/produits/FS-9999');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ce produit est introuvable');
  await expect(page.getByRole('link', { name: 'Voir le catalogue' })).toBeVisible();
});

test("n'a aucune erreur axe-core", async ({ page }) => {
  await page.goto('/produits/FS-0001');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

// Zoom à 200 % : un écran de 1280 px zoomé deux fois se comporte comme un écran de 640 px
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('reste lisible zoomée à 200 %, sans défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto('/produits/FS-0001');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Ajouter au panier' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Ajouter au panier' })).toBeVisible();
});

test('sur un écran de 320 px (zoom à 400 %), tout tient en largeur', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/produits/FS-0001');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Vous aimerez aussi…' }).getByRole('article').first()).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('texte agrandi à 200 % par le navigateur, sans casse', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Sur téléphone, le zoom du texte est couvert par le test à 320 px');
  await page.goto('/produits/FS-0001');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expect(page.getByRole('row', { name: /Énergie/ })).toBeVisible();
});

test.describe('allergènes déclarés par le villageois', () => {
  const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const villagerFor = (project: string) => (project === 'mobile' ? 'V-0982' : 'V-0983');

  test.beforeEach(async ({ page }, testInfo) => {
    const villagerId = villagerFor(testInfo.project.name);
    await db.query("UPDATE villager SET declared_allergens = '{milk}' WHERE id = $1", [villagerId]);
    await page.request.post('/api/auth/villager', { data: { villagerId } });
  });
  test.afterEach(async ({}, testInfo) => {
    await db.query("UPDATE villager SET declared_allergens = '{}' WHERE id = $1", [villagerFor(testInfo.project.name)]);
  });
  test.afterAll(() => db.end());

  test('un allergène déclaré est mis en évidence, sans erreur axe-core', async ({ page }) => {
    await page.goto('/produits/FS-0002');
    await expect(page.getByRole('alert')).toContainText('Contient lait, que vous avez déclaré.');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
  });

  test('allergènes inconnus : jamais présenté comme sûr', async ({ page }) => {
    await page.goto('/produits/FS-0007');
    await expect(page.getByRole('alert')).toContainText('Allergènes non renseignés : ce produit peut contenir ce que vous avez déclaré.');
    await expect(page.getByRole('main')).not.toContainText('Aucun allergène');
  });

  test("un produit sans l'allergène déclaré n'affiche pas d'alerte", async ({ page }) => {
    await page.goto('/produits/FS-0001');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('main').getByRole('note')).toContainText('Contient : gluten.');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
