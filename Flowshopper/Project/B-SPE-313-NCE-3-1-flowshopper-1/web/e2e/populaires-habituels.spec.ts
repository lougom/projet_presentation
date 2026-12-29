// Test E2E des listes Populaire et Habituels selon le visiteur, le consentement et le nombre de suggestions choisi.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';

// Issue #19 : Resetti voit tout de suite ses produits habituels et ce qui se vend sur l'île.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

// Un villageois par projet (ordinateur, téléphone), avec un historique de commandes
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0986' : 'V-0987');

const zones = (page: Page) => page.getByRole('main').getByRole('region');
const zone = (page: Page, name: string) => page.getByRole('region', { name });

async function signIn(page: Page, villagerId: string, personalization: boolean) {
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: { personalization, analytics: false } });
}

test.afterEach(async ({}, testInfo) => {
  await db.query("UPDATE villager SET display_prefs = '{}' WHERE id = $1", [villagerFor(testInfo.project.name)]);
});

test('un visiteur ne voit que les produits populaires', async ({ page }) => {
  await page.goto('/catalogue');
  await expect(zone(page, "Populaire sur l'île").getByRole('article')).toHaveCount(4);
  await expect(zones(page)).toHaveCount(1);
});

test('villageois connecté : ses habituels au retour, choisi pour vous et populaires au catalogue', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name), true);
  await page.goto('/bon-retour');

  const usual = zone(page, 'Vos produits habituels');
  await expect(usual.getByRole('article')).toHaveCount(4);
  // La raison parle de ses propres commandes
  await expect(usual.getByRole('heading').getByRole('link').first()).toHaveAccessibleDescription(/de vos \d+ dernières commandes/);

  // Catalogue : « Choisi pour vous » puis « Populaire sur l'île », chacune repliable ; les habituels n'y sont plus
  await page.goto('/catalogue');
  await expect(zone(page, "Populaire sur l'île").getByRole('article')).toHaveCount(4);
  await expect(zones(page).first()).toHaveAccessibleName('Choisi pour vous');
  await expect(zones(page).last()).toHaveAccessibleName("Populaire sur l'île");
  await expect(zone(page, 'Vos produits habituels')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Voir mes habituels' })).toHaveAttribute('href', '/bon-retour');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test('sans consentement de personnalisation : seulement le populaire', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name), false);
  await page.goto('/catalogue');
  await expect(zone(page, "Populaire sur l'île").getByRole('article')).toHaveCount(4);
  await expect(zone(page, 'Vos produits habituels')).toHaveCount(0);
  await expect(zones(page)).toHaveCount(1);
});

test('listes courtes : le nombre de suggestions choisi dans le profil', async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await db.query(`UPDATE villager SET display_prefs = '{"suggestionCount": 3}' WHERE id = $1`, [villagerId]);
  await signIn(page, villagerId, true);
  await page.goto('/bon-retour');
  await expect(zone(page, 'Vos produits habituels').getByRole('article')).toHaveCount(3);
  await page.goto('/catalogue');
  await expect(zone(page, "Populaire sur l'île").getByRole('article')).toHaveCount(3);
});
