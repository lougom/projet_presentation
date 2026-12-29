import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';

// Événements du site (issue #7), sur ordinateur et téléphone.
// On lit la base directement pour vérifier ce qui a vraiment été stocké.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

// Chaque test a son produit, pour ne pas confondre ses événements avec ceux d'un autre test
// Un villageois par projet (ordinateur, téléphone) : sinon un test retire les consentements de l'autre en parallèle
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0988' : 'V-0989');

async function signInWithConsents(page: Page, villagerId: string, consents: { personalization: boolean; analytics: boolean }) {
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: consents });
}

async function storedViews(productId: string, since: Date) {
  const { rows } = await db.query(
    `SELECT status, purpose, villager_id, payload FROM event
     WHERE type = 'product_viewed' AND payload->>'productId' = $1 AND received_at >= $2`,
    [productId, since],
  );
  return rows;
}

test("voir un produit puis fermer l'onglet aussitôt stocke bien l'événement", async ({ page }, testInfo) => {
  const productId = testInfo.project.name === 'mobile' ? 'FS-0011' : 'FS-0010';
  await signInWithConsents(page, villagerFor(testInfo.project.name), { personalization: true, analytics: true });
  const since = new Date(Date.now() - 1000);

  await page.goto(`/produits/${productId}`);
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/Chargement/);
  // Le villageois est connu de la page (GET /api/me) : sinon l'événement attend encore et ne part pas
  await expect(page.locator('header a[href="/profil"]').first()).toBeAttached();
  // Fermeture immédiate, bien avant l'envoi automatique toutes les 5 s : c'est sendBeacon qui part
  await page.close({ runBeforeUnload: true });

  await expect.poll(() => storedViews(productId, since), { timeout: 5000 }).toHaveLength(1);
  const [event] = await storedViews(productId, since);
  // Accepté par le site, puis « sent » une fois transmis à la reco (toutes les 5 s)
  expect(['accepted', 'sent']).toContain(event.status);
  expect(event).toMatchObject({ purpose: 'personalization', villager_id: villagerFor(testInfo.project.name) });
  expect(event.payload).toMatchObject({ productId, source: 'direct' });
});

test('sans consentement, aucun événement ne quitte le navigateur', async ({ page }, testInfo) => {
  const productId = testInfo.project.name === 'mobile' ? 'FS-0013' : 'FS-0012';
  await signInWithConsents(page, villagerFor(testInfo.project.name), { personalization: false, analytics: false });
  const since = new Date(Date.now() - 1000);
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/events')) sent.push(request.url());
  });

  await page.goto('/catalogue');
  await page.goto(`/produits/${productId}`);
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/Chargement/);
  await page.close({ runBeforeUnload: true });

  await new Promise((resolve) => setTimeout(resolve, 1000));
  expect(sent).toEqual([]);
  expect(await storedViews(productId, since)).toEqual([]);
});

test("endpoint des événements coupé : la boutique fonctionne normalement", async ({ page }, testInfo) => {
  await signInWithConsents(page, villagerFor(testInfo.project.name), { personalization: true, analytics: true });
  await page.route('**/api/events', (route) => route.abort());
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/catalogue');
  await page.goto('/produits/FS-0014');
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/Chargement/);
  // Le changement d'onglet force un envoi (qui échoue) : rien ne doit casser
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.goto('/profil');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Bonjour ${villagerFor(testInfo.project.name)}`);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('le villageois choisit ses deux consentements séparément dans son profil', async ({ page }, testInfo) => {
  await signInWithConsents(page, villagerFor(testInfo.project.name), { personalization: false, analytics: false });
  await page.goto('/profil');

  const personalization = page.getByLabel('Personnaliser mes suggestions');
  const analytics = page.getByLabel("Mesurer l'usage du site");
  await expect(personalization).not.toBeChecked();
  await expect(analytics).not.toBeChecked();

  await personalization.check();
  await page.getByRole('button', { name: 'Enregistrer mes choix' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Vos choix sont enregistrés.' })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Personnaliser mes suggestions')).toBeChecked();
  await expect(page.getByLabel("Mesurer l'usage du site")).not.toBeChecked();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});
