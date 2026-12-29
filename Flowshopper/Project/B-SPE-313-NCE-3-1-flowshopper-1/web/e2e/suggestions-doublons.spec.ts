// Test E2E : sur un même écran, un produit n'apparaît que dans une seule liste de suggestions.
import { expect, test } from '@playwright/test';
import pg from 'pg';

// Un produit déjà proposé dans une liste n'est pas répété dans les listes du dessous.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

const villagerFor = (project: string) => (project === 'mobile' ? 'V-0950' : 'V-0951');

test('chaque produit n’apparaît que dans une seule liste de suggestions', async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await db.query('DELETE FROM suggestion_dismissal WHERE villager_id = $1', [villagerId]);
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: { personalization: true, analytics: false } });

  // Chaque écran a ses listes : « Bon retour » (n'oubliez pas, habituels), puis le catalogue
  const screens = [
    { url: '/bon-retour', lists: ["N'oubliez pas…", 'Vos produits habituels'] },
    { url: '/catalogue', lists: ['Choisi pour vous', "Populaire sur l'île"] },
  ];
  for (const { url, lists } of screens) {
    await page.goto(url);
    const seen = new Map<string, string>();
    for (const name of lists) {
      const zone = page.getByRole('region', { name });
      await expect(zone.getByRole('article').first()).toBeVisible();
      const products = await zone.getByRole('article').getByRole('heading').getByRole('link').allTextContents();
      expect(products.length, name).toBeGreaterThan(0);
      for (const product of products) {
        expect(seen.get(product), `${product} est déjà dans « ${seen.get(product)} »`).toBeUndefined();
        seen.set(product, name);
      }
    }
  }
});
