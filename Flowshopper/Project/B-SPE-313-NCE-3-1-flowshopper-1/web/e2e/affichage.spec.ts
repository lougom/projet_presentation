// Test E2E du panneau « Affichage » : réglages gardés sur chaque page, et réglages du système respectés.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import pg from 'pg';

// Issue #28 : Blathers dit « je vois mal » et la boutique s'adapte, sur toutes les pages, paiement compris.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

const villagerFor = (project: string) => (project === 'mobile' ? 'V-0972' : 'V-0973');
const html = (page: Page) => page.locator('html');
const panel = (page: Page) => page.getByRole('dialog', { name: 'Affichage' });

async function openPanel(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Affichage' }).click();
  await expect(panel(page)).toBeVisible();
}

async function expectAdapted(page: Page) {
  await expect(html(page)).toHaveAttribute('data-texte', '150');
  await expect(html(page)).toHaveAttribute('data-contraste', 'fort');
  await expect(html(page)).toHaveAttribute('data-mouvement', 'reduit');
  await expect(html(page)).toHaveAttribute('data-cibles', 'grandes');
  expect(await html(page).evaluate((el) => getComputedStyle(el).fontSize)).toBe('24px');
}

test('un visiteur règle l’affichage depuis l’en-tête, et le retrouve en revenant', async ({ page }) => {
  await page.goto('/catalogue');
  await openPanel(page);

  // Je vois mal : le degré de zoom au choix
  await panel(page).getByRole('radio', { name: /^Maximale/ }).check();
  await expect(html(page)).toHaveAttribute('data-texte', '200');
  expect(await html(page).evaluate((el) => getComputedStyle(el).fontSize)).toBe('32px');
  await panel(page).getByRole('radio', { name: /^Très grande/ }).check();
  await panel(page).getByRole('checkbox', { name: /contraste renforcé/ }).check();
  await panel(page).getByRole('checkbox', { name: /moins de mouvement/ }).check();
  await panel(page).getByRole('checkbox', { name: /boutons plus grands/ }).check();
  await expect(panel(page)).toContainText('Gardé sur cet appareil');

  // Échap ferme le panneau et rend le focus au bouton « Affichage »
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(page.getByRole('banner').getByRole('button', { name: 'Affichage' })).toBeFocused();

  // Un clic à côté du panneau le ferme aussi ; un clic dedans, non
  await openPanel(page);
  await panel(page).getByRole('heading', { name: 'Affichage' }).click();
  await expect(panel(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(panel(page)).toBeHidden();

  // Boutons plus grands : 12 × 0,3125rem × 24 px au lieu de 48 px
  const button = page.getByRole('banner').getByRole('button', { name: 'Affichage' });
  expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(89);

  await page.reload();
  await expectAdapted(page);
  await page.goto('/produits/FS-0001');
  await expectAdapted(page);

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test('un villageois retrouve ses réglages sur chaque page, paiement compris', async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  const orderId = `O-T-affichage-${crypto.randomUUID()}`;
  await db.query("UPDATE villager SET display_prefs = '{}' WHERE id = $1", [villagerId]);
  await db.query(`INSERT INTO customer_order (id, villager_id, source, status, total_bells) VALUES ($1, $2, 'site', 'paid', 173)`, [orderId, villagerId]);
  await db.query('INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 1, 173)', [orderId, 'FS-0001']);
  try {
    await page.request.post('/api/auth/villager', { data: { villagerId } });
    await page.request.put('/api/me/consents', { data: { personalization: false, analytics: false } });
    await page.request.put(`/api/me/cart/items/FS-0001`, { data: { quantity: 1 } });

    await page.goto('/catalogue');
    await openPanel(page);
    await panel(page).getByRole('radio', { name: /^Très grande/ }).check();
    for (const name of [/contraste renforcé/, /moins de mouvement/, /boutons plus grands/, /moins de suggestions/]) {
      await panel(page).getByRole('checkbox', { name }).check();
    }
    await expect(panel(page)).toContainText('Enregistré dans votre compte');
    await panel(page).getByRole('button', { name: 'Fermer' }).click();

    // Moins de suggestions : 3 à la fois
    await expect(page.getByRole('region', { name: "Populaire sur l'île" }).getByRole('article')).toHaveCount(3);
    await expect.poll(async () => (await (await page.request.get('/api/me')).json()).villager.displayPrefs)
      .toMatchObject({ suggestionCount: 3, textSize: 150, highContrast: true, reducedMotion: true, largeTargets: true });

    // Ailleurs, sans rien refaire : un autre onglet, puis chaque page du parcours
    const other = await page.context().newPage();
    for (const path of ['/recherche?q=pain', '/produits/FS-0001', '/panier', `/commande/${orderId}`, '/profil']) {
      await other.goto(path);
      await expect(other.getByRole('heading', { level: 1 })).toBeVisible();
      await expectAdapted(other);
    }
    await expect(other.getByRole('heading', { level: 1 })).not.toHaveText('Cette commande est introuvable');
  } finally {
    await db.query("UPDATE villager SET display_prefs = '{}' WHERE id = $1", [villagerId]);
    await db.query('DELETE FROM cart_item WHERE villager_id = $1', [villagerId]);
    await db.query('DELETE FROM order_item WHERE order_id = $1', [orderId]);
    await db.query('DELETE FROM customer_order WHERE id = $1', [orderId]);
  }
});

test("« je n'arrive pas à cliquer » agrandit le formulaire de préférences avant même d'enregistrer", async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await db.query("UPDATE villager SET display_prefs = '{}' WHERE id = $1", [villagerId]);
  await page.request.post('/api/auth/villager', { data: { villagerId } });

  await page.goto('/profil/preferences');
  const option = page.getByRole('checkbox', { name: /Je n'arrive pas bien à cliquer/ });
  const before = (await option.locator('xpath=..').boundingBox())!.height;
  await option.check();
  await expect(html(page)).toHaveAttribute('data-cibles', 'grandes');
  expect((await option.locator('xpath=..').boundingBox())!.height).toBeGreaterThan(before);

  // Sans enregistrer, en quittant la page : retour aux réglages enregistrés
  await page.getByRole('link', { name: '← Mon profil' }).click();
  await expect(html(page)).not.toHaveAttribute('data-cibles', 'grandes');
});

test('les réglages du système sont respectés sans rien cocher', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', contrast: 'more' });
  await page.goto('/catalogue');
  const secondary = page.getByRole('main').locator('.text-cacao-500').first();
  await expect(secondary).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(page.locator('.fond-ile')).toHaveCSS('background-image', 'none');
  // Moins de mouvement : les transitions des boutons deviennent instantanées
  const duration = await page.getByRole('banner').getByRole('button', { name: 'Affichage' }).evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(parseFloat(duration)).toBeLessThan(0.001);
});
