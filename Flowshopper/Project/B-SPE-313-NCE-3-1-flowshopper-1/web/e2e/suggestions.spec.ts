// Test E2E des suggestions : raison, « Ignorer », ajout au panier, boutique qui continue sans la reco.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';

// Issue #14 : chaque suggestion dit pourquoi elle est proposée et peut être ignorée.
// Le site parle au mock de la reco (playwright.config.ts) ; un second site parle au mock en mode « down ».
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

const RECO_DOWN_URL = `http://localhost:${Number(process.env.E2E_PORT ?? 3100) + 1}`;

// Un villageois par projet (ordinateur, téléphone) : leurs rejets et paniers ne se mélangent pas.
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0994' : 'V-0995');

const zone = (page: Page, name: string) => page.getByRole('region', { name });
const cartLink = (page: Page) => page.getByRole('banner').getByRole('link', { name: /^Panier/ });

async function signIn(page: Page, villagerId: string) {
  await db.query('DELETE FROM suggestion_dismissal WHERE villager_id = $1', [villagerId]);
  await db.query('DELETE FROM cart_item WHERE villager_id = $1', [villagerId]);
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: { personalization: true, analytics: true } });
}

async function stored(type: string, villagerId: string, since: Date) {
  const { rows } = await db.query(
    'SELECT status, payload FROM event WHERE type = $1 AND villager_id = $2 AND received_at >= $3 ORDER BY received_at',
    [type, villagerId, since],
  );
  return rows;
}

test('un visiteur voit les produits populaires, chacun avec sa raison', async ({ page }) => {
  await page.goto('/catalogue');
  const suggestions = zone(page, "Populaire sur l'île");
  await expect(suggestions.getByRole('article')).toHaveCount(4);

  // La raison est lue par le lecteur d'écran avec le nom du produit
  const link = suggestions.getByRole('article').first().getByRole('heading').getByRole('link');
  await expect(link).toHaveAccessibleDescription(/^Pourquoi \? .+/);
  await expect(suggestions.getByRole('button', { name: /^Ignorer la suggestion / })).toHaveCount(4);

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test('« Ignorer » retire la suggestion pour de bon, au clavier, sans rien ajouter au panier', async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await signIn(page, villagerId);
  const since = new Date(Date.now() - 1000);

  await page.goto('/catalogue');
  const suggestions = zone(page, 'Choisi pour vous');
  const cards = suggestions.getByRole('article');
  await expect(cards).toHaveCount(4);
  // Rien n'est ajouté au panier sans action du villageois
  await expect(cartLink(page)).toHaveAccessibleName('Panier , 0 article');
  // recommendation_shown part quand la zone reste visible 1 seconde
  await suggestions.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);

  const names = await cards.getByRole('heading').allInnerTexts();
  await suggestions.getByRole('button', { name: `Ignorer la suggestion ${names[0]}` }).press('Enter');
  await expect(suggestions.getByRole('link', { name: names[0] })).toHaveCount(0);
  // Une autre suggestion prend la place : la liste reste pleine
  await expect(cards).toHaveCount(4);
  await expect(page.getByRole('status').filter({ hasText: `${names[0]} ne vous sera plus proposé ici.` })).toBeVisible();
  // Le focus passe à la suggestion suivante au lieu de se perdre
  await expect(suggestions.getByRole('link', { name: names[1] })).toBeFocused();

  // Toujours écartée après un rechargement
  await page.reload();
  await expect(cards).toHaveCount(4);
  await expect(suggestions.getByRole('link', { name: names[0] })).toHaveCount(0);

  await page.close({ runBeforeUnload: true });
  await expect.poll(() => stored('recommendation_dismissed', villagerId, since), { timeout: 5000 }).toHaveLength(1);
  const [dismissed] = await stored('recommendation_dismissed', villagerId, since);
  // Envoyé à la reco : accepté par le site, puis « sent » une fois transmis (toutes les 5 s)
  expect(['accepted', 'sent']).toContain(dismissed.status);
  expect(dismissed.payload).toMatchObject({ feature: 'for_you' });
  expect(await stored('recommendation_dismissed_stat', villagerId, since)).toHaveLength(1);
  const [shown] = await stored('recommendation_shown', villagerId, since);
  expect(shown).toMatchObject({ status: 'accepted', payload: { feature: 'for_you', requestId: dismissed.payload.requestId } });
  expect(shown.payload.productIds).toHaveLength(4);
});

test("ajouter depuis une suggestion et l'ouvrir envoient leurs événements", async ({ page }, testInfo) => {
  const villagerId = villagerFor(testInfo.project.name);
  await signIn(page, villagerId);
  const since = new Date(Date.now() - 1000);

  await page.goto('/catalogue');
  const first = zone(page, 'Choisi pour vous').getByRole('article').first();
  const name = await first.getByRole('heading').innerText();
  await first.getByRole('button', { name: `Ajouter ${name} au panier` }).click();
  await expect(cartLink(page)).toHaveAccessibleName('Panier , 1 article');
  await first.getByRole('heading').getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);

  await page.close({ runBeforeUnload: true });
  await expect.poll(() => stored('recommendation_added', villagerId, since), { timeout: 5000 }).toHaveLength(1);
  const [added] = await stored('recommendation_added', villagerId, since);
  const requestId = added.payload.requestId;
  expect(added.payload).toMatchObject({ feature: 'for_you' });

  const [cartAdded] = await stored('cart_item_added', villagerId, since);
  expect(cartAdded.payload).toMatchObject({ addedFrom: 'for_you', requestId });
  await expect.poll(() => stored('recommendation_clicked', villagerId, since), { timeout: 5000 }).toHaveLength(1);
  const [clicked] = await stored('recommendation_clicked', villagerId, since);
  expect(clicked.payload).toMatchObject({ feature: 'for_you', requestId, position: 1 });
  const [viewed] = await stored('product_viewed', villagerId, since);
  expect(viewed.payload).toMatchObject({ source: 'recommendation', feature: 'for_you' });
});

test.describe('reco en mode « down »', () => {
  test.use({ baseURL: RECO_DOWN_URL });

  test('parcours complet sans suggestions : la zone disparaît, la boutique continue', async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await signIn(page, villagerFor(testInfo.project.name));

    await page.goto('/catalogue');
    await expect(page.getByRole('list', { name: 'Produits' }).getByRole('article')).toHaveCount(12);
    await expect(page.getByRole('region', { name: 'Choisi pour vous' })).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);

    await page.goto('/recherche?q=baguette');
    await page.getByRole('main').getByRole('article').first().getByRole('heading').getByRole('link').click();
    await expect(page).toHaveURL(/\/produits\/FS-\d{4}$/);
    await page.getByRole('button', { name: 'Ajouter au panier' }).click();
    await expect(cartLink(page)).toHaveAccessibleName('Panier , 1 article');

    await page.goto('/panier');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mon panier');
    await expect(page.getByRole('button', { name: /^Payer/ })).toBeEnabled();
    expect(errors).toEqual([]);
  });
});
