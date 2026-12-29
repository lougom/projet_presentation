// Test E2E de la recherche : texte sans accents, filtres, comparaison de 3 produits, au clavier.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

// Issue #11 : chercher, filtrer et comparer des produits, entièrement au clavier, sans le service de reco.

const cards = (page: Page) => page.getByRole('main').getByRole('article');
const status = (page: Page) => page.getByRole('main').getByRole('status').first();

// Appuie sur Tab jusqu'à atteindre l'élément, comme le ferait quelqu'un sans souris.
async function tabTo(page: Page, target: Locator, max = 200) {
  for (let i = 0; i < max && !(await target.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

// Sur téléphone, les filtres sont repliés : on les ouvre au clavier.
async function openFilters(page: Page) {
  const panel = page.getByRole('main').locator('details');
  if (await panel.evaluate((el: HTMLDetailsElement) => el.open)) return;
  await tabTo(page, panel.locator('summary'));
  await page.keyboard.press('Enter');
}

test("cherche depuis l'en-tête et annonce le nombre de résultats", async ({ page }) => {
  await page.goto('/catalogue');
  await page.getByRole('searchbox', { name: 'Rechercher un produit' }).fill('pain');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/recherche\?q=pain$/);
  await expect(status(page)).toHaveText(/^\d+ résultats pour « pain »$/);
  await expect(page.getByRole('searchbox', { name: 'Rechercher un produit' })).toHaveValue('pain');
  // Les produits dont le nom contient le mot passent en premier.
  await expect(cards(page).first()).toContainText(/pain/i);
});

test('recherche → filtre → comparaison, entièrement au clavier', async ({ page }) => {
  await page.goto('/catalogue');
  await tabTo(page, page.getByRole('searchbox', { name: 'Rechercher un produit' }));
  await page.keyboard.type('pain');
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(/résultats pour « pain »/);
  const before = Number((await status(page).innerText()).split(' ')[0]);

  await openFilters(page);
  const vegan = page.getByRole('checkbox', { name: 'Végétalien' });
  await tabTo(page, vegan);
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/regime=vegan/);
  // Le focus reste sur la case, le nouveau nombre est annoncé.
  await expect(vegan).toBeFocused();
  await expect(status(page)).not.toHaveText(`${before} résultats pour « pain »`);

  const compare = page.getByRole('main').getByRole('checkbox', { name: /Comparer/ });
  await tabTo(page, compare.nth(0));
  await page.keyboard.press('Space');
  await tabTo(page, compare.nth(1));
  await page.keyboard.press('Space');
  await expect(page.getByRole('region', { name: 'Comparaison' })).toContainText('2 sur 3 produits à comparer');

  await tabTo(page, page.getByRole('link', { name: 'Comparer', exact: true }));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/comparer\?ids=FS-\d{4},FS-\d{4}$/);
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('columnheader')).toHaveCount(2);
});

test('trouve en français, sans tenir compte des accents ni de la langue', async ({ page }) => {
  await page.goto('/recherche?q=oeufs');
  await expect(cards(page).first()).toContainText('Œufs');
  await page.goto('/recherche?q=bread');
  await expect(cards(page).first()).toContainText(/pain/i);
});

test('exclut les allergènes cochés et les allergènes inconnus', async ({ page }) => {
  await page.goto('/recherche?q=lait&sans=gluten');
  await expect(cards(page).first()).toBeVisible();
  for (const card of await cards(page).all()) {
    await expect(card).not.toContainText('Allergènes non renseignés');
    await expect(card).not.toContainText(/Contient : .*gluten/);
  }
});

test('limite la comparaison à 3 produits', async ({ page }) => {
  await page.goto('/recherche?q=pain&comparer=FS-0007,FS-0008,FS-0009');
  await expect(page.getByRole('region', { name: 'Comparaison' })).toContainText('3 sur 3 produits à comparer');
  await expect(page.getByRole('main').getByRole('checkbox', { name: /Comparer/, checked: true })).toHaveCount(3);
  const others = page.getByRole('main').getByRole('checkbox', { name: /Comparer/, checked: false });
  await expect(others.first()).toBeDisabled();
  await expect(page.getByRole('main').getByText('(3 produits au plus)').first()).toBeVisible();
});

test("prévient quand les prix unitaires n'ont pas la même base", async ({ page }) => {
  // Baguette à la pièce et pain de mie au kilo.
  await page.goto('/comparer?ids=FS-0001,FS-0011');
  await expect(page.getByRole('note')).toContainText('Prix unitaires sur des bases différentes');
});

test('dit clairement quand rien ne correspond', async ({ page }) => {
  await page.goto('/recherche?q=zzzzzz');
  await expect(status(page)).toHaveText('0 résultat pour « zzzzzz »');
  await expect(page.getByRole('heading', { name: 'Aucun produit ne correspond.' })).toBeVisible();
});

test('fonctionne sans le service de recommandation', async ({ page }) => {
  // Aucun appel à la reco : la recherche ne dépend que de l'API du site.
  const calls: string[] = [];
  page.on('request', (req) => calls.push(req.url()));
  await page.goto('/recherche?q=milk');
  await expect(cards(page).first()).toBeVisible();
  expect(calls.filter((url) => url.includes('/reco/'))).toEqual([]);
});

test("n'a aucune erreur axe-core sur la recherche et la comparaison", async ({ page }) => {
  for (const url of ['/recherche?q=pain&regime=vegan&comparer=FS-0007,FS-0008', '/comparer?ids=FS-0007,FS-0008']) {
    await page.goto(url);
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${url} ${v.id} : ${v.help} (${v.nodes.length})`)).toEqual([]);
  }
});
