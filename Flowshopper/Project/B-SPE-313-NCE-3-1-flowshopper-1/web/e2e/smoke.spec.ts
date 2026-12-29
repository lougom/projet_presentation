import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Parcours minimal, sur ordinateur et téléphone : la page s'ouvre, l'API répond,
// et aucune erreur d'accessibilité automatique (axe-core, WCAG 2.2 A et AA).

test("l'API répond et la base est joignable", async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.ok()).toBe(true);
  expect(await res.json()).toEqual({ status: 'ok', database: 'ok' });
});

test("la page d'accueil s'affiche", async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Flowshopper/);
  await expect(page.getByRole('main')).toBeVisible();
});

test("la page d'accueil n'a aucune erreur axe-core", async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  // En cas d'échec, le message liste chaque règle violée et les éléments concernés
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test("la page ne déborde pas horizontalement", async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
