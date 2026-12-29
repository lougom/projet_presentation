// Test E2E de la recherche réordonnée (#25) : ordre personnalisé, ordre standard, sans consentement, reco absente.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import pg from 'pg';
import { PAYING_SITE_URL } from '../playwright.config.ts';

// Issue #25 : la recherche d'un villageois commence par ce qu'il achète, sauf s'il choisit l'ordre standard.
// Le second site E2E (PAYING_SITE_URL) parle à la reco en mode « down » : la recherche garde l'ordre standard.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

// Deux villageois aux achats différents, par projet (ordinateur, téléphone)
const VILLAGERS = { desktop: ['V-0974', 'V-0975'], mobile: ['V-0976', 'V-0977'] } as const;
const villagersFor = (project: string) => VILLAGERS[project as keyof typeof VILLAGERS];
const QUERY = 'lait';

async function signIn(page: Page, villagerId: string, personalization = true) {
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.request.put('/api/me/consents', { data: { personalization, analytics: false } });
}

async function firstResults(page: Page) {
  const status = page.getByRole('main').getByRole('status').first();
  await expect(status).toHaveText(/résultats? pour « lait »/);
  return page.getByRole('main').getByRole('article').getByRole('heading').allInnerTexts().then((names) => names.slice(0, 4));
}

async function standardOrder(page: Page) {
  const response = await page.request.get(`/api/products?q=${QUERY}&pageSize=4&order=standard`);
  const { items } = (await response.json()) as { items: { nameFr: string | null; name: string }[] };
  return items.map((p) => p.nameFr ?? p.name);
}

const notice = (page: Page) => page.getByText('Vos produits habituels passent en premier.');

test('deux villageois ne voient pas les mêmes résultats en premier', async ({ page }, testInfo) => {
  const [first, second] = villagersFor(testInfo.project.name);

  await signIn(page, first);
  await page.goto(`/recherche?q=${QUERY}`);
  await expect(notice(page)).toBeVisible();
  const forFirst = await firstResults(page);

  await signIn(page, second);
  await page.reload();
  await expect(notice(page)).toBeVisible();
  const forSecond = await firstResults(page);

  expect(forFirst).not.toEqual(forSecond);
  expect(forFirst).not.toEqual(await standardOrder(page));

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test("« Voir l'ordre standard » puis retour à l'ordre personnalisé", async ({ page }, testInfo) => {
  const [villager] = villagersFor(testInfo.project.name);
  await signIn(page, villager);
  await page.goto(`/recherche?q=${QUERY}`);
  await expect(notice(page)).toBeVisible();
  const personal = await firstResults(page);

  await page.getByRole('button', { name: "Voir l'ordre standard" }).click();
  await expect(page).toHaveURL(/ordre=standard/);
  await expect(page.getByText('Ordre standard.')).toBeVisible();
  expect(await firstResults(page)).toEqual(await standardOrder(page));

  await page.getByRole('button', { name: 'Remettre mes produits en premier' }).click();
  await expect(page).not.toHaveURL(/ordre=standard/);
  await expect(notice(page)).toBeVisible();
  expect(await firstResults(page)).toEqual(personal);
});

test("sans consentement de personnalisation : l'ordre standard, sans mention", async ({ page }, testInfo) => {
  const [villager] = villagersFor(testInfo.project.name);
  await signIn(page, villager, false);
  await page.goto(`/recherche?q=${QUERY}`);
  expect(await firstResults(page)).toEqual(await standardOrder(page));
  await expect(notice(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: "Voir l'ordre standard" })).toHaveCount(0);
});

test.describe('reco en mode « down »', () => {
  test.use({ baseURL: PAYING_SITE_URL });

  test("la recherche garde l'ordre standard, sans mention", async ({ page }, testInfo) => {
    const [villager] = villagersFor(testInfo.project.name);
    await signIn(page, villager);
    await page.goto(`/recherche?q=${QUERY}`);
    expect(await firstResults(page)).toEqual(await standardOrder(page));
    await expect(notice(page)).toHaveCount(0);
  });
});
