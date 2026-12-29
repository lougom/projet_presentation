// Test E2E de la vue back-office « Recommandations et usage » (#26), graphique ou tableau, en direct.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { simulate } from '../simulator/src/simulate.ts';

// Issue #26 : Nook voit quelles suggestions servent et quelles fonctions personne n'utilise, en direct.
const SITE_URL = `http://localhost:${Number(process.env.E2E_PORT ?? 3100)}`;

async function signInAsManager(page: Page) {
  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill(process.env.STAFF_PASSWORD ?? 'ile-de-nook');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour Tom Nook');
}

// Valeur d'une cellule du tableau : ligne (feature) × colonne
async function cell(table: Locator, rowName: string, column: string) {
  const headers = await table.getByRole('columnheader').allInnerTexts();
  const row = table.getByRole('row').filter({ has: table.page().getByRole('rowheader', { name: rowName, exact: true }) });
  return Number(await row.getByRole('cell').nth(headers.indexOf(column) - 1).innerText());
}

test('indicateurs par feature et par fonction, en graphique ou en tableau, mis à jour en direct', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Lancé une fois, sur le projet ordinateur');
  test.setTimeout(90_000);
  await signInAsManager(page);
  const dashboard = page.getByRole('region', { name: 'Recommandations et usage' });
  await dashboard.getByLabel('Période').selectOption('24h');
  await dashboard.getByRole('checkbox', { name: 'Inclure le trafic simulé' }).check();

  // Graphique par défaut, tableau équivalent au choix
  const recos = dashboard.getByRole('region', { name: 'Suggestions par feature' });
  await expect(recos.getByRole('list', { name: 'Suggestions par feature' })).toBeVisible();
  await expect(recos.getByRole('listitem')).toHaveCount(5);
  await recos.getByRole('button', { name: 'Tableau' }).click();
  await expect(recos.getByRole('button', { name: 'Tableau' })).toHaveAttribute('aria-pressed', 'true');
  const recoTable = recos.getByRole('table', { name: 'Suggestions par feature' });
  await expect(recoTable.getByRole('rowheader')).toHaveText([
    'Populaires et habituels', 'N’oubliez pas…', 'Similaires et remplacements', 'Choisi pour vous', 'Suggestions de démarrage',
  ]);
  const shownBefore = await cell(recoTable, 'Populaires et habituels', 'Affichées');

  const shop = dashboard.getByRole('region', { name: 'Fonctions de la boutique' });
  await shop.getByRole('button', { name: 'Tableau' }).click();
  const shopTable = shop.getByRole('table', { name: 'Fonctions de la boutique' });
  await expect(shopTable.getByRole('rowheader')).toHaveCount(6);
  const reorderBefore = await cell(shopTable, 'Refaire mon panier habituel', 'Utilisations');

  // Du trafic pendant que la page est ouverte : les chiffres montent sans recharger
  await simulate({ siteUrl: SITE_URL, databaseUrl: process.env.DATABASE_URL!, rate: 120, duration: 3, profiles: ['gulliver', 'new_villager'], speed: 0 });
  await expect.poll(() => cell(recoTable, 'Populaires et habituels', 'Affichées'), { timeout: 20_000 }).toBeGreaterThan(shownBefore);
  await expect.poll(() => cell(shopTable, 'Refaire mon panier habituel', 'Utilisations'), { timeout: 20_000 }).toBeGreaterThan(reorderBefore);

  // Chaque fonction a son état : utilisée, ou « Jamais utilisée »
  await expect(shopTable.getByRole('cell', { name: /^(Utilisée|Jamais utilisée)$/ })).toHaveCount(6);

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});
