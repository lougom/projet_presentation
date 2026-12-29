import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Connexion des villageois et de l'équipe de Nook (issue #6), sur ordinateur et téléphone.
// Mot de passe de l'équipe : STAFF_PASSWORD, ou la valeur par défaut du serveur en dev et en CI.
const STAFF_PASSWORD = process.env.STAFF_PASSWORD ?? 'ile-de-nook';

// Sur téléphone, Catalogue et le compte sont dans le menu de l'en-tête
async function openPhoneMenu(page: Page) {
  const menu = page.getByRole('banner').getByRole('button', { name: 'Menu' });
  if ((await menu.isVisible()) && (await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
}

test('V-0042 se connecte et retrouve son historique', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill('V-0042');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  // Reconnexion : l'écran « Bon retour » d'abord, puis le profil
  await expect(page).toHaveURL(/\/bon-retour$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bon retour, V-0042 !');
  await page.goto('/profil');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour V-0042');
  await expect(page.getByRole('heading', { name: /Mes commandes/ })).toContainText('42');
  await expect(page.getByRole('heading', { name: /Commande du/ })).toHaveCount(10);

  // Détail d'une commande, puis chargement de la suite de l'historique
  await page.getByRole('button', { name: 'Voir le détail' }).first().click();
  await expect(page.getByText(/^\d+ × /).first()).toBeVisible();
  await page.getByRole('button', { name: 'Voir plus de commandes' }).click();
  await expect(page.getByRole('heading', { name: /Commande du/ })).toHaveCount(20);

  // L'en-tête propose le profil, et la déconnexion ramène au catalogue
  await openPhoneMenu(page);
  await expect(page.getByRole('link', { name: 'Mon profil' })).toBeVisible();
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/catalogue$/);
  await openPhoneMenu(page);
  await expect(page.getByRole('link', { name: 'Se connecter' })).toBeVisible();
});

test('la connexion se fait entièrement au clavier', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').focus();
  await page.keyboard.type('v-0042');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/bon-retour$/);
});

test('un identifiant inconnu affiche une erreur annoncée, et le focus revient sur le champ', async ({ page }) => {
  await page.goto('/connexion');
  const field = page.getByLabel('Identifiant de villageois');
  await field.fill('V-9999');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  await expect(page.getByRole('alert')).toContainText("Aucun villageois ne s'appelle V-9999");
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toBeFocused();
  await expect(page).toHaveURL(/\/connexion$/);
});

test('un identifiant mal formé est refusé avant même de contacter le serveur', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill('tortimer');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toContainText('V- suivi de 4 chiffres');
});

test("le profil sans connexion renvoie vers la connexion, puis revient au profil", async ({ page }) => {
  await page.goto('/profil');
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fprofil$/);
  await page.getByLabel('Identifiant de villageois').fill('V-0042');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/profil$/);
});

test("la page de connexion n'a aucune erreur axe-core, même avec un message d'erreur", async ({ page }) => {
  await page.goto('/connexion');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length} élément(s))`)).toEqual([]);
});

test("l'équipe de Nook se connecte au back-office avec son rôle", async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/connexion/);
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bonjour Tom Nook');
  await expect(page.getByText('Rôle : Gérant')).toBeVisible();
});

test("un mauvais mot de passe de l'équipe est refusé", async ({ page }) => {
  await page.goto('/admin/connexion');
  await page.getByLabel('Identifiant').fill('nook');
  await page.getByLabel('Mot de passe').fill('mauvais');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toContainText('Identifiant ou mot de passe incorrect');
});
