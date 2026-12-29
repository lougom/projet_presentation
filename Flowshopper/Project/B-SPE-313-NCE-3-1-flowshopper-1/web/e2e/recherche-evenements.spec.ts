// Test E2E : une recherche et un clic sur un résultat envoient les événements du contrat.
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';

// Issue #11 : événements de la recherche (contrat, section 4), vérifiés dans la base comme dans events.spec.ts.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

// Un mot et un villageois par projet (ordinateur, téléphone) : leurs événements ne se mélangent pas.
// Pas V-0042 : events.spec.ts lui retire ses consentements pendant que ce test tourne en parallèle.
const queryFor = (project: string) => (project === 'mobile' ? 'brioche' : 'baguette');
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0992' : 'V-0993');

async function signInWithConsents(page: Page, villagerId: string) {
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: { personalization: true, analytics: true } });
}

async function stored(type: string, villagerId: string, query: string, since: Date) {
  const { rows } = await db.query(
    `SELECT status, payload FROM event
     WHERE type = $1 AND villager_id = $2 AND payload->>'query' = $3 AND received_at >= $4`,
    [type, villagerId, query, since],
  );
  return rows;
}

test('une recherche puis un clic sur un résultat envoient les deux événements', async ({ page }, testInfo) => {
  const query = queryFor(testInfo.project.name);
  const villagerId = villagerFor(testInfo.project.name);
  await signInWithConsents(page, villagerId);
  const since = new Date(Date.now() - 1000);

  await page.goto(`/recherche?q=${query}`);
  const status = page.getByRole('main').getByRole('status').first();
  await expect(status).toHaveText(/résultats? pour/);
  const resultCount = Number((await status.innerText()).split(' ')[0]);

  // Changer un filtre n'est pas une nouvelle recherche : un seul search_performed.
  await page.getByRole('main').locator('details').evaluate((el: HTMLDetailsElement) => (el.open = true));
  // La case suit l'adresse : elle se coche après la navigation, d'où click() puis l'attente (check() vérifie trop tôt)
  const vegetarian = page.getByRole('checkbox', { name: 'Végétarien' });
  await vegetarian.click();
  await expect(page).toHaveURL(/regime=vegetarian/);
  await expect(vegetarian).toBeChecked();

  const first = page.getByRole('main').getByRole('article').first().getByRole('heading').getByRole('link');
  await first.click();
  await expect(page).toHaveURL(/\/produits\/FS-\d{4}$/);
  const productId = page.url().split('/').pop();
  // Fermer l'onglet envoie le lot en attente (sendBeacon)
  await page.close({ runBeforeUnload: true });

  await expect.poll(() => stored('search_performed', villagerId, query, since), { timeout: 5000 }).toHaveLength(1);
  const [performed] = await stored('search_performed', villagerId, query, since);
  // Accepté par le site, puis « sent » une fois transmis à la reco (toutes les 5 s)
  expect(['accepted', 'sent']).toContain(performed.status);
  // Personnalisation acceptée : la reco a réordonné les résultats (issue #25)
  expect(performed.payload).toEqual({ query, resultCount, reordered: true });

  await expect.poll(() => stored('search_result_clicked', villagerId, query, since), { timeout: 5000 }).toHaveLength(1);
  const [clicked] = await stored('search_result_clicked', villagerId, query, since);
  expect(['accepted', 'sent']).toContain(clicked.status);
  expect(clicked.payload).toEqual({ query, productId, position: 1 });
});
