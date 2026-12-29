import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

// Back-office : alertes en direct (#41), flux de données vers la reco (#33), vue d'un villageois sous pseudonyme (#32).
const STAFF_PASSWORD = process.env.STAFF_PASSWORD ?? 'ile-de-nook';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

async function signInStaff(page: Page, staffId: 'nook' | 'isabelle') {
  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill(staffId);
  await page.getByLabel('Mot de passe').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bonjour');
}

test('une alerte « stock bas » apparaît en direct pendant une simulation', async ({ page }, info) => {
  // Produit propre à chaque projet : desktop et mobile tournent en parallèle
  const productId = info.project.name === 'mobile' ? 'FS-0021' : 'FS-0022';
  const { rows: [{ stock: initial }] } = await db.query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [productId]);
  await signInStaff(page, 'nook');
  const alerts = page.getByRole('region', { name: 'Alertes en direct' });
  await expect(alerts).toContainText('Aucune alerte');

  // Trafic simulé (comme npm run simulate) pendant que des ventes font baisser le stock
  await page.request.post('/api/events', { data: { events: [{
    id: randomUUID(), type: 'page_viewed', purpose: 'analytics', occurredAt: new Date().toISOString(),
    villagerId: null, sessionId: randomUUID(), simulated: true, payload: { page: 'home' },
  }] } });
  await page.request.put(`/api/admin/products/${productId}/stock`, { data: { stock: 20 } });
  await page.request.put(`/api/admin/products/${productId}/stock`, { data: { stock: 3 } });

  await expect(alerts.getByRole('listitem').filter({ hasText: productId })).toContainText('plus que 3 en stock');
  await expect(alerts.getByRole('listitem').filter({ hasText: productId })).toContainText('Stock bas');
  await page.request.put(`/api/admin/products/${productId}/stock`, { data: { stock: initial } });
});

test('flux de données : un événement malformé envoyé volontairement apparaît dans les rejetés, en direct', async ({ page }) => {
  await signInStaff(page, 'nook');
  const flow = page.getByRole('region', { name: 'Flux de données vers la reco' });
  await expect(flow.getByRole('button', { name: /Rejetés/ })).toHaveAttribute('aria-pressed', 'true');

  const id = randomUUID();
  await page.request.post('/api/events', { data: { events: [{
    id, type: 'product_viewed', purpose: 'personalization', occurredAt: new Date().toISOString(),
    villagerId: null, sessionId: randomUUID(), simulated: false, payload: { produit: 'FS-0001', erreur: 'volontaire' },
  }] } });

  // Sans recharger la page
  const row = flow.getByRole('row').filter({ hasText: 'champs reçus : erreur, produit' }).first();
  await expect(row).toContainText('format invalide');
  await flow.getByRole('button', { name: /Échoués/ }).click();
  await expect(flow.getByRole('button', { name: /Échoués/ })).toHaveAttribute('aria-pressed', 'true');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await db.query('DELETE FROM event WHERE id = $1', [id]);
});

test('ce que la reco reçoit sur un villageois : sous pseudonyme, et invisible pour un rôle sans droit', async ({ page, browser }, info) => {
  await signInStaff(page, 'nook');
  await page.getByRole('link', { name: 'Ce que la reco reçoit sur un villageois' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ce que la reco reçoit');
  const first = page.getByRole('table', { name: 'Villageois actifs récemment' }).getByRole('link').first();
  const pseudonym = (await first.textContent())!.trim();
  expect(pseudonym).toMatch(/^P-[0-9A-F]{10}$/);

  // Recherche par pseudonyme
  await page.getByLabel('Pseudonyme').fill(pseudonym.toLowerCase());
  await page.getByRole('button', { name: 'Voir' }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/villageois/${pseudonym}$`));
  await expect(page.getByRole('heading', { level: 2, name: new RegExp(pseudonym) })).toBeVisible();
  for (const title of ['Ce qui part vers la reco', 'Consentements', 'Préférences déclarées', /^Achats/, /^Événements/]) {
    await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible();
  }
  // Jamais l'identifiant V-xxxx
  expect(await page.getByRole('main').textContent()).not.toMatch(/V-S?\d{4}/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // L'analyste n'a pas ce droit : ni lien, ni page
  const other = await browser.newContext({ ...info.project.use });
  const analyst = await other.newPage();
  await signInStaff(analyst, 'isabelle');
  await expect(analyst.getByRole('link', { name: 'Ce que la reco reçoit sur un villageois' })).toHaveCount(0);
  await expect(analyst.getByRole('region', { name: 'Flux de données vers la reco' })).toHaveCount(0);
  await analyst.goto(`/admin/villageois/${pseudonym}`);
  await expect(analyst.getByRole('heading', { level: 1 })).toHaveText('Accès réservé');
  await other.close();
});
