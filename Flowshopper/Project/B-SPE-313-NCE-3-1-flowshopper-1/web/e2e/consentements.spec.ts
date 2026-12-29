import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Issue #21 : deux consentements séparés, aucun événement avant le consentement, retrait avec effet immédiat.
// Navigateur vierge : pas de choix enregistré, le bandeau du visiteur s'affiche.
test.use({ storageState: { cookies: [], origins: [] } });

function watchEvents(page: Page) {
  const batches: { purpose: string; type: string }[][] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/events') && request.method() === 'POST') {
      batches.push((JSON.parse(request.postData() ?? '{}').events ?? []) as { purpose: string; type: string }[]);
    }
  });
  return batches;
}

// Le tracker envoie ses lots toutes les 5 s : on laisse passer un envoi, puis on ferme la page (sendBeacon)
async function leave(page: Page) {
  await page.waitForTimeout(6000);
  await page.close({ runBeforeUnload: true });
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

test('visiteur : aucun événement avant son choix, ni après un refus', async ({ page }) => {
  const batches = watchEvents(page);
  await page.goto('/catalogue');
  const banner = page.getByRole('region', { name: 'Pouvons-nous mesurer votre visite ?' });
  await expect(banner).toBeVisible();
  // « Refuser » est aussi visible et aussi simple qu'« Accepter »
  await expect(banner.getByRole('button', { name: 'Refuser' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.goto('/produits/FS-0001');
  await banner.getByRole('button', { name: 'Refuser' }).click();
  await expect(banner).toBeHidden();
  await page.goto('/recherche?q=pain');
  await page.reload();
  await expect(banner).toBeHidden(); // le choix est gardé
  await leave(page);
  expect(batches).toEqual([]);
});

test('visiteur : statistiques acceptées, seulement des événements analytics', async ({ page }) => {
  const batches = watchEvents(page);
  await page.goto('/catalogue');
  await page.getByRole('button', { name: 'Accepter' }).click();
  const sent = page.waitForResponse((r) => r.url().includes('/api/events') && r.request().method() === 'POST', { timeout: 10_000 });
  await page.goto('/produits/FS-0001');
  const response = await sent;
  expect(response.status()).toBe(202);
  expect((await response.json()).accepted).toBeGreaterThan(0);
  const events = batches.flat();
  expect(events.length).toBeGreaterThan(0);
  expect(events.every((e) => e.purpose === 'analytics')).toBe(true);
});

test('villageois : retirer les statistiques a un effet immédiat', async ({ page }, testInfo) => {
  const villagerId = testInfo.project.name === 'mobile' ? 'V-0989' : 'V-0990';
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villagerId);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/bon-retour$/);
  await page.goto('/profil');
  // Un villageois connecté choisit dans son profil : pas de bandeau
  await expect(page.getByRole('region', { name: 'Pouvons-nous mesurer votre visite ?' })).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Personnaliser mes suggestions' }).uncheck();
  await page.getByRole('checkbox', { name: "Mesurer l'usage du site" }).check();
  await page.getByRole('button', { name: 'Enregistrer mes choix' }).click();
  await expect(page.getByRole('checkbox', { name: "Mesurer l'usage du site" })).toBeChecked();

  // Retrait : la page suivante n'envoie plus rien
  await page.getByRole('checkbox', { name: "Mesurer l'usage du site" }).uncheck();
  await page.getByRole('button', { name: 'Enregistrer mes choix' }).click();
  await expect(page.getByText(/enregistré/i).first()).toBeVisible();
  const batches = watchEvents(page);
  await page.goto('/catalogue');
  await page.goto('/produits/FS-0001');
  await leave(page);
  expect(batches.flat()).toEqual([]);
});
