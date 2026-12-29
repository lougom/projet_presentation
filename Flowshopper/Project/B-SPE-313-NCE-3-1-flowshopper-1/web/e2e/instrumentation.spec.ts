import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

// Issue #30 : Nook voit que tous les événements du contrat arrivent, et peut renvoyer ceux qui ont échoué vers la reco.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

test('santé de l’instrumentation : événements reçus, acheminement, renvoi des échecs', async ({ page }) => {
  const id = randomUUID();
  await db.query(
    `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status, attempts, last_error)
     VALUES ($1, 'product_viewed', 'personalization', NULL, $2, now(), '{"productId":"FS-0001","source":"catalog"}', false, 'failed', 5, 'HTTP 503')`,
    [id, randomUUID()],
  );

  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill(process.env.STAFF_PASSWORD ?? 'ile-de-nook');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour Tom Nook');

  const health = page.getByRole('region', { name: 'Santé de l’instrumentation' });
  // Les 13 événements du contrat, une ligne chacun (plus l'en-tête)
  await expect(health.getByRole('region', { name: 'Événements reçus' }).getByRole('row')).toHaveCount(14);
  await expect(health.getByRole('rowheader', { name: /Fonctions utilisées/ })).toBeVisible();
  await expect(health.getByRole('region', { name: 'Acheminement vers la reco' })).toContainText('en échec');

  const failed = health.getByRole('region', { name: 'Événements en échec' });
  await expect(failed).toContainText('HTTP 503');
  await failed.getByRole('button', { name: 'Renvoyer à la reco' }).click();
  await expect(failed.getByText(/remis en file/)).toBeVisible();

  const { rows: [row] } = await db.query('SELECT status, attempts FROM event WHERE id = $1', [id]);
  expect(row.status === 'accepted' || row.status === 'sent').toBe(true); // le forwarder a pu l'envoyer entre-temps
  await db.query('DELETE FROM event WHERE id = $1', [id]);

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
