// Test E2E du simulateur (#27) : le back-office se remplit en direct et le filtre exclut les visites simulées.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import pg from 'pg';
import { simulate } from '../simulator/src/simulate.ts';

// Issue #27 : le simulateur remplit le back-office en direct, et le filtre exclut ses visites.
const SITE_URL = `http://localhost:${Number(process.env.E2E_PORT ?? 3100)}`;
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());


const run = (seconds: number, profiles = ['gulliver', 'resetti', 'blathers', 'no_consent'] as const) =>
  simulate({ siteUrl: SITE_URL, databaseUrl: process.env.DATABASE_URL!, rate: 120, duration: seconds, profiles: [...profiles], speed: 0 });

const tile = (page: Page, label: string) =>
  page.getByRole('region', { name: 'Activité en direct' }).getByRole('term').filter({ hasText: label }).locator('xpath=following-sibling::dd');
const count = async (page: Page, label: string) => Number(await tile(page, label).innerText());

async function signInAsManager(page: Page) {
  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill(process.env.STAFF_PASSWORD ?? 'ile-de-nook');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour Tom Nook');
}

test('le back-office se remplit en direct, et le filtre exclut les visites simulées', async ({ page }, testInfo) => {
  // Une seule fois : les deux projets (ordinateur, téléphone) partagent la base et les comptes V-S…
  test.skip(testInfo.project.name === 'mobile', 'Lancé une fois, sur le projet ordinateur');
  test.setTimeout(90_000);
  await signInAsManager(page);
  const activity = page.getByRole('region', { name: 'Activité en direct' });
  await expect(activity).toBeVisible();
  const filter = activity.getByRole('checkbox', { name: 'Inclure le trafic simulé' });
  await expect(filter).not.toBeChecked();

  await filter.check();
  await expect(tile(page, 'Événements')).toBeVisible();
  const before = await count(page, 'Événements');

  // Pendant que la page est ouverte : les chiffres montent sans recharger
  const since = new Date();
  const stats = await run(4);
  expect(stats.sessions).toBeGreaterThan(0);
  expect(stats.errors).toBe(0);
  await expect.poll(() => count(page, 'Événements'), { timeout: 15_000 }).toBeGreaterThan(before);

  // Filtre par défaut : les visites simulées sont retirées des chiffres, et signalées comme masquées
  const withSimulated = await count(page, 'Événements');
  await filter.uncheck();
  await expect(activity).toContainText(/visites? simulées? masquées?/);
  await expect.poll(() => count(page, 'Événements')).toBeLessThan(withSimulated);

  // Tous les événements du simulateur sont marqués, et le profil sans consentement n'en envoie aucun
  const { rows } = await db.query<{ villager_id: string; simulated: boolean }>(
    `SELECT DISTINCT villager_id, simulated FROM event WHERE villager_id LIKE 'V-S%' AND received_at >= $1`, [since],
  );
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((r) => r.simulated)).toBe(true);
  expect(rows.some((r) => Number(r.villager_id.slice(3)) >= 51)).toBe(false);

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});
