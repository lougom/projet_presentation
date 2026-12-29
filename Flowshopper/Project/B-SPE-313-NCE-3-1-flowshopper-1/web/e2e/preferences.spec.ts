import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import pg from 'pg';

// Issue #18 : premier passage (régimes, allergies, rayons, besoins), faisable au clavier, modifiable depuis le profil.
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0991' : 'V-0992');

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

async function freshVillager(page: Page, villagerId: string) {
  await db.query(
    "UPDATE villager SET declared_diets = '{}', declared_allergens = '{}', favorite_categories = '{}', display_prefs = '{}', onboarding_done = false WHERE id = $1",
    [villagerId],
  );
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villagerId);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/bon-retour$/);
  await page.goto('/profil');
}

async function noAxeViolation(page: Page) {
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
}

test('premier passage au clavier : une allergie déclarée arrive dans le profil', async ({ page }, testInfo) => {
  await freshVillager(page, villagerFor(testInfo.project.name));
  await page.getByRole('link', { name: 'Commencer' }).click();
  await expect(page).toHaveURL(/\/bienvenue/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ce que vous mangez');
  await expect(page.getByText('Étape 1 sur 3')).toBeVisible();
  await noAxeViolation(page);

  // Clavier seulement : la case se coche à l'espace, le formulaire part avec Entrée
  await page.getByRole('group', { name: 'Vous suivez un régime ?' }).getByRole('checkbox', { name: /Végétarien/ }).press('Space');
  await page.getByRole('checkbox', { name: 'Gluten', exact: true }).press('Space');
  await expect(page.getByRole('checkbox', { name: 'Gluten', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Continuer' }).press('Enter');

  // Le focus suit l'étape : le lecteur d'écran annonce la nouvelle question
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vos rayons préférés');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByRole('checkbox', { name: 'Boulangerie' }).press('Space');
  await page.getByRole('button', { name: 'Continuer' }).press('Enter');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ce qui vous aide');
  await noAxeViolation(page);
  // Je vois mal : taille du texte au choix (issue #28)
  await page.getByRole('radio', { name: /^Grande/ }).press('Space');
  await page.getByRole('button', { name: 'Terminer' }).press('Enter');

  await expect(page).toHaveURL(/\/profil$/);
  const prefs = page.getByRole('region', { name: 'Mes préférences' });
  await expect(prefs).toContainText('Végétarien');
  await expect(prefs).toContainText('Gluten');
  await expect(prefs).toContainText('Boulangerie');
  await expect(page.getByText('Dites-nous ce que vous mangez.')).toBeHidden();
});

test('tout est facultatif : on peut passer chaque étape', async ({ page }, testInfo) => {
  await freshVillager(page, villagerFor(testInfo.project.name));
  await page.goto('/bienvenue?suite=%2Fprofil');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Passer cette étape' }).click();
  await expect(page).toHaveURL(/\/profil$/);
  await expect(page.getByRole('region', { name: 'Mes préférences' })).toContainText('Aucune déclarée');
  await expect(page.getByText('Dites-nous ce que vous mangez.')).toBeHidden(); // plus de rappel une fois passé
});

test('modifier ses préférences depuis le profil', async ({ page }, testInfo) => {
  await freshVillager(page, villagerFor(testInfo.project.name));
  await page.getByRole('link', { name: 'Modifier mes préférences' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mes préférences');
  await page.getByRole('checkbox', { name: 'Arachides' }).check();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Préférences enregistrées.')).toBeVisible();
  await noAxeViolation(page);
  await page.getByRole('link', { name: '← Mon profil' }).click();
  await expect(page.getByRole('region', { name: 'Mes préférences' })).toContainText('Arachides');
});
