// Test E2E de l'audit d'accessibilité (#37) : clavier seul, zoom 200 %, 320 px, contraste, mouvement réduit, back-office.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import pg from 'pg';
import { PAYING_SITE_URL } from '../playwright.config.ts';

// Issue #37 : audit d'accessibilité. Ce qui se vérifie automatiquement est ici ;
// les tests à la main (lecteur d'écran, vrai smartphone) sont notés dans ACCESSIBILITY.md.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

const VILLAGER = 'V-0960';
const DISPLAY_KEY = 'flowshopper.affichage';

// Appuie sur Tab jusqu'à atteindre la cible ; échoue si elle n'est jamais atteinte (élément hors clavier ou piège)
async function tabTo(page: Page, target: Locator, max = 150) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) {
      await expectVisibleFocus(page);
      return;
    }
  }
  throw new Error(`Cible jamais atteinte au clavier après ${max} Tab`);
}

// Le focus se voit : contour ou ombre sur l'élément actif
async function expectVisibleFocus(page: Page) {
  const style = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement as Element);
    return { outline: s.outlineStyle, width: parseFloat(s.outlineWidth), shadow: s.boxShadow };
  });
  expect((style.outline !== 'none' && style.width > 0) || style.shadow !== 'none').toBe(true);
}

async function withDisplay(page: Page, display: Record<string, unknown>) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [DISPLAY_KEY, JSON.stringify({ display, suggestionCount: 5 })] as const,
  );
}

// Pas de défilement horizontal : la page se lit en une colonne (WCAG 1.4.10)
async function expectNoHorizontalScroll(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(client + 1);
}

const PAGES = ['/', '/catalogue', '/recherche?q=lait', '/produits/FS-0001', '/connexion', '/inscription', '/confidentialite', '/accessibilite', '/suggestions'];

test('parcours complet au clavier seul : connexion, recherche, fiche, panier, paiement', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Clavier : projet ordinateur');
  test.setTimeout(90_000);
  const { rows: [product] } = await db.query<{ id: string; name: string; stock: number }>(
    "SELECT id, coalesce(name_fr, name) AS name, stock FROM product WHERE id = 'FS-0106'",
  );

  try {
    await page.goto(`${PAYING_SITE_URL}/connexion`);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Aller au contenu' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await tabTo(page, page.getByLabel('Identifiant de villageois'));
    await page.keyboard.type(VILLAGER);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/bon-retour$/);
    await page.request.delete(`${PAYING_SITE_URL}/api/me/cart`);

    await tabTo(page, page.getByRole('searchbox', { name: 'Rechercher un produit' }));
    await page.keyboard.type(product.name);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/recherche/);

    await tabTo(page, page.getByRole('main').getByRole('link', { name: product.name, exact: true }).first());
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name);

    await tabTo(page, page.getByRole('button', { name: 'Ajouter au panier' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: /^Panier/ })).toContainText('1');

    await tabTo(page, page.getByRole('link', { name: /^Panier/ }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mon panier');

    await tabTo(page, page.getByRole('button', { name: /^Payer/ }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Paiement de test' })).toBeVisible();
    await tabTo(page, page.getByRole('button', { name: 'Payer' }));
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/commande\/O-S-/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Commande confirmée');
  } finally {
    await db.query('UPDATE product SET stock = $2 WHERE id = $1', [product.id, product.stock]);
  }
});

test('zoom 200 % : texte à 200 %, sans défilement horizontal', async ({ page }) => {
  await withDisplay(page, { textSize: 200, largeText: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-texte', '200');
    await expectNoHorizontalScroll(page);
  }
});

// Zoom du navigateur à 400 % sur un écran de 1280 px : la page fait 320 px de large
test('largeur de 320 px : tout se lit sans défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});

test('contraste renforcé : axe-core (contrastes compris) sans erreur', async ({ page }) => {
  await withDisplay(page, { highContrast: true, textSize: 150, largeText: true });
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-contraste', 'fort');
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(axe.violations, `${path} : ${axe.violations.map((v) => v.id).join(', ')}`).toEqual([]);
  }
});

test('mouvement réduit : réglage du système ou du panneau, plus d’animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/catalogue');
  const card = page.locator('.carte-produit').first();
  expect(parseFloat(await card.evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await withDisplay(page, { reducedMotion: true });
  await page.goto('/catalogue');
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  expect(parseFloat(await page.locator('.carte-produit').first().evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);
});

test('back-office : tableaux équivalents, zone d’annonces, clavier et zoom', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Lancé une fois, sur le projet ordinateur');
  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill(process.env.STAFF_PASSWORD ?? 'ile-de-nook');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour Tom Nook');

  // Les annonces en direct passent par une seule zone polie, regroupées toutes les 10 s
  const announcer = page.locator('#annonces-temps-reel');
  await expect(announcer).toHaveAttribute('aria-live', 'polite');
  await expect(announcer).toHaveAttribute('aria-atomic', 'true');

  // Chaque graphique a son tableau, atteint au clavier
  const dashboard = page.getByRole('region', { name: 'Recommandations et usage' });
  for (const name of ['Suggestions par feature', 'Fonctions de la boutique']) {
    const region = dashboard.getByRole('region', { name });
    await expect(region.getByRole('list', { name })).toBeVisible();
    await tabTo(page, region.getByRole('button', { name: 'Tableau' }));
    await page.keyboard.press('Enter');
    await expect(region.getByRole('table', { name })).toBeVisible();
    await expect(region.getByRole('button', { name: 'Tableau' })).toHaveAttribute('aria-pressed', 'true');
  }

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);

  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalScroll(page);
});
